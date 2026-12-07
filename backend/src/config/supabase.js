import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import { env } from './env.js';

let adminClient = null;
let authClient = null;

const clientOptions = {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: ws },
};

/**
 * Returns the privileged Supabase client (service role).
 * Used strictly on the backend for admin/database operations.
 */
export function getSupabaseAdmin() {
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    return null;
  }
  if (!adminClient) {
    adminClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, clientOptions);
  }
  return adminClient;
}

/**
 * Returns an anon-key Supabase client for verifying user JWTs safely.
 */
export function getSupabaseAuthClient() {
  if (!env.supabaseUrl || !(env.supabaseAnonKey || env.supabaseServiceRoleKey)) {
    return null;
  }
  if (!authClient) {
    authClient = createClient(
      env.supabaseUrl,
      env.supabaseAnonKey || env.supabaseServiceRoleKey,
      clientOptions
    );
  }
  return authClient;
}
