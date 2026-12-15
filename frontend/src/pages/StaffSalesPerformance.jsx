import React, { useEffect, useMemo, useState } from "react";
import * as apiClientModule from "../api/apiClient.js";

const apiClient = apiClientModule.default ?? apiClientModule.apiClient;

const PERIODS = [
  { key: "day", label: "Daily" },
  { key: "week", label: "Weekly" },
  { key: "month", label: "Monthly" },
  { key: "year", label: "Yearly" },
];

function cambodiaToday() {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Phnom_Penh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const read = (type) => parts.find((part) => part.type === type)?.value;
  return `${read("year")}-${read("month")}-${read("day")}`;
}

function number(value, digits = 2) {
  return Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

const panel = {
  background: "var(--card-bg, #fff)",
  border: "1px solid #e2e8f0",
  borderRadius: 14,
  padding: 20,
};

export default function StaffSalesPerformance() {
  const [period, setPeriod] = useState("month");
  const [date, setDate] = useState(cambodiaToday);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("cbm");

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError("");
      setReport(null);

      try {
        if (!apiClient || typeof apiClient.get !== "function") {
          throw new Error("API client is unavailable.");
        }

        const params = new URLSearchParams({ period, date });
        const response = await apiClient.get(
          `/reports/staff-sales-performance?${params.toString()}`
        );

        if (!active) return;

        const data = response?.data ?? response;
        if (!data || !Array.isArray(data.rows) || !data.totals) {
          throw new Error("Unexpected report response.");
        }

        setReport(data);
      } catch (err) {
        if (active) {
          setError(err?.message || "Unable to load staff sales report.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
      controller.abort();
    };
  }, [period, date]);

  const rows = useMemo(() => {
    const items = [...(report?.rows ?? [])];
    return items.sort((a, b) => {
      const difference = Number(b[sortBy] || 0) - Number(a[sortBy] || 0);
      return difference || String(a.staff_name).localeCompare(String(b.staff_name));
    });
  }, [report, sortBy]);

  const totals = report?.totals ?? {};

  return (
    <div style={{ padding: "24px", maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ marginBottom: 22 }}>
        <h1 style={{ fontSize: 26, fontWeight: 750, marginBottom: 6 }}>
          Staff Sales Performance
        </h1>
        <p style={{ color: "#64748b", margin: 0 }}>
          CBM &amp; billed revenue from customers referred by each Sales Staff.
        </p>
      </div>

      <div style={{
        ...panel,
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 12,
        marginBottom: 20,
      }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {PERIODS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPeriod(item.key)}
              aria-pressed={period === item.key}
              style={{
                border: "1px solid #cbd5e1",
                borderRadius: 8,
                padding: "9px 14px",
                cursor: "pointer",
                background: period === item.key ? "#1d4ed8" : "#fff",
                color: period === item.key ? "#fff" : "#334155",
                fontWeight: 600,
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 600 }}>Date</span>
          <input
            type="date"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            style={{
              border: "1px solid #cbd5e1",
              borderRadius: 8,
              padding: "9px 12px",
            }}
          />
        </label>
      </div>

      {loading && (
        <div role="status" style={panel}>
          Loading staff sales report...
        </div>
      )}

      {!loading && error && (
        <div role="alert" style={{
          ...panel,
          borderColor: "#fca5a5",
          color: "#991b1b",
        }}>
          Report could not be loaded: {error}
        </div>
      )}

      {!loading && report && (
        <>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 14,
            marginBottom: 20,
          }}>
            {[
              ["Total CBM", `${number(totals.cbm, 4)} m³`],
              ["Billed Revenue", `$${number(totals.revenue)}`],
              ["Sales Staff", String(totals.staff_count ?? 0)],
              ["Assigned Customers", String(totals.customer_count ?? 0)],
            ].map(([label, value]) => (
              <div key={label} style={panel}>
                <div style={{ color: "#64748b", fontSize: 13 }}>{label}</div>
                <div style={{
                  fontSize: 24,
                  fontWeight: 750,
                  marginTop: 8,
                  overflowWrap: "anywhere",
                }}>
                  {value}
                </div>
              </div>
            ))}
          </div>

          <div style={panel}>
            <div style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 16,
            }}>
              <div>
                <h2 style={{ margin: 0, fontSize: 19 }}>
                  Sales Staff Ranking
                </h2>
                <div style={{ color: "#64748b", fontSize: 13, marginTop: 5 }}>
                  Period starts {report.from} · Asia/Phnom_Penh
                </div>
              </div>

              <label>
                Sort by{" "}
                <select
                  value={sortBy}
                  onChange={(event) => setSortBy(event.target.value)}
                  style={{
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    padding: 8,
                  }}
                >
                  <option value="cbm">CBM</option>
                  <option value="revenue">Billed Revenue</option>
                </select>
              </label>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{
                width: "100%",
                minWidth: 680,
                borderCollapse: "collapse",
                textAlign: "left",
              }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid #e2e8f0" }}>
                    {[
                      "Rank",
                      "Sales Staff",
                      "Customers",
                      "Packages",
                      "CBM (m³)",
                      "Billed Revenue",
                    ].map((heading) => (
                      <th key={heading} style={{ padding: 12 }}>
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr
                      key={row.staff_id}
                      style={{ borderBottom: "1px solid #e2e8f0" }}
                    >
                      <td style={{ padding: 12 }}>{index + 1}</td>
                      <td style={{ padding: 12, fontWeight: 600 }}>
                        {row.staff_name}
                      </td>
                      <td style={{ padding: 12 }}>{row.customer_count}</td>
                      <td style={{ padding: 12 }}>{row.package_count}</td>
                      <td style={{ padding: 12 }}>{number(row.cbm, 4)}</td>
                      <td style={{ padding: 12 }}>
                        ${number(row.revenue)}
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ padding: 20 }}>
                        No Sales Staff found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <p style={{
            color: "#64748b",
            fontSize: 12,
            marginTop: 16,
          }}>
            Preliminary report. Package and invoice created_at dates are used.
            Revenue represents invoiced amounts, not collected cash.
            Results use the customer's current Sales Owner.
            Verify against source records before official staff evaluation.
          </p>
        </>
      )}
    </div>
  );
}
