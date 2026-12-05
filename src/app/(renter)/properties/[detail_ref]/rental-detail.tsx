"use client";

import Link from "next/link";
import { ArrowLeft, BedDouble, MapPin, MessageCircle } from "lucide-react";
import { formatNumber, readRentalFilters, rentalPhotoSources, rentalSearchParams, type RentalQuery } from "../../_lib/rentals";
import { useRenterCatalog } from "../../_lib/renter-catalog";
import { SaveRental, ShareRental } from "../../rental-actions";
import { RentalGallery } from "../../rental-gallery";

export function RentalDetail({ detailRef, query }: { detailRef: string; query: RentalQuery }) {
  const result = useRenterCatalog("renterDetail", `/api/renter/properties/${encodeURIComponent(detailRef)}`);
  const photos = result.kind === "ready"
    ? rentalPhotoSources(result.data.card.detail_ref, result.data.card.photo_refs)
    : [];
  const search = rentalSearchParams(readRentalFilters(query, typeof query.area === "string" ? [query.area.trim()] : []));
  return (
    <main className="rental-home market-detail">
      <header className="market-header"><div className="rental-wrap"><Link className="rental-brand" href="/">PropMesh</Link><nav aria-label="Primary"><Link href={`/?${search}#rentals`}>Rentals</Link><Link href="/#neighbourhoods">Neighbourhoods</Link></nav></div></header>
      <div className="rental-wrap market-detail-wrap">
        <Link className="market-back" href={`/?${search}#rental-${encodeURIComponent(detailRef)}`}><ArrowLeft size={18} aria-hidden="true" /> Back to results</Link>
        {result.kind === "ready" ? (
          <>
            <div className="market-detail-heading">
              <div>
                <p className="rental-kicker">Synthetic rental</p>
                <h1>{result.data.card.title}</h1>
                <p className="market-location"><MapPin size={17} aria-hidden="true" /> {result.data.card.area}, Kuala Lumpur</p>
              </div>
              <div className="market-detail-actions"><ShareRental /><SaveRental reference={detailRef} /></div>
            </div>
            <RentalGallery photos={photos} />
            <div className="market-detail-layout">
              <div>
                <section className="market-detail-section" aria-labelledby="overview">
                  <h2 id="overview">Property overview</h2>
                  <p><BedDouble aria-hidden="true" /> {result.data.card.beds} bedrooms</p>
                </section>
                {result.data.description && <section className="market-detail-section" aria-labelledby="about"><h2 id="about">About this property</h2><p>{result.data.description}</p></section>}
              </div>
              <aside className="market-contact" aria-label="Monthly rent">
                <p className="market-card-price">RM {formatNumber(result.data.card.rent)} <small>/ month</small></p>
                <a className="market-outline market-primary w-full" href="https://wa.me/15556411265" target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={18} aria-hidden="true" /> Contact agent on WhatsApp
                </a>
                <Link className="market-outline" href={`/?area=${encodeURIComponent(result.data.card.area)}#rentals`}>More rentals in {result.data.card.area}</Link>
              </aside>
            </div>
          </>
        ) : result.kind === "loading" ? <p role="status">Loading property…</p> :
          <p role="alert">{result.kind === "not-found" ? "This property is unavailable." : "Property details are temporarily unavailable."}</p>}
      </div>
    </main>
  );
}
