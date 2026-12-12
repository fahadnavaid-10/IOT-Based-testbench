"use client";

import React, { useState, useEffect } from "react";
import { 
  Activity, 
  Download, 
  Filter, 
  Thermometer, 
  Droplets, 
  Sun, 
  Battery, 
  Clock,
  Sparkles
} from "lucide-react";
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Legend 
} from "recharts";

interface TelemetryViewProps {
  nodes: any[];
  onSimulate: () => Promise<void>;
}

export default function TelemetryView({ nodes, onSimulate }: TelemetryViewProps) {
  const [selectedNode, setSelectedNode] = useState<string>("ALL");
  const [readings, setReadings] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [activeMetric, setActiveMetric] = useState<"temperature" | "humidity" | "light" | "battery">("temperature");
  const [loading, setLoading] = useState(false);

  const fetchTelemetry = async () => {
    try {
      const url = `/api/sensor-data?nodeId=${selectedNode}&limit=100`;
      const res = await fetch(url);
      const data = await res.json();
      if (data.readings) {
        setReadings(data.readings);
        setStats(data.stats);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchTelemetry();
    const interval = setInterval(fetchTelemetry, 3000);
    return () => clearInterval(interval);
  }, [selectedNode]);

  // Format data for Recharts (reverse to chronological order)
  const chartData = [...readings].reverse().map((r) => {
    const d = new Date(r.timestamp);
    const dateStr = d.toLocaleDateString([], { month: "short", day: "numeric" });
    const timeStr = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return {
      time: `${dateStr} ${timeStr}`,
      temperature: r.temperature,
      humidity: r.humidity,
      light: r.light,
      battery: r.battery,
      node: r.node_id,
    };
  });

  const exportCSV = () => {
    const headers = "id,node_id,temperature,humidity,light,battery,timestamp\n";
    const rows = readings.map((r) => 
      `${r.id},${r.node_id},${r.temperature},${r.humidity},${r.light},${r.battery},"${r.timestamp}"`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `telemetry_export_${Date.now()}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Sensor Telemetry Studio</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time physical sensor stream, multi-node channel filtering, and high-frequency time-series graphs
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Node Filter */}
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={selectedNode}
              onChange={(e) => setSelectedNode(e.target.value)}
              className="bg-transparent border-none text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900 text-white">All Testbed Nodes</option>
              {nodes.map((n) => (
                <option key={n.id} value={n.node_id} className="bg-slate-900 text-white">
                  {n.node_id}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={exportCSV}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-slate-400" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Metric Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: "temperature", label: "Temperature", unit: "°C", icon: Thermometer, color: "#06b6d4", val: stats?.avg_temp || "25.2" },
          { id: "humidity", label: "Relative Humidity", unit: "%", icon: Droplets, color: "#10b981", val: stats?.avg_humidity || "54.0" },
          { id: "light", label: "Ambient Light (LDR)", unit: "Lux", icon: Sun, color: "#f59e0b", val: stats?.avg_light || "480" },
          { id: "battery", label: "Battery Level", unit: "%", icon: Battery, color: "#8b5cf6", val: "96" },
        ].map((m) => {
          const Icon = m.icon;
          const isSelected = activeMetric === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setActiveMetric(m.id as any)}
              className={`rounded-xl p-4 border text-left transition-all ${
                isSelected
                  ? "bg-slate-900 border-cyan-500 shadow-md shadow-cyan-950/40"
                  : "glass-card border-slate-800 hover:border-slate-700"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{m.label}</span>
                <Icon className="h-4 w-4" style={{ color: m.color }} />
              </div>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-xl font-bold text-white font-mono">{m.val}</span>
                <span className="text-xs text-slate-500 font-medium">{m.unit}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Interactive Graph */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight capitalize">
              {activeMetric} Continuous Stream
            </h2>
            <p className="text-[11px] text-slate-400">
              Showing latest {readings.length} telemetry readings for {selectedNode === "ALL" ? "Cluster" : selectedNode}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono uppercase text-emerald-400 font-bold">Live Synced</span>
          </div>
        </div>

        <div className="h-80 w-full">
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 20, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 10 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                <Line
                  type="monotone"
                  dataKey={activeMetric}
                  name={activeMetric.toUpperCase()}
                  stroke={activeMetric === "temperature" ? "#06b6d4" : activeMetric === "humidity" ? "#10b981" : activeMetric === "light" ? "#f59e0b" : "#8b5cf6"}
                  strokeWidth={2.5}
                  dot={{ r: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No telemetry packets recorded yet.
            </div>
          )}
        </div>
      </div>

      {/* Raw Telemetry Packet Stream Table */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-sm font-semibold text-white tracking-tight">Recent Telemetry Ingestion Log</h2>
          <span className="text-[10px] font-mono text-slate-500">{readings.length} Packets Buffered</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-[10px] uppercase font-semibold text-slate-400">
              <tr>
                <th className="pb-2.5">Packet ID</th>
                <th className="pb-2.5">Node ID</th>
                <th className="pb-2.5">Temp (°C)</th>
                <th className="pb-2.5">Humidity (%)</th>
                <th className="pb-2.5">Light (LDR)</th>
                <th className="pb-2.5">Battery</th>
                <th className="pb-2.5">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
              {readings.slice(0, 15).map((r) => {
                const dt = new Date(r.timestamp);
                const fullFormatted = `${dt.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}, ${dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
                return (
                  <tr key={r.id} className="hover:bg-slate-900/50 transition-colors">
                    <td className="py-2.5 text-slate-500 font-bold">#{r.id}</td>
                    <td className="py-2.5 text-cyan-400 font-semibold">{r.node_id}</td>
                    <td className="py-2.5 text-slate-200">{r.temperature !== null ? `${r.temperature.toFixed(1)}°C` : "--"}</td>
                    <td className="py-2.5 text-slate-200">{r.humidity !== null ? `${r.humidity.toFixed(0)}%` : "--"}</td>
                    <td className="py-2.5 text-slate-200">{r.light !== null ? r.light : "--"}</td>
                    <td className="py-2.5 text-slate-200">{r.battery !== null ? `${r.battery}%` : "100%"}</td>
                    <td className="py-2.5 text-slate-300 text-[11px] whitespace-nowrap">{fullFormatted}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
