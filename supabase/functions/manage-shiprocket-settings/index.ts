import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { verifySettingsVaultUnlock } from "../_shared/settingsVault.ts";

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
  availablePickups?: string[];
  token?: string;
  tokenIssuedAt?: number;
}

function parseMeta(raw: string | undefined): ShiprocketMeta {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as ShiprocketMeta;
  } catch {
    return {};
  }
}

async function loginAndFetchPickups(email: string, password: string): Promise<{
  ok: true;
  token: string;
  pickups: string[];
} | { ok: false; error: string }> {
  const loginRes = await fetch(`${SHIPROCKET_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const loginData = await loginRes.json().catch(() => ({}));
  if (!loginRes.ok || !loginData?.token) {
    return {
      ok: false,
      error:
        loginData?.message ||
        "Shiprocket rejected this API User email or password. Use Shiprocket Panel -> Settings -> API -> Create API User credentials.",
    };
  }

  const token = String(loginData.token);
  const pickups: string[] = [];
  try {
    const pRes = await fetch(`${SHIPROCKET_BASE}/settings/company/pickup`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
    const pData = await pRes.json().catch(() => ({}));
    const list = Array.isArray(pData?.data?.shipping_address)
      ? pData.data.shipping_address
      : Array.isArray(pData?.shipping_address)
        ? pData.shipping_address
        : [];
    for (const item of list) {
      if (item?.pickup_location) {
        pickups.push(String(item.pickup_location));
      }
    }
  } catch {
    // Pickup listing is optional; login already succeeded.
  }

  return { ok: true, token, pickups };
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
    const action = String(body?.action || "status");

    if (action === "clear" || action === "save") {
      const vaultCheck = await verifySettingsVaultUnlock(supabaseUrl, sbHeaders, body?.settingsVaultToken);
      if (!vaultCheck.ok) {
        return json({ error: vaultCheck.error, code: "VAULT_LOCKED" }, 403);
      }
    }

    const dbRes = await fetch(
      `${supabaseUrl}/rest/v1/gateway_secrets?id=eq.shiprocket&select=key_id,key_secret,updated_at`,
      { headers: sbHeaders },
    );
    const rows = (await dbRes.json().catch(() => [])) as Array<{
      key_id: string;
      key_secret: string;
      updated_at: string;
    }>;
    const existing = rows?.[0];
    const existingMeta = parseMeta(existing?.key_id);

    if (action === "status") {
      if (existing?.key_secret && existingMeta.email) {
        return json({
          configured: true,
          email: existingMeta.email,
          pickupLocation: existingMeta.pickupLocation || "Primary",
          autoScheduleOnPacked: existingMeta.autoScheduleOnPacked !== false,
          defaultWeightKg: Number(existingMeta.defaultWeightKg || 1.5),
          lengthCm: Number(existingMeta.lengthCm || 30),
          breadthCm: Number(existingMeta.breadthCm || 30),
          heightCm: Number(existingMeta.heightCm || 15),
          availablePickups: Array.isArray(existingMeta.availablePickups)
            ? existingMeta.availablePickups
            : [],
          updatedAt: existing.updated_at,
        });
      }
      return json({
        configured: false,
        email: "",
        pickupLocation: "Primary",
        autoScheduleOnPacked: true,
        defaultWeightKg: 1.5,
        lengthCm: 30,
        breadthCm: 30,
        heightCm: 15,
        availablePickups: [],
        updatedAt: null,
      });
    }

    if (action === "clear") {
      await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?id=eq.shiprocket`, {
        method: "DELETE",
        headers: sbHeaders,
      });
      return json({ ok: true, configured: false });
    }

    if (action === "save") {
      const email = String(body?.email || existingMeta.email || "").trim();
      const rawPassword = String(body?.password || "").trim();
      const password = rawPassword || existing?.key_secret || "";
      const pickupInput = String(body?.pickupLocation || existingMeta.pickupLocation || "").trim();
      const autoScheduleOnPacked =
        typeof body?.autoScheduleOnPacked === "boolean"
          ? body.autoScheduleOnPacked
          : existingMeta.autoScheduleOnPacked !== false;
      const defaultWeightKg = Math.max(0.1, Number(body?.defaultWeightKg || existingMeta.defaultWeightKg || 1.5));
      const lengthCm = Math.max(1, Number(body?.lengthCm || existingMeta.lengthCm || 30));
      const breadthCm = Math.max(1, Number(body?.breadthCm || existingMeta.breadthCm || 30));
      const heightCm = Math.max(1, Number(body?.heightCm || existingMeta.heightCm || 15));

      if (!email || !email.includes("@")) {
        return json({ error: "Please enter a valid Shiprocket API User email." }, 400);
      }
      if (!password) {
        return json({ error: "Please enter your Shiprocket API User password." }, 400);
      }

      const verifyRes = await loginAndFetchPickups(email, password);
      if (!verifyRes.ok) {
        return json({ error: verifyRes.error }, 400);
      }

      const pickups = verifyRes.pickups.length > 0 ? verifyRes.pickups : existingMeta.availablePickups || [];
      const resolvedPickup = pickupInput || pickups[0] || "Primary";

      const metaToStore: ShiprocketMeta = {
        email,
        pickupLocation: resolvedPickup,
        autoScheduleOnPacked,
        defaultWeightKg,
        lengthCm,
        breadthCm,
        heightCm,
        availablePickups: pickups,
        token: verifyRes.token,
        tokenIssuedAt: Date.now(),
      };

      const upsertRes = await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?on_conflict=id`, {
        method: "POST",
        headers: {
          ...sbHeaders,
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          id: "shiprocket",
          key_id: JSON.stringify(metaToStore),
          key_secret: password,
          updated_at: new Date().toISOString(),
        }),
      });

      if (!upsertRes.ok) {
        return json({ error: "Failed to save Shiprocket settings in database." }, 500);
      }

      return json({
        ok: true,
        configured: true,
        email,
        pickupLocation: resolvedPickup,
        autoScheduleOnPacked,
        defaultWeightKg,
        lengthCm,
        breadthCm,
        heightCm,
        availablePickups: pickups,
        updatedAt: new Date().toISOString(),
      });
    }

    return json({ error: "Unsupported action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected server error." }, 500);
  }
});
