// The Play characters, as plain SVG text. The same drawings are used on the page,
// on the score cards (drawn to a canvas) and in the link previews.

export const INK = "#1d1a26";

const line = (width = 4.5, colour = INK) =>
  `stroke="${colour}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"`;
const eye = (x: number, y: number, r = 7, dx = 0, dy = 0) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${line(3)}/><circle class="pupil" cx="${x + dx}" cy="${y + dy}" r="${r * 0.45}" fill="${INK}"/>`;
const mouth = (d: string, fill = "none") => `<path d="${d}" fill="${fill}" ${line(3.5)}/>`;
const blush = (a: number, b: number, y: number) =>
  `<ellipse cx="${a}" cy="${y}" rx="5" ry="3" fill="#ff7b8a" opacity=".7"/><ellipse cx="${b}" cy="${y}" rx="5" ry="3" fill="#ff7b8a" opacity=".7"/>`;

/** A racing car from behind, 160 by 104. */
export const racer = (body: string, wing: string, helmet: string) => `
  <rect x="33" y="48" width="18" height="34" rx="6" fill="#4a4661" ${line(4)}/><rect x="109" y="48" width="18" height="34" rx="6" fill="#4a4661" ${line(4)}/>
  <circle cx="80" cy="22" r="15" fill="${helmet}" ${line()}/><path d="M68 20H92" ${line(5)}/>
  <path d="M42 92 50 58Q64 48 68 30H92Q96 48 110 58L118 92Z" fill="${body}" ${line()}/>
  <rect x="24" y="36" width="112" height="16" rx="5" fill="${wing}" ${line()}/>
  <rect x="19" y="30" width="12" height="36" rx="4" fill="${body}" ${line()}/><rect x="129" y="30" width="12" height="36" rx="4" fill="${body}" ${line()}/>
  <rect x="4" y="50" width="34" height="50" rx="11" fill="#38344a" ${line()}/><rect x="122" y="50" width="34" height="50" rx="11" fill="#38344a" ${line()}/>
  <path d="M15 60V90M27 60V90M133 60V90M145 60V90" fill="none" ${line(3, "#6d6a80")}/>
  ${eye(65, 68, 9, 0, 2)}${eye(95, 68, 9, 0, 2)}
  <rect x="73" y="80" width="14" height="11" rx="3" fill="#ff3b46" ${line(4)}/>`;

const ART: Record<string, string> = {
  "hot-seat": `
    <path d="M22 34 18 8 43 20ZM98 34 102 8 77 20Z" fill="#8a5a3c" ${line()}/>
    <path d="M60 14C94 14 104 40 104 68 104 98 86 112 60 112S16 98 16 68C16 40 26 14 60 14Z" fill="#a9683c" ${line()}/>
    <path d="M60 60C82 60 86 76 84 108Q60 116 36 108C34 76 38 60 60 60Z" fill="#fffaf0" ${line(3)}/>
    <path d="M16 66Q4 84 14 100 24 96 27 84M104 66Q116 84 106 100 96 96 93 84" fill="#8a5a3c" ${line()}/>
    <circle cx="42" cy="46" r="20" fill="#ffe14d" ${line()}/><circle cx="78" cy="46" r="20" fill="#ffe14d" ${line()}/>
    ${eye(42, 46, 11, 2, 2)}${eye(78, 46, 11, -2, 2)}
    <path d="M53 58H67L60 71Z" fill="#ff9f1c" ${line(3.5)}/>
    <path d="M60 84 40 74V96ZM60 84 80 74V96Z" fill="#d42f45" ${line(3.5)}/><circle cx="60" cy="85" r="5" fill="#d42f45" ${line(3)}/>
    <path d="M26 24Q36 14 50 27M94 24Q84 14 70 27" fill="none" ${line()}/>`,
  "fast-fingers": `
    <path d="M4 40H16M2 56H12M5 72H15" fill="none" ${line()}/>
    <path d="M42 92 34 108H24M82 92 92 106 103 103" fill="none" ${line(7)}/>
    <rect x="20" y="24" width="94" height="68" rx="14" fill="#4c7dff" ${line()}/>
    <rect x="29" y="67" width="13" height="14" rx="3" fill="#fffaf0" ${line(3)}/><rect x="46" y="67" width="42" height="14" rx="3" fill="#ffe14d" ${line(3)}/><rect x="92" y="67" width="13" height="14" rx="3" fill="#fffaf0" ${line(3)}/>
    ${eye(54, 42, 9, 3)}${eye(82, 42, 9, 3)}
    ${mouth("M60 54Q69 64 78 54Z", "#c22f3d")}
    <path d="M42 29 58 31M94 29 78 31" fill="none" ${line(3.5)}/>`,
  "grand-prix": `<g transform="translate(1 24) scale(.74)">${racer("#ff5a5f", "#ffd23f", "#8fd3ff")}</g>`,
  "spot-kick": `
    <circle cx="60" cy="60" r="50" fill="#fffaf0" ${line()}/>
    <path d="M44 12 60 24 77 12Q60 7 44 12ZM11 56 24 46 20 29Q11 40 11 56ZM109 56 96 46 100 29Q109 40 109 56ZM28 98 42 92 50 109Q38 107 28 98ZM92 98 78 92 70 109Q82 107 92 98Z" fill="#4a4661" ${line(4)}/>
    ${eye(45, 55, 11, 2, 2)}${eye(75, 55, 11, 2, 2)}${mouth("M44 74Q60 92 76 74Z", "#c22f3d")}
    ${blush(31, 89, 72)}`,
  "cricket-smash": `
    <g transform="rotate(32 60 60)"><rect x="54" y="2" width="12" height="36" rx="5" fill="#4c7dff" ${line()}/>
    <path d="M42 44Q42 34 60 34T78 44V104Q78 114 60 114T42 104Z" fill="#f2c27b" ${line()}/>
    ${eye(52, 62, 8, 2, 3)}${eye(69, 62, 8, 2, 3)}${mouth("M50 78Q60 92 71 78Z", "#c22f3d")}</g>
    <circle cx="96" cy="96" r="17" fill="#d42f45" ${line()}/><path d="M85 86Q98 94 104 109" fill="none" ${line(3, "#fffaf0")}/>
    <path d="M100 66l5-9M112 74l7-6" fill="none" ${line(3.5)}/>`,
  "sky-patrol": `
    <path d="M52 44 6 66V80L52 74ZM68 44 114 66V80L68 74Z" fill="#ffd23f" ${line()}/>
    <path d="M52 92 34 106V114L60 108 86 114V106L68 92Z" fill="#ffd23f" ${line()}/>
    <path d="M60 8C76 8 78 34 76 58L68 104Q60 110 52 104L44 58C42 34 44 8 60 8Z" fill="#ff5a5f" ${line()}/>
    <path d="M34 9H86" fill="none" ${line(7)}/>
    ${eye(52, 38, 7.5, 0, -2)}${eye(68, 38, 7.5, 0, -2)}${mouth("M53 52Q60 60 67 52")}`,
  // Not games: things that fly around inside Sky Patrol.
  balloon: `
    <path d="M60 88Q52 100 62 118" fill="none" ${line(3)}/>
    <path d="M60 6C88 6 96 30 92 50 88 72 70 86 60 90 50 86 32 72 28 50 24 30 32 6 60 6Z" fill="#ff6fb5" ${line()}/>
    ${eye(50, 44, 8, 0, 3)}${eye(70, 44, 8, 0, 3)}${mouth("M54 62Q60 57 66 62")}`,
  ufo: `
    <path d="M34 56Q34 20 60 20T86 56Z" fill="#8ff0c8" ${line()}/>
    ${eye(60, 42, 12, 0, 3)}
    <ellipse cx="60" cy="66" rx="54" ry="19" fill="#9b7bff" ${line()}/>
    <circle cx="28" cy="67" r="5" fill="#ffe14d" ${line(3)}/><circle cx="60" cy="72" r="5" fill="#ffe14d" ${line(3)}/><circle cx="92" cy="67" r="5" fill="#ffe14d" ${line(3)}/>`,
  storm: `
    <path d="M48 78 38 98H52L44 118 72 90H58L66 78Z" fill="#ffe14d" ${line(4)}/>
    <path d="M26 82Q6 80 8 60 10 44 28 44 32 18 58 20 80 18 88 40 112 40 112 62 110 82 90 82Z" fill="#6d6a80" ${line()}/>
    ${eye(48, 56, 8, 0, 2)}${eye(74, 56, 8, 0, 2)}
    <path d="M38 42 54 48M84 42 68 48" fill="none" ${line(4)}/>${mouth("M54 74Q61 67 68 74")}`,
  star: `
    <path d="M60 8 75 42 112 45 84 69 93 106 60 86 27 106 36 69 8 45 45 42Z" fill="#ffe14d" ${line()}/>
    ${eye(50, 58, 7)}${eye(70, 58, 7)}${mouth("M52 71Q60 81 68 71Z", "#c22f3d")}`,
  daily: `
    <path d="M60 6 71 24 91 16 92 37 113 42 101 60 113 78 92 83 91 104 71 96 60 114 49 96 29 104 28 83 7 78 19 60 7 42 28 37 29 16 49 24Z" fill="#ff9f1c" ${line()}/>
    <circle cx="60" cy="60" r="32" fill="#ffe14d" ${line()}/>
    ${eye(49, 55, 7, 1, 1)}${eye(71, 55, 7, 1, 1)}${blush(40, 80, 67)}
    ${mouth("M47 69Q60 88 73 69Z", "#c22f3d")}`,
  "ten-seconds": `
    <path d="M38 96 28 111M82 96 92 111" fill="none" ${line(7)}/>
    <path d="M18 40A19 19 0 0 1 48 19ZM102 40A19 19 0 0 0 72 19Z" fill="#ffd23f" ${line()}/>
    <path d="M60 22V11M52 10H68" fill="none" ${line()}/>
    <circle cx="60" cy="64" r="41" fill="#ff5a5f" ${line()}/>
    <circle cx="60" cy="64" r="31" fill="#fffaf0" ${line()}/>
    ${eye(49, 59, 7.5, 3, -3)}${eye(71, 59, 7.5, 3, -3)}
    <circle cx="61" cy="78" r="4" fill="${INK}"/>
    <path d="M100 70q8-4 8-12v-14l9 5M108 58" fill="none" ${line(3)}/><circle cx="103" cy="71" r="4.5" fill="${INK}"/>`,
  "quick-tap": `
    <path d="M8 48H24M4 64H20M10 80H22" fill="none" ${line()}/>
    <path d="M70 5 27 65H53L43 115 98 47H69L86 5Z" fill="#ffe14d" ${line()}/>
    ${eye(56, 48, 7, 2)}${eye(75, 48, 7, 2)}
    ${mouth("M56 62Q66 73 74 61Z", "#c22f3d")}
    <path d="M47 37 58 38M84 37 75 38" fill="none" ${line(3.5)}/>`,
  "colour-memory": `
    <path d="M60 10C84 8 107 26 107 52 107 66 101 71 101 84 101 95 88 95 88 84 88 76 78 76 78 86V100C78 111 63 111 63 100V90C63 80 51 80 51 89 51 100 37 100 37 88 37 77 14 72 13 50 12 27 36 12 60 10Z" fill="#ff6fb5" ${line()}/>
    <circle cx="33" cy="35" r="8" fill="#4cc9f0" ${line(3)}/><circle cx="58" cy="24" r="7" fill="#ffe14d" ${line(3)}/><circle cx="85" cy="33" r="8" fill="#5fd068" ${line(3)}/>
    ${eye(48, 51, 8.5, 0, -3)}${eye(73, 51, 8.5, 0, -3)}
    ${mouth("M54 67Q60 73 67 67")}`,
  "tabla-memory": `
    <path d="M10 50Q7 100 38 104 70 101 66 50Z" fill="#4cc9f0" ${line()}/>
    <ellipse cx="38" cy="48" rx="29" ry="13" fill="#fffaf0" ${line()}/><ellipse cx="42" cy="48" rx="11" ry="5" fill="${INK}"/>
    <path d="M69 42 66 101Q88 110 111 101L108 42Z" fill="#d9803f" ${line()}/>
    <ellipse cx="89" cy="41" rx="20" ry="9" fill="#fffaf0" ${line()}/><ellipse cx="89" cy="41" rx="8" ry="3.5" fill="${INK}"/>
    ${eye(29, 74, 6, 1)}${eye(47, 74, 6, 1)}${mouth("M31 87Q38 95 45 87")}
    ${eye(81, 68, 6, -1)}${eye(97, 68, 6, -1)}${mouth("M82 82Q89 94 96 82Z", "#c22f3d")}
    <path d="M18 24q6-8 0-15M58 27q7-8 1-17" fill="none" ${line(3.5)}/>`,
  "monkey-test": `
    <circle cx="18" cy="58" r="14" fill="#a9683c" ${line()}/><circle cx="102" cy="58" r="14" fill="#a9683c" ${line()}/>
    <circle cx="18" cy="58" r="6" fill="#f6cfa0"/><circle cx="102" cy="58" r="6" fill="#f6cfa0"/>
    <path d="M52 17Q56 4 66 8 60 11 64 17" fill="#a9683c" ${line()}/>
    <circle cx="60" cy="60" r="44" fill="#a9683c" ${line()}/>
    <path d="M60 41C50 27 27 34 30 55 31 63 34 66 34 70 26 98 94 98 86 70 86 66 89 63 90 55 93 34 70 27 60 41Z" fill="#f6cfa0" ${line(3.5)}/>
    ${eye(47, 54, 8, 2, 1)}${eye(73, 54, 8, -2, 1)}
    <path d="M56 68h1M63 68h1" ${line()}/>${mouth("M44 76Q60 95 76 76Z", "#c22f3d")}`,
  "flying-rickshaw": `
    <path d="M34 58Q8 60 5 32 16 40 22 34 26 42 38 38Z" fill="#fffaf0" ${line()}/>
    <path d="M24 88V54Q25 26 52 24H78Q93 25 99 48L104 66Q114 70 113 88Z" fill="#3fae68" ${line()}/>
    <path d="M24 54Q25 26 52 24H78Q93 25 99 48V54Z" fill="#ffd23f" ${line()}/>
    <path d="M34 54H52V74H34Z" fill="#1d1a26" ${line(3)}/>
    <circle cx="42" cy="99" r="11" fill="#6d6a80" ${line()}/><circle cx="96" cy="99" r="11" fill="#6d6a80" ${line()}/>
    <path d="M22 88H114" fill="none" ${line()}/>
    ${eye(72, 47, 9, 2)}${eye(92, 47, 9, 2)}
    ${mouth("M74 68Q86 82 98 68Z", "#c22f3d")}
    <path d="M38 60Q16 74 12 54 22 58 26 50 32 56 42 50Z" fill="#fffaf0" ${line()}/>
    <circle cx="111" cy="77" r="4" fill="#fffaf0" ${line(3)}/>`,
  snake: `
    <path d="M16 98H86Q104 98 104 83T86 68H42Q26 68 26 52T42 36H72" fill="none" stroke="${INK}" stroke-width="27" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M16 98H86Q104 98 104 83T86 68H42Q26 68 26 52T42 36H72" fill="none" stroke="#3ec46d" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M30 98h1M48 98h1M66 98h1M84 98h1M60 68h1M78 68h1M44 68h1" stroke="#1f8f4a" stroke-width="8" stroke-linecap="round"/>
    <path d="M96 38H110M110 38l6-5M110 38l6 5" fill="none" stroke="#e0364b" stroke-width="4" stroke-linecap="round"/>
    <rect x="58" y="16" width="42" height="36" rx="17" fill="#3ec46d" ${line()}/>
    ${eye(72, 20, 8, 2, 1)}${eye(90, 20, 8, 2, 1)}${mouth("M76 40Q84 46 92 38")}`,
  downhill: `
    <path d="M17 112H56M64 112H103" ${line(8, "#e0364b")}/>
    <path d="M24 62Q8 56 11 41M96 62Q112 56 109 41" fill="none" stroke="${INK}" stroke-width="19" stroke-linecap="round"/>
    <path d="M24 62Q8 56 11 41M96 62Q112 56 109 41" fill="none" stroke="#e6f6ff" stroke-width="10" stroke-linecap="round"/>
    <path d="M36 24 25 7 46 15ZM84 24 95 7 74 15Z" fill="#ffd23f" ${line()}/>
    <path d="M60 11C86 11 97 32 97 58L103 72 97 76 100 91 90 91 86 107H66L60 99 54 107H34L30 91 20 91 23 76 17 72 23 58C23 32 34 11 60 11Z" fill="#e6f6ff" ${line()}/>
    <path d="M60 29C44 23 34 33 35 47 36 67 84 67 85 47 86 33 76 23 60 29Z" fill="#7cc6ee" ${line(3)}/>
    ${eye(50, 41, 7, 1, 1)}${eye(70, 41, 7, -1, 1)}
    <path d="M42 70H78Q76 88 60 88T42 70Z" fill="#c22f3d" ${line()}/><path d="M48 72l4 7 4-7ZM64 72l4 7 4-7Z" fill="#fff"/>`,
  stack: `
    <rect x="14" y="88" width="84" height="23" rx="4" fill="#4c7dff" ${line()}/>
    <rect x="24" y="65" width="76" height="23" rx="4" fill="#5fd068" ${line()}/>
    <rect x="17" y="42" width="70" height="23" rx="4" fill="#ffe14d" ${line()}/>
    <g transform="rotate(-7 66 24)"><rect x="32" y="8" width="66" height="32" rx="5" fill="#ff5a5f" ${line()}/>
    ${eye(54, 21, 6.5, 0, 2)}${eye(76, 21, 6.5, 0, 2)}${mouth("M61 32Q65 28 69 32")}</g>
    <path d="M106 24q6 5 4 13M18 26q-6-5-3-13" fill="none" ${line(3.5)}/>`,
  "odd-one-out": `
    <rect x="9" y="9" width="47" height="47" rx="9" fill="#9b7bff" ${line()}/><rect x="64" y="9" width="47" height="47" rx="9" fill="#9b7bff" ${line()}/><rect x="9" y="64" width="47" height="47" rx="9" fill="#9b7bff" ${line()}/>
    ${eye(24, 28, 6, 2, 2)}${eye(42, 28, 6, 2, 2)}${mouth("M27 43H39")}
    ${eye(79, 28, 6, 0, 3)}${eye(97, 28, 6, 0, 3)}${mouth("M82 43H94")}
    ${eye(24, 83, 6, 3)}${eye(42, 83, 6, 3)}${mouth("M27 98H39")}
    <g transform="rotate(8 88 88)"><rect x="64" y="64" width="47" height="47" rx="9" fill="#d3c4ff" ${line()}/>
    ${eye(79, 83, 6)}<path d="M92 84Q97 79 102 84" fill="none" ${line(3.5)}/>${mouth("M79 96Q88 106 97 96Z", "#c22f3d")}</g>`,
};

/** A complete SVG document for one character. */
export const artSvg = (slug: string, size = 120) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}">${ART[slug] ?? ART.daily}</svg>`;

export const artUrl = (slug: string, size?: number) => `data:image/svg+xml,${encodeURIComponent(artSvg(slug, size))}`;
