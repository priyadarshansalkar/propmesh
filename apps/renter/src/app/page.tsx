import { House, MapPin } from "lucide-react";

const listings = [
  { ref: "listing_412", title: "1-bedroom in Bangsar", area: "Bangsar", rent: 1350, beds: 1 },
  { ref: "listing_388", title: "1-bedroom in Bangsar", area: "Bangsar", rent: 1450, beds: 1 },
  { ref: "listing_95", title: "1-bedroom in Bangsar", area: "Bangsar", rent: 1500, beds: 1 },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="mb-10 flex items-center gap-3"><House aria-hidden="true" className="text-primary" /><div><p className="text-sm text-slate-500">PropMesh</p><h1 className="text-2xl font-semibold">Find a home in Kuala Lumpur</h1></div></header>
      <section className="mb-8 rounded-xl bg-white p-6 shadow-sm"><p className="mb-4 text-slate-600">Browse synthetic listings while the matchmaker learns your preferences.</p><div className="grid gap-4 md:grid-cols-3">{listings.map((listing) => <article key={listing.ref} className="rounded-lg border border-slate-200 p-5"><div className="mb-5 flex h-28 items-center justify-center rounded-md bg-slate-100 text-slate-400"><House aria-hidden="true" /></div><h2 className="font-semibold">{listing.title}</h2><p className="mt-2 flex items-center gap-1 text-sm text-slate-600"><MapPin size={15} />{listing.area}</p><p className="mt-4 text-lg font-semibold">RM {listing.rent.toLocaleString()} <span className="text-sm font-normal text-slate-500">/ month</span></p><a className="mt-4 inline-block text-sm font-medium text-primary" href={`/properties/${listing.ref}`}>View details</a></article>)}</div></section>
      <section className="rounded-xl bg-slate-900 p-6 text-white"><h2 className="text-lg font-semibold">Need help narrowing it down?</h2><p className="mt-2 text-slate-300">Tell the matchmaker your area, budget, and bedroom needs.</p><form className="mt-4 flex gap-3"><input aria-label="Message" placeholder="e.g. Bangsar, RM 1,500, one bedroom" className="min-h-11 flex-1 rounded-md px-3 text-slate-900" /><button className="rounded-md bg-primary px-4 font-medium" type="button">Ask</button></form></section>
    </main>
  );
}
