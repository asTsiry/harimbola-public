const KEY = "harimbola_anon_user";

export type AnonUser = { id: number; name: string };

export async function getOrCreateAnonUser(apiUrl: string): Promise<AnonUser> {
  if (typeof window === "undefined") return { id: 0, name: "Visiteur" };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AnonUser;
      if (parsed?.id && parsed?.name) {
        // verify it still exists in the API
        const check = await fetch(`${apiUrl}/users/${parsed.id}`);
        if (check.ok) return parsed;
      }
    }
  } catch {
    // ignore
  }
  const name = `Visiteur${Math.floor(Math.random() * 9000) + 1000}`;
  const password = Math.random().toString(36).slice(2) + "A1";
  try {
    const res = await fetch(`${apiUrl}/users/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password, roles: "customer" }),
    });
    if (res.ok) {
      const data = await res.json();
      const u: AnonUser = { id: data.id, name: data.name };
      localStorage.setItem(KEY, JSON.stringify(u));
      return u;
    }
  } catch {
    // ignore
  }
  const fallback: AnonUser = { id: 0, name };
  localStorage.setItem(KEY, JSON.stringify(fallback));
  return fallback;
}