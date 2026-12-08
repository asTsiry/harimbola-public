"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Star, StarHalf, Quote } from "lucide-react";
import Image from "next/image";
import { mediaUrl } from "@/lib/mockData";
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

type Testimonial = { id: number; name: string; text: string; rating: number };

const SLOTS = 3;

export default function Testimonials() {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [slots, setSlots] = useState<Testimonial[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      fetch(`${API_URL}/testimonials/`)
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => {
          if (!cancelled) setTestimonials(data || []);
        })
        .catch(() => {});
    };
    load();
    window.addEventListener("harimbola:realtime", load);
    return () => {
      cancelled = true;
      window.removeEventListener("harimbola:realtime", load);
    };
  }, []);

  // initial slots
  useEffect(() => {
    const t = setTimeout(() => setSlots(testimonials.slice(0, SLOTS)), 0);
    return () => clearTimeout(t);
  }, [testimonials]);

  // one card rotates every 5s, so each testimonial stays ~15s, staggered
  useEffect(() => {
    if (testimonials.length <= 1) return;
    let step = 0;
    const timer = setInterval(() => {
      const slot = step % Math.min(SLOTS, testimonials.length);
      step += 1;
      setSlots((prev) => {
        if (prev.length === 0) return prev;
        const others = prev.filter((_, i) => i !== slot);
        const candidates = testimonials.filter((t) => !others.some((o) => o.id === t.id));
        if (candidates.length === 0) return prev;
        const pick = candidates[Math.floor(Math.random() * candidates.length)];
        const next = [...prev];
        next[slot] = pick;
        return next;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [testimonials]);

  return (
    <section className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image src={mediaUrl("/media/bg/bg3.jpg")} alt="" fill sizes="100vw" className="object-cover opacity-15 dark:opacity-8 blur-sm scale-110" />
        <div className="absolute inset-0 bg-[#f0e0d4]/80 dark:bg-[#0a0604]/80" />
      </div>
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <p className="text-[#c97b7b] dark:text-[#e8a0a0] uppercase tracking-[0.3em] text-sm mb-3">
            Témoignages
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
            Ils ont <span className="gradient-text">adoré</span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6">
          {slots.map((t, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="relative bg-white dark:bg-[#1a120b] rounded-3xl p-6 shadow-lg border border-[#e8a0a0]/20 card-hover"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.6 }}
                >
              <Quote className="absolute top-5 right-5 w-8 h-8 text-[#e8a0a0]/30" />
              <div className="flex gap-1 mb-4">
                {[1, 2, 3, 4, 5].map((n) => {
                  const full = t.rating >= n;
                  const half = !full && t.rating >= n - 0.5;
                  return (
                    <span key={n} className="relative">
                      <Star
                        className={`w-4 h-4 ${
                          full ? "fill-[#d4a373] text-[#d4a373]" : "text-[#d4a373]/30"
                        }`}
                      />
                      {half && (
                        <StarHalf className="absolute inset-0 w-4 h-4 fill-[#d4a373] text-[#d4a373]" />
                      )}
                    </span>
                  );
                })}
              </div>
              <p className="text-[#6b5a4a] dark:text-[#a89880] text-sm leading-relaxed">
                « {t.text} »
              </p>
              <div className="mt-5 flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white font-bold">
                  {t.name[0]}
                </div>
                <div className="font-semibold text-[#2a1d13] dark:text-[#f5e9d3] text-sm">
                  {t.name}
                </div>
              </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          ))}
          {slots.length === 0 && (
            <p className="col-span-full text-center text-sm text-[#6b5a4a] dark:text-[#a89880]">
              Aucun témoignage pour le moment.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}