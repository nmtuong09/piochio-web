const COLORS = ["var(--mn)", "var(--vang)", "var(--th)", "var(--cs)", "var(--pt)"];

export function Confetti() {
  return (
    <div className="phao" aria-hidden="true">
      {Array.from({ length: 28 }, (_, i) => (
        <i
          // biome-ignore lint/suspicious/noArrayIndexKey: các mảnh giấy giống nhau
          key={i}
          style={{
            left: `${(i * 37) % 100}%`,
            background: COLORS[i % 5],
            animationDelay: `${(i % 7) * 0.09}s`,
          }}
        />
      ))}
    </div>
  );
}
