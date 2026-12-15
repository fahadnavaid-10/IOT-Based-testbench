"use client";

import React from "react";
import { 
  LayoutDashboard, 
  Cpu, 
  FlaskConical, 
  UploadCloud, 
  Activity, 
  HardDrive, 
  FileText,
  Server,
  Database
} from "lucide-react";

export type TabId = 
  | "dashboard" 
  | "nodes" 
  | "experiments" 
  | "deployments" 
  | "telemetry" 
  | "firmware" 
  | "logs";

interface SidebarProps {
  currentTab: TabId;
  onSelectTab: (tab: TabId) => void;
  stats: any;
  userRole?: string;
}

export default function Sidebar({ currentTab, onSelectTab, stats, userRole }: SidebarProps) {
  const isAdmin = userRole === "admin";
  const allNavItems: { id: TabId; label: string; icon: any; count?: number | string; badgeColor?: string; adminOnly?: boolean }[] = [
    { id: "dashboard", label: "Executive Overview", icon: LayoutDashboard },
    { 
      id: "nodes", 
      label: "Node Matrix", 
      icon: Cpu, 
      count: stats?.nodes?.total_nodes || 11,
      badgeColor: "bg-slate-800 text-slate-300"
    },
    { 
      id: "experiments", 
      label: "Experiment Lab", 
      icon: FlaskConical, 
      count: stats?.experiments?.active_experiments ? `${stats.experiments.active_experiments} Active` : undefined,
      badgeColor: "bg-cyan-950 text-cyan-400 border border-cyan-800/40"
    },
    { id: "deployments", label: "OTA Deployments", icon: UploadCloud },
    { 
      id: "telemetry", 
      label: "Sensor Telemetry", 
      icon: Activity, 
      count: stats?.telemetry?.total_packets ? `${stats.telemetry.total_packets}` : undefined,
      badgeColor: "bg-emerald-950 text-emerald-400 border border-emerald-800/40"
    },
    { 
      id: "firmware", 
      label: "Firmware Binaries", 
      icon: HardDrive,
      count: stats?.firmwareCount || undefined,
      badgeColor: "bg-amber-950 text-amber-400 border border-amber-800/40"
    },
    { id: "logs", label: "Audit & System Logs", icon: FileText, adminOnly: true },
  ];

  const navItems = allNavItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <aside className="w-64 border-r border-slate-800/80 bg-[#080c14]/95 flex flex-col justify-between shrink-0 p-4">
      {/* Navigation Links */}
      <div className="space-y-6">
        <div>
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 px-3 mb-2">
            Operations & Control
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? "bg-cyan-950/70 text-cyan-300 border border-cyan-800/60 shadow-sm shadow-cyan-950/80 font-semibold"
                      : "text-slate-400 hover:text-slate-200 hover:bg-slate-900/60"
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Icon className={`h-4 w-4 ${isActive ? "text-cyan-400" : "text-slate-400"}`} />
                    <span>{item.label}</span>
                  </div>
                  {item.count !== undefined && (
                    <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${item.badgeColor || "bg-slate-800 text-slate-300"}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Cloud Infrastructure Status Box */}
      <div className="rounded-xl border border-slate-800/80 bg-slate-900/50 p-3.5 space-y-2.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400 font-medium flex items-center gap-1.5">
            <Database className="h-3.5 w-3.5 text-cyan-400" />
            <span>Database</span>
          </span>
          <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Live
          </span>
        </div>
        <div className="text-[11px] text-slate-300 font-mono space-y-1">
          <div className="text-slate-400">Neon Serverless PostgreSQL</div>
          <div className="text-slate-500 text-[10px]">Tier: 500MB Free Forever</div>
        </div>
        <div className="pt-2 border-t border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
          <span>Host: AWS ap-southeast-1</span>
          <span className="text-cyan-400 font-mono">18.7</span>
        </div>
      </div>
    </aside>
  );
}
