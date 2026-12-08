"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Trash2, AlertCircle, Package } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useCart } from "@/components/CartProvider";
import { formatAriary, imgFor } from "@/lib/mockData";
import { API_URL } from "@/lib/api";
import { getOrCreateAnonUser } from "@/lib/identity";
const DateTimeInput = dynamic(() => import("@/components/DateTimeInput"), { ssr: false });

export default function CartDrawer() {
  const { items, removeItem, total, count, clear } = useCart();
  const [open, setOpen] = useState(false);
  const [orderType, setOrderType] = useState<"recup" | "livraison">("livraison");
  const [orderDate, setOrderDate] = useState("");
  const [orderTime, setOrderTime] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const placeOrder = async () => {
    if (!orderDate || !orderTime || items.length === 0) return;
    setSubmitting(true);
    setError("");
    try {
      let anon = await getOrCreateAnonUser(API_URL);
      if (!anon?.id) {
        await new Promise((r) => setTimeout(r, 400));
        anon = await getOrCreateAnonUser(API_URL);
      }
      const res = await fetch(`${API_URL}/commandes/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: anon?.id || null,
          type: orderType,
          date_livraison: `${orderDate}T${orderTime}:00`,
          prix_total: total,
          etat: "Non confirmé",
          items: items.map((it) => ({
            catalogue_id: it.catalogueId ?? null,
            qte: it.qty,
            prix_unitaire: it.prix,
            total: it.total,
            portion_nb: it.portion || null,
            details: it.details || null,
            photo: it.modelPhoto || null,
          })),
        }),
      });
      if (!res.ok) throw new Error("create failed");
      const data = await res.json();
      const snapshotTotal = total;
      const snapshotItems = [...items];
      clear();
      setOpen(false);
      window.dispatchEvent(
        new CustomEvent("open-checkout", {
          detail: {
            type: orderType,
            date: orderDate,
            time: orderTime,
            commandeId: data.id,
            trackingCode: data.tracking_code,
            total: snapshotTotal,
            items: snapshotItems,
          },
        })
      );
    } catch {
      setError("Impossible de créer la commande. Veuillez réessayer.");
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener("open-cart", handler);
    return () => window.removeEventListener("open-cart", handler);
  }, []);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[80] bg-black/50 backdrop-blur-sm"
        >
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-0 h-full w-full max-w-md bg-white dark:bg-[#0a0604] shadow-2xl flex flex-col"
          >
            <div className="flex items-center justify-between p-5 border-b border-[#e8a0a0]/20">
              <h3 className="font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                Panier ({count})
              </h3>
              <button
                onClick={() => setOpen(false)}
                className="w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {items.length === 0 && (
                <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] text-center py-10">
                  Votre panier est vide.
                </p>
              )}
              {items.map((it, idx) => (
                <div
                  key={idx}
                  className="flex gap-3 bg-[#f0e0d4] dark:bg-[#050302] rounded-2xl p-3"
                >
                  <Image
                    src={imgFor(it.photo)}
                    alt={it.titre}
                    width={56}
                    height={56}
                    className="w-14 h-14 rounded-xl object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-display text-sm font-bold text-[#2a1d13] dark:text-[#f5e9d3] truncate">
                      {it.titre}
                    </div>
                    <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                      {it.portion ? `${it.portion} pers.` : ""} × {it.qty}
                    </div>
                    <div className="text-xs font-semibold text-[#8b5a2b] dark:text-[#d4a373]">
                      {formatAriary(it.total)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setOpen(false);
                      window.dispatchEvent(
                        new CustomEvent("edit-cart-item", { detail: { item: it, index: idx } })
                      );
                    }}
                    className="text-[#8b5a2b] dark:text-[#d4a373] hover:scale-110 transition"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" /><path d="m15 5 4 4" /></svg>
                  </button>
                  <button
                    onClick={() => removeItem(idx)}
                    className="text-red-500 hover:scale-110 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {items.length > 0 && (
              <div className="p-5 border-t border-[#e8a0a0]/20 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6b5a4a] dark:text-[#a89880]">Total</span>
                  <span className="font-display text-lg font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                    {formatAriary(total)}
                  </span>
                </div>
                <div className="border-t border-[#c97b7b]/40" />
                <div className="py-5 space-y-4">
                <div>
                  <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                    Mode de réception
                  </label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-sm text-[#2a1d13] dark:text-[#f5e9d3]">
                      <input
                        type="radio"
                        className="radio-lg"
                        name="cartType"
                        value="livraison"
                        checked={orderType === "livraison"}
                        onChange={() => setOrderType("livraison")}
                      />
                      À livrer
                    </label>
                    <label className="flex items-center gap-2 text-sm text-[#2a1d13] dark:text-[#f5e9d3]">
                      <input
                        type="radio"
                        className="radio-lg"
                        name="cartType"
                        value="recup"
                        checked={orderType === "recup"}
                        onChange={() => setOrderType("recup")}
                      />
                      À récupérer
                    </label>
                  </div>
                </div>
                <DateTimeInput
                  date={orderDate}
                  time={orderTime}
                  onDateChange={setOrderDate}
                  onTimeChange={setOrderTime}
                  dateLabel={orderType === "livraison" ? "Date de livraison" : "Date de récupération"}
                  timeLabel={orderType === "livraison" ? "Heure de livraison" : "Heure de récupération"}
                  required
                />
                </div>
                {(!orderDate || !orderTime) && (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-red-500">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Veuillez choisir une date et une heure pour continuer.</span>
                  </div>
                )}
                {error && (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-red-500">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{error}</span>
                  </div>
                )}
                <button
                  disabled={!orderDate || !orderTime || submitting}
                  onClick={placeOrder}
                  className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
                >
                  {submitting && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                  {submitting ? "Création..." : "Passer la commande"}
                </button>
              </div>
            )}
            <div className="p-4 border-t border-[#e8a0a0]/20">
              <Link
                href="/commandes"
                onClick={() => setOpen(false)}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-full glass text-[#8b5a2b] dark:text-[#d4a373] font-semibold text-sm hover:bg-white dark:hover:bg-[#1a120b]/10 transition"
              >
                <Package className="w-4 h-4" /> Mes commandes
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}