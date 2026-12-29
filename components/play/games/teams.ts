import { useSyncExternalStore } from "react";
import { racer } from "@/lib/play-art";

export type Team = { name: string; body: string; wing: string; helmet: string };

// The 2026 grid. Colours and names only: no logos, and every car is equally fast.
export const TEAMS: Team[] = [
  { name: "Red Bull", body: "#2b3c86", wing: "#ff3b4e", helmet: "#ffd23f" },
  { name: "Visa Cash App Racing Bulls", body: "#f7f8ff", wing: "#2f55e0", helmet: "#ff4b55" },
  { name: "Ferrari", body: "#e8232f", wing: "#fffaf0", helmet: "#ffd23f" },
  { name: "McLaren", body: "#ff8a1f", wing: "#4a4a5c", helmet: "#4fc3ff" },
  { name: "Mercedes", body: "#c3ccd3", wing: "#1bd1bb", helmet: "#4a4a5c" },
  { name: "Aston Martin", body: "#138a6e", wing: "#d3f24f", helmet: "#fffaf0" },
  { name: "Alpine", body: "#3b9bff", wing: "#ff8fd0", helmet: "#fffaf0" },
  { name: "Williams", body: "#2257e6", wing: "#8fdcff", helmet: "#fffaf0" },
  { name: "Haas", body: "#fafafa", wing: "#e8303c", helmet: "#4a4a5c" },
  { name: "Audi", body: "#a9adba", wing: "#ff4030", helmet: "#4a4a5c" },
  { name: "Cadillac", body: "#4a4a5c", wing: "#f2f2f2", helmet: "#e6bd57" },
];

export const carSvg = (team: Team) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 104" width="480" height="312">${racer(team.body, team.wing, team.helmet)}</svg>`;

/** The cars as ready-made bitmaps, since a race draws many of them every frame. */
export function carSprites() {
  return TEAMS.map((team) => {
    const bitmap = document.createElement("canvas");
    bitmap.width = 480;
    bitmap.height = 312;
    const image = new Image();
    image.onload = () => bitmap.getContext("2d")!.drawImage(image, 0, 0, 480, 312);
    image.src = `data:image/svg+xml,${encodeURIComponent(carSvg(team))}`;
    return bitmap;
  });
}

// The chosen car, remembered for next time.
const KEY = "play-car";
const listeners = new Set<() => void>();
let chosen: number | null = null;

function read() {
  if (chosen === null) {
    try {
      chosen = Math.max(TEAMS.findIndex((team) => team.name === window.localStorage.getItem(KEY)), 0);
    } catch {
      chosen = 0;
    }
  }
  return chosen;
}

export function chooseCar(index: number) {
  chosen = (index + TEAMS.length) % TEAMS.length;
  try {
    window.localStorage.setItem(KEY, TEAMS[chosen].name);
  } catch {
    // storage unavailable: the choice lasts until the page closes
  }
  listeners.forEach((listener) => listener());
}

const listen = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useCar = () => useSyncExternalStore(listen, read, () => 0);
