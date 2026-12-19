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

function escapeHtml(str: string): string {
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatINR(num: number): string {
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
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

    const body = await req.json().catch(() => ({}));
    const orderId = String(body?.orderId || "").trim();
    const eventType = String(body?.eventType || "order_confirmed");

    if (!orderId) {
      return json({ error: "orderId is required." }, 400);
    }

    const [secretRes, orderRes, cfgRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/gateway_secrets?id=eq.resend_email&select=key_id,key_secret`, {
        headers: sbHeaders,
      }),
      fetch(
        `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&select=id,status,created_at_label,estimated_delivery,items,subtotal,discount,shipping,total,payment_method,customer,courier_name,tracking_number,tracking_url`,
        { headers: sbHeaders },
      ),
      fetch(`${supabaseUrl}/rest/v1/site_settings?id=eq.default&select=config`, {
        headers: sbHeaders,
      }),
    ]);

    const secretRows = (await secretRes.json()) as Array<{ key_id: string; key_secret: string }>;
    const secret = secretRows?.[0];
    if (!secret?.key_secret) {
      return json({ ok: true, skipped: true, reason: "Email notifications not configured" });
    }

    let meta: { fromEmail?: string; adminEmail?: string } = {};
    try {
      meta = JSON.parse(secret.key_id);
    } catch {
      meta = { fromEmail: secret.key_id };
    }
    const fromEmail = meta.fromEmail || "onboarding@resend.dev";
    const apiKey = secret.key_secret.trim();

    const orders = (await orderRes.json()) as Array<any>;
    const order = orders?.[0];
    if (!order) {
      return json({ error: "Order not found." }, 404);
    }

    const cfgRows = (await cfgRes.json()) as Array<{ config: any }>;
    const brandName = String(cfgRows?.[0]?.config?.brand?.name || "HOMICORES");
    const storeAdminEmail = meta.adminEmail || String(cfgRows?.[0]?.config?.brand?.email || "");

    const customerEmail = String(order.customer?.email || "").trim();
    if (!customerEmail || !customerEmail.includes("@")) {
      return json({ ok: true, skipped: true, reason: "Invalid customer email" });
    }

    const itemsHtml = (Array.isArray(order.items) ? order.items : [])
      .map(
        (it: any) =>
          `<tr>
            <td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;">${escapeHtml(String(it.name))} <span style="color:#666;">(${escapeHtml(String(it.variantLabel))}) × ${Number(it.quantity)}</span></td>
            <td style="padding:8px 0;border-bottom:1px solid #eee;font-size:13px;text-align:right;font-weight:bold;">${formatINR(Number(it.price) * Number(it.quantity))}</td>
          </tr>`,
      )
      .join("");

    const trackingHtml = order.tracking_number
      ? `<div style="margin:16px 0;padding:14px;background:#f5f5f5;border-radius:12px;font-size:13px;">
           <strong>Shipment Details:</strong> ${escapeHtml(String(order.courier_name || "Courier"))} · AWB: <code>${escapeHtml(String(order.tracking_number))}</code>
           ${order.tracking_url ? `<br/><a href="${escapeHtml(String(order.tracking_url))}" style="display:inline-block;margin-top:8px;padding:8px 16px;background:#171717;color:#fff;text-decoration:none;border-radius:999px;font-size:12px;font-weight:bold;">Track Shipment</a>` : ""}
         </div>`
      : "";

    const subject =
      eventType === "order_status_updated"
        ? `${brandName} Order ${order.id} — Status: ${order.status}`
        : `${brandName} Order Confirmed — ${order.id}`;

    const heading =
      eventType === "order_status_updated"
        ? `Order Update: ${order.status}`
        : `Thank you for your order, ${escapeHtml(String(order.customer?.fullName || "Customer"))}!`;

    const html = `
      <div style="font-family:Inter,Arial,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#171717;background:#ffffff;border:1px solid #e5e5e5;border-radius:16px;">
        <p style="font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#666;margin:0 0 8px;">${escapeHtml(brandName)}</p>
        <h1 style="font-size:22px;margin:0 0 12px;">${heading}</h1>
        <p style="font-size:13px;color:#555;margin:0 0 18px;">
          Order ID: <strong>${escapeHtml(String(order.id))}</strong> · Placed: ${escapeHtml(String(order.created_at_label))}<br/>
          Status: <strong>${escapeHtml(String(order.status))}</strong> · Est. Delivery: ${escapeHtml(String(order.estimated_delivery))}
        </p>
        ${trackingHtml}
        <table style="width:100%;border-collapse:collapse;margin:12px 0;">${itemsHtml}</table>
        <div style="margin-top:12px;font-size:13px;line-height:1.7;">
          <div style="display:flex;justify-content:space-between;"><span>Subtotal:</span> <strong>${formatINR(Number(order.subtotal))}</strong></div>
          ${Number(order.discount) > 0 ? `<div style="display:flex;justify-content:space-between;color:#047857;"><span>Discount:</span> <strong>-${formatINR(Number(order.discount))}</strong></div>` : ""}
          <div style="display:flex;justify-content:space-between;"><span>Shipping:</span> <strong>${Number(order.shipping) === 0 ? "FREE" : formatINR(Number(order.shipping))}</strong></div>
          <div style="display:flex;justify-content:space-between;font-size:16px;font-weight:bold;border-top:1px solid #ddd;padding-top:8px;margin-top:8px;"><span>Total:</span> <span>${formatINR(Number(order.total))}</span></div>
        </div>
        <p style="font-size:12px;color:#666;margin-top:18px;">
          Delivering to: ${escapeHtml(String(order.customer?.address || ""))}, ${escapeHtml(String(order.customer?.city || ""))}, ${escapeHtml(String(order.customer?.state || ""))} - ${escapeHtml(String(order.customer?.pincode || ""))}<br/>
          Payment: ${escapeHtml(String(order.payment_method || ""))}
        </p>
        <p style="margin-top:18px;">
          <a href="https://homicores.com/track-order?id=${encodeURIComponent(String(order.id))}" style="display:inline-block;padding:10px 20px;background:#171717;color:#fff;text-decoration:none;border-radius:999px;font-size:12px;font-weight:bold;">Track Order on ${escapeHtml(brandName)}</a>
        </p>
      </div>
    `;

    const sendEmail = (to: string, subj: string) =>
      fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `${brandName} <${fromEmail}>`,
          to: [to],
          subject: subj,
          html,
        }),
      });

    const custRes = await sendEmail(customerEmail, subject);
    if (!custRes.ok) {
      const errTxt = await custRes.text();
      return json({ ok: false, error: `Resend API error: ${errTxt}` }, 502);
    }

    if (
      eventType === "order_confirmed" &&
      storeAdminEmail &&
      storeAdminEmail.includes("@") &&
      storeAdminEmail.toLowerCase() !== customerEmail.toLowerCase()
    ) {
      await sendEmail(storeAdminEmail, `[New Order ${order.id}] ${formatINR(Number(order.total))} — ${order.customer?.fullName || "Customer"}`);
    }

    return json({ ok: true, sentTo: customerEmail });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Email dispatch failed." }, 500);
  }
});
