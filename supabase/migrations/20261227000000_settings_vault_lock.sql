-- ============================================================================
-- HOMICORES Settings & Payments Vault Lock
-- Run once in Supabase Dashboard -> SQL Editor (Project: hwlqhluwqcrungnedhug)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1. Check whether Owner Settings Lock PIN is configured
CREATE OR REPLACE FUNCTION public.get_settings_lock_status()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_updated timestamptz;
BEGIN
  IF COALESCE((SELECT auth.jwt()) -> 'app_metadata' ->> 'role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  SELECT updated_at INTO v_updated
  FROM public.gateway_secrets
  WHERE id = 'settings_vault_pin';

  RETURN jsonb_build_object(
    'hasPin', v_updated IS NOT NULL,
    'updatedAt', v_updated
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_settings_lock_status() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_settings_lock_status() TO authenticated;

-- 2. Create, change, or recover the Owner Settings Lock PIN
CREATE OR REPLACE FUNCTION public.set_settings_lock_pin(
  p_new_pin text,
  p_current_pin text DEFAULT NULL,
  p_recovery_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_clean_new text := trim(COALESCE(p_new_pin, ''));
  v_existing record;
  v_meta jsonb;
  v_fails integer := 0;
  v_locked_until timestamptz;
  v_pin_ok boolean := false;
  v_rec_ok boolean := false;
  v_norm_rec text;
  v_recovery_code text;
  v_rec_hash text;
  v_raw_token text;
  v_token_hash text;
BEGIN
  IF COALESCE((SELECT auth.jwt()) -> 'app_metadata' ->> 'role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  IF length(v_clean_new) < 4 OR length(v_clean_new) > 32 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Settings PIN must be between 4 and 32 characters.');
  END IF;

  SELECT key_id, key_secret INTO v_existing
  FROM public.gateway_secrets
  WHERE id = 'settings_vault_pin'
  FOR UPDATE;

  IF FOUND THEN
    v_meta := COALESCE(v_existing.key_id::jsonb, '{}'::jsonb);
    v_fails := COALESCE((v_meta ->> 'failedAttempts')::integer, 0);
    IF NULLIF(v_meta ->> 'lockedUntil', '') IS NOT NULL THEN
      v_locked_until := (v_meta ->> 'lockedUntil')::timestamptz;
      IF v_locked_until > now() THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', format('Too many wrong attempts. Try again in %s seconds.', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_locked_until - now())))::integer))
        );
      END IF;
    END IF;

    IF length(trim(COALESCE(p_current_pin, ''))) > 0 THEN
      v_pin_ok := (crypt(trim(p_current_pin), v_existing.key_secret) = v_existing.key_secret);
    END IF;

    IF length(trim(COALESCE(p_recovery_code, ''))) > 0 THEN
      v_norm_rec := upper(trim(p_recovery_code));
      v_rec_ok := (
        encode(digest(convert_to(v_norm_rec, 'utf8'), 'sha256'), 'hex') = COALESCE(v_meta ->> 'recoveryHash', '')
      );
    END IF;

    IF NOT v_pin_ok AND NOT v_rec_ok THEN
      v_fails := v_fails + 1;
      IF v_fails >= 5 THEN
        v_meta := jsonb_set(v_meta, '{failedAttempts}', '0'::jsonb);
        v_meta := jsonb_set(v_meta, '{lockedUntil}', to_jsonb((now() + interval '60 seconds')::text));
        UPDATE public.gateway_secrets SET key_id = v_meta::text, updated_at = now() WHERE id = 'settings_vault_pin';
        RETURN jsonb_build_object('ok', false, 'error', 'Too many wrong attempts. Locked for 60 seconds.');
      ELSE
        v_meta := jsonb_set(v_meta, '{failedAttempts}', to_jsonb(v_fails));
        v_meta := jsonb_set(v_meta, '{lockedUntil}', 'null'::jsonb);
        UPDATE public.gateway_secrets SET key_id = v_meta::text, updated_at = now() WHERE id = 'settings_vault_pin';
        RETURN jsonb_build_object(
          'ok', false,
          'error', format('Incorrect current PIN or recovery code (%s attempts left).', 5 - v_fails)
        );
      END IF;
    END IF;
  END IF;

  v_recovery_code := 'HC-REC-' || upper(substring(encode(gen_random_bytes(4), 'hex') from 1 for 4)) || '-' || upper(substring(encode(gen_random_bytes(4), 'hex') from 1 for 4));
  v_rec_hash := encode(digest(convert_to(v_recovery_code, 'utf8'), 'sha256'), 'hex');

  INSERT INTO public.gateway_secrets (id, key_id, key_secret, updated_at)
  VALUES (
    'settings_vault_pin',
    jsonb_build_object('recoveryHash', v_rec_hash, 'failedAttempts', 0, 'lockedUntil', NULL)::text,
    crypt(v_clean_new, gen_salt('bf', 10)),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    key_id = EXCLUDED.key_id,
    key_secret = EXCLUDED.key_secret,
    updated_at = EXCLUDED.updated_at;

  v_raw_token := encode(gen_random_bytes(24), 'hex');
  v_token_hash := encode(digest(convert_to(v_raw_token, 'utf8'), 'sha256'), 'hex');

  INSERT INTO public.gateway_secrets (id, key_id, key_secret, updated_at)
  VALUES ('settings_vault_session', v_token_hash, to_char((now() + interval '15 minutes') AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), now())
  ON CONFLICT (id) DO UPDATE SET
    key_id = EXCLUDED.key_id,
    key_secret = EXCLUDED.key_secret,
    updated_at = EXCLUDED.updated_at;

  RETURN jsonb_build_object(
    'ok', true,
    'token', v_raw_token,
    'recoveryCode', v_recovery_code,
    'expiresInSeconds', 900
  );
END;
$$;

REVOKE ALL ON FUNCTION public.set_settings_lock_pin(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_settings_lock_pin(text, text, text) TO authenticated;

-- 3. Verify PIN to unlock Payments & Settings
CREATE OR REPLACE FUNCTION public.verify_settings_lock_pin(p_pin text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_existing record;
  v_meta jsonb;
  v_fails integer := 0;
  v_locked_until timestamptz;
  v_raw_token text;
  v_token_hash text;
BEGIN
  IF COALESCE((SELECT auth.jwt()) -> 'app_metadata' ->> 'role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  SELECT key_id, key_secret INTO v_existing
  FROM public.gateway_secrets
  WHERE id = 'settings_vault_pin'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', true, 'hasPin', false, 'token', NULL);
  END IF;

  v_meta := COALESCE(v_existing.key_id::jsonb, '{}'::jsonb);
  v_fails := COALESCE((v_meta ->> 'failedAttempts')::integer, 0);

  IF NULLIF(v_meta ->> 'lockedUntil', '') IS NOT NULL THEN
    v_locked_until := (v_meta ->> 'lockedUntil')::timestamptz;
    IF v_locked_until > now() THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', format('Too many wrong PIN attempts. Try again in %s seconds.', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_locked_until - now())))::integer))
      );
    END IF;
  END IF;

  IF crypt(trim(COALESCE(p_pin, '')), v_existing.key_secret) = v_existing.key_secret THEN
    v_meta := jsonb_set(jsonb_set(v_meta, '{failedAttempts}', '0'::jsonb), '{lockedUntil}', 'null'::jsonb);
    UPDATE public.gateway_secrets SET key_id = v_meta::text WHERE id = 'settings_vault_pin';

    v_raw_token := encode(gen_random_bytes(24), 'hex');
    v_token_hash := encode(digest(convert_to(v_raw_token, 'utf8'), 'sha256'), 'hex');

    INSERT INTO public.gateway_secrets (id, key_id, key_secret, updated_at)
    VALUES ('settings_vault_session', v_token_hash, to_char((now() + interval '15 minutes') AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), now())
    ON CONFLICT (id) DO UPDATE SET
      key_id = EXCLUDED.key_id,
      key_secret = EXCLUDED.key_secret,
      updated_at = EXCLUDED.updated_at;

    RETURN jsonb_build_object('ok', true, 'hasPin', true, 'token', v_raw_token, 'expiresInSeconds', 900);
  END IF;

  v_fails := v_fails + 1;
  IF v_fails >= 5 THEN
    v_meta := jsonb_set(v_meta, '{failedAttempts}', '0'::jsonb);
    v_meta := jsonb_set(v_meta, '{lockedUntil}', to_jsonb((now() + interval '60 seconds')::text));
    UPDATE public.gateway_secrets SET key_id = v_meta::text, updated_at = now() WHERE id = 'settings_vault_pin';
    RETURN jsonb_build_object('ok', false, 'error', 'Too many wrong PIN attempts. Locked for 60 seconds.');
  END IF;

  v_meta := jsonb_set(v_meta, '{failedAttempts}', to_jsonb(v_fails));
  v_meta := jsonb_set(v_meta, '{lockedUntil}', 'null'::jsonb);
  UPDATE public.gateway_secrets SET key_id = v_meta::text, updated_at = now() WHERE id = 'settings_vault_pin';
  RETURN jsonb_build_object('ok', false, 'error', format('Wrong Settings PIN (%s attempts left).', 5 - v_fails));
END;
$$;

REVOKE ALL ON FUNCTION public.verify_settings_lock_pin(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.verify_settings_lock_pin(text) TO authenticated;

-- 4. Remove Settings Lock completely (requires PIN or recovery code)
CREATE OR REPLACE FUNCTION public.remove_settings_lock_pin(
  p_current_pin text DEFAULT NULL,
  p_recovery_code text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_existing record;
  v_meta jsonb;
  v_fails integer := 0;
  v_locked_until timestamptz;
  v_pin_ok boolean := false;
  v_rec_ok boolean := false;
BEGIN
  IF COALESCE((SELECT auth.jwt()) -> 'app_metadata' ->> 'role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  SELECT key_id, key_secret INTO v_existing
  FROM public.gateway_secrets
  WHERE id = 'settings_vault_pin'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', true);
  END IF;

  v_meta := COALESCE(v_existing.key_id::jsonb, '{}'::jsonb);
  v_fails := COALESCE((v_meta ->> 'failedAttempts')::integer, 0);

  IF NULLIF(v_meta ->> 'lockedUntil', '') IS NOT NULL THEN
    v_locked_until := (v_meta ->> 'lockedUntil')::timestamptz;
    IF v_locked_until > now() THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', format('Too many wrong attempts. Try again in %s seconds.', GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_locked_until - now())))::integer))
      );
    END IF;
  END IF;

  IF length(trim(COALESCE(p_current_pin, ''))) > 0 THEN
    v_pin_ok := (crypt(trim(p_current_pin), v_existing.key_secret) = v_existing.key_secret);
  END IF;

  IF length(trim(COALESCE(p_recovery_code, ''))) > 0 THEN
    v_rec_ok := (
      encode(digest(convert_to(upper(trim(p_recovery_code)), 'utf8'), 'sha256'), 'hex') = COALESCE(v_meta ->> 'recoveryHash', '')
    );
  END IF;

  IF NOT v_pin_ok AND NOT v_rec_ok THEN
    v_fails := v_fails + 1;
    IF v_fails >= 5 THEN
      v_meta := jsonb_set(v_meta, '{failedAttempts}', '0'::jsonb);
      v_meta := jsonb_set(v_meta, '{lockedUntil}', to_jsonb((now() + interval '60 seconds')::text));
      UPDATE public.gateway_secrets SET key_id = v_meta::text, updated_at = now() WHERE id = 'settings_vault_pin';
      RETURN jsonb_build_object('ok', false, 'error', 'Too many wrong attempts. Locked for 60 seconds.');
    END IF;
    v_meta := jsonb_set(v_meta, '{failedAttempts}', to_jsonb(v_fails));
    UPDATE public.gateway_secrets SET key_id = v_meta::text, updated_at = now() WHERE id = 'settings_vault_pin';
    RETURN jsonb_build_object('ok', false, 'error', format('Incorrect PIN or recovery code (%s attempts left).', 5 - v_fails));
  END IF;

  DELETE FROM public.gateway_secrets WHERE id IN ('settings_vault_pin', 'settings_vault_session');
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.remove_settings_lock_pin(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.remove_settings_lock_pin(text, text) TO authenticated;

-- 5. Explicitly invalidate active unlock token on Lock Now / Admin Logout
CREATE OR REPLACE FUNCTION public.lock_settings_vault()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE((SELECT auth.jwt()) -> 'app_metadata' ->> 'role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Administrator access required' USING ERRCODE = '42501';
  END IF;

  DELETE FROM public.gateway_secrets WHERE id = 'settings_vault_session';
  RETURN jsonb_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.lock_settings_vault() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.lock_settings_vault() TO authenticated;
