/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { formatDateTime } from "@/lib/date";
import { motion, AnimatePresence } from "framer-motion";
import { X, CreditCard, PackageCheck, Star, StarHalf, ChevronRight, BadgeCheck, Truck, Ban } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { API_URL } from "@/lib/api";
import { getOrCreateAnonUser } from "@/lib/identity";
import { formatAriary, mediaUrl } from "@/lib/mockData";
import { useScrollLock } from "@/lib/useScrollLock";

const STEPS = [
  { key: "unconfirmed", label: "Non confirmé", icon: CreditCard },
  { key: "confirmed", label: "Confirmé", icon: BadgeCheck },
  { key: "deliver", label: "À livrer", icon: Truck },
  { key: "delivered", label: "Livré et payé", icon: PackageCheck },
  { key: "review", label: "Avis", icon: Star },
];

function stepIndex(etat: string) {
  switch (etat) {
    case "Confirmé":
      return 1;
    case "À livrer":
      return 2;
    case "Livré et payé":
      return 3;
    case "Avis":
      return 4;
    default:
      return 0;
  }
}

function LockBody() {
  useScrollLock(true);
  return null;
}

function paymentState(prixTotal: number, avance?: number | null) {
  const total = Number(prixTotal || 0);
  const paid = Number(avance || 0);
  if (paid <= 0) return { label: "Impayé", cls: "bg-gray-100 text-gray-500" };
  if (total > 0 && paid >= total) return { label: "Payé", cls: "bg-emerald-100 text-emerald-700" };
  return { label: "Partiel", cls: "bg-amber-100 text-amber-700" };
}

export default function CommandesPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [detail, setDetail] = useState<any | null>(null);
  const [review, setReview] = useState<{ catalogueId: number; titre: string; commandeId: number } | null>(null);
  const [reviewOptions, setReviewOptions] = useState<{ catalogueId: number; titre: string }[]>([]);
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewDone, setReviewDone] = useState(false);
  const [payAmount, setPayAmount] = useState(0);
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [orderTab, setOrderTab] = useState<"articles" | "details" | "paiements">("details");
  const [payTarget, setPayTarget] = useState<any | null>(null);
  const [cancelTarget, setCancelTarget] = useState<any | null>(null);
  const [cancelling, setCancelling] = useState(false);
  useScrollLock(Boolean(detail) || Boolean(review) || Boolean(payTarget) || Boolean(cancelTarget));

  const refreshOrder = async (id: number) => {
    try {
      const res = await fetch(`${API_URL}/commandes/${id}`);
      if (!res.ok) return;
      const fresh = await res.json();
      setDetail((prev: any) => (prev && prev.id === id ? fresh : prev));
      setOrders((prev) => prev.map((o: any) => (o.id === id ? fresh : o)));
    } catch {
      // ignore
    }
  };

  const cancelOrder = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(`${API_URL}/commandes/${cancelTarget.id}/cancel`, {
        method: "POST",
      });
      if (res.ok) {
        const fresh = await res.json();
        setOrders((prev) => prev.map((o: any) => (o.id === fresh.id ? fresh : o)));
        setDetail((prev: any) => (prev && prev.id === fresh.id ? fresh : prev));
      }
    } finally {
      setCancelling(false);
      setCancelTarget(null);
    }
  };

  const payRemaining = async (order: any) => {
    const remaining = Math.max(0, (order.prix_total || 0) - (order.avance_payer || 0));
    if (remaining <= 0) return;
    const amount = Math.min(Math.max(payAmount || remaining, 300), remaining);
    const reference = order.tracking_code || `HRB-${order.id}`;
    setPayError("");
    setPaying(true);
    const popup = window.open("about:blank", "payment-form-window", "width=500,height=700");
    if (!popup) {
      setPaying(false);
      setPayError("La fenêtre de paiement a été bloquée.");
      return;
    }
    try {
      const res = await fetch(`${API_URL}/papi/payment-links`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference,
          amount,
          clientName: order.user_name || "Client",
          description: `Solde commande ${reference}`,
          commande_id: order.id,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.paymentLink) {
        throw new Error(data.detail || "Paiement indisponible.");
      }
      popup.location.href = data.paymentLink;
      const origin = data.form_origin || "https://payment-form.papi.mg";
      let done = false;
      const handler = async (event: MessageEvent) => {
        if (event.origin !== origin) return;
        if (event.source !== popup) return;
        if (!event.data || event.data.type !== "PAYMENT_STATUS") return;
        if (done) return;
        done = true;
        window.removeEventListener("message", handler);
        for (let attempt = 0; attempt < 6; attempt += 1) {
          try {
            const check = await fetch(
              `${API_URL}/papi/payment-links/${encodeURIComponent(reference)}`
            );
            if (check.ok) {
              const status = await check.json();
              if (status.paymentStatus === "SUCCESS" || status.linkStatus === "PAID") break;
            }
          } catch {
            // retry
          }
          await new Promise((r) => setTimeout(r, 1500));
        }
        await refreshOrder(order.id);
        setPaying(false);
        setPayTarget(null);
      };
      window.addEventListener("message", handler);
      const timer = setInterval(() => {
        if (popup.closed) {
          clearInterval(timer);
          window.removeEventListener("message", handler);
          setPaying(false);
        }
      }, 1000);
    } catch (err) {
      popup.close();
      setPaying(false);
      setPayError(err instanceof Error ? err.message : "Erreur de paiement.");
    }
  };

  const submitReview = async () => {
    if (!review || !reviewText.trim()) return;
    setReviewSaving(true);
    try {
      let userId: number | null = null;
      let userName = "Client";
      try {
        const raw = localStorage.getItem("harimbola_anon_user");
        if (raw) {
          const u = JSON.parse(raw);
          userId = u.id || null;
          userName = u.name || "Client";
        }
      } catch {
        // ignore
      }
      // the order review becomes the client's testimonial
      await fetch(`${API_URL}/testimonials/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userName,
          text: reviewText.trim(),
          rating: reviewRating,
          published: false,
        }),
      });
      await fetch(`${API_URL}/commentaires/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commentaire: reviewText.trim(),
          catalogue_id: review.catalogueId,
          user_id: userId,
        }),
      });
      await fetch(`${API_URL}/commandes/${review.commandeId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ etat: "Avis" }),
      });
      setOrders((prev) =>
        prev.map((o: any) => (o.id === review.commandeId ? { ...o, etat: "Avis" } : o))
      );
      setDetail((prev: any) => (prev && prev.id === review.commandeId ? { ...prev, etat: "Avis" } : prev));
      setReviewDone(true);
    } finally {
      setReviewSaving(false);
    }
  };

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

  useEffect(() => {
    const t = setTimeout(() => {
      setPayAmount(0);
      setPayError("");
      setOrderTab("details");
    }, 0);
    return () => clearTimeout(t);
  }, [detail?.id]);

  useEffect(() => {
    const handler = () => {
      (async () => {
        try {
          const anon = await getOrCreateAnonUser(API_URL);
          if (!anon?.id) return;
          const res = await fetch(`${API_URL}/commandes/?user_id=${anon.id}`);
          if (res.ok) setOrders(await res.json());
        } catch {
          // ignore
        }
      })();
    };
    window.addEventListener("harimbola:realtime", handler);
    return () => window.removeEventListener("harimbola:realtime", handler);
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
                      {o.created_at ? formatDateTime(o.created_at) : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${paymentState(o.prix_total, o.avance_payer).cls}`}>
                      {paymentState(o.prix_total, o.avance_payer).label}
                    </span>
                    <button
                      onClick={() => setDetail(o)}
                      className="inline-flex items-center gap-1 text-xs text-[#c97b7b] dark:text-[#e8a0a0] hover:underline"
                    >
                      Détails <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* pipeline */}
                <div className="flex items-center">
                  {STEPS.map((s, i) => {
                    const done = i <= active;
                    const isCurrent = i === active;
                    const label =
                      s.key === "deliver" && o.type !== "livraison" ? "À récupérer" : s.label;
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
                {(o.items || []).length > 0 && (
                  <div className="mt-3 space-y-1">
                    {(o.items || []).map((it: any) => (
                      <div
                        key={it.id}
                        className="text-xs rounded-lg bg-[#f0e0d4]/60 dark:bg-[#050302] px-2.5 py-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[#2a1d13] dark:text-[#f5e9d3] truncate">
                            {it.catalogue_titre || "Article"} × {it.qte}
                          </span>
                          <span className="font-semibold text-[#8b5a2b] dark:text-[#d4a373] shrink-0">
                            {formatAriary(it.total)}
                          </span>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-3 text-xs text-[#6b5a4a] dark:text-[#a89880]">
                  État : <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">{o.etat}</span> · Total :{" "}
                  <span className="font-semibold">{formatAriary(o.prix_total)}</span>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2">
                {["Non confirmé", "Confirmé"].includes(o.etat) && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(o)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-red-500 text-white text-xs font-semibold hover:bg-red-600 transition"
                  >
                    <Ban className="w-3.5 h-3.5" /> Annuler la commande
                  </button>
                )}
                {Math.max(0, (o.prix_total || 0) - (o.avance_payer || 0)) > 0 &&
                  o.etat !== "Annulé" && (
                  <button
                    type="button"
                    onClick={() => {
                      setPayAmount(0);
                      setPayError("");
                      setPayTarget(o);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#8b5a2b] text-white text-xs font-semibold hover:shadow transition"
                  >
                    <CreditCard className="w-3.5 h-3.5" /> Payer maintenant
                  </button>
                )}
                {(o.etat === "Livré et payé" || o.etat === "Avis") && (
                    <button
                      type="button"
                      onClick={() => {
                        const opts = (o.items || [])
                          .filter((it: any) => it.catalogue_id)
                          .map((it: any) => ({
                            catalogueId: it.catalogue_id,
                            titre: it.catalogue_titre || "Article",
                          }));
                        if (opts.length === 0) return;
                        setReviewOptions(opts);
                        setReview({ ...opts[0], commandeId: o.id });
                        setReviewText("");
                        setReviewRating(5);
                        setReviewDone(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-xs font-semibold hover:shadow transition"
                    >
                      <Star className="w-3.5 h-3.5" /> Laisser un avis
                    </button>
                )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <Footer />

      <AnimatePresence>
        {detail && (
          <>
          <LockBody />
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
              className="relative w-full max-w-3xl h-[90vh] rounded-3xl bg-white dark:bg-[#0a0604] p-5 sm:p-6 flex flex-col overflow-hidden"
            >
              <button
                onClick={() => setDetail(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] shrink-0">
                Commande {detail.tracking_code || `#${detail.id}`}
              </h3>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-[#6b5a4a] dark:text-[#a89880]">
                <span>{detail.type === "livraison" ? "Livraison" : "Récupération"}</span>
                <span className="px-2 py-0.5 rounded-full bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373] text-xs font-semibold">
                  {detail.etat}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${paymentState(detail.prix_total, detail.avance_payer).cls}`}>
                  {paymentState(detail.prix_total, detail.avance_payer).label}
                </span>
              </div>

              {(() => {
                const remaining = Math.max(
                  0,
                  (detail.prix_total || 0) - (detail.avance_payer || 0)
                );
                return (
                  <div className="mt-4 flex flex-col flex-1 min-h-0">
                    <div className="flex items-center gap-1 border-b border-[#e8a0a0]/30 shrink-0">
                      {[
                        { key: "details", label: "Détails" },
                        { key: "articles", label: `Articles (${(detail.items || []).length})` },
                        {
                          key: "paiements",
                          label: `Paiements (${(detail.paiements || []).length})`,
                        },
                      ].map((t) => (
                        <button
                          key={t.key}
                          onClick={() =>
                            setOrderTab(t.key as "articles" | "details" | "paiements")
                          }
                          className={`px-3 py-2 text-sm font-semibold border-b-2 -mb-px transition ${
                            orderTab === t.key
                              ? "border-[#c97b7b] text-[#c97b7b] dark:text-[#e8a0a0]"
                              : "border-transparent text-[#6b5a4a] dark:text-[#a89880] hover:text-[#8b5a2b]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pt-4 pr-1">
                      {orderTab === "details" && (
                        <div className="space-y-4">
                          <div>
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8b5a2b] dark:text-[#d4a373] mb-2">
                              Client
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Nom</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3] capitalize">
                                  {detail.user_name || "—"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Téléphone</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.user_contact || "—"}
                                </div>
                              </div>
                              <div className="col-span-2">
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Email</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.user_email || "—"}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-[#e8a0a0]/20 pt-3">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8b5a2b] dark:text-[#d4a373] mb-2">
                              Commande
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Code de suivi</div>
                                <div className="font-mono font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.tracking_code || `#${detail.id}`}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Type</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.type === "livraison" ? "Livraison" : "Récupération"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">État</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.etat}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Paiement</div>
                                <div className="mt-0.5">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${paymentState(detail.prix_total, detail.avance_payer).cls}`}>
                                    {paymentState(detail.prix_total, detail.avance_payer).label}
                                  </span>
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Date commande</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.created_at ? formatDateTime(detail.created_at) : "—"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">
                                  {detail.type === "livraison" ? "Date de livraison" : "Date de récupération"}
                                </div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.date_livraison ? formatDateTime(detail.date_livraison) : "—"}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-[#e8a0a0]/20 pt-3">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8b5a2b] dark:text-[#d4a373] mb-2">
                              Livraison
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Adresse</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.adresse_livraison || "—"}
                                </div>
                              </div>
                              <div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">Frais livraison</div>
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {detail.type === "livraison" ? formatAriary(detail.frais_livraison || 0) : "—"}
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="border-t border-[#e8a0a0]/20 pt-3">
                            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#8b5a2b] dark:text-[#d4a373] mb-2">
                              Résumé
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-center">
                              <div className="rounded-xl bg-[#f0e0d4] dark:bg-[#050302] px-2 py-2">
                                <div className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">Total</div>
                                <div className="font-bold text-[#8b5a2b] dark:text-[#d4a373]">{formatAriary(detail.prix_total)}</div>
                              </div>
                              <div className="rounded-xl bg-[#f0e0d4] dark:bg-[#050302] px-2 py-2">
                                <div className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">Payé</div>
                                <div className="font-bold text-[#8b5a2b] dark:text-[#d4a373]">{formatAriary(detail.avance_payer || 0)}</div>
                              </div>
                              <div className="rounded-xl bg-[#f0e0d4] dark:bg-[#050302] px-2 py-2">
                                <div className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">Reste</div>
                                <div className="font-bold text-[#8b5a2b] dark:text-[#d4a373]">{formatAriary(remaining)}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {orderTab === "articles" && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs text-[#6b5a4a] dark:text-[#a89880]">
                            <span>
                              {(detail.items || []).length} article(s)
                            </span>
                            <span>
                              {(detail.items || []).reduce(
                                (sum: number, it: any) => sum + Number(it.qte || 0),
                                0
                              )}{" "}
                              portion(s)
                            </span>
                          </div>
                          {(detail.items || []).map((it: any) => (
                            <div key={it.id} className="rounded-2xl bg-[#f0e0d4] dark:bg-[#050302] p-3">
                              <div className="flex items-start gap-3">
                                {it.photo ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={mediaUrl(`/media/upload/${it.photo}`)}
                                    alt={it.catalogue_titre || "Photo modèle"}
                                    className="w-16 h-16 rounded-xl object-cover bg-white shrink-0"
                                  />
                                ) : null}
                                <div className="flex-1 min-w-0">
                                  <div className="font-semibold text-sm text-[#2a1d13] dark:text-[#f5e9d3] truncate">
                                    {it.catalogue_titre || "Article"}
                                  </div>
                                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                                    Quantité : <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">{it.qte}</span>
                                    {" · "}Prix unitaire :{" "}
                                    <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                      {formatAriary(it.prix_unitaire)}
                                    </span>
                                  </div>
                                  {it.portion_nb ? (
                                    <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                                      Portion : <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">{it.portion_nb} personnes</span>
                                    </div>
                                  ) : null}
                                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                                    Total ligne :{" "}
                                    <span className="font-semibold text-[#8b5a2b] dark:text-[#d4a373]">
                                      {formatAriary(it.total)}
                                    </span>
                                  </div>
                                  {it.details && (
                                    <p className="mt-1 text-xs text-[#6b5a4a] dark:text-[#a89880] whitespace-pre-wrap">
                                      {it.details}
                                    </p>
                                  )}
                                </div>
                              </div>
                              {(detail.etat === "Livré et payé" || detail.etat === "Avis") && it.catalogue_id && (
                                <div className="mt-2 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReviewOptions([]);
                                      setReview({
                                        catalogueId: it.catalogue_id,
                                        titre: it.catalogue_titre || "Article",
                                        commandeId: detail.id,
                                      });
                                      setReviewText("");
                                      setReviewRating(5);
                                      setReviewDone(false);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white dark:bg-[#0a0604] text-[10px] font-semibold text-[#8b5a2b] dark:text-[#d4a373] hover:bg-[#e8a0a0]/20 transition"
                                  >
                                    <Star className="w-3 h-3" /> Laisser un avis
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {orderTab === "paiements" && (
                        <div className="space-y-3">
                                                    <div className="rounded-2xl border border-[#e8a0a0]/30 bg-white dark:bg-[#0a0604] p-3 space-y-1.5 text-xs">
                            <div className="flex justify-between text-[#6b5a4a] dark:text-[#a89880]">
                              <span>Sous-total articles</span>
                              <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                {formatAriary(
                                  (detail.items || []).reduce(
                                    (sum: number, it: any) => sum + Number(it.total || 0),
                                    0
                                  )
                                )}
                              </span>
                            </div>
                            {detail.type === "livraison" && (
                              <div className="flex justify-between text-[#6b5a4a] dark:text-[#a89880]">
                                <span>Frais de livraison</span>
                                <span className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {formatAriary(detail.frais_livraison || 0)}
                                </span>
                              </div>
                            )}
                            <div className="flex justify-between border-t border-[#e8a0a0]/20 pt-1.5 font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                              <span>Total commande</span>
                              <span className="text-[#8b5a2b] dark:text-[#d4a373]">
                                {formatAriary(detail.prix_total)}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#6b5a4a] dark:text-[#a89880]">
                              <span>Payé</span>
                              <span className="font-semibold text-emerald-600">
                                {formatAriary(detail.avance_payer || 0)}
                              </span>
                            </div>
                            <div className="flex justify-between text-[#6b5a4a] dark:text-[#a89880]">
                              <span>Reste</span>
                              <span className="font-semibold text-[#c97b7b]">
                                {formatAriary(Math.max(0, (detail.prix_total || 0) - (detail.avance_payer || 0)))}
                              </span>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                          {(detail.paiements || []).length === 0 && (
                            <p className="text-sm text-[#6b5a4a] dark:text-[#a89880]">
                              Aucun paiement enregistré.
                            </p>
                          )}
                          {(detail.paiements || []).map((pay: any) => (
                            <div
                              key={pay.id}
                              className="flex items-center justify-between gap-2 text-xs bg-[#f0e0d4] dark:bg-[#050302] rounded-xl px-3 py-2"
                            >
                              <div className="min-w-0">
                                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {formatAriary(pay.amount)}
                                </div>
                                <div className="text-[#6b5a4a] dark:text-[#a89880]">
                                  {pay.created_at ? formatDateTime(pay.created_at) : ""}
                                  {pay.method ? ` · ${pay.method}` : ""}
                                </div>
                              </div>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                                  pay.status === "SUCCESS" || pay.status === "PAID"
                                    ? "bg-emerald-100 text-emerald-700"
                                    : pay.status === "FAILED"
                                      ? "bg-red-100 text-red-600"
                                      : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {pay.status}
                              </span>
                            </div>
                          ))}
                          </div>
                        </div>
                      )}
                    </div>

                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {review && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative w-full max-w-md rounded-3xl bg-white p-6"
            >
              <button
                onClick={() => setReview(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display text-lg font-bold text-[#2a1d13]">
                Votre avis — {review.titre}
              </h3>
              {reviewDone ? (
                <div className="mt-4">
                  <p className="text-sm text-[#6b5a4a]">Merci pour votre avis !</p>
                  <button
                    onClick={() => setReview(null)}
                    className="mt-4 w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm"
                  >
                    Fermer
                  </button>
                </div>
              ) : (
                <>
                  {reviewOptions.length > 1 && (
                    <div className="mt-4">
                      <div className="text-xs text-[#6b5a4a] mb-1.5">Choisir l&apos;article</div>
                      <div className="flex flex-wrap gap-1.5">
                        {reviewOptions.map((opt) => (
                          <button
                            key={opt.catalogueId}
                            type="button"
                            onClick={() => setReview({ ...opt, commandeId: review.commandeId })}
                            className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                              review.catalogueId === opt.catalogueId
                                ? "bg-[#c97b7b] border-[#c97b7b] text-white"
                                : "border-[#e8a0a0]/40 text-[#8b5a2b] hover:bg-[#e8a0a0]/15"
                            }`}
                          >
                            {opt.titre}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  <div
                    className="mt-4 flex items-center gap-1"
                    onMouseLeave={() => setHoverRating(null)}
                  >
                    {[1, 2, 3, 4, 5].map((n) => {
                      const value = hoverRating ?? reviewRating;
                      const full = value >= n;
                      const half = !full && value >= n - 0.5;
                      return (
                        <button
                          key={n}
                          type="button"
                          onMouseMove={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const left = e.clientX - rect.left < rect.width / 2;
                            setHoverRating(left ? n - 0.5 : n);
                          }}
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            const left = e.clientX - rect.left < rect.width / 2;
                            setReviewRating(left ? n - 0.5 : n);
                          }}
                          className="relative p-0.5 hover:scale-110 transition"
                          title={`${n} étoile(s)`}
                        >
                          <Star
                            className={`w-6 h-6 ${
                              full ? "fill-[#d4a373] text-[#d4a373]" : "text-[#d4a373]/30"
                            }`}
                          />
                          {half && (
                            <StarHalf className="absolute inset-0.5 w-6 h-6 fill-[#d4a373] text-[#d4a373]" />
                          )}
                        </button>
                      );
                    })}
                    <span className="ml-1 text-sm font-semibold text-[#8b5a2b]">
                      {(hoverRating ?? reviewRating).toFixed(1)}
                    </span>
                  </div>
                  <textarea
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    rows={4}
                    placeholder="Qu'avez-vous pensé de ce modèle ?"
                    className="mt-4 w-full px-3 py-2 rounded-xl border border-[#e8a0a0]/30 text-sm text-[#2a1d13] focus:outline-none focus:border-[#c97b7b] resize-y"
                  />
                  <button
                    onClick={submitReview}
                    disabled={!reviewText.trim() || reviewSaving}
                    className="mt-3 w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm disabled:opacity-50"
                  >
                    {reviewSaving ? "Envoi..." : "Envoyer mon avis"}
                  </button>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {cancelTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative w-full max-w-sm rounded-3xl bg-white dark:bg-[#0a0604] p-6 text-center"
            >
              <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-500 flex items-center justify-center">
                <X className="w-6 h-6" />
              </div>
              <h3 className="mt-3 font-display text-lg font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                Annuler la commande ?
              </h3>
              <p className="mt-1 text-sm text-[#6b5a4a] dark:text-[#a89880]">
                Commande {cancelTarget.tracking_code || `#${cancelTarget.id}`} — l&apos;état passera à
                « Annulé ».
              </p>
              <p className="mt-2 text-xs text-red-500">
                {(cancelTarget.avance_payer || 0) > 0
                  ? `${formatAriary(cancelTarget.avance_payer)} déjà payés ne seront pas remboursés.`
                  : "Aucun remboursement ne sera effectué."}
              </p>
              <p className="mt-1 text-[11px] text-[#6b5a4a] dark:text-[#a89880]">
                Cette action est irréversible.
              </p>
              <div className="mt-5 flex gap-2">
                <button
                  onClick={() => setCancelTarget(null)}
                  className="flex-1 py-2.5 rounded-full glass text-[#6b5a4a] dark:text-[#a89880] font-semibold text-sm"
                >
                  Garder
                </button>
                <button
                  onClick={cancelOrder}
                  disabled={cancelling}
                  className="flex-1 py-2.5 rounded-full bg-red-500 text-white font-semibold text-sm disabled:opacity-50"
                >
                  {cancelling ? "Annulation..." : "Annuler la commande"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {payTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              className="relative w-full max-w-md rounded-3xl bg-white dark:bg-[#0a0604] p-6"
            >
              <button
                onClick={() => setPayTarget(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
              <h3 className="font-display text-lg font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                Paiement
              </h3>
              <p className="text-xs text-[#6b5a4a] dark:text-[#a89880] mt-0.5">
                Commande {payTarget.tracking_code || `#${payTarget.id}`}
              </p>

              {(() => {
                const remaining = Math.max(
                  0,
                  (payTarget.prix_total || 0) - (payTarget.avance_payer || 0)
                );
                const payMin = Math.min(remaining, Math.max(300, Math.ceil(remaining / 3)));
                const payValue = Math.min(Math.max(payAmount || remaining, 300), remaining);
                return (
                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl bg-[#f0e0d4] dark:bg-[#050302] px-3 py-2">
                      <span className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Reste à payer</span>
                      <span className="font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                        {formatAriary(remaining)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                        Montant
                      </span>
                      <span className="font-display text-lg font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                        {formatAriary(payValue)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={payMin}
                      max={remaining}
                      step={1}
                      value={payValue}
                      onChange={(e) => setPayAmount(Number(e.target.value))}
                      className="w-full accent-[#c97b7b]"
                    />
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                      <span>Min {formatAriary(payMin)}</span>
                      <input
                        type="number"
                        value={payAmount || remaining}
                        onChange={(e) => setPayAmount(Number(e.target.value))}
                        onBlur={(e) => {
                          const v = Number(e.target.value);
                          setPayAmount(
                            Math.min(Math.max(Number.isNaN(v) ? 300 : v, payMin), remaining)
                          );
                        }}
                        className="w-28 px-2 py-1 rounded-lg bg-white dark:bg-[#0a0604] border border-[#e8a0a0]/30 text-right text-xs"
                      />
                      <span>Max {formatAriary(remaining)}</span>
                    </div>
                    {payError && <p className="text-xs text-red-500">{payError}</p>}
                    <button
                      onClick={() => payRemaining(payTarget)}
                      disabled={paying}
                      className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm disabled:opacity-50 inline-flex items-center justify-center gap-2"
                    >
                      {paying && <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />}
                      {paying ? "Paiement..." : `Payer ${formatAriary(payValue)} avec Papi`}
                    </button>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}