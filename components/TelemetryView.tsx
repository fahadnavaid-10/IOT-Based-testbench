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
  Layers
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
}

type MetricOption = "all" | "temperature" | "humidity" | "light" | "battery";
type TimeRangeOption = "1h" | "6h" | "24h" | "7d" | "30d" | "all" | "custom";

function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function TelemetryView({ nodes }: TelemetryViewProps) {
  const [selectedNode, setSelectedNode] = useState<string>("ALL");
  const [readings, setReadings] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [activeMetric, setActiveMetric] = useState<MetricOption>("all");
  const [timeRange, setTimeRange] = useState<TimeRangeOption>("24h");
  const [customFrom, setCustomFrom] = useState<string>(() => toLocalInputValue(new Date(Date.now() - 24 * 60 * 60 * 1000)));
  const [customTo, setCustomTo] = useState<string>(() => toLocalInputValue(new Date()));

  const fetchTelemetry = async () => {
    try {
      const params = new URLSearchParams({
        nodeId: selectedNode,
        limit: "1000",
      });

      if (timeRange === "custom") {
        if (!customFrom && !customTo) return;
        if (customFrom) {
          const d = new Date(customFrom);
          if (!isNaN(d.getTime())) params.set("from", d.toISOString());
        }
        if (customTo) {
          const d = new Date(customTo);
          if (!isNaN(d.getTime())) params.set("to", d.toISOString());
        }
      } else {
        params.set("range", timeRange);
      }

      const res = await fetch(`/api/sensor-data?${params.toString()}`);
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
    if (timeRange === "custom") return;
    const interval = setInterval(fetchTelemetry, 5000);
    return () => clearInterval(interval);
  }, [selectedNode, timeRange, customFrom, customTo]);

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

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Time Range Selector */}
          <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
            <Clock className="h-3.5 w-3.5 text-slate-400 ml-1.5 mr-0.5" />
            {(
              [
                { id: "1h", label: "1H" },
                { id: "6h", label: "6H" },
                { id: "24h", label: "24H" },
                { id: "7d", label: "7D" },
                { id: "30d", label: "30D" },
                { id: "all", label: "All" },
                { id: "custom", label: "Custom" },
              ] as { id: TimeRangeOption; label: string }[]
            ).map((r) => (
              <button
                key={r.id}
                onClick={() => setTimeRange(r.id)}
                className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                  timeRange === r.id
                    ? "bg-cyan-600 text-white font-semibold"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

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

      {/* Custom Date/Time Range Picker */}
      {timeRange === "custom" && (
        <div className="flex flex-wrap items-center gap-3 bg-slate-900/70 border border-slate-800 rounded-xl px-4 py-3 text-xs">
          <span className="text-slate-400 font-medium">Custom Range:</span>
          <label className="flex items-center gap-2 text-slate-300">
            <span className="text-slate-500">From</span>
            <input
              type="datetime-local"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
            />
          </label>
          <label className="flex items-center gap-2 text-slate-300">
            <span className="text-slate-500">To</span>
            <input
              type="datetime-local"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
            />
          </label>
          <button
            type="button"
            onClick={fetchTelemetry}
            className="px-3 py-1 rounded-md bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
          >
            Apply
          </button>
        </div>
      )}

      {/* Metric Selector Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { id: "all", label: "All Metrics", unit: "packets", icon: Layers, color: "#38bdf8", val: stats?.total_readings ?? readings.length },
          { id: "temperature", label: "Temperature", unit: "°C", icon: Thermometer, color: "#06b6d4", val: stats?.avg_temp ?? "--" },
          { id: "humidity", label: "Relative Humidity", unit: "%", icon: Droplets, color: "#10b981", val: stats?.avg_humidity ?? "--" },
          { id: "light", label: "Ambient Light (LDR)", unit: "Lux", icon: Sun, color: "#f59e0b", val: stats?.avg_light ?? "--" },
          { id: "battery", label: "Battery Level", unit: "%", icon: Battery, color: "#8b5cf6", val: stats?.avg_battery ?? "--" },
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
              {activeMetric === "all" ? "All Metrics Telemetry Stream" : `${activeMetric} Continuous Stream`}
            </h2>
            <p className="text-[11px] text-slate-400">
              Showing {readings.length} telemetry readings ({timeRange.toUpperCase()}) for {selectedNode === "ALL" ? "Cluster" : selectedNode}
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
                <YAxis yAxisId="left" stroke="#64748b" tick={{ fontSize: 10 }} />
                {activeMetric === "all" && (
                  <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" tick={{ fontSize: 10 }} />
                )}
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "10px" }} />
                {activeMetric === "all" ? (
                  <>
                    <Line yAxisId="left" type="monotone" dataKey="temperature" name="TEMP (°C)" stroke="#06b6d4" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                    <Line yAxisId="left" type="monotone" dataKey="humidity" name="HUMIDITY (%)" stroke="#10b981" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                    <Line yAxisId="left" type="monotone" dataKey="battery" name="BATTERY (%)" stroke="#8b5cf6" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                    <Line yAxisId="right" type="monotone" dataKey="light" name="LIGHT (LDR)" stroke="#f59e0b" strokeWidth={2} dot={false} activeDot={{ r: 5 }} />
                  </>
                ) : (
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey={activeMetric}
                    name={activeMetric.toUpperCase()}
                    stroke={activeMetric === "temperature" ? "#06b6d4" : activeMetric === "humidity" ? "#10b981" : activeMetric === "light" ? "#f59e0b" : "#8b5cf6"}
                    strokeWidth={2.5}
                    dot={{ r: 2 }}
                    activeDot={{ r: 6 }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              No telemetry packets recorded in this time range.
            </div>
          )}
        </div>
      </div>

      {/* Raw Telemetry Packet Stream Table */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-sm font-semibold text-white tracking-tight">Telemetry Ingestion History</h2>
          <span className="text-[10px] font-mono text-slate-500">{readings.length} Packets Loaded</span>
        </div>

        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-[10px] uppercase font-semibold text-slate-400 sticky top-0 bg-[#0b1120]">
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
              {readings.slice(0, 200).map((r) => {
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
