import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import tokens from "@propmesh/design-tokens/tokens.json";
import "./globals.css";

export const metadata: Metadata = { title: "PropMesh | Agent console" };

const theme: CSSProperties & { "--propmesh-primary": string } = {
  "--propmesh-primary": tokens.colors.primary,
  backgroundColor: tokens.colors.background,
  color: tokens.colors.text,
  fontFamily: tokens.font,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={theme}>{children}</body>
    </html>
  );
}
