"use client";

import { Heart, Share2 } from "lucide-react";
import { useSyncExternalStore, useState } from "react";

const savedEvent = "propmesh:saved-rentals";
function subscribe(callback: () => void) {
  window.addEventListener(savedEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(savedEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

export function SaveRental({ reference }: { reference: string }) {
  const key = `propmesh:saved:${reference}`;
  const [fallback, setFallback] = useState(false);
  const saved = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key) === "1"; } catch { return fallback; }
  }, () => false);

  function toggle() {
    try {
      if (saved) localStorage.removeItem(key);
      else localStorage.setItem(key, "1");
      window.dispatchEvent(new Event(savedEvent));
    } catch {
      setFallback(!saved);
    }
  }

  return <button type="button" className="market-icon-button" aria-label="Save rental" aria-pressed={saved} onClick={toggle}><Heart size={19} fill={saved ? "currentColor" : "none"} aria-hidden="true" /></button>;
}

export function ShareRental() {
  const [status, setStatus] = useState("");
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: document.title, url: location.origin + location.pathname });
      else {
        await navigator.clipboard.writeText(location.origin + location.pathname);
        setStatus("Link copied");
      }
    } catch {
      setStatus("Copy the link from your address bar.");
    }
  }
  return <><button type="button" className="market-outline" onClick={share}><Share2 size={17} aria-hidden="true" /> Share</button><span role="status">{status}</span></>;
}
