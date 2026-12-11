
const ENV_API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function runtimeUrl(raw: string): string {
  if (typeof window === "undefined") return raw;
  try {
    const url = new URL(raw);
    const host = window.location.hostname;
    if ((url.hostname === "localhost" || url.hostname === "127.0.0.1") && host && host !== "localhost") {
      url.hostname = host;
    }
    return url.toString().replace(/\/$/, "");
  } catch {
    return raw;
  }
}

export const API_URL = runtimeUrl(ENV_API_URL);

export async function fetchCatalogues() {
  const res = await fetch(`${API_URL}/catalogues/`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch catalogues");
  return res.json();
}

export async function fetchCategories() {
  const res = await fetch(`${API_URL}/categories/`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch categories");
  return res.json();
}

export async function fetchPortions() {
  const res = await fetch(`${API_URL}/portions/`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch portions");
  return res.json();
}