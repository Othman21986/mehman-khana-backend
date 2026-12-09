import type { ReactNode } from "react";

export const metadata = {
  title: "Mehman Khana by Othman — Shared Order Backend",
  description: "One API + database for the customer website, customer app, admin panel, POS and rider app.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: "2rem" }}>{children}</body>
    </html>
  );
}
