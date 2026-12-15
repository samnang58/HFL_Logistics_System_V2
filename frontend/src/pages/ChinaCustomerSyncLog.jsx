import { useLanguage } from "../i18n/LanguageContext.jsx";
import React, { useCallback, useEffect, useState } from "react";
import {
  RefreshCw, Users, Clock3, CheckCircle2, AlertTriangle,
  Search, ChevronLeft, ChevronRight, Database,
} from "lucide-react";
import { formatHflDateTime } from "../utils/dateTime.js";
import { customerSyncLogApi } from "../services/customerSyncLogApi.js";

const fmt = (value) => value ? formatHflDateTime(value) : "—";

const statusStyle = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  synced: "bg-emerald-50 text-emerald-700 border-emerald-200",
  success: "bg-emerald-50 text-emerald-700 border-emerald-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

function StatusBadge({ status }) {
  const { t } = useLanguage();
  const value = String(status || "unknown").toLowerCase();
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusStyle[value] || "bg-slate-50 text-slate-600 border-slate-200"}`}>
      {t(value.charAt(0).toUpperCase() + value.slice(1)) === value.charAt(0).toUpperCase() + value.slice(1) ? value.toUpperCase() : t(value.charAt(0).toUpperCase() + value.slice(1))}
    </span>
  );
}

function SummaryCard({ icon: Icon, title, value, color }) {
  const { t } = useLanguage();
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <Icon size={19} className={color} />
      <p className="mt-4 text-xs text-slate-500">{t(title)}</p>
      <p className="mt-1 text-2xl font-bold text-slate-950">{value ?? 0}</p>
    </div>
  );
}

export default function ChinaCustomerSyncLog() {
  const { t } = useLanguage();
  const [data, setData] = useState(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await customerSyncLogApi.logs({
        search: search.trim(),
        page,
        per_page: 20,
      });
      setData(response ?? null);
    } catch (err) {
      setError(err.message || "Unable to load customer sync logs.");
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  useEffect(() => {
    load();
  }, [load]);

  const summary = data?.summary || {};
  const pagination = data?.logs || {};
  const logs = pagination.data || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <RefreshCw className="text-blue-600" size={22} />
            <h1 className="text-2xl font-bold text-slate-950">{t("China Customer Sync Log")}</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {t("HFL customer synchronization history · Read-only monitoring")}
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {t("Refresh")}
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <SummaryCard icon={Users} title="Total Customers" value={summary.total} color="text-blue-600" />
        <SummaryCard icon={Clock3} title="Pending" value={summary.pending} color="text-amber-600" />
        <SummaryCard icon={CheckCircle2} title="Synced" value={summary.synced} color="text-emerald-600" />
        <SummaryCard icon={AlertTriangle} title="Failed" value={summary.failed} color="text-red-600" />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5">
          <div>
            <h2 className="font-bold text-slate-900">{t("Customer Sync History")}</h2>
            <p className="mt-1 text-xs text-slate-500">{t("Customer records queued for China synchronization")}</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") load();
              }}
              placeholder={t("Search Customer ID or name...")}
              className="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-400"
            />
          </div>
        </div>

        {error && (
          <div className="m-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {t(error)}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="min-w-[1050px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                {["Customer ID", "Customer Name", "Status", "Attempts", "Last Attempt", "Synced At", "Last Error"].map((heading) => (
                  <th key={heading} className="px-4 py-3 font-semibold">{t(heading)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-slate-800">{item.customer_id}</td>
                  <td className="px-4 py-3 text-slate-700">{item.full_name || t("Customer not found")}</td>
                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                  <td className="px-4 py-3 tabular-nums">{item.attempts ?? 0}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmt(item.last_attempt_at)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-slate-600">{fmt(item.synced_at)}</td>
                  <td className="max-w-xs px-4 py-3 text-red-600" title={item.last_error || ""}>
                    <span className="block truncate">{item.last_error || "—"}</span>
                  </td>
                </tr>
              ))}
              {!loading && logs.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400">
                    <Database size={28} className="mx-auto mb-2 opacity-50" />
                    {t("No customer sync logs found.")}
                  </td>
                </tr>
              )}
              {loading && (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-400">{t("Loading customer sync logs...")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4">
          <p className="text-xs text-slate-500">
            {t("Showing")} {pagination.from ?? 0}–{pagination.to ?? 0} {t("of")} {pagination.total ?? 0} {t("records")}
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={!pagination.prev_page_url || loading}
              className="rounded-lg border p-2 text-slate-600 disabled:opacity-30"
              aria-label={t("Previous page")}
            >
              <ChevronLeft size={17} />
            </button>
            <span className="text-xs text-slate-600">
              {t("Page")} {pagination.current_page ?? page} / {pagination.last_page ?? 1}
            </span>
            <button
              onClick={() => setPage((current) => current + 1)}
              disabled={!pagination.next_page_url || loading}
              className="rounded-lg border p-2 text-slate-600 disabled:opacity-30"
              aria-label={t("Next page")}
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
