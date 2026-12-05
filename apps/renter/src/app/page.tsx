import { House } from "lucide-react";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-10">
      <House aria-hidden="true" className="text-primary" />
      <h1 className="text-2xl font-semibold">PropMesh renter portal</h1>
    </main>
  );
}
