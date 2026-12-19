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

interface CartInputItem {
  productId: string;
  variantId?: string;
  quantity: number;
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
      return json({ error: "Please sign in or create an account before placing an order." }, 401);
    }

    const creds = await resolveRazorpayCredentials(supabaseUrl, sbHeaders);
    if (!creds) {
      return json(
        {
          error:
            "Razorpay API keys are not configured yet. Go to Admin (/hc-portal -> Settings) and add your Razorpay Key ID & Secret.",
        },
        503,
      );
    }

    const body = await req.json();
    const rawItems: CartInputItem[] = Array.isArray(body?.items) ? body.items : [];
    const couponCode = typeof body?.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";
    const customer = body?.customer || {};

    if (rawItems.length === 0) {
      return json({ error: "Cart is empty." }, 400);
    }

    const [prodRes, cfgRes, coupRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/products?select=id,data`, { headers: sbHeaders }),
      fetch(`${supabaseUrl}/rest/v1/site_settings?id=eq.default&select=config`, { headers: sbHeaders }),
      couponCode
        ? fetch(
            `${supabaseUrl}/rest/v1/coupons?code=eq.${encodeURIComponent(couponCode)}&active=eq.true&select=code,type,value,min_order`,
            { headers: sbHeaders },
          )
        : Promise.resolve(null),
    ]);

    const products = (await prodRes.json()) as Array<{ id: string; data: any }>;
    const cfgRows = (await cfgRes.json()) as Array<{ config: any }>;
    const freeThreshold = Number(cfgRows?.[0]?.config?.brand?.freeShippingThreshold ?? 1499);

    let subtotal = 0;
    const orderItems: Array<{
      productId: string;
      name: string;
      variantLabel: string;
      price: number;
      quantity: number;
      image: string;
    }> = [];

    for (const item of rawItems) {
      const qty = Math.max(1, Math.min(50, Math.floor(Number(item.quantity) || 1)));
      const row = products.find((p) => p.id === item.productId);
      if (!row?.data) continue;
      const p = row.data;
      const variants = Array.isArray(p.variants) ? p.variants : [];
      const variant = variants.find((v: any) => v.id === item.variantId) || variants[0];
      if (!variant) continue;
      const price = Math.max(0, Number(variant.price) || 0);
      subtotal += price * qty;
      orderItems.push({
        productId: String(p.id),
        name: String(p.name),
        variantLabel: String(variant.label || ""),
        price,
        quantity: qty,
        image: Array.isArray(p.images) && p.images[0] ? String(p.images[0]) : "",
      });
    }

    if (orderItems.length === 0 || subtotal <= 0) {
      return json({ error: "No valid products found in Supabase catalog for this cart." }, 400);
    }

    let discount = 0;
    let appliedCode: string | null = null;
    if (coupRes) {
      const coupRows = (await coupRes.json()) as Array<{
        code: string;
        type: string;
        value: number;
        min_order: number;
      }>;
      const coupon = coupRows?.[0];
      if (coupon && subtotal >= Number(coupon.min_order || 0)) {
        appliedCode = coupon.code;
        discount =
          coupon.type === "percent"
            ? Math.round((subtotal * Number(coupon.value)) / 100)
            : Math.min(Number(coupon.value), subtotal);
      }
    }

    const shipping = subtotal === 0 || subtotal >= freeThreshold ? 0 : 99;
    const total = Math.max(1, subtotal - discount + shipping);
    const amountPaise = Math.round(total * 100);

    const basicAuth = btoa(`${creds.keyId}:${creds.keySecret}`);
    const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `hc_${Date.now()}`,
        notes: {
          user_id: userId,
          customer_name: String(customer?.fullName || "").slice(0, 60),
          customer_phone: String(customer?.phone || "").slice(0, 20),
          customer_email: String(customer?.email || "").slice(0, 60),
          coupon: appliedCode || "",
        },
      }),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok) {
      return json(
        { error: rzpData?.error?.description || "Failed to initialize Razorpay order." },
        502,
      );
    }

    return json({
      orderId: rzpData.id,
      amount: rzpData.amount,
      currency: rzpData.currency,
      keyId: creds.keyId,
      serverPricing: {
        subtotal,
        discount,
        shipping,
        total,
        couponCode: appliedCode,
        items: orderItems,
      },
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected server error." }, 500);
  }
});
