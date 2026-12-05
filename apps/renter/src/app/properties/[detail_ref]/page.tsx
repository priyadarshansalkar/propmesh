import Link from "next/link";
import { ArrowLeft, Bath, BedDouble, CalendarDays, Car, Check, MapPin, Maximize } from "lucide-react";
import { notFound } from "next/navigation";
import { formatNumber, furnishingLabels, readRentalFilters, rentals, rentalSearchParams, type RentalQuery } from "../../../lib/rentals";
import { NearbyMap } from "../../area-map";
import { SaveRental, ShareRental } from "../../rental-actions";
import { RentalGallery } from "../../rental-gallery";

export default async function PropertyPage({ params, searchParams }: {
  params: Promise<{ detail_ref: string }>;
  searchParams: Promise<RentalQuery>;
}) {
  const { detail_ref } = await params;
  const detail = rentals.find((listing) => listing.detail_ref === detail_ref);
  if (!detail) notFound();
  const search = rentalSearchParams(readRentalFilters(await searchParams));
  const similar = rentals.filter((listing) => listing.detail_ref !== detail_ref && (listing.area === detail.area || listing.property_type === detail.property_type)).slice(0, 3);
  const moveIn = new Intl.DateTimeFormat("en-MY", { dateStyle: "medium", timeZone: "Asia/Kuala_Lumpur" }).format(new Date(detail.moveIn));
  return (
    <main className="rental-home market-detail">
      <header className="market-header"><div className="rental-wrap"><Link className="rental-brand" href="/">PropMesh</Link><nav aria-label="Primary"><Link href={`/?${search}#rentals`}>Rentals</Link><Link href="/#neighbourhoods">Neighbourhoods</Link></nav></div></header>
      <div className="rental-wrap market-detail-wrap">
        <Link className="market-back" href={`/?${search}#rental-${detail_ref}`}><ArrowLeft size={18} aria-hidden="true" /> Back to results</Link>
        <div className="market-detail-heading">
          <div><p className="rental-kicker">Sample rental · {detail.property_type === "landed" ? "Landed home" : "Apartment"}</p><h1>{detail.title}</h1><p className="market-location"><MapPin size={17} aria-hidden="true" /> {detail.area}, Kuala Lumpur</p></div>
          <div className="market-detail-actions"><ShareRental /><SaveRental reference={detail_ref} /></div>
        </div>
        <RentalGallery image={detail.image} />
        <div className="market-detail-layout">
          <div>
            <section className="market-detail-section" aria-labelledby="overview"><h2 id="overview">Property overview</h2>
              <ul className="market-overview">
                <li><BedDouble aria-hidden="true" /> {detail.beds} bedrooms</li><li><Bath aria-hidden="true" /> {detail.baths} bathrooms</li>
                <li><Maximize aria-hidden="true" /> {formatNumber(detail.sqft)} sq ft</li><li><Car aria-hidden="true" /> {detail.parking} parking spaces</li>
              </ul>
              <dl className="market-property-data"><div><dt>Furnishing</dt><dd>{furnishingLabels[detail.furnishing]}</dd></div><div><dt>Sample move-in date</dt><dd>{moveIn}</dd></div><div><dt>Listing reference</dt><dd>{detail_ref}</dd></div><div><dt>Pets</dt><dd>{detail.pets ? "Allowed" : "Not allowed"}</dd></div></dl>
            </section>
            <section className="market-detail-section" aria-labelledby="about"><h2 id="about">About this property</h2><p>{detail.summary}</p><details><summary>Rental terms</summary><p>Tenancy length, deposits, and upfront costs are unavailable for this sample.</p></details></section>
            <section className="market-detail-section" aria-labelledby="amenities"><h2 id="amenities">Amenities</h2><ul className="market-overview">{detail.amenities.map((item) => <li key={item}><Check aria-hidden="true" /> {item}</li>)}</ul></section>
            <NearbyMap area={detail.area} />
            {similar.length > 0 && <section className="market-detail-section"><h2>Similar rentals</h2><div className="market-chips">{similar.map((item) => <Link key={item.detail_ref} href={`/properties/${item.detail_ref}?${search}`}>{item.title}</Link>)}</div></section>}
          </div>
          <aside className="market-contact" aria-label="Rent and contact">
            <p className="market-card-price">RM {formatNumber(detail.rent)} <small>/ month</small></p>
            <p className="market-location"><CalendarDays size={17} aria-hidden="true" /> Sample move-in {moveIn}</p>
            <hr />
            <h2>Agent contact</h2>
            <p>Agent contact and viewing requests are unavailable for this sample rental.</p>
            <Link className="market-outline" href={`/?area=${encodeURIComponent(detail.area)}#rentals`}>More rentals in {detail.area}</Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
