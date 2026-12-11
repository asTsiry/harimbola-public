"use client";

import { useEffect } from "react";

export default function RealtimeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let ws: WebSocket | null = null;
    let closed = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const envBase = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";
    let base = envBase;
    try {
      const url = new URL(envBase);
      if ((url.hostname === "localhost" || url.hostname === "127.0.0.1") && window.location.hostname !== "localhost") {
        url.hostname = window.location.hostname;
      }
      base = url.toString().replace(/\/$/, "");
    } catch {
      // keep default
    }

    const topics = () => {
      const list = ["public"];
      try {
        const raw = localStorage.getItem("harimbola_anon_user");
        if (raw) {
          const id = JSON.parse(raw).id;
          if (id) list.push(`user:${id}`);
        }
      } catch {
        // ignore
      }
      return list.join(",");
    };

    const connect = () => {
      try {
        ws = new WebSocket(`${base}/ws?topics=${encodeURIComponent(topics())}`);
      } catch {
        retry = setTimeout(connect, 2500);
        return;
      }
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          window.dispatchEvent(new CustomEvent("harimbola:realtime", { detail: data }));
        } catch {
          // ignore malformed frames
        }
      };
      ws.onclose = () => {
        if (!closed) retry = setTimeout(connect, 2500);
      };
      ws.onerror = () => ws?.close();
    };

    connect();

    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      ws?.close();
    };
  }, []);

  return <>{children}</>;
}
