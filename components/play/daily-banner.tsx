"use client";

import Link from "next/link";
import { DAILY } from "@/lib/games";
import Art from "./art";
import { useDaily, useToday } from "./daily-store";

export default function DailyBanner() {
  const today = useToday();
  const { scores, done } = useDaily(today);
  const total = scores.reduce((sum, score) => sum + score, 0);
  return (
    <section className="play-today">
      <Art slug="daily" />
      <div>
        <h3>Daily Challenge {today > 0 && `#${today}`}</h3>
        <p>
          {done
            ? `You got ${DAILY.format(total)} today. New rounds at midnight.`
            : "Three quick rounds, the same for everyone. One try a day."}
        </p>
      </div>
      <Link href="/fun/daily" className="play-button">
        {done ? "See your card" : scores.length ? "Keep going" : "Play today's"}
      </Link>
    </section>
  );
}
