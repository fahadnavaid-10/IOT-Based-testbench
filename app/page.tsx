"use client";

import React, { useState, useEffect, useCallback } from "react";
import Navbar from "@/components/Navbar";
import Sidebar, { TabId } from "@/components/Sidebar";
import DashboardView from "@/components/DashboardView";
import NodesView from "@/components/NodesView";
import ExperimentsView from "@/components/ExperimentsView";
import DeploymentsView from "@/components/DeploymentsView";
import TelemetryView from "@/components/TelemetryView";
import FirmwareView from "@/components/FirmwareView";
import LogsView from "@/components/LogsView";

export default function Home() {
  const [currentTab, setCurrentTab] = useState<TabId>("dashboard");
  const [user, setUser] = useState<any>(null);
  const [nodes, setNodes] = useState<any[]>([]);
  const [experiments, setExperiments] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any[]>([]);
  const [firmwareList, setFirmwareList] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [refreshInterval, setRefreshInterval] = useState<number>(3000);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // Fetch current user
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
        } else {
          // Default demo session if not logged in
          setUser({
            id: 1,
            email: "admin@iot.dev",
            fullName: "Admin Operations",
            role: "admin",
          });
        }
      })
      .catch(() => {
        setUser({
          id: 1,
          email: "admin@iot.dev",
          fullName: "Admin Operations",
          role: "admin",
        });
      });
  }, []);

  const loadAllData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [nodesRes, expRes, telRes, fwRes, statsRes] = await Promise.all([
        fetch("/api/nodes"),
        fetch("/api/experiments"),
        fetch("/api/sensor-data?limit=50"),
        fetch("/api/firmware"),
        fetch("/api/admin/stats"),
      ]);

      const [nodesData, expData, telData, fwData, statsData] = await Promise.all([
        nodesRes.json(),
        expRes.json(),
        telRes.json(),
        fwRes.json(),
        statsRes.json(),
      ]);

      if (nodesData.nodes) setNodes(nodesData.nodes);
      if (expData.experiments) setExperiments(expData.experiments);
      if (telData.readings) setTelemetry(telData.readings);
      if (fwData.firmware) setFirmwareList(fwData.firmware);
      if (statsData.stats) setStats(statsData.stats);
    } catch (err) {
      console.error("Data load error:", err);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Polling loop
  useEffect(() => {
    if (refreshInterval <= 0) return;
    const interval = setInterval(loadAllData, refreshInterval);
    return () => clearInterval(interval);
  }, [refreshInterval, loadAllData]);

  // Simulate Telemetry Burst across random nodes
  const handleSimulateBurst = async () => {
    const targetNodes = ["NODE-001", "NODE-002", "NODE-003", "NODE-004"];
    for (const nodeId of targetNodes) {
      await fetch("/api/sensor-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nodeId,
          temperature: parseFloat((24.0 + Math.random() * 3.5).toFixed(1)),
          humidity: parseFloat((50.0 + Math.random() * 8.0).toFixed(1)),
          light: Math.floor(400 + Math.random() * 200),
          battery: Math.floor(90 + Math.random() * 10),
        }),
      });
    }
    await loadAllData();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  return (
    <div className="flex flex-col min-h-screen bg-[#080c14]">
      {/* Top Navbar */}
      <Navbar
        user={user}
        onLogout={handleLogout}
        refreshInterval={refreshInterval}
        setRefreshInterval={setRefreshInterval}
        onManualRefresh={loadAllData}
        isRefreshing={isRefreshing}
        onSimulateTelemetry={handleSimulateBurst}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Left Sidebar Navigation */}
        <Sidebar currentTab={currentTab} onSelectTab={setCurrentTab} stats={stats} />

        {/* Main Content Pane */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {currentTab === "dashboard" && (
              <DashboardView
                stats={stats}
                nodes={nodes}
                experiments={experiments}
                telemetry={telemetry}
                onNavigate={setCurrentTab}
              />
            )}

            {currentTab === "nodes" && (
              <NodesView nodes={nodes} onRefresh={loadAllData} />
            )}

            {currentTab === "experiments" && (
              <ExperimentsView
                experiments={experiments}
                nodes={nodes}
                firmwareList={firmwareList}
                onRefresh={loadAllData}
                onNavigateToDeployments={() => setCurrentTab("deployments")}
              />
            )}

            {currentTab === "deployments" && (
              <DeploymentsView onRefresh={loadAllData} />
            )}

            {currentTab === "telemetry" && (
              <TelemetryView nodes={nodes} onSimulate={handleSimulateBurst} />
            )}

            {currentTab === "firmware" && (
              <FirmwareView firmwareList={firmwareList} onRefresh={loadAllData} />
            )}

            {currentTab === "logs" && <LogsView />}
          </div>
        </main>
      </div>
    </div>
  );
}
