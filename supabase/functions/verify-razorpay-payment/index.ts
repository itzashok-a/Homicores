import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function resolveRazorpayCredentials(
  supabaseUrl: string,
  sbHeaders: Record<string, string>,
): Promise<{ keyId: string; keySecret: string } | null> {
  const envKeyId = Deno.env.get("RAZORPAY_KEY_ID")?.trim();
  const envKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET")?.trim();
  if (envKeyId && envKeySecret) {
    return { keyId: envKeyId, keySecret: envKeySecret };
  }

  const res = await fetch(
    `${supabaseUrl}/rest/v1/gateway_secrets?id=eq.razorpay&select=key_id,key_secret`,
    { headers: sbHeaders },
  );
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ key_id: string; key_secret: string }>;
  const row = rows?.[0];
  if (row?.key_id && row?.key_secret) {
    return { keyId: row.key_id.trim(), keySecret: row.key_secret.trim() };
  }
  return null;
}

async function requireAuthenticatedUserId(
  req: Request,
  supabaseUrl: string,
  serviceKey: string,
): Promise<string | null> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token || token.startsWith("sb_publishable_")) return null;
  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: authHeader },
  });
  if (!res.ok) return null;
  const user = await res.json().catch(() => null);
  return typeof user?.id === "string" ? user.id : null;
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const sbHeaders = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    };

    const userId = await requireAuthenticatedUserId(req, supabaseUrl, serviceKey);
    if (!userId) {
      return json({ error: "Please sign in to verify and place your order." }, 401);
    }

    const creds = await resolveRazorpayCredentials(supabaseUrl, sbHeaders);
    if (!creds) {
      return json({ error: "Razorpay credentials are not configured on server." }, 503);
    }

    const body = await req.json();
    const rzpOrderId = String(body?.razorpay_order_id || "").trim();
    const rzpPaymentId = String(body?.razorpay_payment_id || "").trim();
    const rzpSignature = String(body?.razorpay_signature || "").trim();
    const customer = body?.customer;
    const items = Array.isArray(body?.items) ? body.items : [];
    const pricing = body?.pricing || {};
    const paymentLabel = String(body?.paymentLabel || "Razorpay Online");

    if (!rzpOrderId || !rzpPaymentId || !rzpSignature || !customer) {
      return json({ error: "Missing Razorpay verification fields." }, 400);
    }

    const expectedSig = await hmacSha256Hex(creds.keySecret, `${rzpOrderId}|${rzpPaymentId}`);
    if (!timingSafeEqualHex(expectedSig, rzpSignature)) {
      return json({ error: "Payment signature verification failed." }, 400);
    }

    const basicAuth = btoa(`${creds.keyId}:${creds.keySecret}`);
    const orderCheckRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(rzpOrderId)}`, {
      headers: { Authorization: `Basic ${basicAuth}` },
    });
    const orderCheck = await orderCheckRes.json();
    if (!orderCheckRes.ok) {
      return json({ error: "Could not verify Razorpay order status." }, 502);
    }

    const verifiedTotalRupees = Math.round(Number(orderCheck.amount || 0) / 100);
    const subtotal = Number(pricing.subtotal || verifiedTotalRupees);
    const discount = Number(pricing.discount || 0);
    const shipping = Number(pricing.shipping || 0);
    const total = verifiedTotalRupees > 0 ? verifiedTotalRupees : Number(pricing.total || 0);

    const orderId = `HC-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const createdAtLabel = new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    });

    const record = {
      id: orderId,
      user_id: userId,
      created_at_label: createdAtLabel,
      status: "Confirmed",
      estimated_delivery: "3–5 Business Days",
      items,
      subtotal,
      discount,
      shipping,
      total,
      coupon_code: pricing.couponCode || null,
      payment_method: `${paymentLabel} (Paid · ${rzpPaymentId})`,
      customer,
    };

    const insertRes = await fetch(`${supabaseUrl}/rest/v1/orders`, {
      method: "POST",
      headers: {
        ...sbHeaders,
        Prefer: "return=representation",
      },
      body: JSON.stringify(record),
    });

    if (!insertRes.ok) {
      const errText = await insertRes.text();
      return json({ error: `Order recorded failed after payment (${rzpPaymentId}): ${errText}` }, 500);
    }

    await fetch(`${supabaseUrl}/functions/v1/send-order-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: serviceKey },
      body: JSON.stringify({ orderId: record.id, eventType: "order_confirmed" }),
    }).catch(() => null);

    return json({
      ok: true,
      order: {
        id: record.id,
        userId: record.user_id,
        createdAt: record.created_at_label,
        status: record.status,
        estimatedDelivery: record.estimated_delivery,
        items: record.items,
        subtotal: record.subtotal,
        discount: record.discount,
        shipping: record.shipping,
        total: record.total,
        couponCode: record.coupon_code || undefined,
        paymentMethod: record.payment_method,
        customer: record.customer,
      },
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected verification error." }, 500);
  }
});
