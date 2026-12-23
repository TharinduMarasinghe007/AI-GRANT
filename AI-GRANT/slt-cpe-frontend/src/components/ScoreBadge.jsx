export default function ScoreBadge({ score, status, action }) {
  return (
    <div className={`card score-card ${status.toLowerCase()}`}>
      <span className="score-label">Feasibility Confidence Score</span>
      <h2>
        {score} / 100 — {status}
      </h2>
      <p>{action}</p>
    </div>
  );
}