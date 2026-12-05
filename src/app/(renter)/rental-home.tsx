"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BedDouble, House, LayoutGrid, List, Map, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@propmesh/ui/button";
import { formatNumber, readRentalFilters, rentalPhotoSources, rentalSearchParams, type RentalQuery } from "./_lib/rentals";
import { AreaMap } from "./area-map";
import { SaveRental } from "./rental-actions";
import { RentalPhoto } from "./rental-photo";
import { useRenterCatalog } from "./_lib/renter-catalog";
import { SearchHelp } from "./search-help";

export function RentalHome({ queryParams }: { queryParams: RentalQuery }) {
  const catalog = useRenterCatalog("renterState", "/api/renter/state");
  const cards = catalog.kind === "ready" ? catalog.data.cards.filter((card) => card.kind === "authorized") : [];
  const areas = [...new Set(cards.map((card) => card.area))].sort();
  const input = readRentalFilters(queryParams, areas);
  const filters = { ...input, property_type: null, min: null, baths: null, sqft: null, furnishing: null,
    parking: false, pets: false, moveIn: null, sort: input.sort === "newest" ? "featured" as const : input.sort };
  const matching = cards.filter((card) =>
    (filters.budget_max === null || card.rent <= filters.budget_max) &&
    (filters.bedrooms === null || card.beds === filters.bedrooms));
  const results = matching.filter((card) => !filters.area || card.area === filters.area);
  if (filters.sort === "rent-desc") results.sort((a, b) => b.rent - a.rent);
  if (filters.sort === "rent-asc") results.sort((a, b) => a.rent - b.rent);
  const query = rentalSearchParams(filters);
  const chipLabels: Record<string, string> = {
    area: filters.area ?? "", budget: `Up to RM ${formatNumber(filters.budget_max ?? 0)}`,
    beds: `${filters.bedrooms} bedrooms`,
  };
  const active = [...query.keys()].filter((key) => key in chipLabels);

  function resultsHref(key: string, value: string | null) {
    const next = new URLSearchParams(query);
    if (value) next.set(key, value);
    else next.delete(key);
    return `/?${next}#rentals`;
  }

  const mapPoints = areas.map((area) => ({
    area,
    href: resultsHref("area", filters.area === area ? null : area),
    count: matching.filter((card) => card.area === area).length,
  }));

  return (
    <main className="rental-home market-home" id="top">
      <header className="market-header">
        <div className="rental-wrap">
          <a href="#top" className="rental-brand"><span className="market-logo"><House size={19} aria-hidden="true" /></span>PropMesh</a>
          <nav aria-label="Primary"><a href="#rentals">Rentals</a><a href="#neighbourhoods">Neighbourhoods</a></nav>
          <a href="#search" className="market-outline">Find a home <ArrowUpRight size={17} aria-hidden="true" /></a>
        </div>
      </header>
      <div className="rental-wrap market-hero">
        <Image src="/renter/hero.jpg" alt="" fill sizes="(max-width: 650px) 100vw, 94vw" preload />
        <div className="market-hero-copy">
          <p className="rental-kicker"><MapPin size={15} aria-hidden="true" /> Kuala Lumpur, Malaysia</p>
          <h1>Find a place you’ll<br className="market-hero-break" /> love to call home.</h1>
          <p>Discover exceptional rental properties in neighbourhoods that match your lifestyle.</p>
        </div>
      </div>

      <div className="rental-wrap market-search-wrap">
        <form key={query.toString()} className="market-search" action="/#rentals" method="get" id="search" aria-label="Filter rentals">
          <div className="market-search-primary">
            <label>Location<input name="area" list="market-areas" placeholder="Choose a neighbourhood" defaultValue={filters.area ?? ""} autoComplete="off" /></label>
            <datalist id="market-areas">{areas.map((area) => <option value={area} key={area} />)}</datalist>
            <label>Monthly budget<input name="budget" type="number" min={1} max={100000} placeholder="Maximum (RM)" defaultValue={filters.budget_max ?? ""} /></label>
            <label>Bedrooms<input name="beds" type="number" min={0} max={20} placeholder="Any bedrooms" defaultValue={filters.bedrooms ?? ""} /></label>
            <Button type="submit" className="market-primary"><Search size={18} aria-hidden="true" /> Search properties</Button>
          </div>
          <input type="hidden" name="view" value={filters.view} />
          <input type="hidden" name="sort" value={filters.sort} />
        </form>
        <div className="market-popular"><span>Popular searches</span>{areas.map((area) => <Link key={area} href={resultsHref("area", area)}>{area}</Link>)}</div>
      </div>

      <section className="rental-wrap market-results" id="rentals" aria-labelledby="listings-heading">
        <nav className="market-categories" aria-label="Rental categories">
          <Link href="/#rentals"><LayoutGrid size={18} aria-hidden="true" /> All rentals</Link>
          <Link href={resultsHref("type", "landed")}><House size={18} aria-hidden="true" /> Landed homes</Link>
        </nav>
        <div className="market-results-header">
          <div><h2 id="listings-heading">{active.length ? "Search results" : "Featured rentals"}</h2>{catalog.kind === "ready" && <p>{results.length} synthetic {results.length === 1 ? "rental" : "rentals"} · Kuala Lumpur</p>}</div>
          <div className="market-results-tools">
            <a className="market-outline" href="#search"><SlidersHorizontal size={17} aria-hidden="true" /> Filters</a>
            <nav aria-label="Listing view">{([{ view: "grid", Icon: LayoutGrid }, { view: "list", Icon: List }, { view: "map", Icon: Map }] as const).map(({ view, Icon }) => <Link key={view} href={resultsHref("view", view === "grid" ? null : view)} aria-current={filters.view === view ? "page" : undefined}><Icon size={17} aria-hidden="true" /> {view}</Link>)}</nav>
            <form aria-label="Sort rentals" action="/#rentals" method="get">
              {[...query].filter(([key]) => key !== "sort").map(([key, value]) => <input type="hidden" name={key} value={value} key={key} />)}
              <select aria-label="Sort by" name="sort" key={filters.sort} defaultValue={filters.sort}><option value="featured">Featured</option><option value="rent-asc">Lowest rent</option><option value="rent-desc">Highest rent</option></select>
              <button type="submit" className="market-outline">Sort</button>
            </form>
          </div>
        </div>
        {active.length > 0 && <div className="market-chips">{active.map((key) => <Link key={key} href={resultsHref(key, null)} aria-label={`Remove filter: ${chipLabels[key]}`}>{chipLabels[key]} <X size={14} aria-hidden="true" /></Link>)}<Link href="/#rentals">Clear all</Link></div>}
        <div className={filters.view === "map" ? "market-split" : undefined}>
          {filters.view === "map" && <AreaMap points={mapPoints} selected={filters.area ?? undefined} />}
          {catalog.kind === "loading" ? <p role="status">Loading rentals…</p> : catalog.kind !== "ready" ? <p role="alert">Rentals are temporarily unavailable.</p> : results.length ? (
            <div className={`market-grid market-grid-${filters.view}`}>
              {results.map((listing) => {
                const [photo] = rentalPhotoSources(listing.detail_ref, listing.photo_refs);
                return (
                  <article key={listing.detail_ref} className="market-card" id={`rental-${listing.detail_ref}`}>
                    <Link href={`/properties/${encodeURIComponent(listing.detail_ref)}?${query}`} className="market-card-link" aria-label={`View ${listing.title}`}>
                      <div className="market-card-image"><RentalPhoto key={photo} src={photo} alt="" fill /></div>
                      <div className="market-card-copy">
                        <p className="market-card-price">RM {formatNumber(listing.rent)} <small>/ month</small></p>
                        <h3>{listing.title}</h3>
                        <p className="market-location"><MapPin size={15} aria-hidden="true" /> {listing.area}, Kuala Lumpur</p>
                        <ul className="market-card-specs" aria-label="Property specifications">
                          <li><BedDouble size={17} aria-hidden="true" /> {listing.beds} bedrooms</li>
                        </ul>
                      </div>
                    </Link>
                    <SaveRental reference={listing.detail_ref} />
                  </article>
                );
              })}
            </div>
          ) : <div className="rental-empty"><h3>No homes match these filters.</h3><p>Try another neighbourhood or a higher monthly budget.</p><a href="#search">Adjust filters <ArrowRight size={16} aria-hidden="true" /></a></div>}
        </div>
      </section>

      <section className="market-neighbourhoods" id="neighbourhoods" aria-labelledby="neighbourhoods-heading">
        <div className="rental-wrap">
          <h2 id="neighbourhoods-heading">Popular neighbourhoods</h2>
          <div className="market-areas">{areas.map((area, index) => <Link key={area} href={resultsHref("area", area)}><Image src={["/renter/apartment.jpg", "/renter/condo.jpg", "/renter/terrace.jpg"][index % 3]} alt="" fill sizes="(max-width: 700px) 94vw, 32vw" /><span>{area}<ArrowUpRight size={20} aria-hidden="true" /></span></Link>)}</div>
        </div>
      </section>
      <footer className="rental-wrap rental-footer"><a href="#top" className="rental-brand">PropMesh</a><p>Sample rentals with illustrative imagery.</p><a href="#top">Back to top ↑</a></footer>
      <SearchHelp areas={areas} initialFilters={filters} />
    </main>
  );
}
