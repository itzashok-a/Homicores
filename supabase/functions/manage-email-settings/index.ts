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

function maskKey(val: string): string {
  if (val.length <= 10) return `${val.slice(0, 4)}****`;
  return `${val.slice(0, 6)}****${val.slice(-4)}`;
}

async function verifyAdminUser(req: Request, supabaseUrl: string, serviceKey: string): Promise<boolean> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) return false;
  const res = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: serviceKey, Authorization: authHeader },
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
      const dbRes = await fetch(
        `${supabaseUrl}/rest/v1/gateway_secrets?id=eq.resend_email&select=key_id,key_secret,updated_at`,
        { headers: sbHeaders },
      );
      const rows = (await dbRes.json()) as Array<{
        key_id: string;
        key_secret: string;
        updated_at: string;
      }>;
      const row = rows?.[0];
      if (row?.key_id && row?.key_secret) {
        let meta: { fromEmail?: string; adminEmail?: string } = {};
        try {
          meta = JSON.parse(row.key_id);
        } catch {
          meta = { fromEmail: row.key_id };
        }
        return json({
          configured: true,
          fromEmail: meta.fromEmail || "",
          adminEmail: meta.adminEmail || "",
          maskedApiKey: maskKey(row.key_secret),
          updatedAt: row.updated_at,
        });
      }
      return json({
        configured: false,
        fromEmail: "",
        adminEmail: "",
        maskedApiKey: null,
        updatedAt: null,
      });
    }

    if (action === "clear") {
      await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?id=eq.resend_email`, {
        method: "DELETE",
        headers: sbHeaders,
      });
      return json({ ok: true, configured: false });
    }

    if (action === "save") {
      const apiKey = String(body?.apiKey || "").trim();
      const fromEmail = String(body?.fromEmail || "").trim();
      const adminEmail = String(body?.adminEmail || "").trim();

      if (!apiKey.startsWith("re_") || apiKey.length < 16) {
        return json({ error: "Invalid Resend API Key. It should start with re_..." }, 400);
      }
      if (!fromEmail || !fromEmail.includes("@")) {
        return json({ error: "Please enter a valid Sender Email address." }, 400);
      }

      const verifyRes = await fetch("https://api.resend.com/domains", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      if (!verifyRes.ok) {
        return json(
          { error: "Resend rejected this API Key. Please check your key in resend.com." },
          400,
        );
      }

      const metaJson = JSON.stringify({ fromEmail, adminEmail });
      const upsertRes = await fetch(`${supabaseUrl}/rest/v1/gateway_secrets?on_conflict=id`, {
        method: "POST",
        headers: {
          ...sbHeaders,
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          id: "resend_email",
          key_id: metaJson,
          key_secret: apiKey,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!upsertRes.ok) {
        return json({ error: "Failed to store Resend configuration." }, 500);
      }

      return json({
        ok: true,
        configured: true,
        fromEmail,
        adminEmail,
        maskedApiKey: maskKey(apiKey),
        updatedAt: new Date().toISOString(),
      });
    }

    return json({ error: "Unsupported action." }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : "Unexpected server error." }, 500);
  }
});
