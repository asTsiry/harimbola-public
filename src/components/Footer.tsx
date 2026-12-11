"use client";

import { Globe, Mail, Phone, Link as LinkIcon } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTiktok, FaYoutube, FaLinkedinIn, FaXTwitter, FaWhatsapp } from "react-icons/fa6";
import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import Image from "next/image";

export default function Footer() {
  const [socials, setSocials] = useState({
    facebook: "",
    instagram: "",
    whatsapp: "",
    phone: "",
    email: "",
    tiktok: "",
    youtube: "",
    linkedin: "",
    x: "",
    website: "",
  });

  useEffect(() => {
    const load = () => {
      Promise.all(
        [
          "contact_facebook",
          "contact_instagram",
          "contact_whatsapp",
          "contact_phone",
          "contact_email",
          "contact_tiktok",
          "contact_youtube",
          "contact_linkedin",
          "contact_x",
          "contact_website",
        ].map(
          (key) =>
            fetch(`${API_URL}/config/${key}`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
        )
      ).then((rows) => {
        setSocials({
          facebook: rows[0]?.value || "",
          instagram: rows[1]?.value || "",
          whatsapp: rows[2]?.value || "",
          phone: rows[3]?.value || "",
          email: rows[4]?.value || "",
          tiktok: rows[5]?.value || "",
          youtube: rows[6]?.value || "",
          linkedin: rows[7]?.value || "",
          x: rows[8]?.value || "",
          website: rows[9]?.value || "",
        });
      });
    };
    load();
    window.addEventListener("harimbola:realtime", load);
    return () => window.removeEventListener("harimbola:realtime", load);
  }, []);

  const socialLinks = [
    socials.facebook && { href: socials.facebook, icon: FaFacebookF, label: "Facebook" },
    socials.instagram && { href: socials.instagram, icon: FaInstagram, label: "Instagram" },
    socials.whatsapp && {
      href: `https://wa.me/${socials.whatsapp.replace(/\D/g, "")}`,
      icon: FaWhatsapp,
      label: "WhatsApp",
    },
    socials.tiktok && { href: socials.tiktok, icon: FaTiktok, label: "TikTok" },
    socials.youtube && { href: socials.youtube, icon: FaYoutube, label: "YouTube" },
    socials.linkedin && { href: socials.linkedin, icon: FaLinkedinIn, label: "LinkedIn" },
    socials.x && { href: socials.x, icon: FaXTwitter, label: "X" },
    socials.website && { href: socials.website, icon: LinkIcon, label: "Site web" },
  ].filter(Boolean) as { href: string; icon: typeof Globe; label: string }[];

  return (
    <footer className="relative border-t border-[#d4a373]/15 mt-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <div className="mb-4">
            <Image
              src="/logo_footer.png"
              alt="Hari'mbola"
              width={160}
              height={68}
              className="object-contain h-auto dark:brightness-0 dark:invert"
            />
          </div>
          <p className="text-sm text-[#6b5a4a] dark:text-[#a89880] leading-relaxed">
            Pâtisserie artisanale — gâteaux personnalisés pour toutes vos fêtes.
          </p>
        </div>

        <div>
          <h4 className="font-display text-lg font-semibold text-[#2a1d13] dark:text-[#f5e9d3] mb-4">
            Navigation
          </h4>
          <ul className="space-y-2 text-sm text-[#6b5a4a] dark:text-[#a89880]">
            <li><a href="#accueil" className="hover:text-[#8b5a2b] dark:text-[#d4a373]">Accueil</a></li>
            <li><a href="#catalogue" className="hover:text-[#8b5a2b] dark:text-[#d4a373]">Catalogues</a></li>
            <li><a href="#apropos" className="hover:text-[#8b5a2b] dark:text-[#d4a373]">À propos</a></li>
            <li><a href="#contact" className="hover:text-[#8b5a2b] dark:text-[#d4a373]">Nous contacter</a></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-lg font-semibold text-[#2a1d13] dark:text-[#f5e9d3] mb-4">
            Catégories
          </h4>
          <ul className="space-y-2 text-sm text-[#6b5a4a] dark:text-[#a89880]">
            <li>Mariage et Fiançaille</li>
            <li>Anniversaire</li>
            <li>Enfant</li>
            <li>Noël · Valentin</li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-lg font-semibold text-[#2a1d13] dark:text-[#f5e9d3] mb-4">
            Suivez-nous
          </h4>
          <div className="flex gap-3">
            {socialLinks.map(({ href, icon: Icon, label }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={label}
                title={label}
                className="w-10 h-10 rounded-full glass flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373] hover:bg-[#d4a373]/20 transition"
              >
                <Icon className="w-4 h-4" />
              </a>
            ))}
            {socials.phone && (
              <a
                href={`tel:${socials.phone.replace(/\s/g, "")}`}
                aria-label="Téléphone"
                title={socials.phone}
                className="w-10 h-10 rounded-full glass flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373] hover:bg-[#d4a373]/20 transition"
              >
                <Phone className="w-4 h-4" />
              </a>
            )}
            {socials.email && (
              <a
                href={`mailto:${socials.email}`}
                aria-label="Email"
                title={socials.email}
                className="w-10 h-10 rounded-full glass flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373] hover:bg-[#d4a373]/20 transition"
              >
                <Mail className="w-4 h-4" />
              </a>
            )}
            {socialLinks.length === 0 && !socials.phone && !socials.email && (
              <span className="text-xs text-[#6b5a4a] dark:text-[#a89880]">
                Réseaux à configurer dans le back-office.
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-[#d4a373]/10 py-6 text-center text-xs text-[#6b5a4a] dark:text-[#a89880]">
        © 2026 Hari&apos;mbola. Tous droits réservés.
      </div>
    </footer>
  );
}