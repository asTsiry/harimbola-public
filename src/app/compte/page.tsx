/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { Pencil, Check, Upload } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { API_URL } from "@/lib/api";
import { getOrCreateAnonUser } from "@/lib/identity";

export default function ComptePage() {
  const [user, setUser] = useState<any>(null);
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState({ name: "", contact: "", adresse: "", email: "" });
  const [photo, setPhoto] = useState<string | null>(null);

  const uploadPhoto = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_URL}/upload/`, { method: "POST", body: fd });
    if (!res.ok) return;
    const data = await res.json();
    setPhoto(data.filename);
    if (user) {
      await fetch(`${API_URL}/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photo: data.filename }),
      });
      setUser({ ...user, photo: data.filename });
      try {
        const raw = localStorage.getItem("harimbola_anon_user");
        const u = raw ? JSON.parse(raw) : { id: user.id, name: user.name };
        localStorage.setItem("harimbola_anon_user", JSON.stringify({ ...u, photo: data.filename }));
      } catch {
        // ignore
      }
    }
  };

  useEffect(() => {
    const load = async () => {
      try {
        const anon = await getOrCreateAnonUser(API_URL);
        if (!anon?.id) return;
        const res = await fetch(`${API_URL}/users/${anon.id}`);
        if (res.ok) {
          const u = await res.json();
          setUser(u);
          setPhoto(u.photo || null);
          // merge with the contact info saved during checkout
          let saved: any = {};
          try {
            const rawC = localStorage.getItem("harimbola_contact");
            if (rawC) saved = JSON.parse(rawC);
          } catch {
            // ignore
          }
          const savedName = [saved.firstName, saved.lastName].filter(Boolean).join(" ");
          setForm({
            name: u.name && !/^Visiteur\d+$/.test(u.name) ? u.name : savedName || u.name || "",
            contact: u.contact || saved.phone || "",
            adresse: u.adresse || "",
            email: u.email || saved.email || "",
          });
        }
      } catch {
        // ignore
      }
    };
    load();
  }, []);

  const save = async () => {
    if (!user) return;
    await fetch(`${API_URL}/users/${user.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setUser({ ...user, ...form });
    try {
      localStorage.setItem("harimbola_anon_user", JSON.stringify({ id: user.id, name: form.name }));
      const parts = form.name.trim().split(" ");
      const firstName = parts.shift() || "";
      const lastName = parts.join(" ");
      localStorage.setItem(
        "harimbola_contact",
        JSON.stringify({ firstName, lastName, email: form.email, phone: form.contact })
      );
    } catch {
      // ignore
    }
    setEdit(false);
  };

  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-3xl mx-auto">
        <h1 className="font-display text-3xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] mb-2">
          Paramètres du compte
        </h1>
        <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] mb-8">
          Gérez vos informations personnelles.
        </p>

        <div className="relative glass rounded-2xl p-6">
          <button
            onClick={() => setEdit((v) => !v)}
            className="absolute top-4 right-4 p-2 rounded-lg hover:bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373]"
            title={edit ? "Enregistrer" : "Modifier"}
          >
            {edit ? <Check className="w-4 h-4" onClick={save} /> : <Pencil className="w-4 h-4" />}
          </button>

          {edit ? (
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Nom</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Contact</label>
                <input
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Adresse</label>
                <input
                  value={form.adresse}
                  onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm"
                />
              </div>
              <button
                onClick={save}
                className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm"
              >
                Enregistrer
              </button>
            </div>
          ) : (
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <label className="relative cursor-pointer group">
                  {photo || user?.photo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`http://localhost:8080/media/upload/${photo || user?.photo}`}
                      alt={user?.name}
                      className="w-12 h-12 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white font-bold">
                      {user?.name?.[0]?.toUpperCase() ?? "V"}
                    </div>
                  )}
                  <span className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                    <Upload className="w-4 h-4" />
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadPhoto(f);
                    }}
                  />
                </label>
                <div>
                  <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">{user?.name ?? "—"}</div>
                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Client</div>
                  {user?.account_code && (
                    <div className="text-xs font-mono text-[#c97b7b] dark:text-[#e8a0a0]">
                      {user.account_code}
                    </div>
                  )}
                </div>
              </div>
              <div>
                <span className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Email : </span>
                {user?.email || form.email || "—"}
              </div>
              <div>
                <span className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Contact : </span>
                {user?.contact || "—"}
              </div>
              <div>
                <span className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Adresse : </span>
                {user?.adresse || "—"}
              </div>
            </div>
          )}
        </div>
      </section>
      <Footer />
    </main>
  );
}