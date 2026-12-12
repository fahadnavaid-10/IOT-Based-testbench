"use client";

import React, { useState } from "react";
import { 
  Activity, 
  RefreshCw, 
  Radio, 
  Database, 
  User as UserIcon, 
  LogOut, 
  Play, 
  Check, 
  Sparkles,
  ShieldCheck
} from "lucide-react";

interface NavbarProps {
  user: any;
  onLogout: () => void;
  refreshInterval: number;
  setRefreshInterval: (interval: number) => void;
  onManualRefresh: () => void;
  isRefreshing: boolean;
  onSimulateTelemetry: () => Promise<void>;
}

export default function Navbar({
  user,
  onLogout,
  refreshInterval,
  setRefreshInterval,
  onManualRefresh,
  isRefreshing,
  onSimulateTelemetry,
}: NavbarProps) {
  const [simulating, setSimulating] = useState(false);
  const [simSuccess, setSimSuccess] = useState(false);

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await onSimulateTelemetry();
      setSimSuccess(true);
      setTimeout(() => setSimSuccess(false), 2500);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080c14]/90 backdrop-blur-md px-6 py-3.5 flex items-center justify-between">
      {/* Left: Brand & Engine Info */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          <div className="h-9 w-9 rounded-lg bg-gradient-to-tr from-cyan-600 via-sky-500 to-indigo-600 p-[1px] flex items-center justify-center shadow-lg shadow-cyan-950/50">
            <div className="h-full w-full bg-[#0b1120] rounded-[7px] flex items-center justify-center">
              <Radio className="h-4 w-4 text-cyan-400" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-semibold text-slate-100 text-sm tracking-tight">IoT Testbed Platform</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-800/40">
                Cloud v2.0
              </span>
            </div>
            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span>Neon PostgreSQL Connected</span>
              <span className="text-slate-600">•</span>
              <span className="text-slate-500">ap-southeast-1</span>
            </p>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-3">
        {/* Quick Simulator Trigger */}
        <button
          onClick={handleSimulate}
          disabled={simulating}
          className={`px-3 py-1.5 rounded-md text-xs font-medium border flex items-center space-x-1.5 transition-all shadow-sm ${
            simSuccess
              ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-300"
              : "bg-slate-900/90 hover:bg-slate-800 border-slate-700/60 text-slate-200 hover:text-white"
          }`}
          title="Push simulated ESP32 sensor telemetry into Neon DB"
        >
          {simSuccess ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span>Telemetry Pushed!</span>
            </>
          ) : (
            <>
              <Sparkles className={`h-3.5 w-3.5 text-amber-400 ${simulating ? "animate-spin" : ""}`} />
              <span>{simulating ? "Transmitting..." : "Simulate Node Telemetry"}</span>
            </>
          )}
        </button>

        {/* Polling Rate Selector */}
        <div className="hidden sm:flex items-center bg-slate-900/80 rounded-md p-1 border border-slate-800 text-xs">
          <span className="text-[10px] text-slate-400 font-medium px-2 uppercase tracking-wider">Sync:</span>
          {[
            { label: "2s Live", val: 2000 },
            { label: "5s", val: 5000 },
            { label: "10s", val: 10000 },
            { label: "Off", val: 0 },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() => setRefreshInterval(item.val)}
              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                refreshInterval === item.val
                  ? "bg-cyan-600 text-white shadow-sm font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Manual Refresh Button */}
        <button
          onClick={onManualRefresh}
          disabled={isRefreshing}
          className="p-1.5 rounded-md bg-slate-900/80 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-white transition-colors"
          title="Manual refresh"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin text-cyan-400" : ""}`} />
        </button>

        {/* User Card */}
        {user ? (
          <div className="flex items-center space-x-2.5 pl-2 border-l border-slate-800">
            <div className="h-8 w-8 rounded-full bg-slate-800 border border-slate-700/80 flex items-center justify-center text-xs font-semibold text-cyan-400">
              {user.fullName ? user.fullName[0].toUpperCase() : "U"}
            </div>
            <div className="hidden md:block text-left">
              <div className="text-xs font-medium text-slate-200 leading-none">{user.fullName || user.email}</div>
              <div className="text-[10px] text-slate-400 capitalize flex items-center gap-1 mt-0.5">
                <ShieldCheck className="h-2.5 w-2.5 text-cyan-400" />
                <span>{user.role}</span>
              </div>
            </div>
            <button
              onClick={onLogout}
              className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-rose-950/30 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <a
            href="/login"
            className="px-3 py-1.5 rounded-md text-xs font-semibold bg-cyan-600 hover:bg-cyan-500 text-white transition-colors shadow-sm"
          >
            Sign In
          </a>
        )}
      </div>
    </header>
  );
}
