/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { motion, AnimatePresence } from "framer-motion";
import { formatDateTime } from "@/lib/date";
import { useState, useMemo, useEffect } from "react";
import { formatAriary, imgFor, portions as allPortions } from "@/lib/mockData";
import { useCart, CartItem } from "@/components/CartProvider";
import { fetchCatalogues, fetchCategories } from "@/lib/api";
import { getOrCreateAnonUser, type AnonUser } from "@/lib/identity";
import { API_URL } from "@/lib/api";
import { mediaUrl } from "@/lib/mockData";
import { useScrollLock } from "@/lib/useScrollLock";
import dynamic from "next/dynamic";
const Dropdown = dynamic(() => import("@/components/Dropdown"), { ssr: false });

import {
  Heart,
  Frown,
  MessageCircle,
  ShoppingCart,
  Star,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  Upload,
} from "lucide-react";
import Image from "next/image";

export default function Catalog() {
  const { addItem, updateItem, removeItem } = useCart();
  const [filter, setFilter] = useState<number | "all">("all");
  const [cakes, setCakes] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [reactionCounts, setReactionCounts] = useState<Record<number, { likes: number; dislikes: number }>>({});
  const [commentCounts, setCommentCounts] = useState<Record<number, number>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [cats, catas] = await Promise.all([fetchCategories(), fetchCatalogues()]);
        if (cancelled) return;
        setCategories((cats || []).map((c: any) => ({ id: c.id, nom: c.categorie })));
        const mapped = (catas || []).map((c: any) => ({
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
        }));
        setCakes(mapped);
        // fetch reaction/comment counts
        try {
          const [rs, cs] = await Promise.all([
            fetch(`${API_URL}/reactions/`).then((r) => r.json()),
            fetch(`${API_URL}/commentaires/`).then((r) => r.json()),
          ]);
          if (cancelled) return;
          const rc: Record<number, { likes: number; dislikes: number }> = {};
          (rs || []).forEach((r: any) => {
            if (!rc[r.catalogue_id]) rc[r.catalogue_id] = { likes: 0, dislikes: 0 };
            if (r.type === "like") rc[r.catalogue_id].likes++;
            else if (r.type === "dislike") rc[r.catalogue_id].dislikes++;
          });
          setReactionCounts(rc);
          const cc: Record<number, number> = {};
          (cs || []).forEach((c: any) => {
            cc[c.catalogue_id] = (cc[c.catalogue_id] || 0) + 1;
          });
          setCommentCounts(cc);
        } catch {
          // ignore
        }
      } catch {
        // no mock fallback
        setCakes([]);
        setCategories([]);
      } finally {
        // done
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [imgIdx, setImgIdx] = useState(0);
  const [anonUser, setAnonUser] = useState<AnonUser | null>(null);
  const [apiComments, setApiComments] = useState<any[]>([]);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [likedComments, setLikedComments] = useState<Set<number>>(new Set());
  const [apiReactions, setApiReactions] = useState<{ likes: number; dislikes: number; mine: string | null }>({ likes: 0, dislikes: 0, mine: null });
  const [orderCake, setOrderCake] = useState<number | null>(null);
  const [orderOpen, setOrderOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  useScrollLock(Boolean(selectedId) || orderOpen || orderCake != null || confirmDiscard);
  const [orderModel, setOrderModel] = useState<string>("");
  const [orderPrix, setOrderPrix] = useState<number>(4000);

  const [orderPortion, setOrderPortion] = useState<number | null>(null);
  const [portionCustom, setPortionCustom] = useState(false);
  const [customPortion, setCustomPortion] = useState<number>(6);
  const effectivePortion = portionCustom ? customPortion : orderPortion;
  const [orderQty, setOrderQty] = useState(1);
  const [orderDetails, setOrderDetails] = useState("");
  const [orderPhoto, setOrderPhoto] = useState<string | null>(null);
  const [orderPhotoPreview, setOrderPhotoPreview] = useState<string | null>(null);

  const uploadOrderPhoto = async (f: File) => {
    setOrderPhotoPreview(URL.createObjectURL(f));
    try {
      const fd = new FormData();
      fd.append("file", f);
      const res = await fetch(`${API_URL}/upload/`, { method: "POST", body: fd });
      if (res.ok) {
        const data = await res.json();
        setOrderPhoto(data.filename);
        return;
      }
    } catch {
      // fall back to the file name below
    }
    setOrderPhoto(f.name);
  };
  const [orderType, setOrderType] = useState<"recup" | "livraison">("recup");
  const [orderDate, setOrderDate] = useState("");
  const [orderTime, setOrderTime] = useState("");

  const [orderContact, setOrderContact] = useState("");
  const [orderAvance, setOrderAvance] = useState("");
  const [orderDone, setOrderDone] = useState(false);
  const [comment, setComment] = useState("");
  const [descExpanded, setDescExpanded] = useState(false);

  const filtered = useMemo(
    () => (filter === "all" ? cakes : cakes.filter((c) => c.categorieId === filter)),
    [filter, cakes]
  );

  const selected = useMemo(
    () => (selectedId == null ? null : cakes.find((c) => c.id === selectedId) ?? null),
    [selectedId, cakes]
  );

  const selectedIdx = useMemo(
    () => (selected ? filtered.findIndex((c) => c.id === selected.id) : -1),
    [selected, filtered]
  );

  useEffect(() => {
    if (!selected) return;
    const id = setInterval(() => {
      setImgIdx((i) => (i >= selected.photos.length - 1 ? 0 : i + 1));
    }, 4000);
    return () => clearInterval(id);
  }, [selected]);

  // anonymous identity
  useEffect(() => {
    getOrCreateAnonUser(API_URL).then(setAnonUser);
  }, []);

  // fetch comments & reactions when a cake is selected
  useEffect(() => {
    if (!selectedId) return;
    let cancelled = false;
    (async () => {
      try {
        const [cs, rs] = await Promise.all([
          fetch(`${API_URL}/commentaires/?catalogue_id=${selectedId}`).then((r) => r.json()),
          fetch(`${API_URL}/reactions/?catalogue_id=${selectedId}`).then((r) => r.json()),
        ]);
        if (cancelled) return;
        setApiComments(cs || []);
        const likes = (rs || []).filter((r: any) => r.type === "like" || r.type === "delicieux").length;
        const dislikes = (rs || []).filter((r: any) => r.type === "dislike" || r.type === "pas_trop").length;
        const mine = (rs || []).find((r: any) => anonUser && r.user_id === anonUser.id)?.type ?? null;
        setApiReactions({ likes, dislikes, mine });
      } catch {
        // ignore
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [selectedId, anonUser]);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { model?: string } | undefined;
      setOrderCake(null);
      setOrderOpen(true);
      setOrderModel(detail?.model || "Model Simple");
      setOrderPrix(4000);
      setOrderPortion(null);
      setPortionCustom(false);
      setOrderQty(1);
      setOrderDetails("");
      setOrderPhoto(null);
      setOrderPhotoPreview(null);
      setOrderType("recup");
      setOrderDate("");
      setOrderTime("");
      setOrderDone(false);
    };
    window.addEventListener("open-order", handler);
    return () => window.removeEventListener("open-order", handler);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { item: CartItem; index: number };
      const it = detail.item;
      setOrderCake(it.catalogueId ?? null);
      setOrderOpen(true);
      setEditingIndex(detail.index);
      setOrderModel(it.titre);
      setOrderPrix(it.prix);
      setOrderPortion(it.portion);
      setPortionCustom(false);
      setOrderQty(it.qty);
      setOrderDetails(it.details);
      setOrderPhoto(it.modelPhoto ?? null);
      setOrderPhotoPreview(
        it.modelPhoto ? mediaUrl(`/media/upload/${it.modelPhoto}`) : it.photoPreview
      );
      setOrderType(it.type);
      setOrderDate(it.date);
      setOrderTime(it.time);
      setOrderContact(it.contact);
      setOrderAvance(it.avance);
    };
    window.addEventListener("edit-cart-item", handler);
    return () => window.removeEventListener("edit-cart-item", handler);
  }, [removeItem]);

  const goPrev = () => {
    if (filtered.length === 0) return;
    const i = selectedIdx <= 0 ? filtered.length - 1 : selectedIdx - 1;
    setSelectedId(filtered[i].id);
    setDescExpanded(false);
    setImgIdx(0);
  };
  const goNext = () => {
    if (filtered.length === 0) return;
    const i = selectedIdx >= filtered.length - 1 ? 0 : selectedIdx + 1;
    setSelectedId(filtered[i].id);
    setDescExpanded(false);
    setImgIdx(0);
  };

  return (
    <section id="catalogue" className="relative py-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <Image src={mediaUrl("/media/bg/bg2.jpg")} alt="" fill sizes="100vw" className="object-cover opacity-12 dark:opacity-6 blur-sm scale-110" />
        <div className="absolute inset-0 bg-[#f0e0d4]/85 dark:bg-[#0a0604]/85" />
      </div>
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-8"
        >
          <div>
            <p className="text-[#c97b7b] dark:text-[#e8a0a0] uppercase tracking-[0.3em] text-sm mb-2">
              Notre catalogue
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
              Nos créations <span className="gradient-text">signature</span>
            </h2>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:mx-0 sm:px-0">
            <button
              onClick={() => setFilter("all")}
              className={`shrink-0 snap-start px-3 py-1.5 rounded-full text-xs transition ${
                filter === "all"
                  ? "bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold shadow"
                  : "bg-white dark:bg-[#050302] text-[#6b5a4a] dark:text-[#a89880] hover:text-[#c97b7b] dark:hover:text-[#e8a0a0] border border-[#e8a0a0]/30"
              }`}
            >
              Tout
            </button>
            {categories
              .filter((c) => cakes.some((k) => k.categorieId === c.id))
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => setFilter(c.id)}
                  className={`shrink-0 snap-start px-3 py-1.5 rounded-full text-xs transition ${
                    filter === c.id
                      ? "bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold shadow"
                      : "bg-white dark:bg-[#050302] text-[#6b5a4a] dark:text-[#a89880] hover:text-[#c97b7b] dark:hover:text-[#e8a0a0] border border-[#e8a0a0]/30"
                  }`}
                >
                  {c.nom}
                </button>
              ))}
          </div>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((cake, i) => (
            <motion.article
              key={cake.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.5, delay: i * 0.06 }}
              onClick={() => {
                setSelectedId(cake.id);
                setDescExpanded(false);
                setImgIdx(0);
              }}
              className="group glass rounded-2xl overflow-hidden card-hover relative cursor-pointer"
            >
              <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500 bg-gradient-to-br from-[#e8a0a0]/20 to-transparent pointer-events-none z-0" />
              <div className="relative h-52 sm:h-40 overflow-hidden">
                <Image
                  src={imgFor(cake.photos?.[0])}
                  alt={cake.titre}
                  fill
                  sizes="(max-width: 768px) 100vw, 25vw"
                  className="object-cover group-hover:scale-110 transition duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1a120b]/70 via-transparent to-transparent" />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full glass text-[10px] text-[#8b5a2b] dark:text-[#d4a373]">
                  {categories.find((c) => c.id === cake.categorieId)?.nom}
                </div>
                <button
                  onClick={() => {
                    setSelectedId(cake.id);
                    setDescExpanded(false);
                    setImgIdx(0);
                  }}
                  className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/80 dark:bg-[#0a0604]/80 backdrop-blur flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373] hover:scale-110 transition shadow"
                  aria-label="Voir le détail"
                >
                  <Eye className="w-4 h-4" />
                </button>
                <div className="absolute bottom-2 right-2 flex items-center gap-1 text-[#8b5a2b] dark:text-[#f0c987]">
                  <Star className="w-3.5 h-3.5 fill-[#f0c987]" />
                  <span className="text-xs font-semibold">4.9</span>
                </div>
              </div>

              <div className="relative p-3">
                <h3 className="font-display text-base font-bold text-[#2a1d13] dark:text-[#f5e9d3] line-clamp-1">
                  {cake.titre}
                </h3>
                <p className="mt-1 text-[#6b5a4a] dark:text-[#a89880] text-xs leading-relaxed line-clamp-2">
                  {cake.description}
                </p>

                <div className="mt-2 flex items-center gap-3 text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                  <span className="flex items-center gap-1">
                    <Heart className="w-3 h-3 text-[#e07a7a]" />
                    {reactionCounts[cake.id]?.likes ?? 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <Frown className="w-3 h-3 text-[#7aa7e0]" />
                    {reactionCounts[cake.id]?.dislikes ?? 0}
                  </span>
                  <span className="flex items-center gap-1">
                    <MessageCircle className="w-3 h-3" /> {commentCounts[cake.id] ?? 0}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-1">
                  {cake.portions.slice(0, 4).map((p: any) => (
                    <span
                      key={p}
                      className="px-1.5 py-0.5 rounded glass text-[10px] text-[#8b5a2b] dark:text-[#d4a373]"
                    >
                      {p}p
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                      Prix portion
                    </div>
                    <div className="font-display text-base font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                      {formatAriary(cake.prixPortion)}
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setOrderCake(cake.id);
                      setOrderModel(cake.titre);
                      setOrderPrix(cake.prixPortion);
                      setOrderPortion(cake.portions[0] ?? null);
                      setPortionCustom(false);
                      setOrderQty(1);
                      setOrderDetails("");
                      setOrderPhoto(null);
                      setOrderPhotoPreview(null);
                      setOrderType("recup");
                      setOrderDate("");
                      setOrderTime("");
                      setOrderContact("");
                      setOrderAvance("");
                      setOrderDone(false);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm hover:shadow-lg transition"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Commander
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      </div>

      {/* Detail modal */}
      <AnimatePresence>
        {selected && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl h-[100dvh] sm:h-auto max-h-[100dvh] sm:max-h-[95vh] rounded-none sm:rounded-3xl bg-white dark:bg-[#0a0604] shadow-2xl flex flex-col overflow-hidden"
            >
              <button
                onClick={() => setSelectedId(null)}
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="grid md:grid-cols-2 flex-1 min-h-0">
                <div className="relative h-56 sm:h-72 md:h-full group">
                  <AnimatePresence mode="sync">
                    <motion.div
                      key={imgIdx}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.7 }}
                      className="absolute inset-0"
                    >
                      <Image
                        src={imgFor(selected.photos?.[imgIdx] ?? selected.photos?.[0])}
                        alt={selected.titre}
                        fill
                        sizes="(max-width: 768px) 100vw, 50vw"
                        className="object-cover"
                      />
                    </motion.div>
                  </AnimatePresence>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent opacity-70 group-hover:opacity-100 transition duration-500" />
                  {/* dots at top center */}
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 flex gap-2 z-10">
                    {selected.photos.map((_: any, idx: any) => (
                      <button
                        key={idx}
                        onClick={() => setImgIdx(idx)}
                        className={`w-2 h-2 rounded-full transition ${idx === imgIdx ? "bg-white scale-125" : "bg-white/40"}`}
                        aria-label={`Image ${idx + 1}`}
                      />
                    ))}
                  </div>
                  {/* prev/next image */}
                  {selected.photos.length > 1 && (
                    <>
                      <button
                        onClick={() => setImgIdx((i) => (i <= 0 ? selected.photos.length - 1 : i - 1))}
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setImgIdx((i) => (i >= selected.photos.length - 1 ? 0 : i + 1))}
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <div className="absolute bottom-4 left-4 right-4">
                    <div className="px-3 py-1 rounded-full glass text-xs text-[#8b5a2b] dark:text-[#d4a373] inline-block mb-2">
                      {categories.find((c) => c.id === selected.categorieId)?.nom}
                    </div>
                    <p className="text-sm text-white leading-relaxed drop-shadow">
                      {descExpanded || selected.description.length <= 90
                        ? selected.description
                        : selected.description.slice(0, 90) + "…"}
                      {selected.description.length > 90 && !descExpanded && (
                        <button
                          onClick={() => setDescExpanded(true)}
                          className="ml-1 text-xs font-semibold text-[#f0c987] hover:underline"
                        >
                          Voir plus
                        </button>
                      )}
                      {selected.description.length > 90 && descExpanded && (
                        <button
                          onClick={() => setDescExpanded(false)}
                          className="ml-1 text-xs font-semibold text-[#f0c987] hover:underline"
                        >
                          Voir moins
                        </button>
                      )}
                    </p>
                  </div>
                </div>
                <div className="p-4 sm:p-6 flex flex-col overflow-y-auto min-h-0">
                  <h3 className="font-display text-2xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                    {selected.titre}
                  </h3>
                  <div className="mt-2 flex items-center gap-3 text-xs text-[#6b5a4a] dark:text-[#a89880]">
                    <span className="flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-[#e07a7a]" /> {apiReactions.likes}
                    </span>
                    <span className="flex items-center gap-1">
                      <Frown className="w-3.5 h-3.5 text-[#7aa7e0]" /> {apiReactions.dislikes}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageCircle className="w-3.5 h-3.5" /> {apiComments.length}
                    </span>
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#d4a373] text-[#d4a373]" /> 4.9
                    </span>
                  </div>
                  <div className="mt-4">
                    <div className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1">
                      Portions disponibles
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.portions.map((p: any) => (
                        <span
                          key={p}
                          className="px-2.5 py-1 rounded-md glass text-xs text-[#8b5a2b] dark:text-[#d4a373]"
                        >
                          {p} pers.
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <div>
                      <div className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                        Prix portion
                      </div>
                      <div className="font-display text-2xl font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                        {formatAriary(selected.prixPortion)}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setOrderCake(selected.id);
                        setOrderModel(selected.titre);
                        setOrderPrix(selected.prixPortion);
                        setOrderPortion(selected.portions[0] ?? null);
                        setPortionCustom(false);
                        setOrderQty(1);
                        setOrderDetails("");
                        setOrderPhoto(null);
                        setOrderPhotoPreview(null);
                        setOrderType("recup");
                        setOrderDate("");
                        setOrderTime("");
                        setOrderDone(false);
                        setSelectedId(null);
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm hover:shadow transition"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Commander
                    </button>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <button
                      onClick={async () => {
                        if (!anonUser || !selected) return;
                        const rs = await fetch(`${API_URL}/reactions/?catalogue_id=${selected.id}`).then((r) => r.json());
                        const mine = (rs || []).find((r: any) => r.user_id === anonUser.id);
                        if (mine?.type === "like") {
                          await fetch(`${API_URL}/reactions/${mine.id}`, { method: "DELETE" });
                        } else {
                          if (mine) await fetch(`${API_URL}/reactions/${mine.id}`, { method: "DELETE" });
                          await fetch(`${API_URL}/reactions/`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ type: "like", catalogue_id: selected.id, user_id: anonUser?.id ? anonUser.id : null }),
                          });
                        }
                        const rs2 = await fetch(`${API_URL}/reactions/?catalogue_id=${selected.id}`).then((r) => r.json());
                        const likes = (rs2 || []).filter((r: any) => r.type === "like").length;
                        const dislikes = (rs2 || []).filter((r: any) => r.type === "dislike").length;
                        const mine2 = (rs2 || []).find((r: any) => r.user_id === anonUser.id)?.type ?? null;
                        setApiReactions({ likes, dislikes, mine: mine2 });
                        setReactionCounts((prev) => ({ ...prev, [selected!.id]: { likes, dislikes } }));
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass text-xs hover:scale-105 transition ${apiReactions.mine === "like" ? "text-[#c97b7b] dark:text-[#e8a0a0]" : "text-[#6b5a4a] dark:text-[#a89880]"}`}
                    >
                      <Heart className="w-3.5 h-3.5" /> Délicieux ({apiReactions.likes})
                    </button>
                    <button
                      onClick={async () => {
                        if (!anonUser || !selected) return;
                        const rs = await fetch(`${API_URL}/reactions/?catalogue_id=${selected.id}`).then((r) => r.json());
                        const mine = (rs || []).find((r: any) => r.user_id === anonUser.id);
                        if (mine?.type === "dislike") {
                          await fetch(`${API_URL}/reactions/${mine.id}`, { method: "DELETE" });
                        } else {
                          if (mine) await fetch(`${API_URL}/reactions/${mine.id}`, { method: "DELETE" });
                          await fetch(`${API_URL}/reactions/`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ type: "dislike", catalogue_id: selected.id, user_id: anonUser?.id ? anonUser.id : null }),
                          });
                        }
                        const rs2 = await fetch(`${API_URL}/reactions/?catalogue_id=${selected.id}`).then((r) => r.json());
                        const likes = (rs2 || []).filter((r: any) => r.type === "like").length;
                        const dislikes = (rs2 || []).filter((r: any) => r.type === "dislike").length;
                        const mine2 = (rs2 || []).find((r: any) => r.user_id === anonUser.id)?.type ?? null;
                        setApiReactions({ likes, dislikes, mine: mine2 });
                        setReactionCounts((prev) => ({ ...prev, [selected!.id]: { likes, dislikes } }));
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass text-xs hover:scale-105 transition ${apiReactions.mine === "dislike" ? "text-[#7aa7e0] dark:text-[#a8c5e8]" : "text-[#6b5a4a] dark:text-[#a89880]"}`}
                    >
                      <Frown className="w-3.5 h-3.5" /> Pas trop ({apiReactions.dislikes})
                    </button>
                  </div>

                  <div className="mt-5">
                    <div className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-2">
                      Commentaires
                    </div>
                    <div className="space-y-3 max-h-44 overflow-y-auto pr-1">
                      {apiComments
                        .filter((cm: any) => !cm.parent_id)
                        .map((cm: any, idx: number) => (
                          <div key={idx}>
                            <div className="flex gap-2">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white text-xs font-bold shrink-0">
                                {(cm.user_name || "V")[0].toUpperCase()}
                              </div>
                              <div className="flex-1">
                                <div className="bg-[#f0e0d4] dark:bg-[#050302] rounded-2xl px-3 py-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                      {cm.user_name || "Visiteur"}
                                    </span>
                                    <span className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                                      {cm.created_at ? formatDateTime(cm.created_at) : ""}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#2a1d13] dark:text-[#f5e9d3] mt-0.5">
                                    {cm.commentaire}
                                  </p>
                                </div>
                                <div className="flex gap-3 mt-1 ml-2 text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                                  <button
                                    onClick={() => {
                                      setLikedComments((prev) => {
                                        const next = new Set(prev);
                                        if (next.has(cm.id)) next.delete(cm.id);
                                        else next.add(cm.id);
                                        return next;
                                      });
                                    }}
                                    className={`hover:text-[#c97b7b] dark:hover:text-[#e8a0a0] ${likedComments.has(cm.id) ? "text-[#c97b7b] dark:text-[#e8a0a0] font-semibold" : ""}`}
                                  >
                                    {likedComments.has(cm.id) ? "Aimé" : "J'aime"}
                                  </button>
                                  <button
                                    onClick={() => setReplyTo(replyTo === cm.id ? null : cm.id)}
                                    className="hover:text-[#c97b7b] dark:hover:text-[#e8a0a0]"
                                  >
                                    Répondre
                                  </button>
                                </div>
                                {replyTo === cm.id && (
                                  <div className="mt-2 ml-2 flex gap-2">
                                    <input
                                      value={replyText}
                                      onChange={(e) => setReplyText(e.target.value)}
                                      placeholder="Votre réponse..."
                                      className="flex-1 px-3 py-1.5 rounded-full bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-xs text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
                                    />
                                    <button
                                      onClick={async () => {
                                        if (!replyText.trim() || !selected) return;
                                        await fetch(`${API_URL}/commentaires/`, {
                                          method: "POST",
                                          headers: { "Content-Type": "application/json" },
                                          body: JSON.stringify({
                                            commentaire: replyText.trim(),
                                            catalogue_id: selected.id,
                                            user_id: anonUser?.id ? anonUser.id : null,
                                            parent_id: cm.id,
                                          }),
                                        });
                                        const cs = await fetch(`${API_URL}/commentaires/?catalogue_id=${selected.id}`).then((r) => r.json());
                                        setApiComments(cs || []);
                                        setCommentCounts((prev) => ({ ...prev, [selected.id]: (cs || []).length }));
                                        setReplyText("");
                                        setReplyTo(null);
                                      }}
                                      className="px-3 py-1.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-xs font-semibold"
                                    >
                                      Envoyer
                                    </button>
                                  </div>
                                )}
                                {/* replies */}
                                {apiComments
                                  .filter((r: any) => r.parent_id === cm.id)
                                  .map((r: any, ridx: number) => (
                                    <div key={ridx} className="flex gap-2 mt-2 ml-6">
                                      <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#d4a373] to-[#8b5a2b] flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                                        {(cm.user_name || "V")[0].toUpperCase()}
                                      </div>
                                      <div className="flex-1">
                                        <div className="bg-[#f0e0d4] dark:bg-[#050302] rounded-2xl px-3 py-2">
                                          <div className="flex items-center gap-2">
                                            <span className="text-xs font-semibold text-[#2a1d13] dark:text-[#f5e9d3]">
                                              {cm.user_name || "Visiteur"}
                                            </span>
                                            <span className="text-[10px] text-[#6b5a4a] dark:text-[#a89880]">
                                              {r.created_at ? formatDateTime(r.created_at) : ""}
                                            </span>
                                          </div>
                                          <p className="text-xs text-[#2a1d13] dark:text-[#f5e9d3] mt-0.5">
                                            {r.commentaire}
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </div>
                          </div>
                        ))}
                      {apiComments.filter((c: any) => !c.parent_id).length === 0 && (
                        <div className="text-xs text-[#6b5a4a] dark:text-[#a89880] italic">
                          Aucun commentaire.
                        </div>
                      )}
                    <div className="mt-3 flex gap-2 items-center">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#d4a373] to-[#8b5a2b] flex items-center justify-center text-white text-xs font-bold shrink-0">
                        V
                      </div>
                      <input
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Écrire un commentaire..."
                        className="flex-1 px-3 py-2 rounded-full bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-xs text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
                      />
                      <button
                        onClick={async () => {
                          if (!comment.trim() || !selected) return;
                          await fetch(`${API_URL}/commentaires/`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              commentaire: comment.trim(),
                              catalogue_id: selected.id,
                              user_id: anonUser?.id ? anonUser.id : null,
                            }),
                          });
                          const cs = await fetch(`${API_URL}/commentaires/?catalogue_id=${selected.id}`).then((r) => r.json());
                          setApiComments(cs || []);
                          setCommentCounts((prev) => ({ ...prev, [selected.id]: (cs || []).length }));
                          setComment("");
                        }}
                        className="px-3 py-2 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-xs font-semibold"
                      >
                        Envoyer
                      </button>
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#e8a0a0]/20 pt-4">
                    <button
                      onClick={goPrev}
                      className="inline-flex items-center gap-1 text-sm text-[#6b5a4a] dark:text-[#a89880] hover:text-[#c97b7b] dark:hover:text-[#e8a0a0] transition"
                    >
                      <ChevronLeft className="w-4 h-4" /> Précédent
                    </button>
                    <span className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                      {selectedIdx + 1} / {filtered.length}
                    </span>
                    <button
                      onClick={goNext}
                      className="inline-flex items-center gap-1 text-sm text-[#6b5a4a] dark:text-[#a89880] hover:text-[#c97b7b] dark:hover:text-[#e8a0a0] transition"
                    >
                      Suivant <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order modal */}
      <AnimatePresence>
        {(orderCake != null || orderOpen) && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] flex items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.92, opacity: 0, y: 20 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-3xl h-[100dvh] sm:h-auto max-h-[100dvh] sm:max-h-[90vh] overflow-y-auto rounded-none sm:rounded-3xl bg-white dark:bg-[#0a0604] shadow-2xl p-4 sm:p-6"
            >
              <button
                onClick={() => {
                  if (editingIndex != null) {
                    setConfirmDiscard(true);
                  } else {
                    setOrderCake(null);
                    setOrderOpen(false);
                  }
                }}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition"
              >
                <X className="w-5 h-5" />
              </button>

              {(() => {
                const cake = orderCake ? cakes.find((c) => c.id === orderCake) : null;

                if (orderDone) {
                  return (
                    <div className="text-center py-10">
                      <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white text-3xl">
                        ✓
                      </div>
                      <h3 className="mt-4 font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                        Commande envoyée !
                      </h3>
                      <p className="mt-2 text-sm text-[#6b5a4a] dark:text-[#a89880]">
                        Nous vous contacterons pour confirmer la livraison.
                      </p>
                      <button
                        onClick={() => {
                          setOrderCake(null);
                          setOrderOpen(false);
                        }}
                        className="mt-6 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm"
                      >
                        Fermer
                      </button>
                    </div>
                  );
                }
                return (
                  <>
                    <h3 className="font-display text-xl font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                      Détail de la commande
                    </h3>
                    <p className="text-xs text-[#6b5a4a] dark:text-[#a89880] mt-1">
                      {formatAriary(orderPrix)} / portion
                    </p>

                    <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2 text-sm text-[#2a1d13] dark:text-[#f5e9d3]">
                        Modèle: <span className="font-semibold">{orderModel || "Model Simple"}</span>
                      </div>
                      <Dropdown
                        label="Portion"
                        required
                        placeholder="Choisir une portion"
                        value={portionCustom ? "custom" : orderPortion}
                        onChange={(v) => {
                          if (v === "custom") {
                            setPortionCustom(true);
                          } else {
                            setPortionCustom(false);
                            setOrderPortion(Number(v));
                          }
                        }}
                        options={[
                          ...(cake?.portions?.length ? cake.portions : allPortions.map((p) => p.nb))
                            .filter((p: any) => p >= 4)
                            .map((p: any) => ({ value: p, label: `${p} personnes` })),
                          { value: "custom", label: "Personnalisé" },
                        ]}
                      />
                      {portionCustom && (
                        <div>
                          <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                            Nombre de personnes <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={customPortion}
                            onChange={(e) => setCustomPortion(Math.max(1, Number(e.target.value)))}
                            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
                          />
                        </div>
                      )}
                      <div>
                        <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                          Quantité <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          required
                          min={1}
                          value={orderQty}
                          onChange={(e) => setOrderQty(Math.max(1, Number(e.target.value)))}
                          className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b]"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                          Détails (couleur, texte, etc.)
                        </label>
                        <textarea
                          value={orderDetails}
                          onChange={(e) => setOrderDetails(e.target.value)}
                          rows={5}
                          placeholder="Précisez vos souhaits..."
                          className="w-full min-h-[130px] px-3 py-2 rounded-xl bg-white dark:bg-[#050302] border border-[#e8a0a0]/30 text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none focus:border-[#c97b7b] resize-y"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-[#6b5a4a] dark:text-[#a89880] mb-1 block">
                          Photo modèle (optionnel)
                        </label>
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.currentTarget.classList.add("border-[#c97b7b]", "bg-[#e8a0a0]/10");
                          }}
                          onDragLeave={(e) => {
                            e.currentTarget.classList.remove("border-[#c97b7b]", "bg-[#e8a0a0]/10");
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.currentTarget.classList.remove("border-[#c97b7b]", "bg-[#e8a0a0]/10");
                            const f = e.dataTransfer.files?.[0];
                            if (f) uploadOrderPhoto(f);
                          }}
                          onClick={() => document.getElementById("orderPhotoInput")?.click()}
                          className="border-2 border-dashed border-[#e8a0a0]/40 rounded-2xl p-6 text-center cursor-pointer hover:border-[#c97b7b] transition group/preview"
                        >
                          <input
                            id="orderPhotoInput"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) uploadOrderPhoto(f);
                            }}
                          />
                          {orderPhotoPreview ? (
                            <div className="relative inline-block">
                              <Image
                                src={orderPhotoPreview}
                                alt="Aperçu"
                                width={128}
                                height={128}
                                unoptimized
                                className="w-32 h-32 object-cover rounded-xl shadow"
                              />
                              <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/40 opacity-0 group-hover/preview:opacity-100 transition rounded-xl">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById("orderPhotoInput")?.click();
                                  }}
                                  className="w-9 h-9 rounded-full bg-white/90 text-[#8b5a2b] flex items-center justify-center hover:scale-110 transition"
                                  aria-label="Remplacer"
                                >
                                  <Upload className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setOrderPhoto(null);
                                    setOrderPhotoPreview(null);
                                  }}
                                  className="w-9 h-9 rounded-full bg-white/90 text-red-500 flex items-center justify-center hover:scale-110 transition"
                                  aria-label="Supprimer"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                              <p className="text-xs text-[#6b5a4a] dark:text-[#a89880] mt-1 text-center">
                                {orderPhoto}
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2">
                              <Upload className="w-10 h-10 text-[#c97b7b] dark:text-[#e8a0a0]" />
                              <p className="text-sm text-[#6b5a4a] dark:text-[#a89880]">
                                Glissez-déposez une image ici
                              </p>
                              <p className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                                ou cliquez pour choisir
                              </p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="text-sm text-[#2a1d13] dark:text-[#f5e9d3] pt-2 border-t border-[#e8a0a0]/20 md:col-span-2">
                        Total estimé:{" "}
                        <span className="font-bold text-[#8b5a2b] dark:text-[#d4a373]">
                          {formatAriary(orderPrix * (effectivePortion || 1) * orderQty)}
                        </span>
                      </div>
                      <button
                        disabled={!effectivePortion || !orderQty}
                        onClick={() => {
                          const item: CartItem = {
                            id: Date.now(),
                            catalogueId: orderCake,
                            titre: orderModel || "Model Simple",
                            photo: cake?.photos?.[0] ?? "montagne.jpg",
                            prix: orderPrix,
                            qty: orderQty,
                            portion: effectivePortion,
                            total: orderPrix * (effectivePortion || 1) * orderQty,
                            details: orderDetails,
                            modelPhoto: orderPhoto,
                            photoPreview: orderPhotoPreview,
                            type: orderType,
                            date: orderDate,
                            time: orderTime,
                            contact: orderContact,
                            avance: orderAvance,
                            address: "",
                            location: null,
                          };
                          if (editingIndex != null) {
                            updateItem(editingIndex, item);
                          } else {
                            addItem(item);
                          }
                          setOrderCake(null);
                          setOrderOpen(false);
                          setEditingIndex(null);
                        }}
                        className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm hover:shadow transition md:col-span-2 disabled:opacity-50"
                      >
                        {editingIndex != null ? "Sauvegarder" : "Ajouter au panier"}
                      </button>
                  </div>
                  </>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Discard confirm */}
      <AnimatePresence>
        {confirmDiscard && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0a0604] p-6 shadow-2xl"
            >
              <h3 className="font-display text-lg font-bold text-[#2a1d13] dark:text-[#f5e9d3]">
                Enregistrer les modifications ?
              </h3>
              <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] mt-2">
                Voulez-vous sauvegarder vos modifications ou les annuler ?
              </p>
              <div className="mt-5 flex gap-3">
                <button
                  onClick={() => {
                    setConfirmDiscard(false);
                    setOrderCake(null);
                    setOrderOpen(false);
                    setEditingIndex(null);
                  }}
                  className="flex-1 py-2.5 rounded-full glass text-[#6b5a4a] dark:text-[#a89880] font-semibold text-sm"
                >
                  Annuler
                </button>
                <button
                  onClick={() => {
                    setConfirmDiscard(false);
                    // save then close
                    const cake = orderCake ? cakes.find((c) => c.id === orderCake) : null;
                    const item: CartItem = {
                      id: Date.now(),
                      catalogueId: orderCake,
                      titre: orderModel || "Model Simple",
                      photo: cake?.photos?.[0] ?? "montagne.jpg",
                      prix: orderPrix,
                      qty: orderQty,
                      portion: effectivePortion,
                      total: orderPrix * (effectivePortion || 1) * orderQty,
                      details: orderDetails,
                      modelPhoto: orderPhoto,
                      photoPreview: orderPhotoPreview,
                      type: "recup",
                      date: orderDate,
                      time: orderTime,
                      contact: orderContact,
                      avance: orderAvance,
                      address: "",
                      location: null,
                    };
                    if (editingIndex != null) updateItem(editingIndex, item);
                    setOrderCake(null);
                    setOrderOpen(false);
                    setEditingIndex(null);
                  }}
                  className="flex-1 py-2.5 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white font-semibold text-sm"
                >
                  Sauvegarder
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}