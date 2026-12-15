export function ScoreRing({ score, label, size = "regular" }: { score: number; label?: string; size?: "small" | "regular" | "large" }) {
  const percentage = Math.max(0, Math.min(100, (score / 5) * 100));
  return (
    <div className={`score-ring score-ring-${size}`} style={{ "--score": `${percentage}%` } as React.CSSProperties}>
      <div>
        <strong>{score.toFixed(1)}</strong>
        <span>{label || "out of 5"}</span>
      </div>
    </div>
  );
}
