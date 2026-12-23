export default function RuleAuditPanel({ gates }) {
  return (
    <div className="card">
      <h3>Stage 2: Hard-Gate Rules</h3>
      <ul className="gate-list">
        {gates.map((gate, index) => (
          <li key={index} className="gate-item">
            <div>
              <strong>{gate.name}</strong>
              <p className="muted">{gate.detail}</p>
            </div>
            <span className={`pill ${gate.passed ? "pass" : "review"}`}>
              {gate.passed ? "PASS" : "REVIEW"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}