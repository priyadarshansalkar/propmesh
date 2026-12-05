"use client";

import { useRouter } from "next/navigation";
import { ArrowUpRight, MessageCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { rentalSearchParams, type RentalFilters } from "../lib/rentals";

export function SearchHelp({ areas, initialFilters }: { areas: string[]; initialFilters: RentalFilters }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = message.trim().toLowerCase();
    const area = areas.find((name) => text.includes(name.toLowerCase()));
    const budget = Number(text.match(/\brm\s*([\d,]+)\b/)?.[1].replaceAll(",", ""));
    const beds = Number(text.match(/\b(\d+)\s*[- ]?\s*bed(?:room)?s?\b/)?.[1]);
    const type = text.match(/\b(apartment|landed)\b/)?.[1];
    const hasBudget = Number.isInteger(budget) && budget > 0 && budget <= 100000;
    const hasBeds = Number.isInteger(beds) && beds >= 0 && beds <= 20;

    if (!area && !hasBudget && !hasBeds && !type) {
      setReply("Try a neighbourhood, an RM budget, or a bedroom count. For example, Bangsar under RM 1,500 with 1 bedroom.");
      return;
    }

    const query = rentalSearchParams(initialFilters);
    const filters = {
      area: area ?? initialFilters.area,
      budget: hasBudget ? budget : initialFilters.budget_max,
      beds: hasBeds ? beds : initialFilters.bedrooms,
      type: type ?? initialFilters.property_type,
    };
    for (const [key, value] of Object.entries(filters)) {
      if (value !== null) query.set(key, String(value));
    }
    setReply("Search filters updated.");
    setMessage("");
    router.push(`/?${query}#rentals`);
  }

  return (
    <details className="rental-help">
      <summary><MessageCircle size={18} aria-hidden="true" /> Search by message</summary>
      <form onSubmit={applySearch}>
        <label htmlFor="rental-message">What are you looking for?</label>
        <div>
          <input id="rental-message" value={message} onChange={(event) => setMessage(event.target.value)} maxLength={160} required placeholder="Bangsar, 1 bed, RM 1,500" />
          <button type="submit" aria-label="Apply message to search"><ArrowUpRight size={20} aria-hidden="true" /></button>
        </div>
        <p role="status">{reply}</p>
      </form>
    </details>
  );
}
