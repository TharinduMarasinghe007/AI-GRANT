const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";
const API_KEY = import.meta.env.VITE_API_KEY || "dev-sandbox-key";

export async function checkFeasibility(payload) {
  // Uncomment once Python FastAPI is running
  /*
  const res = await fetch(`${API_BASE_URL}/feasibility/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-API-Key": API_KEY,
    },
    body: JSON.stringify(payload),
  });
  return res.json();
  */

  const isHighBandwidth = payload.bandwidth > 500;
  const score = isHighBandwidth ? 64 : 88;
  const status = score >= 80 ? "GREEN" : score >= 55 ? "YELLOW" : "RED";

  return new Promise((resolve) =>
    setTimeout(() => {
      resolve({
        score,
        status,
        action:
          status === "GREEN"
            ? "Proceed within approved rules & auto-reserve CPE."
            : "Route to Provisioning Engineer for capacity sign-off.",
        gates: [
          {
            name: "Real Inventory Gate",
            passed: true,
            detail: "12 units available (15 physical - 2 reserved - 1 faulty)",
          },
          {
            name: "Hardware Compatibility",
            passed: true,
            detail: `${payload.cpeModel} supports requested interface`,
          },
          {
            name: "Port & Capacity Headroom",
            passed: !isHighBandwidth,
            detail: isHighBandwidth
              ? "Uplink utilization at 82%; engineer review required"
              : "Spare port confirmed at MSAN-KDY-04",
          },
        ],
        primaryCpe: { model: "Huawei AR6121", stock: 12, depot: "Colombo Central" },
        backupCpe: { model: "Cisco ISR 4321", stock: 5, depot: "Kandy Regional" },
      });
    }, 300)
  );
}