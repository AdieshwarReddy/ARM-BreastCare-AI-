import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

// True only when the user has filled in real Supabase credentials
export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// ── Real Supabase client (used when credentials are present) ──────────────────
const realClient = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storage: localStorage, persistSession: true, autoRefreshToken: true },
    })
  : null;

// ── Tiny local-auth shim (used when Supabase is NOT configured) ───────────────
const USERS_KEY = "hc_users";
const SESSION_KEY = "hc_session";

const getUsers = () => { try { return JSON.parse(localStorage.getItem(USERS_KEY) || "[]"); } catch { return []; } };
const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));
const getSession = () => { try { const r = localStorage.getItem(SESSION_KEY); return r ? JSON.parse(r) : null; } catch { return null; } };
const saveSession = (s) => {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
  try { window.dispatchEvent(new CustomEvent("hc_auth", { detail: s })); } catch {}
};

const makeSession = (user) => ({
  access_token: "local_" + Math.random().toString(36).slice(2),
  user: { id: user.id, email: user.email, user_metadata: { full_name: user.full_name || user.email.split("@")[0] } },
});

const localAuth = {
  getSession: async () => ({ data: { session: getSession() }, error: null }),
  getUser:    async () => ({ data: { user: getSession()?.user || null }, error: null }),

  signUp: async ({ email, password, options }) => {
    const users = getUsers();
    const e = email.trim().toLowerCase();
    if (users.find((u) => u.email === e)) return { data: { user: null, session: null }, error: new Error("User already registered. Please log in instead.") };
    const user = { id: "u_" + Date.now(), email: e, password, full_name: options?.data?.full_name || "" };
    saveUsers([...users, user]);
    const session = makeSession(user);
    saveSession(session);
    return { data: { user: session.user, session }, error: null };
  },

  signInWithPassword: async ({ email, password }) => {
    const users = getUsers();
    const e = email.trim().toLowerCase();
    let user = users.find((u) => u.email === e);
    if (!user) {
      // Auto-register in demo mode
      user = { id: "u_" + Date.now(), email: e, password, full_name: e.split("@")[0] };
      saveUsers([...users, user]);
    } else if (user.password && user.password !== password) {
      return { data: { user: null, session: null }, error: new Error("Invalid login credentials") };
    }
    const session = makeSession(user);
    saveSession(session);
    return { data: { user: session.user, session }, error: null };
  },

  signOut: async () => { saveSession(null); return { error: null }; },

  onAuthStateChange: (callback) => {
    const s = getSession();
    setTimeout(() => callback(s ? "SIGNED_IN" : "SIGNED_OUT", s), 0);
    const handler = (e) => callback(e.detail ? "SIGNED_IN" : "SIGNED_OUT", e.detail);
    window.addEventListener("hc_auth", handler);
    return { data: { subscription: { unsubscribe: () => window.removeEventListener("hc_auth", handler) } } };
  },
};

// ── Minimal local DB shim ─────────────────────────────────────────────────────
const tblKey = (name) => "hc_tbl_" + name;
const getTbl  = (name) => { try { return JSON.parse(localStorage.getItem(tblKey(name)) || "[]"); } catch { return []; } };
const saveTbl = (name, rows) => localStorage.setItem(tblKey(name), JSON.stringify(rows));

const localFrom = (name) => {
  const q = { _eq: {} };

  q.select = ()    => q;
  q.order  = ()    => q;
  q.limit  = ()    => q;
  q.eq     = (f,v) => { q._eq[f] = v; return q; };

  q.then = (resolve) => {
    let rows = getTbl(name);
    Object.entries(q._eq).forEach(([f, v]) => { rows = rows.filter((r) => r[f] === v); });
    resolve({ data: rows, error: null });
  };

  q.single = () => {
    let rows = getTbl(name);
    Object.entries(q._eq).forEach(([f, v]) => { rows = rows.filter((r) => r[f] === v); });
    const s = getSession();
    if (name === "profiles" && rows.length === 0) {
      return Promise.resolve({ data: { id: s?.user?.id, full_name: s?.user?.user_metadata?.full_name || "Patient", email: s?.user?.email }, error: null });
    }
    return Promise.resolve({ data: rows[0] || null, error: null });
  };

  q.insert = async (items) => {
    const arr = Array.isArray(items) ? items : [items];
    const rows = getTbl(name);
    const inserted = arr.map((it) => ({ id: "r_" + Date.now() + Math.random(), created_at: new Date().toISOString(), ...it }));
    saveTbl(name, [...rows, ...inserted]);
    return { data: inserted, error: null };
  };

  q.delete = async () => {
    let rows = getTbl(name);
    rows = rows.filter((r) => !Object.entries(q._eq).every(([f, v]) => r[f] === v));
    saveTbl(name, rows);
    return { data: null, error: null };
  };

  return q;
};

// ── Export unified client ─────────────────────────────────────────────────────
export const supabase = isSupabaseConfigured
  ? realClient
  : { auth: localAuth, from: localFrom };
