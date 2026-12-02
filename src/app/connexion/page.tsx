/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Phone, Mail, BadgeCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PhoneInput from "@/components/PhoneInput";
import { MG_PHONE_REGEX } from "@/components/PhoneInput";
import { API_URL } from "@/lib/api";

type Mode = "phone" | "email" | "code";

const MODES: { key: Mode; label: string; icon: typeof Phone }[] = [
  { key: "phone", label: "Téléphone", icon: Phone },
  { key: "email", label: "Email", icon: Mail },
  { key: "code", label: "Code compte", icon: BadgeCheck },
];

export default function ConnexionPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("phone");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const identifier =
    mode === "phone" ? phone : mode === "email" ? email.trim() : code.trim().toUpperCase();

  const valid =
    mode === "phone"
      ? MG_PHONE_REGEX.test(phone.replace(/^\+?261/, "").replace(/^0/, ""))
      : mode === "email"
        ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        : code.trim().length > 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: identifier, password }),
      });
      if (!res.ok) throw new Error("Identifiants invalides");
      const data = await res.json();
      localStorage.setItem("harimbola_token", data.access_token);
      localStorage.setItem(
        "harimbola_anon_user",
        JSON.stringify({
          id: data.user.id,
          name: data.user.name,
          photo: data.user.photo,
          account_code: data.user.account_code,
        })
      );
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
        <h1 className="font-display text-3xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] mb-6">Connexion</h1>
        <form onSubmit={submit} className="glass rounded-2xl p-6 space-y-4">
          <div className="flex p-1 rounded-full bg-[#f0e0d4]/70 dark:bg-[#1a120b]">
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => {
                  setMode(m.key);
                  setError("");
                }}
                className={`relative flex-1 flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition ${
                  mode === m.key
                    ? "text-[#c97b7b] dark:text-[#e8a0a0]"
                    : "text-[#6b5a4a] dark:text-[#a89880] hover:text-[#8b5a2b]"
                }`}
              >
                {mode === m.key && (
                  <motion.span
                    layoutId="login-mode-pill"
                    className="absolute inset-0 rounded-full bg-white dark:bg-[#050302] shadow-sm"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span className="relative flex items-center gap-1.5">
                  <m.icon className="w-3.5 h-3.5" />
                  {m.label}
                </span>
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
              {mode === "phone" ? "Téléphone" : mode === "email" ? "Adresse email" : "Code compte"}
            </label>
            {mode === "phone" ? (
              <PhoneInput value={phone} onChange={setPhone} required />
            ) : mode === "email" ? (
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="vous@exemple.com"
                required
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
              />
            ) : (
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="HU17962382931701"
                required
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm font-mono text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
              />
            )}
          </div>

          <div>
            <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">Mot de passe</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading || !valid || !password}
            className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Connexion..." : "Se connecter"}
          </button>

          <p className="text-xs text-center text-[#6b5a4a] dark:text-[#a89880]">
            Pas de compte ?{" "}
            <Link href="/inscription" className="text-[#c97b7b] hover:underline">
              S&apos;inscrire
            </Link>
          </p>
        </form>
      </section>
      <Footer />
    </main>
  );
}
