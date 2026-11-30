
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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