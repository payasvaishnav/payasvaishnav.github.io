export type Game = {
  slug: string;
  title: string;
  /** One line for the card. */
  blurb: string;
  /** What to do, shown above the game. */
  how: string;
  /** Which way is better. */
  better: "higher" | "lower";
  /** A score as text, e.g. "312 ms". */
  format: (score: number) => string;
  /** The caption people share: a hook, then a dare. `label` is the quiz topic or the racing team. */
  boast: (score: string, label?: string) => string;
  /** The same, for the lowest rank, when boasting would be a lie. */
  flop: (score: string, label?: string) => string;
  /** Background of its tile and score card. */
  colour: string;
  /** Titles from best to worst: the first one whose mark the score reaches is yours. */
  ranks: [mark: number, title: string][];
};

const count = (one: string, many = `${one}s`) => (score: number) => `${score} ${score === 1 ? one : many}`;

// The quiz prizes, by how many questions you got through.
const RUPEES = [0, 1e3, 2e3, 3e3, 5e3, 1e4, 2e4, 4e4, 8e4, 1.6e5, 3.2e5, 6.4e5, 12.5e5, 25e5, 50e5, 1e7];
const DOLLARS = [0, 100, 200, 300, 500, 1e3, 2e3, 4e3, 8e3, 16e3, 32e3, 64e3, 125e3, 250e3, 500e3, 1e6];

/** Rupees in India, dollars everywhere else. The time zone tells, so nobody is asked. Browser only. */
function prize(step: number) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (zone === "Asia/Kolkata" || zone === "Asia/Calcutta") {
    const amount = RUPEES[step] ?? 0;
    return amount >= 1e7 ? `₹${amount / 1e7} crore` : amount >= 1e5 ? `₹${amount / 1e5} lakh` : `₹${amount.toLocaleString("en-IN")}`;
  }
  const amount = DOLLARS[step] ?? 0;
  return amount >= 1e6 ? `$${amount / 1e6} million` : `$${amount.toLocaleString("en-US")}`;
}

export const GAMES: Game[] = [
  {
    slug: "hot-seat",
    title: "Hot Seat",
    blurb: "Pick a topic. 15 questions, 4 lifelines, one huge pretend prize.",
    how: "Pick a topic. The prize grows with each of the 15 questions. Your money is safe after questions 5 and 10, and you can walk away any time.",
    better: "higher",
    format: prize,
    boast: (score, label) => `🦉 I just won ${score} in the Hot Seat (topic: ${label}). Pretend money, very real bragging.\nHow far would you get before the owl gets you?`,
    flop: (score, label) => `🦉 I sat in the Hot Seat (topic: ${label}) and walked out with ${score}. The owl is still laughing.\nPlease tell me you'd do better.`,
    colour: "#b9a5ff",
    ranks: [[15, "Quizillionaire"], [10, "Hot Seat Hero"], [5, "Smart Cookie"], [0, "Audience Member"]],
  },
  {
    slug: "ten-seconds",
    title: "Ten Seconds",
    blurb: "Stop a clock you can't see.",
    how: "Three rounds. Count in your head and stop as close to the target as you can. I will try to put you off.",
    better: "lower",
    format: (score) => `${(score / 1000).toFixed(2)}s off`,
    boast: (score) => `⏰ I counted seconds in my head and was only ${score}. Clocks ask me for the time.\nClose your eyes and beat that.`,
    flop: (score) => `⏰ I tried to count ten seconds in my head. I was ${score}. This explains why I'm always late.\nIs your inner clock any better?`,
    colour: "#8fd3ff",
    ranks: [[150, "Human Clock"], [500, "Well Wound"], [1200, "Slightly Jet-Lagged"], [Infinity, "Lost in Time"]],
  },
  {
    slug: "quick-tap",
    title: "Quick Tap",
    blurb: "How fast are your reflexes, really?",
    how: "Tap the moment the box says NOW. Five tries, and I take the average. Some of the words are there to fool you.",
    better: "lower",
    format: (score) => `${score} ms`,
    boast: (score) => `⚡ ${score}. That's my reaction time. Blink and you've already lost.\nThink your thumbs are faster?`,
    flop: (score) => `⚡ My reaction time is ${score}. I've seen web pages load faster.\nGo on, make me feel worse.`,
    colour: "#b9a5ff",
    ranks: [[200, "Lightning Fingers"], [260, "Ninja Reflexes"], [340, "Pretty Quick"], [Infinity, "Buffering..."]],
  },
  {
    slug: "fast-fingers",
    title: "Fast Fingers",
    blurb: "Type fast. Outrun a snake, a monkey and lightning.",
    how: "Type the silly sentences for 30 seconds. Your speed is in words per minute, and only the right letters count.",
    better: "higher",
    format: (score) => `${score} wpm`,
    boast: (score) => `⌨️ ${score}. My keyboard has asked for a day off.\nCan your fingers keep up?`,
    flop: (score) => `⌨️ I type at a majestic ${score}. Every letter is hand-picked.\nSurely you can beat that?`,
    colour: "#ff9f8a",
    ranks: [[75, "Keyboard on Fire"], [50, "Typing Machine"], [30, "Quick Clicker"], [0, "One-Finger Wizard"]],
  },
  {
    slug: "colour-memory",
    title: "Colour Memory",
    blurb: "See a colour. Now make it again.",
    how: "You get a few seconds with a colour, then it goes away and you mix it back from memory. Five colours, ten points each.",
    better: "higher",
    format: (score) => `${score.toFixed(1)} / 50`,
    boast: (score) => `🎨 I saw five colours, remembered them, and scored ${score}. My eyes deserve a raise.\nYou think you know blue? Prove it.`,
    flop: (score) => `🎨 I scored ${score} at remembering colours. Apparently that was never green.\nCan your eyes do better?`,
    colour: "#ffe27a",
    ranks: [[44, "Walking Colour Picker"], [35, "Eagle Eye"], [22, "Sees Most Colours"], [0, "Artist of the Unexpected"]],
  },
  {
    slug: "tabla-memory",
    title: "Tabla Memory",
    blurb: "Hear a rhythm, play it back. It keeps growing.",
    how: "Listen, then repeat the pattern. One beat is added every round. Best with sound on, but the pads light up too. Keys 1 to 5 work.",
    better: "higher",
    format: count("beat"),
    boast: (score) => `🥁 I played back ${score} on the tabla from memory. The neighbours want an encore.\nHow long can you hold the rhythm?`,
    flop: (score) => `🥁 I lasted ${score} on the tabla. The tabla has filed a complaint.\nCan you keep the beat longer than me?`,
    colour: "#ffb48a",
    ranks: [[12, "Ustad"], [8, "Concert Ready"], [5, "Finds the Beat"], [0, "Charming Noise"]],
  },
  {
    slug: "monkey-test",
    title: "Monkey Test",
    blurb: "Young chimps beat most people at this one.",
    how: "Tap the numbers in order, starting from 1. Once you tap 1, the rest go blank. One more number each round, and one mistake ends it.",
    better: "higher",
    format: count("number"),
    boast: (score) => `🐵 I held ${score} in my head at once. Young chimps are nervous.\nAre you smarter than a monkey? Find out.`,
    flop: (score) => `🐵 I remembered ${score}. A monkey beat me, and it wasn't close.\nSave the honour of our species?`,
    colour: "#a5e887",
    ranks: [[10, "Smarter Than the Chimp"], [8, "Honorary Chimp"], [6, "Good With Bananas"], [0, "Outwitted by a Monkey"]],
  },
  {
    slug: "flying-rickshaw",
    title: "Flying Rickshaw",
    blurb: "A rickshaw with wings, and no brakes.",
    how: "Tap, click or press space to flap. Fly between the buildings, and grab the chai for two extra points.",
    better: "higher",
    format: count("point"),
    boast: (score) => `🛺 ${score} in a flying rickshaw. No brakes, no licence, plenty of chai.\nThink you can fly it further?`,
    flop: (score) => `🛺 I flew a rickshaw into a building and scored ${score}. The meter is still running.\nCould you do any worse?`,
    colour: "#ffd23f",
    ranks: [[40, "Ace Pilot"], [20, "Traffic Legend"], [8, "Meter Running"], [0, "Learner's Licence"]],
  },
  {
    slug: "grand-prix",
    title: "Grand Prix",
    blurb: "Pick your team, start last, finish first.",
    how: "Tap as the lights go out, then steer with the arrow keys or hold either side of the screen. Green strips open your DRS. Stay off the grass.",
    better: "lower",
    format: (score) => `${(score / 1000).toFixed(2)}s`,
    boast: (score, label) => `🏎️ ${score} round the Grand Prix, driving for ${label}. Started last. Didn't stay there.\nLights out. Can you catch me?`,
    flop: (score, label) => `🏎️ I drove for ${label} and took ${score}. The grass was lovely, I saw most of it.\nYou can definitely beat this. Lights out!`,
    colour: "#cfd3e6",
    ranks: [[46000, "World Champion"], [50000, "Podium Regular"], [57000, "Points Finisher"], [Infinity, "Blue Flag Collector"]],
  },
  {
    slug: "spot-kick",
    title: "Spot Kick",
    blurb: "You, the ball, and a very smug goalkeeper.",
    how: "Tap or press space to pick a side, then again to pick the height. Shoot where the keeper isn't. One miss and it's over.",
    better: "higher",
    format: count("goal"),
    boast: (score) => `⚽ ${score} in a row from the penalty spot. The keeper has asked for a transfer.\nOne miss and it's over. How many can you score?`,
    flop: (score) => `⚽ ${score} from the penalty spot. Row Z has a new ball.\nHold your nerve better than I did?`,
    colour: "#a5e8b4",
    ranks: [[15, "Penalty Legend"], [8, "Ice in the Veins"], [3, "Safe Boots"], [0, "Row Z"]],
  },
  {
    slug: "cricket-smash",
    title: "Cricket Smash",
    blurb: "One batter, one bat, and a very loud crowd.",
    how: "Tap, click or press space to swing just as the ball reaches the bat. Perfect timing is a six. You bat until you miss.",
    better: "higher",
    format: count("run"),
    boast: (score) => `🏏 ${score} in one innings. They're still looking for the ball.\nPad up. Can you outscore me?`,
    flop: (score) => `🏏 I walked out to a full stadium and made ${score}. Long walk back.\nCan you at least beat that?`,
    colour: "#b6e880",
    ranks: [[100, "Century Maker"], [50, "Crowd Favourite"], [18, "Solid Bat"], [0, "Out for Not Much"]],
  },
  {
    slug: "sky-patrol",
    title: "Sky Patrol",
    blurb: "Pop the balloons, zap the UFOs, dodge the storms.",
    how: "Move with your mouse, finger or arrow keys. The plane fires by itself. Stars triple your shots, and storm clouds can't be shot.",
    better: "higher",
    format: count("point"),
    boast: (score) => `✈️ ${score} on Sky Patrol. The UFOs have gone home to tell their mum.\nReady to take my place in the cockpit?`,
    flop: (score) => `✈️ ${score} on Sky Patrol, then I lost a fight with the weather, or possibly a balloon.\nCan you stay up longer?`,
    colour: "#a9c7ff",
    ranks: [[150, "Top Pilot"], [80, "Squadron Leader"], [30, "Wingman"], [0, "Paper Plane"]],
  },
  {
    slug: "snake",
    title: "Snake",
    blurb: "Eat, grow, don't bite yourself.",
    how: "Arrow keys or WASD to turn, or swipe on a phone. It speeds up as you eat.",
    better: "higher",
    format: count("point"),
    boast: (score) => `🐍 ${score} in Snake. My old Nokia would be proud.\nCan you grow a bigger one?`,
    flop: (score) => `🐍 ${score} in Snake. I ate one apple too many, and then myself.\nYou can beat a worm, right?`,
    colour: "#c9f06b",
    ranks: [[40, "Anaconda"], [20, "Proper Python"], [8, "Garden Snake"], [0, "Worm"]],
  },
  {
    slug: "downhill",
    title: "Downhill",
    blurb: "Ski, dodge trees, and don't get eaten.",
    how: "Steer with the left and right arrow keys, or by moving your mouse or finger. Turning slows you down. Something is waiting past 600 metres.",
    better: "higher",
    format: (score) => `${score} m`,
    boast: (score) => `⛷️ I skied ${score} with something big and hairy right behind me.\nHow far would you get before it's hungry?`,
    flop: (score) => `⛷️ I skied ${score} and then hugged a tree. Firmly.\nCan you make it further down?`,
    colour: "#7fc4ff",
    ranks: [[1200, "Yeti Nightmare"], [600, "Faster Than Hunger"], [250, "Decent Skier"], [0, "Tree Hugger"]],
  },
  {
    slug: "stack",
    title: "Stack",
    blurb: "One button. How tall can you build?",
    how: "Tap or press space to drop the block. Whatever hangs over the edge is cut off. Land it perfectly and you lose nothing.",
    better: "higher",
    format: count("block"),
    boast: (score) => `🏗️ I stacked ${score} with one button and zero permits.\nThink you can build higher?`,
    flop: (score) => `🏗️ I stacked ${score}. It's less a tower, more a warning.\nCan you build one that stays up?`,
    colour: "#ffa3d1",
    ranks: [[35, "Skyscraper"], [20, "Master Builder"], [8, "Solid Contractor"], [0, "Pile of Bricks"]],
  },
  {
    slug: "odd-one-out",
    title: "Odd One Out",
    blurb: "One square is a slightly different shade.",
    how: "Find the square that doesn't match. You have 30 seconds, and a wrong tap costs you three of them.",
    better: "higher",
    format: count("found", "found"),
    boast: (score) => `👀 ${score} in 30 seconds. I see shades that don't exist yet.\nHow sharp are your eyes?`,
    flop: (score) => `👀 ${score} in 30 seconds. All the squares looked the same and I stand by that.\nCan you spot more than me?`,
    colour: "#8ff0c8",
    ranks: [[24, "Hawk Eyes"], [18, "Sharp Looker"], [12, "Good Spotter"], [0, "Needs New Glasses"]],
  },
];

/** Three short rounds, picked by the date. Lives at /fun/daily/. */
export const DAILY: Game = {
  slug: "daily",
  title: "Daily Challenge",
  blurb: "Three quick rounds. The same ones for everyone, one try a day.",
  how: "Three quick rounds, 100 points each. Everyone in the world gets the same ones today, and you only get one try.",
  better: "higher",
  format: (score) => `${score} / 300`,
  boast: (score) => `🔥 ${score} in today's challenge. Same rounds for everyone, one try, no excuses.\nYour turn.`,
  flop: (score) => `🙈 ${score} in today's challenge. I'd like to speak to whoever made it.\nYou get the same rounds and one try. Beat me?`,
  colour: "#ffc93c",
  ranks: [[270, "Unreal"], [220, "On Fire"], [150, "Having a Good Day"], [0, "Tomorrow Is Another Day"]],
};

export const getGame = (slug: string) => (slug === DAILY.slug ? DAILY : GAMES.find((game) => game.slug === slug));

export const beats = (game: Game, score: number, other: number) =>
  game.better === "lower" ? score < other : score > other;

/** Three stars for the best title, none for the worst. */
export const starsOf = (game: Game, score: number) =>
  Math.max(3 - game.ranks.findIndex(([mark]) => (game.better === "lower" ? score <= mark : score >= mark)), 0);

export const rankOf = (game: Game, score: number) =>
  (game.ranks.find(([mark]) => (game.better === "lower" ? score <= mark : score >= mark)) ?? game.ranks.at(-1)!)[1];

export const captionOf = (game: Game, score: number, label?: string) =>
  (starsOf(game, score) ? game.boast : game.flop)(game.format(score), label);
