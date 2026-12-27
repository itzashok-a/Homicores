import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { verifySettingsVaultUnlock } from "../_shared/settingsVault.ts";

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

function maskKeyId(keyId: string): string {
  if (keyId.length <= 12) return `${keyId.slice(0, 8)}****`;
  return `${keyId.slice(0, 12)}****${keyId.slice(-4)}`;
}

async function verifyAdminUser(req: Request, supabaseUrl: string, serviceKey: string): Promise<boolean> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return false;
  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: {
      apikey: serviceKey,
      Authorization: authHeader,
    },
  });
  if (!res.ok) return false;
  const user = await res.json();
  return user?.app_metadata?.role === "admin";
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

    if (action === "status") {
      const envKeyId = Deno.env.get("RAZORPAY_KEY_ID")?.trim();
      const envKeySecret = Deno.env.get("RAZORPAY_KEY_SECRET")?.trim();
      if (envKeyId && envKeySecret) {
        return json({
          configured: true,
          source: "env",
          mode: envKeyId.startsWith("rzp_live_") ? "live" : "test",
          maskedKeyId: maskKeyId(envKeyId),
          updatedAt: null,
        });
      }

      const dbRes = await fetch(
        `${supabaseUrl}/rest/v1/gateway_secrets?id=eq.razorpay&select=key_id,updated_at`,
        { headers: sbHeaders },
      );
      const rows = (await dbRes.json()) as Array<{ key_id: string; updated_at: string }>;
      const row = rows?.[0];
      if (row?.key_id) {
        return json({
          configured: true,
          source: "admin_panel",
          mode: row.key_id.startsWith("rzp_live_") ? "live" : "test",
          maskedKeyId: maskKeyId(row.key_id),
          updatedAt: row.updated_at,
        });
      }

      return json({
        configured: false,
        source: null,
        mode: null,
        maskedKeyId: null,
        updatedAt: null,
      });
    }

    if (action === "clear") {
      await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?id=eq.razorpay`, {
        method: "DELETE",
        headers: sbHeaders,
      });
      return json({ ok: true, configured: false });
    }

    if (action === "save") {
      const keyId = String(body?.keyId || "").trim();
      const keySecret = String(body?.keySecret || "").trim();

      if (!/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId)) {
        return json(
          { error: "Invalid Razorpay Key ID format. It must start with rzp_test_ or rzp_live_." },
          400,
        );
      }
      if (keySecret.length < 8) {
        return json({ error: "Please enter a valid Razorpay Key Secret." }, 400);
      }

      const basicAuth = btoa(`${keyId}:${keySecret}`);
      const rzpVerifyRes = await fetch("https://api.razorpay.com/v1/orders?count=1", {
        headers: { Authorization: `Basic ${basicAuth}` },
      });
      if (!rzpVerifyRes.ok) {
        const errPayload = await rzpVerifyRes.json().catch(() => ({}));
        return json(
          {
            error:
              errPayload?.error?.description ||
              "Razorpay rejected these keys (401). Please double-check your Key ID and Key Secret.",
          },
          400,
        );
      }

      const upsertRes = await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?on_conflict=id`, {
        method: "POST",
        headers: {
          ...sbHeaders,
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          id: "razorpay",
          key_id: keyId,
          key_secret: keySecret,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!upsertRes.ok) {
        return json({ error: "Failed to store keys securely in Supabase." }, 500);
      }

      return json({
        ok: true,
        configured: true,
        source: "admin_panel",
        mode: keyId.startsWith("rzp_live_") ? "live" : "test",
        maskedKeyId: maskKeyId(keyId),
        updatedAt: new Date().toISOString(),
      });
    }

    return json({ error: "Unsupported action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected error." }, 500);
  }
});
