"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, Phone, Moon, Sun, ShoppingCart, Package, Settings, LogOut, LogIn, UserPlus, Home, Cake, Info, Mail, HelpCircle } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import Image from "next/image";
import { useCart } from "@/components/CartProvider";
import { getOrCreateAnonUser } from "@/lib/identity";
import { deleteCookie } from "@/lib/cookies";
import { API_URL } from "@/lib/api";

const links = [
  { href: "#accueil", label: "Accueil", icon: Home },
  { href: "#catalogue", label: "Catalogues", icon: Cake },
  { href: "#apropos", label: "À propos", icon: Info },
  { href: "#faq", label: "FAQ", icon: HelpCircle },
  { href: "#contact", label: "Nous contacter", icon: Mail },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const { count } = useCart();
  const pathname = usePathname();
  const onHome = pathname === "/";
  const anchor = (hash: string) => (onHome ? hash : `/${hash}`);
  const [mounted, setMounted] = useState(false);
  const [userMenu, setUserMenu] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);
  const [userPhoto, setUserPhoto] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => {
      setMounted(true);
      try {
        const raw = localStorage.getItem("harimbola_anon_user");
        if (raw) {
          const u = JSON.parse(raw);
          setUserName(u.name || "Visiteur");
          setUserPhoto(u.photo || null);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        setLogged(Boolean(localStorage.getItem("harimbola_token")));
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.nav
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#fef7f2] dark:bg-[#0a0604]/85 backdrop-blur-md border-b border-[#d4a373]/20 shadow-lg"
          : "bg-transparent"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <a href={anchor("#accueil")} className="flex items-center gap-3 group">
            <Image
              src="/logo.png"
              alt="Hari'mbola"
              width={44}
              height={44}
              className="rounded-full shadow-lg group-hover:scale-110 transition dark:brightness-0 dark:invert"
              priority
            />
            <span className="font-display text-2xl font-bold gradient-text dark:text-white">
              Hari&apos;mbola
            </span>
          </a>

          <div className="hidden md:flex items-center gap-6">
            {links.map((l) => (
              <a
                key={l.href}
                href={anchor(l.href)}
                className="relative text-sm uppercase tracking-widest text-[#2a1d13] dark:text-[#f5e9d3]/80 hover:text-[#8b5a2b] dark:text-[#d4a373] transition group"
              >
                {l.label}
                <span className="absolute -bottom-1 left-0 w-0 h-px bg-[#d4a373] group-hover:w-full transition-all duration-300" />
              </a>
            ))}
            <button
              onClick={() => window.dispatchEvent(new Event("open-cart"))}
              className="relative p-2 rounded-full glass text-[#8b5a2b] dark:text-[#d4a373] hover:scale-110 transition"
              aria-label="Panier"
            >
              <ShoppingCart className="w-4 h-4" />
              {mounted && count > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-[9px] font-bold flex items-center justify-center">
                  {count}
                </span>
              )}
            </button>
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-full glass text-[#8b5a2b] dark:text-[#d4a373] hover:scale-110 transition"
              aria-label="Toggle theme"
            >
              {mounted && theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
            {userName && (
              <div className="relative">
                <button
                  onClick={() => setUserMenu((v) => !v)}
                  className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full glass hover:scale-105 transition"
                >
                  {userPhoto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`http://localhost:8080/media/upload/${userPhoto}`}
                      alt={userName}
                      className="w-7 h-7 rounded-full object-cover"
                    />
                  ) : (
                    <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white text-xs font-bold">
                      {userName[0]?.toUpperCase()}
                    </span>
                  )}
                  <span className="text-xs text-[#2a1d13] dark:text-[#f5e9d3] max-w-[90px] truncate capitalize">{userName}</span>
                </button>
                <AnimatePresence>
                  {userMenu && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="absolute right-0 mt-2 w-52 rounded-2xl bg-white dark:bg-[#0a0604] border border-[#e8a0a0]/30 shadow-2xl p-1.5 z-50"
                    >
                      <Link href="/compte" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#2a1d13] dark:text-[#f5e9d3] hover:bg-[#e8a0a0]/15">
                        <Settings className="w-4 h-4" /> Paramètres du compte
                      </Link>
                      <Link href="/commandes" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#2a1d13] dark:text-[#f5e9d3] hover:bg-[#e8a0a0]/15">
                        <Package className="w-4 h-4" /> Mes commandes
                      </Link>
                      {logged ? (
                        <button
                          onClick={async () => {
                            setUserMenu(false);
                            try {
                              localStorage.removeItem("harimbola_token");
                              localStorage.removeItem("harimbola_user");
                              localStorage.removeItem("harimbola_anon_user");
                              localStorage.removeItem("harimbola_contact");
                              localStorage.removeItem("harimbola_account");
                            } catch {
                              // ignore
                            }
                            try {
                              deleteCookie("harimbola_account");
                            } catch {
                              // ignore
                            }
                            setLogged(false);
                            // become a fresh anonymous visitor
                            try {
                              const anon = await getOrCreateAnonUser(API_URL);
                              setUserName(anon?.name || null);
                              setUserPhoto(anon?.photo || null);
                            } catch {
                              // ignore
                            }
                            window.location.href = "/";
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-red-500 hover:bg-red-50"
                        >
                          <LogOut className="w-4 h-4" /> Déconnexion
                        </button>
                      ) : (
                        <>
                          <Link href="/connexion" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#2a1d13] dark:text-[#f5e9d3] hover:bg-[#e8a0a0]/15">
                            <LogIn className="w-4 h-4" /> Se connecter
                          </Link>
                          <Link href="/inscription" onClick={() => setUserMenu(false)} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-[#2a1d13] dark:text-[#f5e9d3] hover:bg-[#e8a0a0]/15">
                            <UserPlus className="w-4 h-4" /> Créer un compte
                          </Link>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
            <button
              onClick={() => window.dispatchEvent(new CustomEvent("open-order", { detail: { model: "Model Simple" } }))}
              className="ml-2 px-5 py-2 rounded-full bg-gradient-to-r from-[#d4a373] to-[#8b5a2b] text-[#1a120b] font-semibold text-sm hover:shadow-[0_0_24px_rgba(212,163,115,0.5)] transition"
            >
              Commander
            </button>
          </div>

          <button
            onClick={() => setOpen(!open)}
            className="md:hidden p-2 rounded-lg glass"
            aria-label="menu"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="md:hidden fixed inset-x-0 top-16 bottom-0 z-40 bg-[#fef7f2] dark:bg-[#0a0604] overflow-y-auto"
          >
            <div className="px-5 py-5 pb-10 flex flex-col gap-4">
              <div className="space-y-2">
                {links.map((l) => (
                  <a
                    key={l.href}
                    href={anchor(l.href)}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl bg-white/70 dark:bg-white/5 border border-[#e8a0a0]/20 text-base font-medium text-[#2a1d13] dark:text-[#f5e9d3] hover:border-[#c97b7b] transition"
                  >
                    <span className="w-9 h-9 rounded-lg bg-[#e8a0a0]/15 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center">
                      <l.icon className="w-4 h-4" />
                    </span>
                    {l.label}
                  </a>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-3 mt-1 border-t border-[#e8a0a0]/20">
                <button
                  onClick={() => {
                    setOpen(false);
                    window.dispatchEvent(new Event("open-cart"));
                  }}
                  className="relative flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl glass text-[#8b5a2b] dark:text-[#d4a373] text-sm font-semibold"
                >
                  <ShoppingCart className="w-4 h-4" /> Panier
                  {mounted && count > 0 && (
                    <span className="w-4 h-4 rounded-full bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-[9px] font-bold flex items-center justify-center">
                      {count}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="w-11 h-11 rounded-xl glass flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373]"
                  aria-label="Changer le thème"
                >
                  {mounted && theme === "dark" ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                </button>
              </div>

              {userName ? (
                <div className="rounded-2xl border border-[#e8a0a0]/30 overflow-hidden bg-white/70 dark:bg-white/5 mt-1">
                  <div className="flex items-center gap-3 px-3 py-3 bg-[#e8a0a0]/10">
                    {userPhoto ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`http://localhost:8080/media/upload/${userPhoto}`}
                        alt={userName}
                        className="w-8 h-8 rounded-full object-cover"
                      />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-gradient-to-br from-[#e8a0a0] to-[#c97b7b] flex items-center justify-center text-white text-xs font-bold">
                        {userName[0]?.toUpperCase()}
                      </span>
                    )}
                    <span className="text-sm font-semibold text-[#2a1d13] dark:text-[#f5e9d3] capitalize truncate">
                      {userName}
                    </span>
                  </div>
                  <Link href="/compte" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-3 py-3 text-sm text-[#2a1d13] dark:text-[#f5e9d3] border-t border-[#e8a0a0]/15">
                    <Settings className="w-4 h-4" /> Paramètres du compte
                  </Link>
                  <Link href="/commandes" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-3 py-3 text-sm text-[#2a1d13] dark:text-[#f5e9d3] border-t border-[#e8a0a0]/15">
                    <Package className="w-4 h-4" /> Mes commandes
                  </Link>
                  {logged ? (
                    <button
                      onClick={async () => {
                        setOpen(false);
                        try {
                          localStorage.removeItem("harimbola_token");
                          localStorage.removeItem("harimbola_user");
                          localStorage.removeItem("harimbola_anon_user");
                          localStorage.removeItem("harimbola_contact");
                        } catch {
                          // ignore
                        }
                        try {
                          deleteCookie("harimbola_account");
                        } catch {
                          // ignore
                        }
                        setLogged(false);
                        try {
                          const anon = await getOrCreateAnonUser(API_URL);
                          setUserName(anon?.name || null);
                          setUserPhoto(anon?.photo || null);
                        } catch {
                          // ignore
                        }
                        window.location.href = "/";
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-3 text-sm text-red-500 border-t border-[#e8a0a0]/15"
                    >
                      <LogOut className="w-4 h-4" /> Déconnexion
                    </button>
                  ) : (
                    <Link href="/connexion" onClick={() => setOpen(false)} className="flex items-center gap-2.5 px-3 py-3 text-sm text-[#2a1d13] dark:text-[#f5e9d3] border-t border-[#e8a0a0]/15">
                      <LogIn className="w-4 h-4" /> Se connecter
                    </Link>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link href="/connexion" onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 py-3 rounded-xl glass text-sm font-semibold text-[#8b5a2b] dark:text-[#d4a373]">
                    <LogIn className="w-4 h-4" /> Connexion
                  </Link>
                  <Link href="/inscription" onClick={() => setOpen(false)} className="flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-[#e8a0a0] to-[#c97b7b] text-white text-sm font-semibold">
                    <UserPlus className="w-4 h-4" /> S&apos;inscrire
                  </Link>
                </div>
              )}

              <button
                onClick={() => {
                  setOpen(false);
                  window.dispatchEvent(
                    new CustomEvent("open-order", { detail: { model: "Model Simple" } })
                  );
                }}
                className="w-full mt-1 py-3 rounded-xl bg-gradient-to-r from-[#d4a373] to-[#8b5a2b] text-[#1a120b] font-semibold text-sm shadow"
              >
                Commander
              </button>

              <a
                href="tel:+261344638128"
                className="flex items-center justify-center gap-2 text-[#8b5a2b] dark:text-[#d4a373] text-sm"
              >
                <Phone className="w-4 h-4" /> +261 34 46 381 28
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}