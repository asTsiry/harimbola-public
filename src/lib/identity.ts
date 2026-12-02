const KEY = "harimbola_anon_user";

export type AnonUser = { id: number; name: string; photo?: string | null };

export async function getOrCreateAnonUser(apiUrl: string): Promise<AnonUser> {
  if (typeof window === "undefined") return { id: 0, name: "Visiteur" };
  let preferredName: string | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AnonUser;
      if (parsed?.name) preferredName = parsed.name;
      if (parsed?.id && parsed?.name) {
        // verify it still exists in the API and refresh photo/name
        const check = await fetch(`${apiUrl}/users/${parsed.id}`);
        if (check.ok) {
          const u = await check.json();
          const fresh: AnonUser = { id: u.id, name: u.name, photo: u.photo };
          localStorage.setItem(KEY, JSON.stringify(fresh));
          return fresh;
        }
      }
    }
  } catch {
    // ignore
  }
  // keep the user's previously chosen name if the stored account no longer exists
  const name = preferredName || `Visiteur${Math.floor(Math.random() * 9000) + 1000}`;
  const password = Math.random().toString(36).slice(2) + "A1";
  try {
    const res = await fetch(`${apiUrl}/users/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password, roles: "customer" }),
    });
    if (res.ok) {
      const data = await res.json();
      const u: AnonUser = { id: data.id, name: data.name, photo: data.photo };
      localStorage.setItem(KEY, JSON.stringify(u));
      return u;
    }
    // name already taken: find the existing user
    const list = await fetch(`${apiUrl}/users/`);
    if (list.ok) {
      const users = await list.json();
      const found = (users || []).find((x: { name: string }) => x.name === name);
      if (found) {
        const u: AnonUser = { id: found.id, name: found.name, photo: found.photo };
        localStorage.setItem(KEY, JSON.stringify(u));
        return u;
      }
    }
  } catch {
    // ignore
  }
  const fallback: AnonUser = { id: 0, name };
  localStorage.setItem(KEY, JSON.stringify(fallback));
  return fallback;
}