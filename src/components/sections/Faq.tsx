"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HelpCircle, ChevronDown, Search, X } from "lucide-react";
import { API_URL } from "@/lib/api";

type Faq = { id: number; question: string; answer: string };

export default function Faq() {
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const load = () => {
      fetch(`${API_URL}/faqs/`)
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => setFaqs(data || []))
        .catch(() => {});
    };
    load();
    window.addEventListener("harimbola:realtime", load);
    return () => window.removeEventListener("harimbola:realtime", load);
  }, []);

  if (faqs.length === 0) return null;

  const filtered = faqs.filter((f) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return `${f.question} ${f.answer}`.toLowerCase().includes(q);
  });

  return (
    <section id="faq" className="relative py-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <p className="text-[#c97b7b] dark:text-[#e8a0a0] uppercase tracking-[0.3em] text-sm mb-3">
            FAQ
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
            Questions <span className="gradient-text">fréquentes</span>
          </h2>
        </motion.div>

        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#8b5a2b] dark:text-[#d4a373]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher une question…"
            className="w-full pl-12 pr-11 py-3.5 rounded-2xl bg-white dark:bg-[#0a0604] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] placeholder:text-[#6b5a4a] dark:placeholder:text-[#a89880] focus:outline-none focus:border-[#c97b7b] shadow-sm"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center"
              aria-label="Effacer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="space-y-3">
          {filtered.length === 0 && (
            <p className="text-center text-sm text-[#6b5a4a] dark:text-[#a89880] py-6">
              Aucune question ne correspond à « {query} ».
            </p>
          )}
          {filtered.map((f, i) => {
            const isOpen = open === f.id;
            return (
              <motion.div
                key={f.id}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="glass rounded-2xl overflow-hidden"
              >
                <button
                  onClick={() => setOpen(isOpen ? null : f.id)}
                  className="w-full flex items-center gap-3 px-4 py-4 text-left"
                >
                  <span className="w-9 h-9 rounded-full bg-[#e8a0a0]/20 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center shrink-0">
                    <HelpCircle className="w-4 h-4" />
                  </span>
                  <span className="flex-1 text-sm sm:text-base font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                    {f.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#8b5a2b] dark:text-[#d4a373] transition-transform ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                      className="overflow-hidden"
                    >
                      <p className="px-4 pb-4 pl-16 text-sm text-[#6b5a4a] dark:text-[#a89880] whitespace-pre-wrap">
                        {f.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
