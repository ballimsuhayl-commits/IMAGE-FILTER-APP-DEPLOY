import "./globals.css";
import type { Metadata } from "next";
import { Anton, Inter, Playfair_Display, Lato, Oswald, Montserrat, Abril_Fatface } from "next/font/google";

const anton = Anton({ subsets: ["latin"], weight: ["400"], variable: "--font-anton" });
const inter = Inter({ subsets: ["latin"], weight: ["300","400","500","600","700","800","900"], variable: "--font-inter" });
const playfair = Playfair_Display({ subsets: ["latin"], weight: ["400","700","900"], variable: "--font-playfair" });
const lato = Lato({ subsets: ["latin"], weight: ["300","400","700","900"], variable: "--font-lato" });
const oswald = Oswald({ subsets: ["latin"], weight: ["300","400","500","600","700"], variable: "--font-oswald" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["300","400","500","600","700","800","900"], variable: "--font-montserrat" });
const abril = Abril_Fatface({ subsets: ["latin"], weight: ["400"], variable: "--font-abril" });

export const metadata: Metadata = {
  title: "The Grid Portrait",
  description: "Grid Studio + Char Lab + Typo Mask",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={[
      anton.variable,
      inter.variable,
      playfair.variable,
      lato.variable,
      oswald.variable,
      montserrat.variable,
      abril.variable,
    ].join(" ")}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
