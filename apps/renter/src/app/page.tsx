import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Bath, BedDouble, Building2, Car, House, LayoutGrid, List, Map, MapPin, Maximize, Search, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@propmesh/ui/button";
import { areas, browseRentals, formatNumber, furnishingLabels, readRentalFilters, rentalSearchParams, type RentalQuery } from "../lib/rentals";
import { AreaMap } from "./area-map";
import { SaveRental } from "./rental-actions";
import { SearchHelp } from "./search-help";

export default async function Home({ searchParams }: { searchParams: Promise<RentalQuery> }) {
  const filters = readRentalFilters(await searchParams);
  const results = browseRentals(filters);
  const query = rentalSearchParams(filters);
  const chipLabels: Record<string, string> = {
    area: filters.area ?? "", budget: `Up to RM ${formatNumber(filters.budget_max ?? 0)}`,
    min: `From RM ${formatNumber(filters.min ?? 0)}`, beds: `${filters.bedrooms} bedrooms`,
    baths: `${filters.baths}+ bathrooms`, sqft: `${filters.sqft}+ sq ft`,
    type: filters.property_type === "landed" ? "Landed home" : "Apartment",
    furnishing: filters.furnishing ? furnishingLabels[filters.furnishing] : "",
    pets: "Pet-friendly", parking: "Parking", moveIn: `Move in by ${filters.moveIn}`,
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
    count: browseRentals({ ...filters, area }).length,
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
            <label><span id="market-type-label">Property type</span><select name="type" aria-labelledby="market-type-label" defaultValue={filters.property_type ?? ""}><option value="">Any type</option><option value="apartment">Apartment</option><option value="landed">Landed home</option></select></label>
            <label>Monthly budget<input name="budget" type="number" min={1} max={100000} placeholder="Maximum (RM)" defaultValue={filters.budget_max ?? ""} /></label>
            <label>Bedrooms<input name="beds" type="number" min={0} max={20} placeholder="Any bedrooms" defaultValue={filters.bedrooms ?? ""} /></label>
            <Button type="submit" className="market-primary"><Search size={18} aria-hidden="true" /> Search properties</Button>
          </div>
          <details className="market-advanced" open={Boolean(filters.min || filters.baths || filters.sqft || filters.furnishing || filters.parking || filters.pets || filters.moveIn)}>
            <summary><SlidersHorizontal size={17} aria-hidden="true" /> More filters</summary>
            <div>
              <label>Minimum rent<input name="min" type="number" min={1} max={100000} placeholder="RM" defaultValue={filters.min ?? ""} /></label>
              <label>Minimum bathrooms<input name="baths" type="number" min={1} max={20} placeholder="Any" defaultValue={filters.baths ?? ""} /></label>
              <label>Minimum floor area<input name="sqft" type="number" min={1} max={20000} placeholder="Sq ft" defaultValue={filters.sqft ?? ""} /></label>
              <label><span id="market-furnishing">Furnishing</span><select aria-labelledby="market-furnishing" name="furnishing" defaultValue={filters.furnishing ?? ""}><option value="">Any</option>{Object.entries(furnishingLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}</select></label>
              <label>Move in by<input name="moveIn" type="date" defaultValue={filters.moveIn ?? ""} /></label>
              <label className="market-check"><input name="parking" type="checkbox" value="1" defaultChecked={filters.parking} /> Parking</label>
              <label className="market-check"><input name="pets" type="checkbox" value="1" defaultChecked={filters.pets} /> Pet-friendly</label>
              <Button type="submit" className="market-primary">Apply filters</Button>
            </div>
          </details>
          <input type="hidden" name="view" value={filters.view} />
          <input type="hidden" name="sort" value={filters.sort} />
        </form>
        <div className="market-popular"><span>Popular searches</span>{areas.map((area) => <Link key={area} href={resultsHref("area", area)}>{area}</Link>)}</div>
      </div>

      <section className="rental-wrap market-results" id="rentals" aria-labelledby="listings-heading">
        <nav className="market-categories" aria-label="Rental categories">
          <Link href="/#rentals"><LayoutGrid size={18} aria-hidden="true" /> All rentals</Link>
          <Link href={resultsHref("type", "apartment")}><Building2 size={18} aria-hidden="true" /> Apartments</Link>
          <Link href={resultsHref("type", "landed")}><House size={18} aria-hidden="true" /> Landed homes</Link>
          <Link href={resultsHref("pets", "1")}>Pet-friendly</Link>
          <Link href={resultsHref("sort", "newest")}>Recently added</Link>
        </nav>
        <div className="market-results-header">
          <div><h2 id="listings-heading">{active.length ? "Search results" : filters.sort === "newest" ? "Recently added rentals" : "Featured rentals"}</h2><p>{results.length} sample {results.length === 1 ? "home" : "homes"} · Kuala Lumpur</p></div>
          <div className="market-results-tools">
            <a className="market-outline" href="#search"><SlidersHorizontal size={17} aria-hidden="true" /> Filters</a>
            <nav aria-label="Listing view">{([{ view: "grid", Icon: LayoutGrid }, { view: "list", Icon: List }, { view: "map", Icon: Map }] as const).map(({ view, Icon }) => <Link key={view} href={resultsHref("view", view === "grid" ? null : view)} aria-current={filters.view === view ? "page" : undefined}><Icon size={17} aria-hidden="true" /> {view}</Link>)}</nav>
            <form aria-label="Sort rentals" action="/#rentals" method="get">
              {[...query].filter(([key]) => key !== "sort").map(([key, value]) => <input type="hidden" name={key} value={value} key={key} />)}
              <select aria-label="Sort by" name="sort" key={filters.sort} defaultValue={filters.sort}><option value="featured">Featured</option><option value="newest">Newest</option><option value="rent-asc">Lowest rent</option><option value="rent-desc">Highest rent</option></select>
              <button type="submit" className="market-outline">Sort</button>
            </form>
          </div>
        </div>
        {active.length > 0 && <div className="market-chips">{active.map((key) => <Link key={key} href={resultsHref(key, null)} aria-label={`Remove filter: ${chipLabels[key]}`}>{chipLabels[key]} <X size={14} aria-hidden="true" /></Link>)}<Link href="/#rentals">Clear all</Link></div>}
        <div className={filters.view === "map" ? "market-split" : undefined}>
          {filters.view === "map" && <AreaMap points={mapPoints} selected={filters.area ?? undefined} />}
          {results.length ? (
            <div className={`market-grid market-grid-${filters.view}`}>
              {results.map((listing) => (
                <article key={listing.detail_ref} className="market-card" id={`rental-${listing.detail_ref}`}>
                  <Link href={`/properties/${encodeURIComponent(listing.detail_ref)}?${query}`} className="market-card-link" aria-label={`View ${listing.title}`}>
                    <div className="market-card-image">
                      <Image src={listing.image} alt="" fill sizes="(max-width: 600px) 94vw, (max-width: 950px) 45vw, 30vw" />
                      <span>{listing.property_type === "landed" ? "Landed home" : "Apartment"}</span>
                    </div>
                    <div className="market-card-copy">
                      <p className="market-card-price">RM {formatNumber(listing.rent)} <small>/ month</small></p>
                      <h3>{listing.title}</h3>
                      <p className="market-location"><MapPin size={15} aria-hidden="true" /> {listing.area}, Kuala Lumpur</p>
                      <ul className="market-card-specs" aria-label="Property specifications">
                        <li><BedDouble size={17} aria-hidden="true" /> {listing.beds} bed</li><li><Bath size={17} aria-hidden="true" /> {listing.baths} bath</li>
                        <li><Maximize size={16} aria-hidden="true" /> {formatNumber(listing.sqft)} sq ft</li><li><Car size={17} aria-hidden="true" /> {listing.parking} parking</li>
                      </ul>
                      <p className="market-card-furnishing">{furnishingLabels[listing.furnishing]}{listing.pets && " · Pets allowed"}</p>
                    </div>
                  </Link>
                  <SaveRental reference={listing.detail_ref} />
                </article>
              ))}
            </div>
          ) : <div className="rental-empty"><h3>No homes match these filters.</h3><p>Try another neighbourhood or a higher monthly budget.</p><a href="#search">Adjust filters <ArrowRight size={16} aria-hidden="true" /></a></div>}
        </div>
      </section>

      <section className="rental-wrap market-discover" aria-label="More ways to browse">
        <div><h2>Recently added</h2><p>Browse the newest homes in the sample catalogue.</p><Link href="/?sort=newest#rentals">View newest rentals <ArrowRight size={17} aria-hidden="true" /></Link></div>
        <div><h2>Recommended searches</h2><p>Start with a location, a property type, or a home that welcomes pets.</p><div className="market-chips"><Link href="/?area=Bangsar#rentals">Bangsar rentals</Link><Link href="/?type=apartment#rentals">Apartments</Link><Link href="/?pets=1#rentals">Pet-friendly</Link></div></div>
      </section>
      <section className="market-neighbourhoods" id="neighbourhoods" aria-labelledby="neighbourhoods-heading">
        <div className="rental-wrap">
          <h2 id="neighbourhoods-heading">Popular neighbourhoods</h2>
          <div className="market-areas">{areas.map((area, index) => <Link key={area} href={resultsHref("area", area)}><Image src={["/renter/apartment.jpg", "/renter/condo.jpg", "/renter/terrace.jpg"][index]} alt="" fill sizes="(max-width: 700px) 94vw, 32vw" /><span>{area}<ArrowUpRight size={20} aria-hidden="true" /></span></Link>)}</div>
          <h3>Explore by lifestyle</h3>
          <div className="market-chips"><Link href={resultsHref("pets", "1")}>Rent with pets</Link><Link href={resultsHref("parking", "1")}>Homes with parking</Link><Link href={resultsHref("type", "landed")}>Landed homes</Link></div>
        </div>
      </section>
      <footer className="rental-wrap rental-footer"><a href="#top" className="rental-brand">PropMesh</a><p>Sample rentals with illustrative imagery.</p><a href="#top">Back to top ↑</a></footer>
      <SearchHelp areas={areas} initialFilters={filters} />
    </main>
  );
}
