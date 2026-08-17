"use client";

function hueFromSeed(seed: number, offset: number): number {
  return Math.abs((seed >> offset) % 360);
}

export default function CoverArt({
  seed,
  className = "",
  playing = false,
}: {
  seed: number;
  className?: string;
  playing?: boolean;
}) {
  const h1 = hueFromSeed(seed, 0);
  const h2 = hueFromSeed(seed, 5);
  const angle = (seed % 360);

  return (
    <div
      className={`relative overflow-hidden rounded-lg ${className}`}
      style={{
        background: `linear-gradient(${angle}deg, hsl(${h1} 75% 45%), hsl(${h2} 70% 30%))`,
      }}
    >
      <div
        className="absolute inset-0 opacity-40"
        style={{
          background: `radial-gradient(circle at 30% 30%, hsl(${h2} 80% 60% / 0.6), transparent 60%)`,
        }}
      />
      {playing && (
        <div className="absolute bottom-2 right-2 flex items-end gap-0.5 h-4">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="eq-bar w-1 rounded-full bg-white/90"
              style={{ height: "100%", animationDelay: `${i * 0.15}s` }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
