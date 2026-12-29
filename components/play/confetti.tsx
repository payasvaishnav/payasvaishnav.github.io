const COLOURS = ["#ff5a5f", "#ffd23f", "#4cc9f0", "#5fd068", "#9b7bff", "#ff6fb5"];

/** Scattered by index instead of at random, so it renders the same every time. */
export default function Confetti() {
  return (
    <span className="play-confetti" aria-hidden="true">
      {Array.from({ length: 36 }, (_, index) => (
        <i
          key={index}
          style={{
            left: `${(index * 37) % 100}%`,
            background: COLOURS[index % COLOURS.length],
            animationDelay: `${((index * 13) % 20) / 25}s`,
            animationDuration: `${1.6 + ((index * 7) % 10) / 8}s`,
          }}
        />
      ))}
    </span>
  );
}
