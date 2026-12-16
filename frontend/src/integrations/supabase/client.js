import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(
  SUPABASE_URL &&
  SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes("your-supabase") &&
  !SUPABASE_ANON_KEY.includes("your-supabase")
);

const realClient = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { storage: localStorage, persistSession: true, autoRefreshToken: true },
    })
  : null;

// Local Demo Auth & DB Shim (used only when Supabase is not configured)
const USERS_KEY = "arm_demo_users";
const SESSION_KEY = "arm_demo_session";

const getUsers = () => {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  } catch {
    return [];
  }
};
const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));
const getSession = () => {
  try {
    const r = localStorage.getItem(SESSION_KEY);
    return r ? JSON.parse(r) : null;
  } catch {
    return null;
  }
};
const saveSession = (s) => {
  if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else localStorage.removeItem(SESSION_KEY);
  try {
    window.dispatchEvent(new CustomEvent("arm_auth", { detail: s }));
  } catch {}
};

const makeSession = (user) => ({
  access_token: "demo_" + Math.random().toString(36).slice(2),
  user: {
    id: user.id,
    email: user.email,
    user_metadata: { full_name: user.full_name || user.email.split("@")[0] },
  },
});

const localAuth = {
  getSession: async () => ({ data: { session: getSession() }, error: null }),
  getUser: async () => ({ data: { user: getSession()?.user || null }, error: null }),

  signUp: async ({ email, password, options }) => {
    const users = getUsers();
    const e = email.trim().toLowerCase();
    if (users.find((u) => u.email === e)) {
      return { data: { user: null, session: null }, error: new Error("User already registered. Please sign in instead.") };
    }
    const user = { id: "u_" + Date.now(), email: e, password, full_name: options?.data?.full_name || "" };
    saveUsers([...users, user]);
    const session = makeSession(user);
    saveSession(session);
    return { data: { user: session.user, session }, error: null };
  },

  signInWithPassword: async ({ email, password }) => {
    const users = getUsers();
    const e = email.trim().toLowerCase();
    const user = users.find((u) => u.email === e);
    if (!user || user.password !== password) {
      return { data: { user: null, session: null }, error: new Error("Invalid login credentials") };
    }
    const session = makeSession(user);
    saveSession(session);
    return { data: { user: session.user, session }, error: null };
  },

  resetPasswordForEmail: async () => ({ data: {}, error: null }),

  signOut: async () => {
    saveSession(null);
    return { error: null };
  },

  onAuthStateChange: (callback) => {
    const s = getSession();
    setTimeout(() => callback(s ? "SIGNED_IN" : "SIGNED_OUT", s), 0);
    const handler = (e) => callback(e.detail ? "SIGNED_IN" : "SIGNED_OUT", e.detail);
    window.addEventListener("arm_auth", handler);
    return { data: { subscription: { unsubscribe: () => window.removeEventListener("arm_auth", handler) } } };
  },
};

const tblKey = (name) => "arm_tbl_" + name;
const getTbl = (name) => {
  try {
    return JSON.parse(localStorage.getItem(tblKey(name)) || "[]");
  } catch {
    return [];
  }
};
const saveTbl = (name, rows) => localStorage.setItem(tblKey(name), JSON.stringify(rows));

const localFrom = (name) => {
  const q = { _eq: {}, _orderCol: null, _asc: true, _limit: null };
  q.select = () => q;
  q.order = (col, opts = {}) => {
    q._orderCol = col;
    q._asc = opts.ascending !== false;
    return q;
  };
  q.limit = (n) => {
    q._limit = n;
    return q;
  };
  q.eq = (f, v) => {
    q._eq[f] = v;
    return q;
  };

  const applyFilter = () => {
    let rows = getTbl(name);
    Object.entries(q._eq).forEach(([f, v]) => {
      rows = rows.filter((r) => r[f] === v);
    });
    if (q._orderCol) {
      rows.sort((a, b) => {
        const av = a[q._orderCol] || "";
        const bv = b[q._orderCol] || "";
        return q._asc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });
    }
    if (q._limit) rows = rows.slice(0, q._limit);
    return rows;
  };

  q.then = (resolve) => {
    resolve({ data: applyFilter(), error: null });
  };

  q.single = () => {
    const rows = applyFilter();
    return Promise.resolve({ data: rows[0] || null, error: null });
  };

  q.insert = async (items) => {
    const arr = Array.isArray(items) ? items : [items];
    const rows = getTbl(name);
    const inserted = arr.map((it) => ({
      id: "r_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7),
      created_at: new Date().toISOString(),
      ...it,
    }));
    saveTbl(name, [...rows, ...inserted]);
    return { data: inserted, error: null };
  };

  q.delete = () => {
    const delQuery = {
      _eq: { ...q._eq },
      eq: (f, v) => {
        delQuery._eq[f] = v;
        return delQuery;
      },
      then: (resolve) => {
        let rows = getTbl(name);
        rows = rows.filter((r) => !Object.entries(delQuery._eq).every(([f, v]) => r[f] === v));
        saveTbl(name, rows);
        resolve({ data: null, error: null });
      },
    };
    return delQuery;
  };

  return q;
};

export const supabase = isSupabaseConfigured ? realClient : { auth: localAuth, from: localFrom };
