"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useState } from "react";
import { Award, Heart, Sparkles, Truck } from "lucide-react";
import Image from "next/image";
import { mediaUrl } from "@/lib/mockData";
import { API_URL } from "@/lib/api";

const features = [
  {
    icon: <Sparkles className="w-6 h-6" />,
    title: "100% personnalisé",
    text: "Nom, texte sacré, photo, animation — on réalise votre gâteau selon vos envies.",
  },
  {
    icon: <Heart className="w-6 h-6" />,
    title: "Fait avec amour",
    text: "Chaque création est préparée à la main, avec des ingrédients de qualité.",
  },
  {
    icon: <Award className="w-6 h-6" />,
    title: "Savoir-faire artisanal",
    text: "Des recettes éprouvées et un sens du détail pour des résultats bluffants.",
  },
  {
    icon: <Truck className="w-6 h-6" />,
    title: "Livraison soignée",
    text: "Emballage sécurisé et livraison à domicile dans la région.",
  },
];

const DEFAULT_ABOUT_IMAGES = [
  "/media/img/2.png",
  "/media/img/1.png",
  "/media/img/1r.png",
  "/media/img/backWelcome.png",
];

const resolveImage = (value: string) =>
  value.startsWith("/") ? value : `/media/upload/${value}`;

export default function About() {
  const [imageIndex, setImageIndex] = useState(0);
  const [images, setImages] = useState<string[]>(DEFAULT_ABOUT_IMAGES);
  const [intervalSec, setIntervalSec] = useState(10);

  useEffect(() => {
    const loadImages = () => {
      fetch(`${API_URL}/config/slideshow_interval`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          const v = Number(d?.value);
          if (!Number.isNaN(v) && v > 0) setIntervalSec(v);
        })
        .catch(() => {});
      fetch(`${API_URL}/config/about_images`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          const value = data?.value;
          if (Array.isArray(value) && value.length > 0) {
            setImages(value.map((v: string) => resolveImage(v)));
            setImageIndex(0);
          }
        })
        .catch(() => {});
    };
    loadImages();
    window.addEventListener("harimbola:realtime", loadImages);
    return () => window.removeEventListener("harimbola:realtime", loadImages);
  }, []);

  useEffect(() => {
    if (images.length <= 1) return;
    const timer = setInterval(() => {
      setImageIndex((i) => (i + 1) % images.length);
    }, Math.max(1, intervalSec) * 1000);
    return () => clearInterval(timer);
  }, [images, intervalSec]);

  return (
    <section id="apropos" className="relative py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image src={mediaUrl("/media/bg/bg4.jpg")} alt="" fill sizes="100vw" className="object-cover opacity-15 dark:opacity-8 blur-sm scale-110" />
        <div className="absolute inset-0 bg-[#f0e0d4]/80 dark:bg-[#0a0604]/80" />
      </div>
      <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-10 items-center">
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative"
        >
          <div className="relative aspect-[4/5] rounded-3xl overflow-hidden glass">
            <AnimatePresence mode="sync">
              <motion.div
                key={images[imageIndex]}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1 }}
                className="absolute inset-0"
              >
                <Image
                  src={mediaUrl(images[imageIndex])}
                  alt="Hari'mbola atelier"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </motion.div>
            </AnimatePresence>
            <div className="absolute inset-0 bg-gradient-to-t from-[#2a1d13]/40 dark:from-[#000000]/70 to-transparent pointer-events-none" />

            <div className="absolute bottom-4 left-4 flex items-center gap-1.5">
              {images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  onClick={() => setImageIndex(i)}
                  aria-label={`Image ${i + 1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    i === imageIndex ? "w-6 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"
                  }`}
                />
              ))}
            </div>

            <div className="absolute top-4 left-4 glass rounded-full px-3 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#8b5a2b] dark:text-[#d4a373]">
              <Sparkles className="w-3.5 h-3.5" /> Fait main
            </div>
          </div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="absolute -bottom-6 -right-6 glass rounded-2xl px-6 py-4 shadow-xl"
          >
            <div className="font-display text-3xl font-bold text-[#8b5a2b] dark:text-[#d4a373]">
              7+
            </div>
            <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">catégories de fêtes</div>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <p className="text-[#d4a373] uppercase tracking-[0.3em] text-sm mb-3">
            À propos
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            Hari&apos;mbola, <br />
            <span className="gradient-text">l&apos;art du gâteau sur mesure</span>
          </h2>
          <p className="mt-6 text-[#6b5a4a] dark:text-[#a89880] leading-relaxed">
            Hari&apos;mbola est une pâtisserie artisanale dédiée à transformer vos
            moments précieux en souvenirs gourmands. Mariage, fiançailles,
            anniversaire d&apos;enfant, Noël, Saint-Valentin — nous créons des gâteaux
            personnalisés selon vos photos, vos textes et vos envies.
          </p>
          <p className="mt-4 text-[#6b5a4a] dark:text-[#a89880] leading-relaxed">
            De la « Montagne de Chocolat » pour les amateurs de chocolat à la
            « Bible dorée » pour vos fiançailles, chaque création est pensée pour
            émouvoir. Choisissez votre portion, votre décoration, et laissez-nous
            faire le reste.
          </p>

          <div className="mt-10 grid sm:grid-cols-2 gap-4">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 }}
                className="glass rounded-2xl p-4 card-hover"
              >
                <div className="text-[#8b5a2b] dark:text-[#d4a373] mb-3">{f.icon}</div>
                <h3 className="font-display text-lg font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                  {f.title}
                </h3>
                <p className="mt-1 text-sm text-[#6b5a4a] dark:text-[#a89880]">{f.text}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}