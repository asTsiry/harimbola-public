"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, Info, Loader2, AlertCircle, Pencil } from "lucide-react";
import Image from "next/image";
import { useCart } from "@/components/CartProvider";
import { formatAriary } from "@/lib/mockData";
import { API_URL } from "@/lib/api";
import PhoneInput from "@/components/PhoneInput";
import { MG_PHONE_REGEX } from "@/components/PhoneInput";
import dynamic from "next/dynamic";

const LocationPicker = dynamic(() => import("@/components/LocationPicker"), { ssr: false });

export default function CheckoutModal() {
  const { clear, total } = useCart();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [done, setDone] = useState(false);
  const [orderType, setOrderType] = useState<"recup" | "livraison">("recup");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState("");
  const [payAmount, setPayAmount] = useState(0);
  const [searchAddr, setSearchAddr] = useState("");
  const [contact, setContact] = useState({ firstName: "", lastName: "", email: "", phone: "" });
  const [editContact, setEditContact] = useState(true);
  const contactValid = Boolean(
    contact.firstName.trim() &&
      contact.lastName.trim() &&
      MG_PHONE_REGEX.test(contact.phone.replace(/^\+?261/, "").replace(/^0/, ""))
  );

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const raw = localStorage.getItem("harimbola_contact");
        if (raw) {
          const c = JSON.parse(raw);
          if (c?.firstName || c?.phone) {
            setContact({ firstName: c.firstName || "", lastName: c.lastName || "", email: c.email || "", phone: c.phone || "" });
            setEditContact(false);
          }
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);
  const [distance, setDistance] = useState<number | null>(null);
  const [commandeId, setCommandeId] = useState<number | null>(null);
  const [trackingCode, setTrackingCode] = useState<string | null>(null);
  const [orderTotal, setOrderTotal] = useState(0);
  const [config, setConfig] = useState<{ minFee: number; surcharge: number; freeKm: number }>({ minFee: 10000, surcharge: 1000, freeKm: 10 });

  useEffect(() => {
    (async () => {
      try {
        const [minFee, surcharge, freeKm] = await Promise.all([
          fetch(`${API_URL}/config/delivery_min_fee`).then((r) => r.json()),
          fetch(`${API_URL}/config/delivery_surcharge_per_km`).then((r) => r.json()),
          fetch(`${API_URL}/config/delivery_free_km`).then((r) => r.json()),
        ]);
        setConfig({
          minFee: Number(minFee?.value ?? 10000),
          surcharge: Number(surcharge?.value ?? 1000),
          freeKm: Number(freeKm?.value ?? 10),
        });
      } catch {
        // keep defaults
      }
    })();
  }, []);

  const deliveryFee = distance == null
    ? 0
    : distance <= config.freeKm
    ? config.minFee
    : config.minFee + Math.ceil(distance - config.freeKm) * config.surcharge;

  const hasDelivery = orderType === "livraison";
  const totalToPay = orderTotal + (hasDelivery ? deliveryFee : 0);
  const minPay = Math.min(totalToPay, Math.max(300, Math.ceil(totalToPay / 3)));
  const pay = Math.min(Math.max(payAmount || totalToPay, minPay), totalToPay);

  useEffect(() => {
    const handler = async (e: Event) => {
      const detail = (e as CustomEvent).detail as
        | { type?: "recup" | "livraison"; date?: string; time?: string; commandeId?: number; trackingCode?: string; total?: number }
        | undefined;
      setOpen(true);
      setStep(1);
      setLocation(null);
      setDone(false);
      setOrderType(detail?.type || "recup");
      // the commande is already created when "Passer la commande" is clicked
      setCommandeId(detail?.commandeId ?? null);
      setTrackingCode(detail?.trackingCode ?? null);
      setOrderTotal(detail?.total ?? total);
      setPayAmount(detail?.total ?? total);
    };
    window.addEventListener("open-checkout", handler);
    return () => window.removeEventListener("open-checkout", handler);
  }, [total]);

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      >
        <motion.div
          initial={{ scale: 0.92, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.92, opacity: 0, y: 20 }}
          className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-[#0a0604] shadow-2xl p-6"
        >
          <button
            onClick={() => setOpen(false)}
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {done ? (
            <div className="text-center py-10">
              <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white text-3xl">
                ✓
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                Commande confirmée !
              </h3>
              <p className="mt-2 text-sm text-[#6b5a4a] dark:text-[#a89880]">
                Merci pour votre commande.
              </p>
              {trackingCode && (
                <p className="mt-3 text-sm font-semibold text-[#8b5a2b] dark:text-[#d4a373]">
                  Code de suivi : <span className="font-mono">{trackingCode}</span>
                </p>
              )}
              <button
                onClick={() => {
                  clear();
                  setOpen(false);
                }}
                className="mt-6 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm"
              >
                Fermer
              </button>
            </div>
          ) : (
            <>
              <h3 className="font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                {step === 1 && hasDelivery
                  ? "Lieu de livraison"
                  : "Paiement"}
              </h3>

              {step === 1 && hasDelivery && (
                <div className="mt-5 space-y-4">
                  <div className="flex items-start gap-2">
                    <Info className="shrink-0 w-7 h-7 text-[#c97b7b] dark:text-[#e8a0a0]" />
                    <p className="text-xs italic text-[#6b5a4a] dark:text-[#a89880]">
                      Nous avons tenté de récupérer votre position. Veuillez ajuster le point exact sur la carte, ou rechercher un autre lieu, puis confirmer le lieu de livraison.
                    </p>
                  </div>
                  <LocationPicker
                    value={location}
                    onChange={setLocation}
                    address={searchAddr}
                    onAddressChange={setSearchAddr}
                    onDistanceChange={setDistance}
                  />
                  {hasDelivery && (
                    <div className="bg-[#f0e0d4] dark:bg-[#050302] rounded-2xl px-4 py-3 flex items-center justify-between">
                      <div>
                        <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                          Frais de livraison estimés
                        </div>
                        <div className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                          Distance depuis notre boutique: ~{distance?.toFixed(2) ?? "0"} km
                        </div>
                      </div>
                      <div className="font-display text-lg font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                        {formatAriary(deliveryFee)}
                      </div>
                    </div>
                  )}
                  <div className="flex gap-3">
                    <button
                      onClick={() => setOpen(false)}
                      className="flex-1 py-2.5 rounded-full glass text-[#8b5a2b] dark:text-[#d4a373] font-semibold text-sm"
                    >
                      Annuler
                    </button>
                    <button
                      onClick={() => {
                        setStep(2);
                        setPayAmount(orderTotal + deliveryFee);
                        // persist the delivery fee as soon as the place is confirmed
                        if (commandeId != null) {
                          fetch(`${API_URL}/commandes/${commandeId}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              adresse_livraison: searchAddr || undefined,
                              frais_livraison: deliveryFee,
                              prix_total: orderTotal + deliveryFee,
                            }),
                          }).catch(() => {});
                        }
                      }}
                      disabled={!location}
                      className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm disabled:opacity-50"
                    >
                      Confirmer le lieu de livraison
                    </button>
                  </div>
                </div>
              )}

              {(step === 2 || !hasDelivery) && (
                <div className="mt-5">
                  {paying ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Loader2 className="w-12 h-12 animate-spin text-[#c97b7b] dark:text-[#e8a0a0]" />
                      <h4 className="mt-4 font-display text-lg font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                        Paiement en cours
                      </h4>
                      <p className="mt-2 text-sm text-[#6b5a4a] dark:text-[#a89880] max-w-xs">
                        Une fenêtre de paiement a été ouverte. Complétez le
                        paiement dans cette fenêtre pour continuer.
                      </p>
                      <button
                        onClick={() => setPaying(false)}
                        className="mt-6 px-6 py-2.5 rounded-full glass text-[#6b5a4a] dark:text-[#a89880] font-semibold text-sm"
                      >
                        Annuler
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-4">
                        <div className="space-y-3">
                          <p className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                            Payez par mobile money (Airtel Money, MVola, Orange Money) ou carte bancaire. Vous serez redirigé vers Papi pour finaliser le paiement.
                          </p>
                          {editContact ? (
                            <>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                                    Prénom <span className="text-red-500">*</span>
                                  </label>
                                  <input
                                    value={contact.firstName}
                                    onChange={(e) => setContact({ ...contact, firstName: e.target.value })}
                                    placeholder="Jean"
                                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b] capitalize"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                                    Nom <span className="text-red-500">*</span>
                                  </label>
                                  <input
                                    value={contact.lastName}
                                    onChange={(e) => setContact({ ...contact, lastName: e.target.value })}
                                    placeholder="Dupont"
                                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b] capitalize"
                                  />
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-3">
                                <div>
                                  <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                                    Email
                                  </label>
                                  <input
                                    type="email"
                                    value={contact.email}
                                    onChange={(e) => setContact({ ...contact, email: e.target.value })}
                                    placeholder="john@example.com"
                                    className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
                                  />
                                </div>
                                <div>
                                  <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                                    Téléphone <span className="text-red-500">*</span>
                                  </label>
                                  <PhoneInput
                                    value={contact.phone}
                                    onChange={(v) => setContact({ ...contact, phone: v })}
                                    required
                                  />
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => setEditContact(false)}
                                className="text-xs text-[#c97b7b] dark:text-[#e8a0a0] hover:underline"
                              >
                                Enregistrer les informations
                              </button>
                            </>
                          ) : (
                            <div className="relative bg-[#f0e0d4] dark:bg-[#050302] rounded-2xl p-4 pr-10">
                              <button
                                type="button"
                                onClick={() => setEditContact(true)}
                                className="absolute top-2 right-2 p-1.5 rounded-lg hover:bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373]"
                                title="Modifier"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3] capitalize">
                                {contact.firstName} {contact.lastName}
                              </div>
                              <div className="text-xs text-[#6b5a4a] dark:text-[#a89880] mt-1">
                                {contact.phone}
                              </div>
                              {contact.email && (
                                <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                                  {contact.email}
                                </div>
                              )}
                            </div>
                          )}
                          <div className="border-t border-[#e8a0a0]/20" />
                          <div className="rounded-2xl bg-[#f0e0d4] dark:bg-[#050302] p-3 space-y-2.5">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                Montant à payer
                              </span>
                              <span className="font-display text-lg font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                                {formatAriary(pay)}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={minPay}
                              max={totalToPay}
                              step={1}
                              value={pay}
                              onChange={(e) => setPayAmount(Number(e.target.value))}
                              className="w-full accent-[#c97b7b]"
                            />
                            <div className="flex items-center justify-between gap-2 text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                              <span>Min {formatAriary(minPay)}</span>
                              <input
                                type="number"
                                min={minPay}
                                max={totalToPay}
                                value={payAmount}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  setPayAmount(Number.isNaN(v) ? 0 : v);
                                }}
                                onBlur={(e) => {
                                  const v = Number(e.target.value);
                                  setPayAmount(Math.min(Math.max(Number.isNaN(v) ? minPay : v, minPay), totalToPay));
                                }}
                                className="w-28 px-2 py-1 rounded-lg bg-white dark:bg-[#0a0604] border border-[#e8a0a0]/30 text-right text-xs text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
                              />
                              <span>Max {formatAriary(totalToPay)}</span>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                onClick={() => setPayAmount(minPay)}
                                className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                                  pay === minPay
                                    ? "bg-[#c97b7b] text-white"
                                    : "bg-white dark:bg-[#0a0604] text-[#8b5a2b] dark:text-[#d4a373] border border-[#e8a0a0]/30"
                                }`}
                              >
                                Avance (1/3)
                              </button>
                              <button
                                type="button"
                                onClick={() => setPayAmount(totalToPay)}
                                className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                                  pay === totalToPay
                                    ? "bg-[#c97b7b] text-white"
                                    : "bg-white dark:bg-[#0a0604] text-[#8b5a2b] dark:text-[#d4a373] border border-[#e8a0a0]/30"
                                }`}
                              >
                                Payer le total
                              </button>
                            </div>
                            {pay < totalToPay && (
                              <p className="text-[11px] text-[#8b5a2b] dark:text-[#d4a373]">
                                Reste à payer après ce versement : {formatAriary(totalToPay - pay)}
                              </p>
                            )}
                          </div>
                          <table className="w-full text-sm">
                            <tbody>
                              <tr>
                                <td className="py-1 text-[#6b5a4a] dark:text-[#a89880]">
                                  Commande
                                </td>
                                <td className="py-1 text-right font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  {formatAriary(orderTotal)}
                                </td>
                              </tr>
                              {hasDelivery && (
                                <tr>
                                  <td className="py-1 text-[#6b5a4a] dark:text-[#a89880]">
                                    Livraison
                                  </td>
                                  <td className="py-1 text-right font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                    {distance != null ? formatAriary(deliveryFee) : "Calcul..."}
                                  </td>
                                </tr>
                              )}
                              <tr className="border-t border-[#e8a0a0]/20">
                                <td className="py-2 font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                                  Total à payer
                                </td>
                                <td className="py-2 text-right font-display text-lg font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                                  {formatAriary(orderTotal + (hasDelivery ? deliveryFee : 0))}
                                </td>
                              </tr>
                            </tbody>
                          </table>
                          {hasDelivery && (
                            <div className="bg-[#f0e0d4] dark:bg-[#050302] rounded-2xl px-4 py-3 flex items-center justify-between">
                              <div>
                                <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                                  Frais de livraison
                                </div>
                                <div className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                                  Distance depuis notre boutique: ~{distance?.toFixed(2) ?? "0"} km
                                </div>
                              </div>
                              <div className="font-display text-lg font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                                {formatAriary(deliveryFee)}
                              </div>
                            </div>
                          )}
                          <div className="flex items-center justify-center gap-2 text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                            Powered by
                            <Image
                              src="https://dashboard.papi.mg/images/logos/logo-dark.svg"
                              alt="Papi"
                              width={60}
                              height={16}
                              unoptimized
                              className="h-4 w-auto"
                            />
                          </div>
                        </div>
                      </div>
                      {!contactValid && (
                        <div className="flex items-center justify-center gap-1.5 text-xs text-red-500 mt-2">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Veuillez remplir le prénom, le nom et le téléphone pour payer.</span>
                        </div>
                      )}
                      {payError && (
                        <div className="flex items-center justify-center gap-1.5 text-xs text-red-500 mt-2">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>{payError}</span>
                        </div>
                      )}
                      <div className="flex justify-center mt-4">
                        <button
                          disabled={!contactValid}
                          onClick={async () => {
                            // save the real contact info on the anonymous user
                            try {
                              const raw = localStorage.getItem("harimbola_anon_user");
                              if (raw) {
                                const anon = JSON.parse(raw);
                                const fullName = `${contact.firstName} ${contact.lastName}`.trim();
                                await fetch(`${API_URL}/users/${anon.id}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({ name: fullName, contact: contact.phone, email: contact.email || undefined, adresse: searchAddr || undefined }),
                                });
                                localStorage.setItem(
                                  "harimbola_anon_user",
                                  JSON.stringify({ id: anon.id, name: fullName })
                                );
                              }
                            } catch {
                              // ignore
                            }
                            try {
                              localStorage.setItem("harimbola_contact", JSON.stringify(contact));
                            } catch {
                              // ignore
                            }
                            setEditContact(false);
                            setPayError("");

                            const reference = trackingCode || `HRB-${commandeId ?? 0}-${Date.now()}`;
                            const amount = pay;

                            // Open the popup synchronously to keep the user gesture
                            const paymentWindow = window.open(
                              "about:blank",
                              "payment-form-window",
                              "width=500,height=700"
                            );
                            if (!paymentWindow) {
                              setPayError("La fenêtre de paiement a été bloquée par le navigateur.");
                              return;
                            }

                            setPaying(true);
                            let papi: { paymentLink?: string; form_origin?: string } | null = null;
                            try {
                              const res = await fetch(`${API_URL}/papi/payment-links`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  reference,
                                  amount,
                                  clientName: `${contact.firstName} ${contact.lastName}`.trim(),
                                  description: `Commande ${reference}`,
                                  commande_id: commandeId ?? undefined,
                                  payerEmail: contact.email || undefined,
                                  payerPhone: contact.phone || undefined,
                                }),
                              });
                              const data = await res.json().catch(() => ({}));
                              if (!res.ok || !data.paymentLink) {
                                throw new Error(data.detail || "Paiement indisponible pour le moment.");
                              }
                              papi = data;
                            } catch (err) {
                              paymentWindow.close();
                              setPaying(false);
                              setPayError(err instanceof Error ? err.message : "Erreur de paiement.");
                              return;
                            }

                            if (!papi?.paymentLink) {
                              paymentWindow.close();
                              setPaying(false);
                              setPayError("Lien de paiement indisponible.");
                              return;
                            }
                            const PAPI_ORIGIN = papi.form_origin || "https://payment-form.papi.mg";
                            paymentWindow.location.href = papi.paymentLink;

                            let paymentSuccess = false;
                            const handler = async (event: MessageEvent) => {
                              if (event.origin !== PAPI_ORIGIN) return;
                              if (event.source !== paymentWindow) return;
                              if (!event.data || event.data.type !== "PAYMENT_STATUS") return;
                              if (paymentSuccess) return;
                              paymentSuccess = true;
                              window.removeEventListener("message", handler);
                              clearInterval(checkClosed);

                              // confirm the outcome server-side (the callback may not reach localhost)
                              let paid = false;
                              let reached = false;
                              for (let attempt = 0; attempt < 6 && !paid; attempt += 1) {
                                try {
                                  const check = await fetch(
                                    `${API_URL}/papi/payment-links/${encodeURIComponent(reference)}`
                                  );
                                  if (check.ok) {
                                    reached = true;
                                    const status = await check.json();
                                    paid =
                                      status.paymentStatus === "SUCCESS" ||
                                      status.linkStatus === "PAID";
                                  }
                                } catch {
                                  // try again
                                }
                                if (!paid && attempt < 5) {
                                  await new Promise((r) => setTimeout(r, 1500));
                                }
                              }
                              // if Papi could not be reached at all, trust the popup signal
                              if (!reached) paid = true;

                              setPaying(false);
                              if (!paid) {
                                setPayError("Le paiement n'a pas été confirmé. Veuillez réessayer.");
                                return;
                              }
                              if (commandeId != null) {
                                fetch(`${API_URL}/commandes/${commandeId}`, {
                                  method: "PUT",
                                  headers: { "Content-Type": "application/json" },
                                  body: JSON.stringify({
                                    adresse_livraison: searchAddr || undefined,
                                    frais_livraison: hasDelivery ? deliveryFee : 0,
                                    prix_total: totalToPay,
                                    user_id: (() => {
                                      try {
                                        const raw = localStorage.getItem("harimbola_anon_user");
                                        return raw ? JSON.parse(raw).id || undefined : undefined;
                                      } catch {
                                        return undefined;
                                      }
                                    })(),
                                  }),
                                }).catch(() => {});
                              }
                              setDone(true);
                            };
                            window.addEventListener("message", handler);
                            const checkClosed = setInterval(() => {
                              if (paymentWindow.closed) {
                                clearInterval(checkClosed);
                                window.removeEventListener("message", handler);
                                setPaying(false);
                              }
                            }, 1000);
                          }}
                          className="px-10 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm hover:shadow transition disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          Payer {formatAriary(pay)}
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}