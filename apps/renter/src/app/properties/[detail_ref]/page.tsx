import Link from "next/link";

const details: Record<string, { title: string; area: string; rent: number; beds: number; summary: string }> = {
  listing_412: { title: "1-bedroom in Bangsar", area: "Bangsar", rent: 1350, beds: 1, summary: "Residential lane off a main road. Cafes and restaurants are about 400 m away." },
  listing_388: { title: "1-bedroom in Bangsar", area: "Bangsar", rent: 1450, beds: 1, summary: "Close to the main road and shops." },
  listing_95: { title: "1-bedroom in Bangsar", area: "Bangsar", rent: 1500, beds: 1, summary: "Synthetic sample listing for local development." },
};

export default async function PropertyPage({ params }: { params: Promise<{ detail_ref: string }> }) {
  const { detail_ref } = await params;
  const detail = details[detail_ref];
  if (!detail) return <main className="mx-auto max-w-3xl px-5 py-16"><h1 className="text-2xl font-semibold">Listing unavailable</h1><Link className="mt-4 inline-block text-primary" href="/">Back to listings</Link></main>;
  return <main className="mx-auto max-w-3xl px-5 py-10"><Link className="text-sm text-primary" href="/">← All listings</Link><div className="mt-6 rounded-xl bg-white p-6 shadow-sm"><div className="mb-6 h-56 rounded-lg bg-slate-100" /><h1 className="text-3xl font-semibold">{detail.title}</h1><p className="mt-2 text-slate-600">{detail.area} · {detail.beds} bedroom</p><p className="mt-6 text-2xl font-semibold">RM {detail.rent.toLocaleString()} <span className="text-base font-normal text-slate-500">/ month</span></p><p className="mt-6 leading-7 text-slate-700">{detail.summary}</p><button className="mt-8 min-h-11 rounded-md bg-primary px-5 font-medium text-white">Express interest</button></div></main>;
}
