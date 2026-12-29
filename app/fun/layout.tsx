import { Baloo_2 } from "next/font/google";
import Lively from "@/components/play/lively";
import "@/components/play/play.css";

const toon = Baloo_2({ subsets: ["latin"], variable: "--font-toon" });

export default function PlayLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${toon.variable} play-world`}><Lively />{children}</div>;
}
