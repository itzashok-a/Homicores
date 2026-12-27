async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length || a.length === 0) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Enforces the Owner Settings Lock PIN server-side if a Vault PIN has been configured.
 * Allows unrestricted changes only when no Vault PIN row exists in gateway_secrets.
 */
export async function verifySettingsVaultUnlock(
  supabaseUrl: string,
  sbHeaders: Record<string, string>,
  providedToken: unknown,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const pinRes = await fetch(
    `${supabaseUrl}/rest/v1/gateway_secrets?id=eq.settings_vault_pin&select=id`,
    { headers: sbHeaders },
  );
  if (!pinRes.ok) {
    return { ok: false, error: "Unable to verify Settings Vault status." };
  }
  const pinRows = (await pinRes.json()) as Array<{ id: string }>;
  if (!pinRows || pinRows.length === 0) {
    return { ok: true };
  }

  const rawToken = typeof providedToken === "string" ? providedToken.trim() : "";
  if (!rawToken) {
    return {
      ok: false,
      error: "Payments & Settings Lock is active. Unlock with your Owner PIN first.",
    };
  }

  const sessRes = await fetch(
    `${supabaseUrl}/rest/v1/gateway_secrets?id=eq.settings_vault_session&select=key_id,key_secret`,
    { headers: sbHeaders },
  );
  if (!sessRes.ok) {
    return { ok: false, error: "Unable to verify unlock session." };
  }
  const sessRows = (await sessRes.json()) as Array<{ key_id: string; key_secret: string }>;
  const sess = sessRows?.[0];
  if (!sess?.key_id || !sess?.key_secret) {
    return {
      ok: false,
      error: "Settings unlock session expired. Please re-enter your Owner PIN.",
    };
  }

  const expiresMs = new Date(sess.key_secret).getTime();
  if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) {
    return {
      ok: false,
      error: "Settings unlock session expired. Please re-enter your Owner PIN.",
    };
  }

  const providedHash = await sha256Hex(rawToken);
  if (!timingSafeHexEqual(providedHash, sess.key_id)) {
    return {
      ok: false,
      error: "Invalid Settings unlock session. Please unlock Payments & Settings again.",
    };
  }

  return { ok: true };
}
