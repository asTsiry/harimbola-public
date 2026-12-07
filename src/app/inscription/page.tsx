/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { API_URL } from "@/lib/api";
import PhoneInput from "@/components/PhoneInput";

export default function InscriptionPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", password: "", contact: "", adresse: "", email: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, roles: "customer" }),
      });
      if (!res.ok) throw new Error("Inscription impossible (nom déjà utilisé ?)");
      const data = await res.json();
      localStorage.setItem("harimbola_token", data.access_token);
      localStorage.setItem("harimbola_anon_user", JSON.stringify({
        id: data.user.id,
        name: data.user.name,
        photo: data.user.photo,
        account_code: data.user.account_code,
      }));
      router.push("/compte");
    } catch (err: any) {
      setError(err.message || "Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="pt-28 pb-20 px-4 max-w-md mx-auto">
        <h1 className="font-display text-3xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] mb-6">Créer un compte</h1>
        <form onSubmit={submit} className="glass rounded-2xl p-6 space-y-4">
          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Nom d&apos;utilisateur</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm capitalize" />
          </div>
          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Mot de passe</label>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Contact</label>
            <PhoneInput value={form.contact} onChange={(v) => setForm({ ...form, contact: v })} />
          </div>
          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Adresse</label>
            <input value={form.adresse} onChange={(e) => setForm({ ...form, adresse: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm" />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button type="submit" disabled={loading} className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm disabled:opacity-50">
            {loading ? "Inscription..." : "S&apos;inscrire"}
          </button>
          <p className="text-xs text-center text-[#6b5a4a] dark:text-[#a89880]">
            Déjà un compte ?{" "}
            <Link href="/connexion" className="text-[#c97b7b] hover:underline">
              Se connecter
            </Link>
          </p>
        </form>
      </section>
      <Footer />
    </main>
  );
}