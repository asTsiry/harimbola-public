"use client";

import { useEffect } from "react";
import { API_URL } from "@/lib/api";

export default function VisitTracker() {
  useEffect(() => {
    const send = (lat?: number, lng?: number, location?: string) => {
      fetch(`${API_URL}/audit/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: window.location.pathname,
          lat: lat != null ? String(lat) : undefined,
          lng: lng != null ? String(lng) : undefined,
          location,
        }),
      }).catch(() => {});
    };

    const reverseGeocode = async (lat: number, lng: number) => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lng}`
        );
        const data = await res.json();
        const a = data?.address || {};
        return a.suburb || a.neighbourhood || a.city_district || a.town || a.city || a.village || undefined;
      } catch {
        return undefined;
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          const location = await reverseGeocode(latitude, longitude);
          send(latitude, longitude, location);
        },
        () => send(),
        { timeout: 5000 }
      );
    } else {
      send();
    }
  }, []);

  return null;
}