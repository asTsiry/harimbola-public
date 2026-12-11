"use client";

import { motion } from "framer-motion";
import { Mail, MapPin, Phone, Calendar, Send, CheckCircle2, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import Image from "next/image";
import { mediaUrl } from "@/lib/mockData";
import dynamic from "next/dynamic";
import PhoneInput from "@/components/PhoneInput";
import { API_URL } from "@/lib/api";
import { getOrCreateAnonUser } from "@/lib/identity";
const DateTimeInput = dynamic(() => import("@/components/DateTimeInput"), { ssr: false });

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [phone, setPhone] = useState("");
  const [msgName, setMsgName] = useState("");
  const [msgAddress, setMsgAddress] = useState("");
  const [msgText, setMsgText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [site, setSite] = useState({
    phone: "+261 34 46 381 28",
    email: "contact@harimbola.mg",
    address: "III AB 38 Ter F Andrononobe, Madagascar",
    hours: "Lun–Sam : 8h–18h",
    whatsapp: "",
    facebook: "",
    instagram: "",
    maps: "",
  });

  const submitMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgName.trim() || !msgText.trim()) return;
    setSending(true);
    setSendError("");
    try {
      let userId: number | null = null;
      try {
        const anon = await getOrCreateAnonUser(API_URL);
        userId = anon?.id || null;
      } catch {
        // ignore
      }
      const res = await fetch(`${API_URL}/messages/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: msgName.trim(),
          contact: phone || null,
          adresse: msgAddress || null,
          message: msgText.trim(),
          user_id: userId,
        }),
      });
      if (!res.ok) throw new Error();
      setSent(true);
    } catch {
      setSendError("Impossible d'envoyer le message. Veuillez réessayer.");
    } finally {
      setSending(false);
    }
  };
  const [rdvDate, setRdvDate] = useState("");
  const [rdvTime, setRdvTime] = useState("");
  const [rdvName, setRdvName] = useState("");
  const [rdvPhone, setRdvPhone] = useState("");
  const [rdvSent, setRdvSent] = useState(false);
  const [rdvSaving, setRdvSaving] = useState(false);
  const [rdvError, setRdvError] = useState("");

  useEffect(() => {
    const loadSite = () => {
      Promise.all(
        ["contact_phone", "contact_email", "contact_address", "site_hours", "contact_whatsapp", "contact_facebook", "contact_instagram", "contact_maps_url"].map(
          (key) =>
            fetch(`${API_URL}/config/${key}`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
        )
      ).then((rows) => {
        setSite((prev) => ({
          phone: rows[0]?.value || prev.phone,
          email: rows[1]?.value || prev.email,
          address: rows[2]?.value || prev.address,
          hours: rows[3]?.value || prev.hours,
          whatsapp: rows[4]?.value || prev.whatsapp,
          facebook: rows[5]?.value || prev.facebook,
          instagram: rows[6]?.value || prev.instagram,
          maps: rows[7]?.value || prev.maps,
        }));
      });
    };
    loadSite();
    window.addEventListener("harimbola:realtime", loadSite);
    return () => window.removeEventListener("harimbola:realtime", loadSite);
  }, []);

  // prefill the message form for the current visitor / logged-in user
  useEffect(() => {
    const t = setTimeout(async () => {
      try {
        const anon = await getOrCreateAnonUser(API_URL);
        if (!anon?.id) return;
        const res = await fetch(`${API_URL}/users/${anon.id}`);
        if (!res.ok) return;
        const u = await res.json();
        const displayName = u.name && !/^Visiteur\d+$/.test(u.name) ? u.name : "";
        setMsgName((prev) => prev || displayName);
        setPhone((prev) => prev || u.contact || "");
        setMsgAddress((prev) => prev || u.adresse || "");
        setRdvName((prev) => prev || displayName);
        setRdvPhone((prev) => prev || u.contact || "");
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);


  const submitRdv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rdvName.trim() || !rdvDate || !rdvTime) return;
    setRdvSaving(true);
    setRdvError("");
    try {
      const res = await fetch(`${API_URL}/rendezvous/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: rdvName.trim(),
          contact: rdvPhone || null,
          date: `${rdvDate}T${rdvTime}:00`,
        }),
      });
      if (!res.ok) throw new Error();
      setRdvSent(true);
    } catch {
      setRdvError("Impossible d'envoyer la demande. Veuillez réessayer.");
    } finally {
      setRdvSaving(false);
    }
  };

  return (
    <section id="contact" className="relative py-24 px-4 sm:px-6 lg:px-8 overflow-visible">
      <div className="absolute inset-0 -z-10">
        <Image src={mediaUrl("/media/bg/bg5.jpg")} alt="" fill sizes="100vw" className="object-cover opacity-15 dark:opacity-8 blur-sm scale-110" />
        <div className="absolute inset-0 bg-[#f0e0d4]/80 dark:bg-[#0a0604]/80" />
      </div>
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-14"
        >
          <p className="text-[#d4a373] uppercase tracking-[0.3em] text-sm mb-3">
            Contact
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold">
            Parlons de <span className="gradient-text">votre projet</span>
          </h2>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-10">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="glass rounded-3xl p-6"
          >
            <h3 className="font-display text-2xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] mb-6">
              Envoyez-nous un message
            </h3>
            {sent ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="w-12 h-12 text-[#8b5a2b] dark:text-[#d4a373] mb-4" />
                <p className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold">
                  Message envoyé !
                </p>
                <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] mt-2">
                  Nous vous répondrons très vite.
                </p>
                <button
                  onClick={() => {
                    setSent(false);
                    setMsgText("");
                  }}
                  className="mt-5 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#d4a373] to-[#8b5a2b] text-[#1a120b] font-semibold text-sm hover:shadow transition"
                >
                  Nouveau message
                </button>
              </div>
            ) : (
              <form onSubmit={submitMessage} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                      Nom <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      value={msgName}
                      onChange={(e) => setMsgName(e.target.value)}
                      placeholder="Votre nom"
                      className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#1a120b]/5 border border-[#d4a373]/20 text-[#2a1d13] dark:text-[#f5e9d3] placeholder:text-[#6b5a4a] dark:placeholder:text-[#a89880]/60 focus:outline-none focus:border-[#d4a373] capitalize"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                      Contact <span className="text-red-500">*</span>
                    </label>
                    <PhoneInput value={phone} onChange={setPhone} required />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                    Adresse
                  </label>
                  <input
                    value={msgAddress}
                    onChange={(e) => setMsgAddress(e.target.value)}
                    placeholder="Adresse"
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#1a120b]/5 border border-[#d4a373]/20 text-[#2a1d13] dark:text-[#f5e9d3] placeholder:text-[#6b5a4a] dark:placeholder:text-[#a89880]/60 focus:outline-none focus:border-[#d4a373]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    required
                    rows={5}
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Votre message"
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#1a120b]/5 border border-[#d4a373]/20 text-[#2a1d13] dark:text-[#f5e9d3] placeholder:text-[#6b5a4a] dark:placeholder:text-[#a89880]/60 focus:outline-none focus:border-[#d4a373] resize-y"
                  />
                </div>
                {sendError && <p className="text-xs text-red-500">{sendError}</p>}
                <button
                  type="submit"
                  disabled={sending || !msgName.trim() || !msgText.trim()}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#d4a373] to-[#8b5a2b] text-[#1a120b] font-semibold hover:shadow-[0_0_24px_rgba(212,163,115,0.5)] transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" /> {sending ? "Envoi..." : "Envoyer"}
                </button>
              </form>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            <div className="glass rounded-3xl p-6">
              <h3 className="font-display text-2xl font-bold text-[#2a1d13] dark:text-[#f5e9d3] mb-6">
                Prendre rendez-vous
              </h3>
              {rdvSent ? (
                <div className="flex flex-col items-center justify-center py-6 text-center">
                  <CheckCircle2 className="w-10 h-10 text-[#8b5a2b] dark:text-[#d4a373] mb-3" />
                  <p className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold">
                    Demande de rendez-vous envoyée !
                  </p>
                  <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] mt-1">
                    Nous vous confirmerons le créneau très vite.
                  </p>
                </div>
              ) : (
                <form onSubmit={submitRdv} className="space-y-4">
                  <div>
                    <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                      Nom <span className="text-red-500">*</span>
                    </label>
                    <input
                      required
                      value={rdvName}
                      onChange={(e) => setRdvName(e.target.value)}
                      placeholder="Votre nom"
                      className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#1a120b]/5 border border-[#d4a373]/20 text-[#2a1d13] dark:text-[#f5e9d3] placeholder:text-[#6b5a4a] dark:placeholder:text-[#a89880]/60 focus:outline-none focus:border-[#d4a373]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                      Contact
                    </label>
                    <PhoneInput value={rdvPhone} onChange={setRdvPhone} />
                  </div>
                  <DateTimeInput
                    date={rdvDate}
                    time={rdvTime}
                    onDateChange={setRdvDate}
                    onTimeChange={setRdvTime}
                    dateLabel="Date du RDV"
                    timeLabel="Heure du RDV"
                    required
                  />
                  {rdvError && <p className="text-xs text-red-500">{rdvError}</p>}
                  <button
                    type="submit"
                    disabled={!rdvName.trim() || !rdvDate || !rdvTime || rdvSaving}
                    className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl glass text-[#8b5a2b] dark:text-[#d4a373] font-semibold hover:bg-white dark:hover:bg-[#1a120b]/10 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Calendar className="w-4 h-4" />
                    {rdvSaving ? "Envoi..." : "Demander un rendez-vous"}
                  </button>
                </form>
              )}
            </div>

            <div className="glass rounded-3xl p-6 space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-full bg-[#d4a373]/15 flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373]">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Téléphone</div>
                  <div className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold">
                    {site.phone}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-full bg-[#d4a373]/15 flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373]">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Email</div>
                  <div className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold">
                    {site.email}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-full bg-[#d4a373]/15 flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373]">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Adresse</div>
                  {site.maps ? (
                    <a
                      href={site.maps}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold hover:text-[#8b5a2b] underline-offset-2 hover:underline"
                    >
                      {site.address}
                    </a>
                  ) : (
                    <div className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold">
                      {site.address}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-full bg-[#d4a373]/15 flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373]">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">Horaires</div>
                  <div className="text-[#2a1d13] dark:text-[#f5e9d3] font-semibold">
                    {site.hours}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}