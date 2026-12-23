export default function CpeRecommendations({ primaryCpe, backupCpe }) {
  return (
    <div className="cpe-grid">
      <div className="card">
        <span className="muted">Primary CPE</span>
        <h3>{primaryCpe.model}</h3>
        <p>
          {primaryCpe.stock} units — {primaryCpe.depot}
        </p>
      </div>
      <div className="card">
        <span className="muted">Backup CPE</span>
        <h3>{backupCpe.model}</h3>
        <p>
          {backupCpe.stock} units — {backupCpe.depot}
        </p>
      </div>
    </div>
  );
}