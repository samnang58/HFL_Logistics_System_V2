import React, { useState } from "react";
import { Bot, Copy, KeyRound, RefreshCw, ShieldCheck } from "lucide-react";
import { telegramApi } from "../services/telegramApi.js";

export default function TelegramAdminAccess() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const generateCode = async () => {
    setLoading(true);
    setError("");
    setCopied(false);

    try {
      const response = await telegramApi.generateAdminLinkCode();
      setResult(response?.data ?? response);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err.message ||
        "Unable to generate Telegram link code."
      );
    } finally {
      setLoading(false);
    }
  };

  const code = result?.code;
  const expiresAt = result?.expires_at;

  const copyCode = async () => {
    if (!code) return;

    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setError("Unable to copy code. Please copy it manually.");
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <div className="flex items-center gap-2">
          <Bot className="text-blue-600" size={24} />
          <h1 className="text-2xl font-bold text-slate-950">
            Telegram Admin Access
          </h1>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Securely link your HFL staff account to the Telegram Admin Bot.
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-1 text-emerald-600" size={22} />
          <div>
            <h2 className="font-bold text-slate-900">Secure Admin Linking</h2>
            <p className="mt-1 text-sm text-slate-600">
              Only active HFL accounts with the telegram.admin_access
              permission can generate a linking code.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={generateCode}
          disabled={loading}
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <RefreshCw size={17} className="animate-spin" />
          ) : (
            <KeyRound size={17} />
          )}
          {loading ? "Generating..." : "Generate Telegram Link Code"}
        </button>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {code && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5">
            <p className="text-sm font-semibold text-emerald-800">
              Your one-time linking code
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <code className="rounded-lg border border-emerald-200 bg-white px-4 py-3 text-xl font-bold tracking-widest text-slate-900">
                {code}
              </code>

              <button
                type="button"
                onClick={copyCode}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-white px-3 py-2.5 text-sm font-semibold text-emerald-800"
              >
                <Copy size={16} />
                {copied ? "Copied" : "Copy Code"}
              </button>
            </div>

            {expiresAt && (
              <p className="mt-3 text-xs text-emerald-800">
                Expires at: {expiresAt}
              </p>
            )}

            <p className="mt-4 text-sm text-emerald-900">
              Open your Telegram Admin Bot and send:
            </p>
            <code className="mt-2 block rounded-lg bg-slate-900 px-4 py-3 text-sm text-white">
              /admin_link {code}
            </code>
            <p className="mt-3 text-xs text-emerald-800">
              This code can be used once and expires after 5 minutes.
              Keep it private and do not share it with anyone.
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
