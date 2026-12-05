"use client";

import Link from "next/link";
import { Coffee, MapPin, TrainFront, Trees } from "lucide-react";
import { useState } from "react";

const categories = [
  { name: "Transit", label: "Example station", distance: 900, Icon: TrainFront, className: "map-transit" },
  { name: "Dining", label: "Example café", distance: 350, Icon: Coffee, className: "map-dining" },
  { name: "Parks", label: "Example park", distance: 1500, Icon: Trees, className: "map-parks" },
];

export function AreaMap({ points, selected }: { points: { area: string; href: string; count: number }[]; selected?: string }) {
  return (
    <div className="market-map" aria-label="Illustrative neighbourhood map">
      {points.map(({ area, href, count }) => (
        <Link key={area} className="market-map-marker" data-area={area} href={href} aria-current={selected === area ? "location" : undefined}>
          <MapPin size={16} aria-hidden="true" /> {area} · {count}
        </Link>
      ))}
      <p>Illustrative area map · Approximate positions</p>
    </div>
  );
}

export function NearbyMap({ area }: { area: string }) {
  const [category, setCategory] = useState("All");
  const [radius, setRadius] = useState(2);
  const nearby = categories.filter((item) => (category === "All" || item.name === category) && item.distance <= radius * 1000);

  return (
    <section className="market-nearby" aria-labelledby="nearby-heading">
      <h2 id="nearby-heading">Explore Your Future Neighbourhood</h2>
      <p>Preview of nearby places in {area}. Markers and distances are illustrative.</p>
      <div className="market-map-controls">
        {["All", ...categories.map(({ name }) => name)].map((name) => (
          <button type="button" className="market-outline" key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
        ))}
        <label>Radius <select value={radius} onChange={(event) => setRadius(Number(event.target.value))}><option value={0.5}>500 m</option><option value={1}>1 km</option><option value={2}>2 km</option></select></label>
      </div>
      <div className="market-map market-poi-map" aria-label="Illustrative map of nearby places">
        <span className="market-map-marker map-home"><MapPin size={17} aria-hidden="true" /> Sample home</span>
        {nearby.map(({ label, distance, Icon, className }) => <span className={`market-map-marker ${className}`} key={label}><Icon size={17} aria-hidden="true" /> {label} · {distance} m</span>)}
        <p role="status">{nearby.length ? `${nearby.length} example places in this radius` : "No example places in this radius"}</p>
      </div>
    </section>
  );
}
