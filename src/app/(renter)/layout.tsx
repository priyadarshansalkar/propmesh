import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = { title: "PropMesh | Renter portal" };

export default function RenterLayout({ children }: { children: ReactNode }) {
  return children;
}
