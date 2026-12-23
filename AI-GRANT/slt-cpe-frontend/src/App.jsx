import { useState, useEffect } from "react";
import "./App.css";
import sltLogo from "./assets/slt-logo.svg";
import { checkFeasibility } from "./services/api";

function Sparkline({ points, color }) {
  return (
    <svg className="sparkline" viewBox="0 0 100 36" fill="none">
      <polyline
        points={points}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const RECENT_RUNS = [
  { id: "SLT-B2B-2026-0499", customer: "Dialog Axiata Col.", bw: "100M", score: "92.4", status: "GREEN" },
  { id: "SLT-B2B-2026-0489", customer: "Hayleys PLC", bw: "500M", score: "64.0", status: "YELLOW" },
];

export default function App() {
  const [headerOpen, setHeaderOpen] = useState(true);
  const [clock, setClock] = useState("");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    orderId: "SLT-B2B-2026-0491",
    customerName: "Acme Lanka (Pvt) Ltd",
    location: "Kandy City Centre (Exchange: KDY-04)",
    serviceType: "Dedicated Internet Access (DIA)",
    bandwidth: 200,
    cpeModel: "Huawei AR6121",
  });

  const [result, setResult] = useState({
    score: 88.0,
    status: "GREEN",
    action: "Order complies with all Stage 2 hard gates. Auto-reservation available for primary CPE.",
    gates: [
      { name: "Real Inventory Gate", passed: true, detail: "12 units available (15 physical - 2 reserved - 1 faulty)" },
      { name: "Hardware Compatibility", passed: true, detail: "Huawei AR6121 supports requested bandwidth & interface" },
      { name: "Port & Capacity Headroom", passed: true, detail: "Spare port confirmed at MSAN-KDY-04 (Uplink: 42% utilized)" },
    ],
    weights: [
      { label: "Network Readiness (30%)", val: "28/30", pct: 93, color: "linear-gradient(90deg,#18d284,#34d399)" },
      { label: "CPE Availability (25%)", val: "22/25", pct: 88, color: "linear-gradient(90deg,#10b981,#22d3ee)" },
      { label: "Fibre Proximity (20%)", val: "18/20", pct: 90, color: "linear-gradient(90deg,#0ea5e9,#38bdf8)" },
      { label: "Historical Success (15%)", val: "12/15", pct: 80, color: "linear-gradient(90deg,#6366f1,#a855f7)" },
      { label: "Field Readiness (10%)", val: "8/10", pct: 80, color: "linear-gradient(90deg,#f59e0b,#fb923c)" },
    ],
    primaryCpe: { model: "Huawei AR6121", serial: "AR6121-KDY-04...", depot: "Colombo Central", stock: 12 },
    backupCpe: { model: "Cisco ISR 4321", serial: "ISR4321-SLT-09...", depot: "Kandy Regional", stock: 5 },
  });

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(
        now.toLocaleString("en-GB", {
          timeZone: "Asia/Colombo",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "bandwidth" ? Number(value) : value,
    }));
  };

  const handleRun = async (e) => {
    e.preventDefault();
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    const apiRes = await checkFeasibility(form);
    setResult((prev) => ({
      ...prev,
      score: apiRes.score,
      status: apiRes.status,
      action: apiRes.action,
      gates: apiRes.gates,
    }));
    setLoading(false);
  };

  return (
    <div>
      {/* Collapse Toggle Strip */}
      <div className="collapse-bar">
        <button className="collapse-btn" onClick={() => setHeaderOpen((v) => !v)}>
          {headerOpen ? "▲ Collapse Header" : "▼ Expand Header"}
        </button>
      </div>

      {/* SLT Mobitel Header */}
      {headerOpen && (
        <header className="navbar">
          <div className="nav-left">
            <img src={sltLogo} alt="SLTMOBITEL" className="brand-logo" />
            <div className="nav-divider" />
            <div className="brand-sub">
              ENTERPRISE<br />SOLUTIONS
            </div>
            <div className="nav-title-block">
              <h1>
                CPE AVAILABILITY &amp; SERVICE FEASIBILITY TERMINAL
                <span className="env-pill">PRODUCTION ENVIRONMENT • B2B PROVISIONING</span>
              </h1>
              <p>Rule-Based Decision Support Engine (AI Grant 2026)</p>
            </div>
          </div>

          <div className="nav-right">
            <span className="status-chip mode">MODE</span>
            <span className="status-chip api">API KEYS: ACTIVE</span>
            <div className="user-block">
              <div className="avatar">KS</div>
              <div className="user-meta mono">
                <strong>ENG. K. SILVA • PROVISIONING</strong>
                <span>Colombo Live: {clock}</span>
              </div>
            </div>
          </div>
        </header>
      )}

      <div className="shell">
        {/* Top 4 KPI Cards with Sparklines */}
        <div className="kpi-grid">
          <div className="kpi-card">
            <div>
              <div className="kpi-label">Feasibility Index</div>
              <div className="kpi-val mono">
                {result.score.toFixed(1)} / 100
                <span className="kpi-delta">+2.4%</span>
              </div>
              <div className="kpi-sub">HIGH FEASIBILITY</div>
            </div>
            <Sparkline points="0,30 18,22 35,25 55,14 75,18 100,6" color="#18d284" />
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Active Stock Units</div>
              <div className="kpi-val mono">17 UNITS</div>
              <div className="kpi-sub">2 REGIONAL DEPOTS: Colombo &amp; Kandy</div>
            </div>
            <Sparkline points="0,28 20,24 40,29 60,16 80,19 100,8" color="#38bdf8" />
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Cache Freshness</div>
              <div className="kpi-val mono">12m AGO</div>
              <div className="kpi-sub">OK (&lt;60m) • ERP &amp; OSS</div>
            </div>
            <Sparkline points="0,22 25,20 45,10 65,16 85,12 100,15" color="#f5b942" />
          </div>

          <div className="kpi-card">
            <div>
              <div className="kpi-label">Pipeline Latency</div>
              <div className="kpi-val mono">{loading ? "..." : "184ms"}</div>
              <div className="kpi-sub">ASYNC (5 API CONNECTIONS)</div>
            </div>
            <Sparkline points="0,26 15,24 30,10 45,28 65,12 85,22 100,18" color="#a78bfa" />
          </div>
        </div>

        {/* Main 2-Column Dashboard */}
        <div className="main-grid">
          {/* LEFT: Order Evaluation Ticket */}
          <section className="panel">
            <div className="panel-title">Order Evaluation Ticket [CIBEL Integrated]</div>
            <form onSubmit={handleRun}>
              <label>
                Order Reference ID
                <input className="mono" name="orderId" value={form.orderId} onChange={handleChange} required />
              </label>
              <label>
                Customer Name
                <input name="customerName" value={form.customerName} onChange={handleChange} required />
              </label>
              <label>
                Location / Site
                <input name="location" value={form.location} onChange={handleChange} required />
              </label>
              <label>
                Service Type
                <select name="serviceType" value={form.serviceType} onChange={handleChange}>
                  <option>Dedicated Internet Access (DIA)</option>
                  <option>Enterprise Fibre VPN</option>
                  <option>MPLS Branch Link</option>
                </select>
              </label>
              <label>
                Requested Bandwidth (Mbps)
                <input className="mono" type="number" name="bandwidth" value={form.bandwidth} onChange={handleChange} min="1" required />
              </label>
              <label>
                Preferred CPE Model
                <select name="cpeModel" value={form.cpeModel} onChange={handleChange}>
                  <option>Huawei AR6121</option>
                  <option>Cisco ISR 4321</option>
                  <option>ZTE ZXR10</option>
                </select>
              </label>

              <button type="submit" className="btn-execute" disabled={loading}>
                {loading ? "Evaluating Rules..." : "✓ Execute Feasibility Check"}
              </button>
            </form>

            <div className="recent-runs">
              <div className="panel-title" style={{ marginBottom: 8, fontSize: 11 }}>Recent Runs</div>
              {RECENT_RUNS.map((r) => (
                <div className="recent-row mono" key={r.id}>
                  <span>{r.id}</span>
                  <span style={{ fontFamily: "Inter, sans-serif", color: "#94a3b8" }}>{r.customer}</span>
                  <span>{r.bw}</span>
                  <span>{r.score}</span>
                  <span className={`badge ${r.status === "GREEN" ? "pass" : "review"}`}>{r.status}</span>
                </div>
              ))}
            </div>
          </section>

          {/* RIGHT: Decision Output Board */}
          <section className="panel">
            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div className="skeleton" style={{ height: 74 }} />
                <div className="skeleton" style={{ height: 44 }} />
                <div className="skeleton" style={{ height: 120 }} />
                <div className="skeleton" style={{ height: 140 }} />
              </div>
            ) : (
              <>
                <div className={`score-banner ${result.status.toLowerCase()}`}>
                  <h2>
                    FEASIBILITY CONFIDENCE SCORE: {result.score.toFixed(1)} / 100 — {result.status}{" "}
                    ({result.status === "GREEN" ? "HIGH FEASIBILITY" : result.status === "YELLOW" ? "REVIEW REQUIRED" : "BLOCKED"})
                  </h2>
                  <p>{result.action}</p>
                </div>

                {/* Stage 1 */}
                <div className="section-label">Stage 1: Data Completeness &amp; Freshness</div>
                <div className="stage1-bar">
                  <span className="badge pass">PASS</span>
                  <span>All mandatory fields verified — ERP &amp; OSS telemetry refreshed &lt; 12 minutes ago</span>
                </div>

                {/* Stage 2 */}
                <div className="section-label">Stage 2: Hard-Gate Validation Matrix</div>
                <table className="matrix-table">
                  <tbody>
                    {result.gates.map((g, i) => (
                      <tr key={i}>
                        <td style={{ fontWeight: 600, width: "28%" }}>{g.name}</td>
                        <td style={{ color: "#94a3b8" }}>{g.detail}</td>
                        <td style={{ textAlign: "right", width: "90px" }}>
                          <span className={`badge ${g.passed ? "pass" : "review"}`}>
                            [ {g.passed ? "PASS" : "REVIEW"} ]
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Stage 3 + Fibre Route Mini Map */}
                <div className="section-label">Stage 3: Weighted Feasibility Scoring</div>
                <div className="stage3-split">
                  <div>
                    {result.weights.map((w, i) => (
                      <div className="bar-row" key={i}>
                        <span style={{ color: "#cbd5e1" }}>{w.label}</span>
                        <span className="mono" style={{ color: "#94a3b8" }}>{w.val}</span>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${w.pct}%`, background: w.color }} />
                        </div>
                        <span className="mono" style={{ textAlign: "right", color: "#38bdf8" }}>{w.pct}%</span>
                      </div>
                    ))}
                  </div>

                  {/* Stylized MSAN Fibre Topology Map */}
                  <div className="map-card">
                    <div className="map-card-title">Fibre Route &amp; MSAN Topology (KDY-04)</div>
                    <svg viewBox="0 0 240 120" style={{ width: "100%", height: "100%", borderRadius: 6, background: "#0d2138" }}>
                      <path d="M0 30 Q60 40 120 20 T240 35" stroke="#1d3c61" strokeWidth="2" fill="none" />
                      <path d="M0 80 Q90 60 150 95 T240 75" stroke="#1d3c61" strokeWidth="2" fill="none" />
                      <path d="M40 0 Q60 60 35 120" stroke="#1d3c61" strokeWidth="1.5" fill="none" />
                      <path d="M125 0 Q145 50 185 120" stroke="#1d3c61" strokeWidth="1.5" fill="none" />
                      <path d="M55 95 C95 75, 110 45, 140 42 C165 40, 175 68, 192 84" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="4 2" fill="none" />
                      <circle cx="140" cy="42" r="5" fill="#22d3ee" />
                      <text x="149" y="40" fill="#e2e8f0" fontSize="8" fontWeight="600">SLT Kandy</text>
                      <circle cx="192" cy="84" r="5" fill="#18d284" />
                      <text x="150" y="100" fill="#cbd5e1" fontSize="8">Acme Lanka Site</text>
                      <text x="18" y="72" fill="#94a3b8" fontSize="8" fontWeight="600">Kandy City Centre</text>
                    </svg>
                  </div>
                </div>

                {/* CPE Stock Allocation Board */}
                <div className="section-label">CPE Stock Allocation Board</div>
                <table className="alloc-table mono">
                  <thead>
                    <tr>
                      <th>Priority</th>
                      <th>Model</th>
                      <th>Serial Range</th>
                      <th>Warehouse</th>
                      <th style={{ textAlign: "right" }}>Available Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td><span className="badge pass">PRIMARY</span></td>
                      <td>{result.primaryCpe.model}</td>
                      <td style={{ color: "#94a3b8" }}>{result.primaryCpe.serial}</td>
                      <td>{result.primaryCpe.depot}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>{result.primaryCpe.stock} Units</td>
                    </tr>
                    <tr>
                      <td><span className="badge review">BACKUP</span></td>
                      <td>{result.backupCpe.model}</td>
                      <td style={{ color: "#94a3b8" }}>{result.backupCpe.serial}</td>
                      <td>{result.backupCpe.depot}</td>
                      <td style={{ textAlign: "right", fontWeight: 700 }}>{result.backupCpe.stock} Units</td>
                    </tr>
                  </tbody>
                </table>

                {/* Action Buttons */}
                <div className="action-row">
                  <button className="btn-action-primary">RESERVE PRIMARY CPE</button>
                  <button className="btn-action-sec">REQUEST SITE SURVEY</button>
                  <button className="btn-action-sec">OVERRIDE (HITL REASON)</button>
                  <button className="btn-action-sec">ESCALATE TO NOC</button>
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}