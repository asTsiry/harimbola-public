import { setCookie, getCookie } from "./cookies";

const KEY = "harimbola_anon_user";

export type AnonUser = { id: number; name: string; photo?: string | null; account_code?: string | null };

function persist(u: AnonUser) {
  try {
    localStorage.setItem(KEY, JSON.stringify(u));
  } catch {
    // ignore
  }
  try {
    setCookie("harimbola_account", JSON.stringify(u));
  } catch {
    // ignore
  }
}

export async function getOrCreateAnonUser(apiUrl: string): Promise<AnonUser> {
  if (typeof window === "undefined") return { id: 0, name: "Visiteur" };

  let stored: AnonUser | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) stored = JSON.parse(raw);
  } catch {
    // ignore
  }
  if (!stored) {
    try {
      const c = getCookie("harimbola_account");
      if (c) stored = JSON.parse(c);
    } catch {
      // ignore
    }
  }

  if (stored?.id) {
    try {
      const check = await fetch(`${apiUrl}/users/${stored.id}`);
      if (check.ok) {
        const u = await check.json();
        const fresh: AnonUser = { id: u.id, name: u.name, photo: u.photo, account_code: u.account_code };
        persist(fresh);
        return fresh;
      }
    } catch {
      // ignore
    }
  }

  const preferredName = stored?.name;
  const name = preferredName || `Visiteur${Math.floor(Math.random() * 9000) + 1000}`;
  const password = "Qwerty12345";
  try {
    const res = await fetch(`${apiUrl}/users/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password, roles: "visitor" }),
    });
    if (res.ok) {
      const data = await res.json();
      const u: AnonUser = { id: data.id, name: data.name, photo: data.photo, account_code: data.account_code };
      persist(u);
      return u;
    }
    const list = await fetch(`${apiUrl}/users/`);
    if (list.ok) {
      const users = await list.json();
      const found = (users || []).find((x: { name: string }) => x.name === name);
      if (found) {
        const u: AnonUser = { id: found.id, name: found.name, photo: found.photo, account_code: found.account_code };
        persist(u);
        return u;
      }
    }
  } catch {
    // ignore
  }
  const fallback: AnonUser = { id: 0, name };
  persist(fallback);
  return fallback;
}