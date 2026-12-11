/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgePercent,
  Gift,
  ShieldCheck,
  Truck,
  X,
  CreditCard,
  Package,
} from "lucide-react";
import { API_URL } from "@/lib/api";
import { useScrollLock } from "@/lib/useScrollLock";

const PROMO_COOLDOWN = 60 * 60 * 1000; // 60 min
const ORDER_COOLDOWN = 30 * 60 * 1000; // 30 min

function cooldownPassed(key: string, ms: number): boolean {
  try {
    const last = Number(sessionStorage.getItem(key) || 0);
    return Date.now() - last > ms;
  } catch {
    return true;
  }
}

const BENEFITS = [
  { icon: ShieldCheck, title: "Zéro publicité", text: "Une expérience propre, sans pub." },
  { icon: Gift, title: "Bonus fidélité", text: "Des surprises après quelques commandes." },
  { icon: BadgePercent, title: "Bons de réduction", text: "Des offres réservées aux membres." },
  { icon: Truck, title: "Livraison offerte", text: "Parfois, la livraison est pour nous !" },
];

export default function PublicPopups() {
  const pathname = usePathname();
  const [promoOpen, setPromoOpen] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [order, setOrder] = useState<any | null>(null);
  useScrollLock(promoOpen || orderOpen);
  const openRef = useRef(false);

  useEffect(() => {
    openRef.current = promoOpen || orderOpen;
  }, [promoOpen, orderOpen]);

  useEffect(() => {
    const hidden = ["/connexion", "/inscription"];
    if (hidden.includes(pathname)) return;

    let logged = false;
    let anonId: number | null = null;
    try {
      logged = Boolean(localStorage.getItem("harimbola_token"));
      const raw = localStorage.getItem("harimbola_anon_user");
      if (raw) anonId = JSON.parse(raw)?.id || null;
    } catch {
      // ignore
    }

    let firstPromoTimer: ReturnType<typeof setTimeout> | null = null;
    let firstRun = true;

    const check = async (initial = false) => {
      if (openRef.current) return;

      // the unpaid-order reminder only appears on page load
      if (initial && anonId) {
        try {
          const res = await fetch(`${API_URL}/commandes/?user_id=${anonId}`);
          if (res.ok) {
            const orders = await res.json();
            const pending = (orders || [])
              .filter((o: any) => o.etat === "Non confirmé")
              .sort(
                (a: any, b: any) =>
                  new Date(b.created_at || 0).getTime() -
                  new Date(a.created_at || 0).getTime()
              )[0];
            if (pending && pathname !== "/commandes") {
              const key = `harimbola_order_reminder_${pending.id}`;
              if (cooldownPassed(key, ORDER_COOLDOWN)) {
                setOrder(pending);
                setOrderOpen(true);
                return;
              }
            }
          }
        } catch {
          // ignore
        }
      }

      if (!logged && cooldownPassed("harimbola_promo_seen", PROMO_COOLDOWN)) {
        if (firstRun) {
          firstPromoTimer = setTimeout(() => setPromoOpen(true), 6000);
        } else {
          setPromoOpen(true);
        }
      }
      firstRun = false;
    };

    check(true);
    const interval = setInterval(() => check(false), 30000);

    return () => {
      if (firstPromoTimer) clearTimeout(firstPromoTimer);
      clearInterval(interval);
    };
  }, [pathname]);

  const closePromo = () => {
    setPromoOpen(false);
    try {
      sessionStorage.setItem("harimbola_promo_seen", String(Date.now()));
    } catch {
      // ignore
    }
  };

  const closeOrder = () => {
    setOrderOpen(false);
    if (order) {
      try {
        sessionStorage.setItem(`harimbola_order_reminder_${order.id}`, String(Date.now()));
      } catch {
        // ignore
      }
    }
  };

  return (
    <AnimatePresence>
      {promoOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0a0604] p-6 overflow-hidden"
          >
            <div className="absolute -top-16 -right-16 w-40 h-40 rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] opacity-20" />
            <button
              onClick={closePromo}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center text-[#6b5a4a] dark:text-[#a89880]"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="relative">
              <p className="text-[#c97b7b] uppercase tracking-[0.25em] text-[10px] font-semibold">
                Rejoignez Hari&apos;mbola
              </p>
              <h3 className="mt-1 font-display text-2xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                Créez votre compte,<br />
                <span className="gradient-text">récoltez les avantages</span>
              </h3>

              <div className="mt-4 space-y-2.5">
                {BENEFITS.map((b) => (
                  <div key={b.title} className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center shrink-0">
                      <b.icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                        {b.title}
                      </div>
                      <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">{b.text}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex gap-2">
                <button
                  onClick={closePromo}
                  className="flex-1 py-2.5 rounded-full glass text-[#6b5a4a] dark:text-[#a89880] font-semibold text-sm"
                >
                  Plus tard
                </button>
                <Link
                  href="/inscription"
                  onClick={closePromo}
                  className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm text-center"
                >
                  S&apos;inscrire
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {orderOpen && order && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.92, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 20 }}
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0a0604] p-6"
          >
            <button
              onClick={closeOrder}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/10 dark:bg-white/10 flex items-center justify-center text-[#6b5a4a] dark:text-[#a89880]"
              aria-label="Fermer"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="w-12 h-12 rounded-full bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <h3 className="mt-3 font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
              Votre commande vous attend
            </h3>
            <p className="mt-1 text-sm text-[#6b5a4a] dark:text-[#a89880]">
              La commande{" "}
              <span className="font-mono font-semibold">
                {order.tracking_code || `#${order.id}`}
              </span>{" "}
              n&apos;est pas encore confirmée. Finalisez le paiement pour que nous puissions la
              préparer.
            </p>
            <div className="mt-3 rounded-xl bg-[#f0e0d4] dark:bg-[#050302] px-3 py-2 flex items-center justify-between text-sm">
              <span className="text-[#6b5a4a] dark:text-[#a89880]">Reste à payer</span>
              <span className="font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                {(order.prix_total || 0) - (order.avance_payer || 0)} Ar
              </span>
            </div>
            <div className="mt-4 flex gap-2">
              <button
                onClick={closeOrder}
                className="flex-1 py-2.5 rounded-full glass text-[#6b5a4a] dark:text-[#a89880] font-semibold text-sm"
              >
                Plus tard
              </button>
              <Link
                href="/commandes"
                onClick={closeOrder}
                className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5"
              >
                <CreditCard className="w-4 h-4" /> Payer
              </Link>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
