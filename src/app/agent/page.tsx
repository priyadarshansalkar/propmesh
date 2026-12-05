import { Building2, Bell, ClipboardList, Home as HomeIcon, Users } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-10"><header className="mb-10 flex items-center justify-between"><div className="flex items-center gap-3"><Building2 aria-hidden="true" className="text-primary" /><div><p className="text-sm text-slate-500">PropMesh</p><h1 className="text-2xl font-semibold">Agent console</h1></div></div><Bell aria-label="Notifications" /></header><div className="grid gap-4 md:grid-cols-3"><article className="rounded-xl bg-white p-6 shadow-sm"><ClipboardList className="text-primary" /><p className="mt-5 text-sm text-slate-500">Open viewing requests</p><p className="mt-1 text-3xl font-semibold">4</p></article><article className="rounded-xl bg-white p-6 shadow-sm"><HomeIcon className="text-primary" /><p className="mt-5 text-sm text-slate-500">Inventory drafts</p><p className="mt-1 text-3xl font-semibold">3</p></article><article className="rounded-xl bg-white p-6 shadow-sm"><Users className="text-primary" /><p className="mt-5 text-sm text-slate-500">Active leads</p><p className="mt-1 text-3xl font-semibold">12</p></article></div><section className="mt-8 rounded-xl bg-white p-6 shadow-sm"><h2 className="text-lg font-semibold">Today</h2><p className="mt-2 text-slate-600">Review requests, inventory quality, and approved network shares from one workspace.</p></section>
    </main>
  );
}
