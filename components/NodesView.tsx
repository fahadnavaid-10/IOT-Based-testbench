"use client";

import React, { useState } from "react";
import { 
  Cpu, 
  Plus, 
  Wifi, 
  WifiOff, 
  Battery, 
  Thermometer, 
  Droplets, 
  Sun, 
  RefreshCw, 
  Check, 
  Trash2,
  Clock,
  Radio,
  ExternalLink
} from "lucide-react";

interface NodesViewProps {
  nodes: any[];
  onRefresh: () => void;
  userRole?: string;
}

export default function NodesView({ nodes, onRefresh, userRole }: NodesViewProps) {
  const isAdmin = userRole === "admin";
  const [filter, setFilter] = useState<string>("ALL");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newId, setNewId] = useState("");
  const [newIp, setNewIp] = useState("");
  const [newMac, setNewMac] = useState("");
  const [newFw, setNewFw] = useState("1.0.0");
  const [loading, setLoading] = useState(false);
  const [pingingId, setPingingId] = useState<string | null>(null);

  const filteredNodes = nodes.filter((n) => {
    if (filter === "ALL") return true;
    if (filter === "ONLINE") return n.status === "ONLINE" || n.status === "IDLE";
    if (filter === "BUSY") return n.status === "BUSY";
    if (filter === "OFFLINE") return n.status === "OFFLINE";
    return true;
  });

  const handleAddNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newId) return;
    setLoading(true);
    try {
      const res = await fetch("/api/nodes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId: newId,
          ipAddress: newIp,
          macAddress: newMac,
          firmwareVersion: newFw,
        }),
      });
      if (res.ok) {
        setIsAddOpen(false);
        setNewId("");
        setNewIp("");
        setNewMac("");
        onRefresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePing = async (nodeId: string) => {
    setPingingId(nodeId);
    try {
      await fetch("/api/nodes/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId,
          batteryLevel: 98,
          temperature: 24.5 + Math.random() * 2,
          humidity: 52.0 + Math.random() * 5,
          light: Math.floor(450 + Math.random() * 100),
        }),
      });
      onRefresh();
    } finally {
      setTimeout(() => setPingingId(null), 1000);
    }
  };

  const handleDelete = async (nodeId: string) => {
    if (!confirm(`Are you sure you want to unregister ${nodeId}?`)) return;
    await fetch(`/api/nodes/${nodeId}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Testbed Hardware Nodes Matrix</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time status, hardware diagnostics, and assigned tasks for all {nodes.length} cluster nodes
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setIsAddOpen(true)}
              className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Register Node</span>
            </button>
          </div>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3 text-xs">
        {[
          { label: "All Nodes", val: "ALL", count: nodes.length },
          { label: "Available / Idle", val: "ONLINE", count: nodes.filter((n) => n.status === "ONLINE" || n.status === "IDLE").length },
          { label: "Busy / Active", val: "BUSY", count: nodes.filter((n) => n.status === "BUSY").length },
          { label: "Offline", val: "OFFLINE", count: nodes.filter((n) => n.status === "OFFLINE").length },
        ].map((item) => (
          <button
            key={item.val}
            onClick={() => setFilter(item.val)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              filter === item.val
                ? "bg-slate-800 text-white border border-slate-700 shadow-sm font-semibold"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
            }`}
          >
            <span>{item.label}</span>
            <span className="ml-1.5 px-1.5 py-0.2 rounded bg-slate-900 text-[10px] text-slate-400 font-mono">
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {/* Nodes Matrix Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredNodes.map((node) => {
          const isOnline = node.status === "ONLINE" || node.status === "IDLE" || node.status === "BUSY";
          const isBusy = node.status === "BUSY";
          const isPinging = pingingId === node.node_id;

          return (
            <div
              key={node.id}
              className="glass-card rounded-xl p-4 border border-slate-800 flex flex-col justify-between transition-all"
            >
              <div>
                {/* Card Header */}
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${
                        isBusy ? "bg-cyan-400 animate-pulse" : isOnline ? "bg-emerald-400" : "bg-slate-600"
                      }`} />
                      <span className="font-mono text-sm font-bold text-white">{node.node_id}</span>
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 mt-1">
                      MAC: {node.mac_address || "24:6F:28:B4:7A:12"}
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                    isBusy
                      ? "bg-cyan-950 text-cyan-300 border border-cyan-800/40"
                      : isOnline
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800/40"
                      : "bg-slate-800/90 text-slate-400"
                  }`}>
                    {node.status}
                  </span>
                </div>

                {/* Metrics Grid */}
                <div className="mt-4 grid grid-cols-3 gap-2 bg-slate-950/60 rounded-lg p-2.5 border border-slate-800/60 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Temp</div>
                    <div className="text-xs font-mono font-bold text-cyan-400 mt-0.5">
                      {node.temperature !== null ? `${node.temperature.toFixed(1)}°C` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Humidity</div>
                    <div className="text-xs font-mono font-bold text-emerald-400 mt-0.5">
                      {node.humidity !== null ? `${node.humidity.toFixed(0)}%` : "--"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Light</div>
                    <div className="text-xs font-mono font-bold text-amber-400 mt-0.5">
                      {node.light !== null ? `${node.light.toFixed(0)}` : "--"}
                    </div>
                  </div>
                </div>

                {/* Extra Details */}
                <div className="mt-3 space-y-1.5 text-[11px] text-slate-400">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Battery className="h-3 w-3 text-slate-500" />
                      <span>Battery:</span>
                    </span>
                    <span className="text-slate-200 font-mono font-medium">{node.battery_level ?? 100}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1">
                      <Radio className="h-3 w-3 text-slate-500" />
                      <span>Firmware:</span>
                    </span>
                    <span className="text-cyan-400 font-mono text-[10px]">v{node.firmware_version || "1.0.0"}</span>
                  </div>
                  {node.current_experiment_name && (
                    <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-indigo-400">
                      <span>Assigned to:</span>
                      <span className="font-semibold truncate max-w-[120px]">{node.current_experiment_name}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons (Admin Only) */}
              {isAdmin && (
                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between gap-2">
                  <button
                    onClick={() => handlePing(node.node_id)}
                    disabled={isPinging}
                    className="flex-1 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700/80 transition-colors flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className={`h-3 w-3 text-cyan-400 ${isPinging ? "animate-spin" : ""}`} />
                    <span>{isPinging ? "Transmitting..." : "Send Telemetry Pulse"}</span>
                  </button>
                  <button
                    onClick={() => handleDelete(node.node_id)}
                    className="p-1.5 rounded-md text-slate-500 hover:text-rose-400 hover:bg-rose-950/20 transition-colors"
                    title="Unregister node"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Node Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b101c] p-6 shadow-2xl">
            <h2 className="text-base font-bold text-white tracking-tight">Register New Testbed Node</h2>
            <p className="text-xs text-slate-400 mt-1">
              Add a new ESP32 hardware or simulated node to the distributed testbed network.
            </p>

            <form onSubmit={handleAddNode} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-medium text-slate-300">Node Identifier *</label>
                <input
                  type="text"
                  placeholder="e.g. NODE-012"
                  value={newId}
                  onChange={(e) => setNewId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">MAC Address (Optional)</label>
                <input
                  type="text"
                  placeholder="24:6F:28:B4:7A:XX"
                  value={newMac}
                  onChange={(e) => setNewMac(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">Initial Firmware Version</label>
                <input
                  type="text"
                  value={newFw}
                  onChange={(e) => setNewFw(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="mt-6 flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white shadow-sm"
                >
                  {loading ? "Registering..." : "Confirm Registration"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
