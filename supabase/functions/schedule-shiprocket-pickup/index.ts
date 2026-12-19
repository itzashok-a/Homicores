import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SHIPROCKET_BASE = "https://apiv2.shiprocket.in/v1/external";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function verifyAdminUser(req: Request, supabaseUrl: string, serviceKey: string): Promise<boolean> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return false;
  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: authHeader },
  });
  if (!res.ok) return false;
  const user = await res.json().catch(() => null);
  return user?.app_metadata?.role === "admin";
}

interface ShiprocketMeta {
  email?: string;
  pickupLocation?: string;
  autoScheduleOnPacked?: boolean;
  defaultWeightKg?: number;
  lengthCm?: number;
  breadthCm?: number;
  heightCm?: number;
  token?: string;
  tokenIssuedAt?: number;
}

function sanitizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits.padStart(10, "9");
}

function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { first: "Customer", last: "HOMICORES" };
  if (parts.length === 1) return { first: parts[0], last: "." };
  return { first: parts[0], last: parts.slice(1).join(" ") };
}

function formatShiprocketDate(): string {
  const now = new Date();
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const d = String(ist.getUTCDate()).padStart(2, "0");
  const hh = String(ist.getUTCHours()).padStart(2, "0");
  const mm = String(ist.getUTCMinutes()).padStart(2, "0");
  return `${y}-${m}-${d} ${hh}:${mm}`;
}

async function getShiprocketToken(
  email: string,
  password: string,
  cachedToken?: string,
  issuedAt?: number,
): Promise<{ ok: true; token: string; refreshed: boolean } | { ok: false; error: string }> {
  const eightDaysMs = 8 * 24 * 60 * 60 * 1000;
  if (cachedToken && issuedAt && Date.now() - issuedAt < eightDaysMs) {
    return { ok: true, token: cachedToken, refreshed: false };
  }
  const loginRes = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginData = await loginRes.json().catch(() => ({}));
  if (!loginRes.ok || !loginData?.token) {
    return {
      ok: false,
      error: loginData?.message || "Shiprocket authentication failed. Re-check API User credentials in Settings.",
    };
  }
  return { ok: true, token: String(loginData.token), refreshed: true };
}

async function srPost(path: string, token: string, body: unknown): Promise<{ ok: boolean; status: number; data: any }> {
  const res = await fetch(`${SHIPROCKET_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const isAdmin = await verifyAdminUser(req, supabaseUrl, serviceKey);
    if (!isAdmin) {
      return json({ error: "Admin authentication required." }, 401);
    }

    const sbHeaders = {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
    };

    const body = await req.json().catch(() => ({}));
    const orderId = String(body?.orderId || "").trim();
    const forceManual = Boolean(body?.forceManual);

    if (!orderId) {
      return json({ error: "orderId is required." }, 400);
    }

    const [secretRes, orderRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/gateway_secrets?id=eq.shiprocket&select=key_id,key_secret`, {
        headers: sbHeaders,
      }),
      fetch(
        `${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}&select=id,status,items,subtotal,discount,shipping,total,payment_method,customer,courier_name,tracking_number,tracking_url,shiprocket_order_id,shiprocket_shipment_id,label_url,pickup_status`,
        { headers: sbHeaders },
      ),
    ]);

    const secretRows = (await secretRes.json().catch(() => [])) as Array<{ key_id: string; key_secret: string }>;
    const secret = secretRows?.[0];
    let meta: ShiprocketMeta = {};
    try {
      meta = secret?.key_id ? (JSON.parse(secret.key_id) as ShiprocketMeta) : {};
    } catch {
      meta = {};
    }

    if (!secret?.key_secret || !meta.email) {
      if (!forceManual) {
        return json({ ok: true, skipped: true, reason: "Shiprocket is not configured yet." });
      }
      return json(
        { error: "Shiprocket is not connected yet. Go to Admin -> Settings to add your Shiprocket API User." },
        400,
      );
    }

    if (!forceManual && meta.autoScheduleOnPacked === false) {
      return json({ ok: true, skipped: true, reason: "Auto-pickup on Packed is disabled in Settings." });
    }

    const orders = (await orderRes.json().catch(() => [])) as Array<any>;
    const order = orders?.[0];
    if (!order) {
      return json({ error: "Order not found." }, 404);
    }

    if (order.tracking_number && order.pickup_status === "Scheduled") {
      return json({
        ok: true,
        alreadyScheduled: true,
        courierName: order.courier_name,
        trackingNumber: order.tracking_number,
        trackingUrl: order.tracking_url,
        labelUrl: order.label_url,
        pickupStatus: order.pickup_status,
        shiprocketOrderId: order.shiprocket_order_id,
        shiprocketShipmentId: order.shiprocket_shipment_id,
      });
    }

    const auth = await getShiprocketToken(meta.email, secret.key_secret, meta.token, meta.tokenIssuedAt);
    if (!auth.ok) {
      return json({ error: auth.error }, 400);
    }
    let token = auth.token;
    if (auth.refreshed) {
      await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?id=eq.shiprocket`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({
          key_id: JSON.stringify({ ...meta, token, tokenIssuedAt: Date.now() }),
        }),
      }).catch(() => null);
    }

    const patchOrder = async (patch: Record<string, unknown>) => {
      await fetch(`${supabaseUrl}/rest/v1/orders?id=eq.${encodeURIComponent(orderId)}`, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify(patch),
      });
    };

    let srOrderId = order.shiprocket_order_id ? Number(order.shiprocket_order_id) : 0;
    let srShipmentId = order.shiprocket_shipment_id ? Number(order.shiprocket_shipment_id) : 0;
    let courierName = order.courier_name ? String(order.courier_name) : "";
    let trackingNumber = order.tracking_number ? String(order.tracking_number) : "";
    let trackingUrl = order.tracking_url ? String(order.tracking_url) : "";
    let labelUrl = order.label_url ? String(order.label_url) : "";
    let pickupStatus = order.pickup_status ? String(order.pickup_status) : "";

    if (!srShipmentId) {
      const { first, last } = splitName(String(order.customer?.fullName || "Customer"));
      const items = Array.isArray(order.items) ? order.items : [];
      const orderItems = items.map((it: any, idx: number) => ({
        name: String(it.name || `Cookware Item ${idx + 1}`).slice(0, 120),
        sku: String(it.productId || `HC-${idx + 1}`).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 48) || `HC-${idx + 1}`,
        units: Math.max(1, Number(it.quantity) || 1),
        selling_price: Math.max(1, Number(it.price) || 1),
        discount: 0,
        tax: 0,
      }));
      const totalUnits = orderItems.reduce((acc: number, it: { units: number }) => acc + it.units, 0) || 1;
      const isCod = /cod|cash on delivery/i.test(String(order.payment_method || ""));
      const itemSubtotal = Math.max(1, Number(order.subtotal || order.total || 1));

      const adhocPayload = {
        order_id: String(order.id),
        order_date: formatShiprocketDate(),
        pickup_location: meta.pickupLocation || "Primary",
        billing_customer_name: first,
        billing_last_name: last,
        billing_address: String(order.customer?.address || "India").slice(0, 190),
        billing_city: String(order.customer?.city || "Mumbai"),
        billing_pincode: String(order.customer?.pincode || "401404").replace(/\D/g, "").slice(0, 6),
        billing_state: String(order.customer?.state || "Maharashtra"),
        billing_country: "India",
        billing_email: String(order.customer?.email || "orders@homicores.com"),
        billing_phone: sanitizePhone(String(order.customer?.phone || "")),
        shipping_is_billing: true,
        order_items: orderItems.length > 0 ? orderItems : [{ name: "Cookware Order", sku: "HC-ORDER", units: 1, selling_price: itemSubtotal }],
        payment_method: isCod ? "COD" : "Prepaid",
        shipping_charges: Number(order.shipping || 0),
        total_discount: Number(order.discount || 0),
        sub_total: Math.max(1, itemSubtotal - Number(order.discount || 0)),
        length: Number(meta.lengthCm || 30),
        breadth: Number(meta.breadthCm || 30),
        height: Number(meta.heightCm || 15),
        weight: Math.max(0.2, Number(meta.defaultWeightKg || 1.5) * Math.min(4, totalUnits)),
      };

      let createRes = await srPost("/orders/create/adhoc", token, adhocPayload);
      if (createRes.status === 401) {
        const reAuth = await getShiprocketToken(meta.email, secret.key_secret);
        if (reAuth.ok) {
          token = reAuth.token;
          createRes = await srPost("/orders/create/adhoc", token, adhocPayload);
        }
      }

      if (!createRes.ok || !createRes.data?.shipment_id) {
        const msg =
          createRes.data?.message ||
          JSON.stringify(createRes.data?.errors || createRes.data) ||
          "Shiprocket failed to create order.";
        await patchOrder({ pickup_status: "Order Creation Failed" });
        return json({ error: `Shiprocket Order Error: ${msg}` }, 502);
      }

      srOrderId = Number(createRes.data.order_id || 0);
      srShipmentId = Number(createRes.data.shipment_id);
      await patchOrder({
        shiprocket_order_id: srOrderId || null,
        shiprocket_shipment_id: srShipmentId,
        pickup_status: "Shipment Created",
      });
    }

    let newlyAssignedAwb = false;
    if (!trackingNumber && srShipmentId) {
      const awbRes = await srPost("/courier/assign/awb", token, { shipment_id: srShipmentId });
      const awbData = awbRes.data?.response?.data;
      if (awbRes.ok && awbRes.data?.awb_assign_status === 1 && awbData?.awb_code) {
        trackingNumber = String(awbData.awb_code);
        courierName = String(awbData.courier_name || "Shiprocket Courier");
        trackingUrl = `https://shiprocket.co/tracking/${trackingNumber}`;
        newlyAssignedAwb = true;
        await patchOrder({
          courier_name: courierName,
          tracking_number: trackingNumber,
          tracking_url: trackingUrl,
          pickup_status: "AWB Assigned",
        });
      } else {
        const awbErr =
          awbRes.data?.message ||
          awbRes.data?.response?.data?.awb_assign_error ||
          "Shiprocket could not assign AWB automatically (check Shiprocket wallet balance or pickup pincode).";
        await patchOrder({ pickup_status: "AWB Pending" });
        return json(
          {
            error: awbErr,
            shiprocketOrderId: srOrderId,
            shiprocketShipmentId: srShipmentId,
          },
          502,
        );
      }
    }

    if (srShipmentId && pickupStatus !== "Scheduled") {
      const pickRes = await srPost("/courier/generate/pickup", token, {
        shipment_id: [srShipmentId],
      });
      if (pickRes.ok && (pickRes.data?.pickup_status === 1 || pickRes.data?.response?.pickup_id)) {
        pickupStatus = "Scheduled";
        await patchOrder({ pickup_status: pickupStatus });
      } else {
        pickupStatus = "AWB Ready · Pickup Retry Needed";
        await patchOrder({ pickup_status: pickupStatus });
      }
    }

    if (srShipmentId && !labelUrl) {
      const lblRes = await srPost("/courier/generate/label", token, {
        shipment_id: [srShipmentId],
      });
      if (lblRes.ok && lblRes.data?.label_url) {
        labelUrl = String(lblRes.data.label_url);
        await patchOrder({ label_url: labelUrl });
      }
    }

    if (newlyAssignedAwb) {
      await fetch(`${supabaseUrl}/functions/v1/send-order-email`, {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: serviceKey },
        body: JSON.stringify({ orderId, eventType: "order_status_updated" }),
      }).catch(() => null);
    }

    return json({
      ok: true,
      courierName,
      trackingNumber,
      trackingUrl,
      labelUrl,
      pickupStatus: pickupStatus || "Scheduled",
      shiprocketOrderId: srOrderId,
      shiprocketShipmentId: srShipmentId,
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Shiprocket dispatch failed." }, 500);
  }
});
