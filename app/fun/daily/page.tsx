import type { Metadata } from "next";
import Link from "next/link";
import Daily from "@/components/play/daily";
import Room from "@/components/play/room";
import { socialMetadata } from "@/lib/og-card";
import { DAILY } from "@/lib/games";

export const metadata: Metadata = {
  title: DAILY.title,
  description: DAILY.blurb,
  ...socialMetadata("/fun/daily/og.png"),
};

export default function DailyPage() {
  return (
    <Room game={DAILY} foot={<Link href="/fun">Play the other games →</Link>}>
      <Daily />
    </Room>
  );
}
