import Link from "next/link";

/** The way from the games to the rest of the site, which has no menu here. */
export default function MadeBy() {
  return <p className="play-made">Made by <Link href="/">Payas</Link></p>;
}
