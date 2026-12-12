"use client";

import React from "react";
import { 
  Cpu, 
  Activity, 
  FlaskConical, 
  HardDrive, 
  Wifi, 
  WifiOff, 
  Clock, 
  Battery, 
  Thermometer, 
  Droplets, 
  Sun, 
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

interface DashboardViewProps {
  stats: any;
  nodes: any[];
  experiments: any[];
  telemetry: any[];
  onNavigate: (tab: any) => void;
}

export default function DashboardView({
  stats,
  nodes,
  experiments,
  telemetry,
  onNavigate,
}: DashboardViewProps) {
  const activeExp = experiments.find((e) => e.calculated_status === "ACTIVE") || experiments[0];

  // Prepare chart data from latest telemetry (reverse so time goes left to right)
  const chartData = [...(telemetry || [])].slice(0, 30).reverse().map((d) => {
    const dt = new Date(d.timestamp);
    const dateStr = dt.toLocaleDateString([], { month: "short", day: "numeric" });
    const timeStr = dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return {
      time: `${dateStr} ${timeStr}`,
      temperature: d.temperature || 0,
      humidity: d.humidity || 0,
      node: d.node_id,
    };
  });

  const onlineCount = nodes.filter((n) => n.status === "ONLINE" || n.status === "IDLE" || n.status === "BUSY").length;
  const busyCount = nodes.filter((n) => n.status === "BUSY").length;
  const offlineCount = nodes.filter((n) => n.status === "OFFLINE").length;

  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <div className="rounded-2xl border border-slate-800 bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-[#0c1424] p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                Testbed Cluster Online
              </span>
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Distributed IoT Testbed Command Center</h1>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              Real-time monitoring, multi-node experiment orchestration, and over-the-air firmware deployment across hardware ESP32 nodes connected via Neon PostgreSQL cloud infrastructure.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onNavigate("experiments")}
              className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-all shadow-md shadow-cyan-950 flex items-center gap-2"
            >
              <FlaskConical className="h-4 w-4" />
              <span>Launch Experiment</span>
            </button>
            <button
              onClick={() => onNavigate("nodes")}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all"
            >
              Manage Nodes ({nodes.length})
            </button>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* KPI 1: Active Nodes */}
        <div className="glass-card rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Testbed Nodes</span>
            <div className="h-8 w-8 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-cyan-400">
              <Cpu className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white font-mono">{nodes.length}</span>
            <span className="text-xs text-emerald-400 font-medium font-mono">
              {onlineCount} Online
            </span>
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-slate-400">
            <span className="flex items-center gap-1 text-cyan-400">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400" />
              {busyCount} Busy
            </span>
            <span>•</span>
            <span className="flex items-center gap-1 text-slate-400">
              <span className="h-1.5 w-1.5 rounded-full bg-slate-500" />
              {offlineCount} Offline
            </span>
          </div>
        </div>

        {/* KPI 2: Active Experiments */}
        <div className="glass-card rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Active Experiments</span>
            <div className="h-8 w-8 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-indigo-400">
              <FlaskConical className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white font-mono">
              {stats?.experiments?.active_experiments || 0}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              of {experiments.length} scheduled
            </span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 flex items-center gap-1 truncate">
            <Clock className="h-3 w-3 text-slate-500" />
            <span className="truncate">{activeExp ? activeExp.name : "No active tests"}</span>
          </div>
        </div>

        {/* KPI 3: Telemetry Packets */}
        <div className="glass-card rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Telemetry Packets</span>
            <div className="h-8 w-8 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-emerald-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white font-mono">
              {stats?.telemetry?.total_packets || telemetry.length}
            </span>
            <span className="text-xs text-emerald-400 font-medium flex items-center gap-0.5">
              <span>Recorded</span>
            </span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 flex items-center justify-between">
            <span>Avg Temp: <strong className="text-slate-200">{stats?.telemetry?.avg_temp || "25.0"}°C</strong></span>
            <span>Hum: <strong className="text-slate-200">{stats?.telemetry?.avg_humidity || "50"}%</strong></span>
          </div>
        </div>

        {/* KPI 4: Firmware in Neon DB */}
        <div className="glass-card rounded-xl p-4 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Cloud OTA Firmware</span>
            <div className="h-8 w-8 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center text-amber-400">
              <HardDrive className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-white font-mono">
              {stats?.firmwareCount || 4}
            </span>
            <span className="text-xs text-amber-400 font-medium">
              Binaries Stored
            </span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-3 w-3 text-emerald-400" />
            <span>BYTEA In-DB Streaming</span>
          </div>
        </div>
      </div>

      {/* Main Grid: Telemetry Graph + Active Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Telemetry Real-time Chart (2 cols) */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-5 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white tracking-tight">Live Cluster Telemetry Stream</h2>
              <p className="text-[11px] text-slate-400">Temperature & Humidity time-series sampled across active nodes</p>
            </div>
            <button
              onClick={() => onNavigate("telemetry")}
              className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors"
            >
              <span>View Full Analytics</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>

          <div className="h-64 w-full">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="humGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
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
                  <Area
                    type="monotone"
                    dataKey="temperature"
                    name="Temp (°C)"
                    stroke="#06b6d4"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#tempGradient)"
                  />
                  <Area
                    type="monotone"
                    dataKey="humidity"
                    name="Humidity (%)"
                    stroke="#10b981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#humGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No telemetry recorded yet. Click "Simulate Node Telemetry" above to push packets.
              </div>
            )}
          </div>
        </div>

        {/* Experiment Spotlight Banner (1 col) */}
        <div className="glass-panel rounded-2xl p-5 border border-slate-800 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Experiment Spotlight</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                activeExp?.calculated_status === "ACTIVE" 
                  ? "bg-emerald-950 text-emerald-400 border border-emerald-800/60" 
                  : "bg-slate-800 text-slate-400"
              }`}>
                {activeExp?.calculated_status || "IDLE"}
              </span>
            </div>

            {activeExp ? (
              <div className="mt-4 space-y-3">
                <div>
                  <h3 className="text-base font-bold text-white tracking-tight">{activeExp.name}</h3>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{activeExp.description || "Active scheduled test run."}</p>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-800/80 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Creator:</span>
                    <span className="text-slate-200 font-medium">{activeExp.creator_name || activeExp.creator_email || "Admin"}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Firmware:</span>
                    <span className="text-cyan-400 font-mono text-[11px]">{activeExp.firmware_original_name || "v2.0-ota.bin"}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Target Nodes:</span>
                    <span className="text-slate-200 font-mono">{activeExp.assigned_nodes?.length || 1} Nodes</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-slate-500">
                No active experiment currently scheduled.
              </div>
            )}
          </div>

          <button
            onClick={() => onNavigate("experiments")}
            className="w-full mt-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-all flex items-center justify-center gap-1.5"
          >
            <span>Experiment Control Room</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      </div>

      {/* Nodes Quick Grid Preview */}
      <div className="glass-panel rounded-2xl p-5 border border-slate-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-white tracking-tight">Testbed Hardware Nodes Status</h2>
            <p className="text-[11px] text-slate-400">Hardware state, telemetry metrics, and assigned workload</p>
          </div>
          <button
            onClick={() => onNavigate("nodes")}
            className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium transition-colors"
          >
            <span>View All ({nodes.length})</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {nodes.slice(0, 8).map((node) => {
            const isOnline = node.status === "ONLINE" || node.status === "IDLE" || node.status === "BUSY";
            const isBusy = node.status === "BUSY";
            return (
              <div
                key={node.id}
                className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 hover:border-slate-700 transition-all"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${
                      isBusy ? "bg-cyan-400 animate-pulse" : isOnline ? "bg-emerald-400" : "bg-slate-600"
                    }`} />
                    <span className="font-mono text-xs font-bold text-white">{node.node_id}</span>
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                    isBusy
                      ? "bg-cyan-950 text-cyan-300 border border-cyan-800/40"
                      : isOnline
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800/40"
                      : "bg-slate-800 text-slate-400"
                  }`}>
                    {node.status}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-400 border-t border-slate-800/60 pt-2.5">
                  <div className="flex items-center gap-1">
                    <Thermometer className="h-3 w-3 text-cyan-400" />
                    <span>{node.temperature !== null ? `${node.temperature.toFixed(1)}°C` : "--"}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Droplets className="h-3 w-3 text-emerald-400" />
                    <span>{node.humidity !== null ? `${node.humidity.toFixed(0)}%` : "--"}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Battery className="h-3 w-3 text-amber-400" />
                    <span>{node.battery_level !== null ? `${node.battery_level}%` : "100%"}</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-mono text-slate-400 truncate">
                    <span>v{node.firmware_version || "1.0.0"}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
