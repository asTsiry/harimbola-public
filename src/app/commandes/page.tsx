/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CreditCard, PackageCheck, Star, ChevronRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { API_URL } from "@/lib/api";
import { getOrCreateAnonUser } from "@/lib/identity";
import { formatAriary } from "@/lib/mockData";

const STEPS = [
  { key: "pay", label: "À payer", icon: CreditCard },
  { key: "recup", label: "À récupérer", icon: PackageCheck },
  { key: "review", label: "Avis", icon: Star },
];

function stepIndex(etat: string) {
  if (etat === "Livré et payé" || etat === "Avis") return 2;
  if (etat === "Confirmé" || etat === "À livrer") return 1;
  // "Non confirmé" still has a remaining payment
  return 0;
}

export default function CommandesPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [detail, setDetail] = useState<any | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const anon = await getOrCreateAnonUser(API_URL);
        if (anon?.id) {
          const res = await fetch(`${API_URL}/commandes/?user_id=${anon.id}`);
          if (res.ok) setOrders(await res.json());
        }
      } catch {
        // ignore
      }
    };
    load();
  }, []);

  return (
    <main className="min-h-screen">
      <Navbar />
      <section className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
        <h1 className="font-display text-3xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] mb-2">
          Mes commandes
        </h1>
        <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] mb-8">
          Suivez l&apos;état de vos commandes.
        </p>

        {orders.length === 0 && (
          <div className="glass rounded-2xl p-8 text-center text-sm text-[#6b5a4a] dark:text-[#a89880]">
            Aucune commande pour le moment.
          </div>
        )}

        <div className="space-y-4">
          {orders.map((o) => {
            const active = stepIndex(o.etat);
            return (
              <div key={o.id} className="glass rounded-2xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-mono text-sm font-semibold text-[#8b5a2b] dark:text-[#d4a373]">
                      {o.tracking_code || `#${o.id}`}
                    </div>
                    <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                      {o.created_at ? new Date(o.created_at).toLocaleString() : ""}
                    </div>
                  </div>
                  <button
                    onClick={() => setDetail(o)}
                    className="inline-flex items-center gap-1 text-xs text-[#c97b7b] dark:text-[#e8a0a0] hover:underline"
                  >
                    Détails <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* pipeline */}
                <div className="flex items-center">
                  {STEPS.map((s, i) => {
                    const done = i <= active;
                    const isCurrent = i === active;
                    const label =
                      s.key === "recup"
                        ? o.type === "livraison"
                          ? "À livrer"
                          : "À récupérer"
                        : s.label;
                    return (
                      <div key={s.key} className="flex items-center flex-1 last:flex-none">
                        <button
                          onClick={() => setDetail(o)}
                          className="flex flex-col items-center gap-1 group"
                        >
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                              done
                                ? "bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] text-white"
                                : "bg-[#f0e0d4] dark:bg-[#1a120b] text-[#6b5a4a] dark:text-[#a89880]"
                            } ${isCurrent ? "ring-4 ring-[#e8a0a0]/30" : ""}`}
                          >
                            <s.icon className="w-4 h-4" />
                          </div>
                          <span className={`text-[10px] font-semibold ${done ? "text-[#c97b7b] dark:text-[#e8a0a0]" : "text-[#6b5a4a] dark:text-[#a89880]"}`}>
                            {label}
                          </span>
                        </button>
                        {i < STEPS.length - 1 && (
                          <div className={`flex-1 h-0.5 mx-2 ${i < active ? "bg-[#c97b7b]" : "bg-[#e8a0a0]/30"}`} />
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 text-xs text-[#6b5a4a] dark:text-[#a89880]">
                  État : <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">{o.etat}</span> · Total :{" "}
                  <span className="font-semibold">{formatAriary(o.prix_total)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <Footer />

      <AnimatePresence>
        {detail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6"
            >
              <button
                onClick={() => setDetail(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display text-xl font-bold text-[#2a1d13]">
                Commande {detail.tracking_code || `#${detail.id}`}
              </h3>
              <div className="mt-3 text-sm text-[#6b5a4a]">
                {detail.type === "livraison" ? "Livraison" : "Récupération"} · {detail.etat}
              </div>
              <div className="mt-4 space-y-2">
                {(detail.items || []).map((it: any) => (
                  <div key={it.id} className="flex justify-between text-sm bg-[#f0e0d4] rounded-xl px-3 py-2">
                    <span>{it.catalogue_titre} × {it.qte}</span>
                    <span className="font-semibold">{formatAriary(it.total)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex justify-between text-sm font-bold">
                <span>Total</span>
                <span className="text-[#8b5a2b]">{formatAriary(detail.prix_total)}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}