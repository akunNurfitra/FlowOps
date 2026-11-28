import type { Metadata } from "next";
import { Archivo, Public_Sans } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-flowops-display",
  subsets: ["latin"],
});

const publicSans = Public_Sans({
  variable: "--font-flowops-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FlowOps",
  description: "Enterprise workflow automation",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${archivo.variable} ${publicSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
