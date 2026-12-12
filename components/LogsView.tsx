"use client";

import React, { useState, useEffect } from "react";
import { Terminal, Filter, RefreshCw, ShieldCheck } from "lucide-react";

export default function LogsView() {
  const [logs, setLogs] = useState<any[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/logs");
      const data = await res.json();
      if (data.logs) {
        setLogs(data.logs);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  const filteredLogs = logs.filter((log) => {
    if (filter === "ALL") return true;
    return log.action.toUpperCase().includes(filter);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">System Audit & Telemetry Ingestion Log</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable operational event stream, node registrations, and OTA execution logs
          </p>
        </div>

        <button
          onClick={fetchLogs}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin text-cyan-400" : ""}`} />
          <span>Refresh Audit Stream</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-xs">
        {["ALL", "NODE", "EXPERIMENT", "DEPLOYMENT", "FIRMWARE"].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === f
                ? "bg-slate-800 text-white border border-slate-700 shadow-sm font-semibold"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
            }`}
          >
            {f === "ALL" ? "All Events" : f}
          </button>
        ))}
      </div>

      {/* Terminal Display */}
      <div className="rounded-2xl border border-slate-800 bg-[#060a12] p-5 shadow-2xl font-mono text-xs overflow-hidden">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800/80 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            <span className="font-semibold text-slate-300">Live Cluster Terminal</span>
          </div>
          <span>Showing {filteredLogs.length} events</span>
        </div>

        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
          {filteredLogs.map((log) => {
            const isOta = log.action.includes("DEPLOY") || log.action.includes("FIRMWARE");
            const isNode = log.action.includes("NODE");
            const isExp = log.action.includes("EXPERIMENT");

            return (
              <div
                key={log.id}
                className="p-2.5 rounded-lg bg-slate-900/60 hover:bg-slate-900 border border-slate-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-2.5">
                  <span className="text-[10px] text-slate-500 shrink-0">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                  </span>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded shrink-0 uppercase tracking-wider ${
                    isOta
                      ? "bg-indigo-950 text-indigo-300 border border-indigo-800/40"
                      : isNode
                      ? "bg-cyan-950 text-cyan-300 border border-cyan-800/40"
                      : isExp
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800/40"
                      : "bg-slate-800 text-slate-300"
                  }`}>
                    {log.action}
                  </span>

                  <span className="text-slate-300 font-sans text-xs break-all">
                    {log.details}
                  </span>
                </div>

                <div className="text-[10px] text-slate-500 shrink-0 self-end sm:self-center">
                  User: <strong className="text-slate-400">{log.user_name || log.user_email || "System Daemon"}</strong>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
