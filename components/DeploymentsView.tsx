"use client";

import React, { useState, useEffect } from "react";
import { 
  UploadCloud, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  Cpu, 
  FileCode, 
  Play, 
  RefreshCw,
  Zap,
  Radio
} from "lucide-react";

interface DeploymentsViewProps {
  onRefresh: () => void;
}

export default function DeploymentsView({ onRefresh }: DeploymentsViewProps) {
  const [deployments, setDeployments] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [details, setDetails] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [simulatingStep, setSimulatingStep] = useState(false);

  const fetchDeployments = async () => {
    try {
      const res = await fetch("/api/deployments");
      const data = await res.json();
      if (data.deployments) {
        setDeployments(data.deployments);
        if (!selectedId && data.deployments.length > 0) {
          setSelectedId(data.deployments[0].id);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchDetails = async (id: number) => {
    try {
      const res = await fetch(`/api/deployments/${id}`);
      const data = await res.json();
      setDetails(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDeployments();
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchDetails(selectedId);
      const interval = setInterval(() => fetchDetails(selectedId), 3000);
      return () => clearInterval(interval);
    }
  }, [selectedId]);

  // Simulate progress step for demonstration
  const handleSimulateFlashing = async () => {
    if (!selectedId || !details?.nodeStatuses) return;
    setSimulatingStep(true);

    try {
      for (const nodeStatus of details.nodeStatuses) {
        const nextProg = Math.min(100, (nodeStatus.progress || 0) + 25);
        const nextStatus = nextProg === 100 ? "SUCCESS" : nextProg >= 50 ? "FLASHING" : "DOWNLOADING";

        await fetch(`/api/deployments/${selectedId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nodeId: nodeStatus.node_id,
            progress: nextProg,
            status: nextStatus,
          }),
        });
      }
      fetchDetails(selectedId);
      fetchDeployments();
    } finally {
      setSimulatingStep(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Over-The-Air (OTA) Deployment Console</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time firmware distribution status and flashing verification across target nodes
          </p>
        </div>

        {selectedId && (
          <button
            onClick={handleSimulateFlashing}
            disabled={simulatingStep}
            className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Zap className={`h-3.5 w-3.5 text-amber-300 ${simulatingStep ? "animate-spin" : ""}`} />
            <span>{simulatingStep ? "Simulating OTA Sector Flash..." : "Advance OTA Flashing Step"}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Deployment History List */}
        <div className="space-y-3">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
            Deployment Runs
          </div>
          {deployments.map((d) => {
            const isSelected = selectedId === d.id;
            const isSuccess = d.status === "SUCCESS";
            const isInProgress = d.status === "IN_PROGRESS";

            return (
              <button
                key={d.id}
                onClick={() => setSelectedId(d.id)}
                className={`w-full text-left rounded-xl p-4 border transition-all ${
                  isSelected
                    ? "bg-slate-900 border-cyan-500/80 shadow-md shadow-cyan-950/40"
                    : "glass-card border-slate-800 hover:border-slate-700"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-white">OTA Job #{d.id}</span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    isSuccess
                      ? "bg-emerald-950 text-emerald-300 border border-emerald-800/60"
                      : isInProgress
                      ? "bg-cyan-950 text-cyan-300 border border-cyan-800/60 animate-pulse"
                      : "bg-rose-950 text-rose-300 border border-rose-800/60"
                  }`}>
                    {d.status}
                  </span>
                </div>

                <div className="mt-2 text-xs font-medium text-slate-200 truncate">
                  {d.experiment_name}
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-800/80">
                  <span className="truncate">{d.firmware_original_name || "v2.0-ota.bin"}</span>
                  <span className="font-mono">{d.completed_nodes || 0}/{d.total_nodes || 0} Nodes</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active Deployment Pipeline Details (2 cols) */}
        <div className="lg:col-span-2 glass-panel rounded-2xl p-6 border border-slate-800 space-y-6">
          {details?.deployment ? (
            <>
              {/* Top Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-white tracking-tight">
                      Deployment Pipeline #{details.deployment.id}
                    </h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-cyan-950 border border-cyan-800 text-cyan-400 font-mono">
                      {details.deployment.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Experiment: <strong className="text-slate-200">{details.deployment.experiment_name}</strong>
                  </p>
                </div>

                <div className="text-right text-xs font-mono text-slate-400">
                  Started: {new Date(details.deployment.started_at).toLocaleTimeString()}
                </div>
              </div>

              {/* Node Flashing Progress Rows */}
              <div className="space-y-4">
                <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Target Nodes OTA Flashing Matrix
                </div>

                <div className="space-y-3">
                  {details.nodeStatuses?.map((ns: any) => {
                    const isNodeDone = ns.status === "SUCCESS";
                    const isNodeFailed = ns.status === "FAILED";

                    return (
                      <div
                        key={ns.id}
                        className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Cpu className="h-4 w-4 text-cyan-400" />
                            <span className="font-mono text-xs font-bold text-white">{ns.node_id}</span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isNodeDone
                                ? "bg-emerald-950 text-emerald-300 border border-emerald-800/40"
                                : isNodeFailed
                                ? "bg-rose-950 text-rose-300 border border-rose-800/40"
                                : "bg-cyan-950 text-cyan-300 border border-cyan-800/40 animate-pulse"
                            }`}>
                              {ns.status}
                            </span>
                            <span className="font-mono text-xs font-bold text-white">
                              {ns.progress}%
                            </span>
                          </div>
                        </div>

                        {/* Progress Bar */}
                        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 rounded-full ${
                              isNodeDone
                                ? "bg-emerald-500"
                                : isNodeFailed
                                ? "bg-rose-500"
                                : "bg-gradient-to-r from-cyan-500 to-indigo-500"
                            }`}
                            style={{ width: `${ns.progress}%` }}
                          />
                        </div>

                        <div className="flex items-center justify-between text-[10px] font-mono text-slate-500">
                          <span>Payload: Neon DB BYTEA Binary Stream</span>
                          <span>Last sync: {new Date(ns.updated_at).toLocaleTimeString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="py-20 text-center text-xs text-slate-500">
              Select a deployment from the left to view pipeline metrics.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
