"use client";

import React, { useState } from "react";
import { 
  FlaskConical, 
  Plus, 
  Calendar, 
  Clock, 
  Cpu, 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Trash2, 
  FileCode,
  HardDrive
} from "lucide-react";

interface ExperimentsViewProps {
  experiments: any[];
  nodes: any[];
  firmwareList: any[];
  onRefresh: () => void;
  onNavigateToDeployments: () => void;
}

export default function ExperimentsView({
  experiments,
  nodes,
  firmwareList,
  onRefresh,
  onNavigateToDeployments,
}: ExperimentsViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
  const [firmwareFile, setFirmwareFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [deployingId, setDeployingId] = useState<number | null>(null);

  const toggleNode = (nodeId: string) => {
    setSelectedNodes((prev) =>
      prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      if (startTime) formData.append("startTime", startTime);
      if (endTime) formData.append("endTime", endTime);
      formData.append("nodeIds", JSON.stringify(selectedNodes));
      if (firmwareFile) formData.append("firmware", firmwareFile);

      const res = await fetch("/api/experiments", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setIsModalOpen(false);
        setName("");
        setDescription("");
        setSelectedNodes([]);
        setFirmwareFile(null);
        onRefresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleTriggerDeploy = async (expId: number) => {
    setDeployingId(expId);
    try {
      const res = await fetch("/api/deployments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ experimentId: expId }),
      });
      if (res.ok) {
        onRefresh();
        onNavigateToDeployments();
      }
    } finally {
      setDeployingId(null);
    }
  };

  const handleDelete = async (expId: number) => {
    if (!confirm("Are you sure you want to delete this experiment?")) return;
    await fetch(`/api/experiments/${expId}`, { method: "DELETE" });
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Experiment Orchestration Lab</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Schedule hardware test sessions, assign node clusters, and deploy test firmware OTA
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>New Experiment</span>
        </button>
      </div>

      {/* Experiments List */}
      <div className="grid grid-cols-1 gap-4">
        {experiments.map((exp) => {
          const isActive = exp.calculated_status === "ACTIVE";
          const isCompleted = exp.calculated_status === "COMPLETED";

          return (
            <div
              key={exp.id}
              className={`rounded-xl border p-5 transition-all ${
                isActive
                  ? "bg-slate-900/90 border-cyan-800/80 shadow-lg shadow-cyan-950/30"
                  : "glass-card border-slate-800/80"
              }`}
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                      isActive
                        ? "bg-emerald-950 text-emerald-300 border border-emerald-800/60 animate-pulse"
                        : isCompleted
                        ? "bg-slate-800 text-slate-400"
                        : "bg-indigo-950 text-indigo-300 border border-indigo-800/60"
                    }`}>
                      {exp.calculated_status}
                    </span>
                    <h3 className="text-base font-bold text-white tracking-tight">{exp.name}</h3>
                    <span className="text-xs font-mono text-slate-500">ID: #{exp.id}</span>
                  </div>

                  <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                    {exp.description || "Hardware telemetry observation and remote execution trial."}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-500" />
                      <span>
                        {exp.start_time ? new Date(exp.start_time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Immediate"}
                        {" → "}
                        {exp.end_time ? new Date(exp.end_time).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "Until stopped"}
                      </span>
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5 text-cyan-400">
                      <FileCode className="h-3.5 w-3.5" />
                      <span>{exp.firmware_original_name || "firmware_update_v2.0.bin"}</span>
                    </span>
                    <span>•</span>
                    <span className="text-slate-400">
                      By: <strong className="text-slate-200">{exp.creator_name || exp.creator_email || "Admin"}</strong>
                    </span>
                  </div>
                </div>

                {/* Right Actions */}
                <div className="flex items-center gap-2.5 self-start md:self-center">
                  <button
                    onClick={() => handleTriggerDeploy(exp.id)}
                    disabled={deployingId === exp.id}
                    className="px-3.5 py-2 rounded-lg bg-cyan-600/90 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    <UploadCloud className="h-3.5 w-3.5" />
                    <span>{deployingId === exp.id ? "Deploying..." : "Deploy OTA"}</span>
                  </button>
                  <button
                    onClick={() => handleDelete(exp.id)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-slate-400 hover:text-rose-400 border border-slate-700/80 transition-colors"
                    title="Delete Experiment"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Assigned Nodes Pills */}
              <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Target Nodes:
                </span>
                {Array.isArray(exp.assigned_nodes) && exp.assigned_nodes.length > 0 ? (
                  exp.assigned_nodes.map((nodeId: string) => (
                    <span
                      key={nodeId}
                      className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-xs font-mono font-medium text-slate-200"
                    >
                      {nodeId}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500 italic">All available cluster nodes</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* New Experiment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-[#0b101c] p-6 shadow-2xl my-8">
            <h2 className="text-base font-bold text-white tracking-tight">Create & Schedule New Experiment</h2>
            <p className="text-xs text-slate-400 mt-1">
              Configure experiment duration, select testbed nodes, and attach the target binary payload.
            </p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label className="text-xs font-medium text-slate-300">Experiment Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Distributed Telemetry & Power Load Benchmark"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">Description</label>
                <textarea
                  rows={2}
                  placeholder="Research objective, sensor polling rate, or firmware validation criteria..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-slate-300">Start Time (UTC)</label>
                  <input
                    type="datetime-local"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-300">End Time (UTC)</label>
                  <input
                    type="datetime-local"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Node Selector */}
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1.5">
                  Assign Nodes ({selectedNodes.length} selected)
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-36 overflow-y-auto p-2 rounded-lg border border-slate-800 bg-slate-900/60">
                  {nodes.map((node) => {
                    const isSelected = selectedNodes.includes(node.node_id);
                    return (
                      <button
                        type="button"
                        key={node.id}
                        onClick={() => toggleNode(node.node_id)}
                        className={`px-2.5 py-1.5 rounded text-xs font-mono font-medium border text-left flex items-center justify-between transition-colors ${
                          isSelected
                            ? "bg-cyan-950 border-cyan-500 text-cyan-200"
                            : "bg-slate-800/80 border-slate-700/60 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <span>{node.node_id}</span>
                        {isSelected && <span className="text-[10px] text-cyan-400 font-bold">✓</span>}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Firmware File Upload (Direct to Neon DB) */}
              <div>
                <label className="text-xs font-medium text-slate-300 block mb-1">
                  Upload Firmware Payload (.bin)
                </label>
                <div className="rounded-lg border border-dashed border-slate-700 bg-slate-900/50 p-4 text-center">
                  <input
                    type="file"
                    accept=".bin"
                    onChange={(e) => setFirmwareFile(e.target.files?.[0] || null)}
                    className="hidden"
                    id="fw-upload"
                  />
                  <label htmlFor="fw-upload" className="cursor-pointer">
                    <HardDrive className="h-6 w-6 text-cyan-400 mx-auto mb-1.5" />
                    {firmwareFile ? (
                      <div className="text-xs font-mono text-cyan-300">
                        {firmwareFile.name} ({(firmwareFile.size / 1024).toFixed(1)} KB)
                      </div>
                    ) : (
                      <div className="text-xs text-slate-400">
                        <span className="text-cyan-400 font-semibold underline">Click to browse</span> or drag and drop ESP32 compiled binary
                        <div className="text-[10px] text-slate-500 mt-0.5">Stored directly in Neon PostgreSQL (BYTEA)</div>
                      </div>
                    )}
                  </label>
                </div>
              </div>

              <div className="mt-6 flex justify-end gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white shadow-sm"
                >
                  {loading ? "Creating & Uploading..." : "Launch Experiment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
