/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { motion } from "framer-motion";
import { fetchCategories, fetchCatalogues } from "@/lib/api";
import { mediaUrl } from "@/lib/mockData";
import { useEffect, useState } from "react";
import { Cake, Heart, Baby, Snowflake, Sparkles, Cookie, GlassWater } from "lucide-react";
import Image from "next/image";

const icons: Record<number, React.ReactNode> = {
  1: <Heart className="w-6 h-6" />,
  2: <Cake className="w-6 h-6" />,
  3: <Baby className="w-6 h-6" />,
  4: <Snowflake className="w-6 h-6" />,
  5: <Sparkles className="w-6 h-6" />,
  6: <Cookie className="w-6 h-6" />,
  7: <GlassWater className="w-6 h-6" />,
};

const accents = [
  "text-[#c97b7b] bg-[#e8a0a0]/15",
  "text-[#b07a3a] bg-[#d4a373]/15",
  "text-[#c97b7b] bg-[#e8a0a0]/15",
  "text-[#8b5a2b] bg-[#d4a373]/20",
  "text-[#c97b7b] bg-[#e8a0a0]/15",
  "text-[#b07a3a] bg-[#d4a373]/15",
  "text-[#c97b7b] bg-[#e8a0a0]/15",
];

const cardImages = [
  mediaUrl("/media/bg/bg1.jpg"),
  mediaUrl("/media/bg/bg2.jpg"),
  mediaUrl("/media/bg/bg3.jpg"),
  mediaUrl("/media/bg/bg4.jpg"),
  mediaUrl("/media/bg/bg5.jpg"),
  mediaUrl("/media/gen/montagne.jpg"),
  mediaUrl("/media/gen/love.jpg"),
];

export default function Categories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [cakes, setCakes] = useState<any[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cats, catas] = await Promise.all([fetchCategories(), fetchCatalogues()]);
        if (cancelled) return;
        setCategories((cats || []).map((c: any) => ({ id: c.id, nom: c.categorie })));
        setCakes(
          (catas || []).map((c: any) => ({
            id: c.id,
            titre: c.titre,
            description: c.description,
            prixPortion: c.prix_portion,
            photo: (c.photos && c.photos[0]) ? `/media/upload/products_pic/${c.photos[0]}` : `/media/upload/products_pic/${c.photo}`,
            photos: (c.photos && c.photos.length ? c.photos : [c.photo]).map((p: string) => `/media/upload/products_pic/${p}`),
            categorieId: c.categorie_id,
            portions: (c.portions || []).map((p: any) => Number(p.nb_portion)),
            likes: 0,
            dislikes: 0,
          }))
        );
      } catch {
        // no mock fallback
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image src={mediaUrl("/media/bg/bg1.jpg")} alt="" fill sizes="100vw" className="object-cover opacity-15 dark:opacity-8 blur-sm scale-110" />
        <div className="absolute inset-0 bg-[#f0e0d4]/80 dark:bg-[#0a0604]/80" />
      </div>
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10"
        >
          <div>
            <p className="text-[#c97b7b] dark:text-[#e8a0a0] uppercase tracking-[0.3em] text-sm mb-2">
              Nos univers
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
              Une catégorie pour <span className="gradient-text">chaque fête</span>
            </h2>
          </div>
          <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] max-w-sm">
            Du mariage à la Saint-Valentin, en passant par les anniversaires
            d&apos;enfants — explorez nos créations par thème.
          </p>
        </motion.div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.map((c, i) => (
            <motion.a
              href="#catalogue"
              key={c.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              className="group relative overflow-hidden glass rounded-3xl p-6 flex flex-col items-start gap-4 min-h-[140px] card-hover cursor-pointer border border-transparent hover:border-[#e8a0a0]/40 dark:hover:border-[#e8a0a0]/30 transition"
            >
              <div className="absolute inset-0">
                <Image
                  src={cardImages[i % cardImages.length]}
                  alt=""
                  fill
                  sizes="(max-width: 768px) 50vw, 25vw"
                  className="object-cover blur-[2px] scale-110 group-hover:blur-none group-hover:scale-125 transition duration-700"
                  style={{ maskImage: "linear-gradient(315deg, rgba(0,0,0,0.9) -25%, rgba(0,0,0,0.4) 35%, transparent 75%)", WebkitMaskImage: "linear-gradient(315deg, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.4) 35%, transparent 75%)" }}
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-br from-[#e8a0a0]/15 to-transparent dark:from-[#e8a0a0]/8" />
              <div
                className={`relative w-12 h-12 rounded-2xl flex items-center justify-center group-hover:scale-110 transition ${accents[i % accents.length]}`}
              >
                {icons[c.id]}
              </div>
              <div className="relative mt-auto">
                <span className="font-display text-base font-semibold text-[#2a1d13] dark:text-[#f5e9d3] drop-shadow-sm">
                  {c.nom}
                </span>
                <div className="text-xs text-[#6b5a4a] dark:text-[#a89880] mt-1">
                  {cakes.filter((k) => k.categorieId === c.id).length || 1} création
                  {cakes.filter((k) => k.categorieId === c.id).length > 1 ? "s" : ""}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    window.dispatchEvent(new CustomEvent("open-order", { detail: { model: c.nom } }));
                  }}
                  className="mt-2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-xs font-semibold"
                >
                  Commander
                </button>
              </div>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}