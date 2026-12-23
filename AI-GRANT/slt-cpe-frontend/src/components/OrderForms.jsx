export default function OrderForm({ form, onChange, onSubmit, loading }) {
  return (
    <form className="card" onSubmit={onSubmit}>
      <h2>Enterprise Order Request</h2>

      <label>
        Customer Name
        <input
          type="text"
          name="customerName"
          value={form.customerName}
          onChange={onChange}
          required
        />
      </label>

      <label>
        Location / Site
        <input
          type="text"
          name="location"
          value={form.location}
          onChange={onChange}
          required
        />
      </label>

      <label>
        Service Type
        <select name="serviceType" value={form.serviceType} onChange={onChange}>
          <option>Enterprise Fibre VPN</option>
          <option>Dedicated Internet Access</option>
          <option>MPLS Branch Link</option>
        </select>
      </label>

      <label>
        Requested Bandwidth (Mbps)
        <input
          type="number"
          name="bandwidth"
          value={form.bandwidth}
          onChange={onChange}
          min="1"
          required
        />
      </label>

      <label>
        Preferred CPE Model
        <select name="cpeModel" value={form.cpeModel} onChange={onChange}>
          <option>Huawei AR6121</option>
          <option>Cisco ISR 4321</option>
          <option>ZTE ZXR10</option>
        </select>
      </label>

      <button type="submit" className="btn-primary" disabled={loading}>
        {loading ? "Evaluating Rules..." : "Run Feasibility Check"}
      </button>
    </form>
  );
}