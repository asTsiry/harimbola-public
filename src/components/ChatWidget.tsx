"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircleMore, X, Send, Loader2, Minus, Smile } from "lucide-react";
import { API_URL } from "@/lib/api";
import { getOrCreateAnonUser } from "@/lib/identity";

type ChatMessage = {
  id: number;
  sender: string;
  body: string;
  created_at?: string;
};

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const skipAutoScroll = useRef(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const loadConversation = async () => {
    try {
      const anon = await getOrCreateAnonUser(API_URL);
      if (!anon?.id) return;
      const res = await fetch(
        `${API_URL}/chat/conversations/by-user/${anon.id}?name=${encodeURIComponent(anon.name || "")}`
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data?.id) {
        setConversationId(data.id);
        const all = data.messages || [];
        setMessages(all.slice(-30));
        setHasMore(all.length > 30);
      }
    } finally {
      setLoading(false);
    }
  };

  const openChat = () => {
    setOpen(true);
    if (!conversationId) {
      setLoading(true);
      loadConversation();
    }
  };

  useEffect(() => {
    if (!open) return;
    const handler = (event: Event) => {
      const data = (event as CustomEvent).detail;
      if (data?.type === "chat.message") {
        loadConversation();
      }
    };
    window.addEventListener("harimbola:realtime", handler);
    return () => window.removeEventListener("harimbola:realtime", handler);
  }, [open]);

  useEffect(() => {
    if (skipAutoScroll.current) {
      skipAutoScroll.current = false;
      return;
    }
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const loadOlder = async () => {
    if (!conversationId || messages.length === 0 || loadingOlder) return;
    setLoadingOlder(true);
    const container = listRef.current;
    const prevHeight = container?.scrollHeight || 0;
    const prevTop = container?.scrollTop || 0;
    try {
      const res = await fetch(
        `${API_URL}/chat/conversations/${conversationId}/messages?before_id=${messages[0].id}&limit=30`
      );
      if (res.ok) {
        const older = await res.json();
        skipAutoScroll.current = true;
        setMessages((prev) => [...older, ...prev]);
        setHasMore(older.length === 30);
        setTimeout(() => {
          if (container) {
            container.scrollTop = prevTop + (container.scrollHeight - prevHeight);
          }
        }, 0);
      }
    } finally {
      setLoadingOlder(false);
    }
  };

  const send = async () => {
    const body = text.trim();
    if (!body || !conversationId || sending) return;
    setSending(true);
    setText("");
    try {
      const res = await fetch(`${API_URL}/chat/conversations/${conversationId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body, sender: "user" }),
      });
      if (res.ok) {
        const msg = await res.json();
        setMessages((prev) => [...prev, msg]);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-2">
        {!open && (
          <span className="hidden sm:block px-3 py-1.5 rounded-full bg-white dark:bg-[#0a0604] text-[11px] font-semibold text-[#8b5a2b] dark:text-[#d4a373] shadow-md border border-[#e8a0a0]/30 whitespace-nowrap">
            Discuter avec nous
          </span>
        )}
        <button
          onClick={() => (open ? setOpen(false) : openChat())}
          className="relative w-12 h-12 rounded-full bg-white dark:bg-[#0a0604] shadow-lg border border-[#e8a0a0]/40 flex items-center justify-center text-[#8b5a2b] dark:text-[#d4a373] hover:scale-105 active:scale-95 transition"
          aria-label="Ouvrir le chat"
        >
          <span className="absolute inset-0 rounded-full bg-gradient-to-br from-[#e8a0a0]/30 to-[#8b5a2b]/20" />
          {open ? (
            <X className="relative w-5 h-5" />
          ) : (
            <MessageCircleMore className="relative w-5 h-5" />
          )}
          {!open && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white dark:border-[#0a0604]" />
          )}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="fixed inset-0 sm:inset-auto sm:bottom-24 sm:right-5 z-[60] w-full sm:w-[23rem] h-full sm:h-[32rem] sm:max-h-[75vh] sm:rounded-3xl bg-white dark:bg-[#0a0604] shadow-2xl sm:border border-[#e8a0a0]/30 flex flex-col overflow-hidden"
          >
            {/* header */}
            <div className="bg-white dark:bg-[#0a0604] border-b border-[#e8a0a0]/20 px-3 py-2.5 flex items-center gap-3 shrink-0 shadow-sm">
              <div className="relative shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo.png"
                  alt="Hari'mbola"
                  className="w-10 h-10 rounded-full object-cover bg-white border border-[#e8a0a0]/30"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-[#0a0604]" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-[#2a1d13] dark:text-[#f5e9d3]">
                  Hari&apos;mbola
                </div>
                <div className="text-[11px] text-emerald-600">Actif maintenant</div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center"
                aria-label="Réduire"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-[#8b5a2b] dark:text-[#d4a373] flex items-center justify-center"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* messages */}
            <div
              ref={listRef}
              className="flex-1 overflow-y-auto px-3 py-3 space-y-1 bg-[#fafafa] dark:bg-[#050302]"
            >
              <div className="text-center text-[10px] text-gray-400 mb-2">
                Discussion avec Hari&apos;mbola
              </div>
              {loading && (
                <div className="flex justify-center py-6 text-[#8b5a2b]">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              )}
              {hasMore && !loading && (
                <div className="flex justify-center pb-1">
                  <button
                    onClick={loadOlder}
                    disabled={loadingOlder}
                    className="px-3 py-1.5 rounded-full bg-white dark:bg-[#0a0604] border border-[#e8a0a0]/30 text-[11px] font-semibold text-[#8b5a2b] dark:text-[#d4a373] hover:bg-[#e8a0a0]/10 disabled:opacity-50"
                  >
                    {loadingOlder ? "Chargement..." : "Voir les messages précédents"}
                  </button>
                </div>
              )}
              {messages.map((m, i) => {
                const mine = m.sender !== "harimbola";
                const prev = messages[i - 1];
                const showAvatar = !mine && (!prev || prev.sender === "user");
                return (
                  <div
                    key={m.id}
                    className={`flex items-end gap-2 ${mine ? "justify-end" : "justify-start"}`}
                  >
                    {!mine && (
                      <div className={`w-6 h-6 shrink-0 ${showAvatar ? "" : "opacity-0"}`}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/logo.png"
                          alt="Hari'mbola"
                          className="w-6 h-6 rounded-full object-cover bg-white"
                        />
                      </div>
                    )}
                    <div
                      className={`max-w-[78%] px-3 py-2 text-sm whitespace-pre-wrap shadow-sm ${
                        mine
                          ? "bg-[#c97b7b] text-white rounded-2xl rounded-br-md"
                          : "bg-white dark:bg-[#1a120b] text-[#2a1d13] dark:text-[#f5e9d3] rounded-2xl rounded-bl-md border border-gray-100 dark:border-white/10"
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                );
              })}
              {sending && (
                <div className="flex items-end gap-2 justify-start">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/logo.png"
                    alt="Hari'mbola"
                    className="w-6 h-6 rounded-full object-cover bg-white shrink-0"
                  />
                  <div className="bg-white dark:bg-[#1a120b] rounded-2xl rounded-bl-md px-3 py-2.5 border border-gray-100 dark:border-white/10 flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#c97b7b] animate-bounce" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#c97b7b] animate-bounce [animation-delay:120ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#c97b7b] animate-bounce [animation-delay:240ms]" />
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* composer */}
            <div className="p-2.5 border-t border-[#e8a0a0]/20 bg-white dark:bg-[#0a0604] shrink-0">
              <div className="relative flex items-center gap-1.5">
                {emojiOpen && (
                  <div className="absolute bottom-12 left-0 w-56 rounded-2xl bg-white dark:bg-[#1a120b] border border-[#e8a0a0]/30 shadow-xl p-2 grid grid-cols-6 gap-1 z-10">
                    {["😀", "😂", "🥰", "😍", "😊", "😉", "😎", "🤔", "😢", "😭", "😡", "👍", "👏", "🙏", "🎂", "🍰", "🎉", "❤️", "🔥", "✨", "🎁", "🍫", "🧁", "☕"].map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setText((prev) => prev + emoji);
                          setEmojiOpen(false);
                        }}
                        className="w-7 h-7 rounded-md hover:bg-[#e8a0a0]/20 flex items-center justify-center text-lg"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
                <button
                  onClick={() => setEmojiOpen((v) => !v)}
                  className="w-9 h-9 rounded-full text-[#c97b7b] hover:bg-[#e8a0a0]/15 flex items-center justify-center shrink-0"
                  aria-label="Emojis"
                  type="button"
                >
                  <Smile className="w-5 h-5" />
                </button>
                <div className="flex-1 flex items-center gap-1 bg-[#f0e0d4]/60 dark:bg-white/5 rounded-full px-3">
                  <input
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        send();
                      }
                    }}
                    placeholder="Aa"
                    className="flex-1 py-2.5 bg-transparent text-sm text-[#2a1d13] dark:text-[#f5e9d3] focus:outline-none"
                  />
                </div>
                <button
                  onClick={send}
                  disabled={!text.trim() || sending}
                  className="w-9 h-9 rounded-full bg-[#c97b7b] text-white flex items-center justify-center disabled:opacity-40 shrink-0"
                  aria-label="Envoyer"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
