"use client";

import React, { useState } from "react";
import { Radio, Lock, Mail, User, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [institution, setInstitution] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";
      const payload = isRegister
        ? { email, password, fullName, institution }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
      } else {
        window.location.href = "/";
      }
    } catch {
      setError("Network or server connection error");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword("password");
  };

  return (
    <div className="min-h-screen bg-[#080c14] flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex h-12 w-12 rounded-xl bg-gradient-to-tr from-cyan-600 via-sky-500 to-indigo-600 p-[1px] shadow-xl shadow-cyan-950/60 mb-3">
            <div className="h-full w-full bg-[#0b1120] rounded-[11px] flex items-center justify-center">
              <Radio className="h-6 w-6 text-cyan-400" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">IoT Testbed Operations</h1>
          <p className="text-xs text-slate-400 mt-1">Distributed Hardware Testbed Management Platform</p>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 backdrop-blur-xl p-7 shadow-2xl space-y-6">
          <div className="flex border-b border-slate-800 pb-3 text-xs">
            <button
              onClick={() => { setIsRegister(false); setError(""); }}
              className={`flex-1 py-1 font-semibold text-center border-b-2 transition-colors ${
                !isRegister ? "border-cyan-500 text-cyan-400" : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setIsRegister(true); setError(""); }}
              className={`flex-1 py-1 font-semibold text-center border-b-2 transition-colors ${
                isRegister ? "border-cyan-500 text-cyan-400" : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
            >
              Register Researcher
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            {isRegister && (
              <div>
                <label className="text-slate-300 font-medium">Full Name</label>
                <div className="relative mt-1">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    placeholder="Dr. Fahad Navaid"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-slate-800 bg-slate-950/80 pl-9 pr-3 py-2 text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="text-slate-300 font-medium">Email Address</label>
              <div className="relative mt-1">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  placeholder="admin@iot.dev"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 pl-9 pr-3 py-2 text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-slate-300 font-medium">Password</label>
              <div className="relative mt-1">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950/80 pl-9 pr-3 py-2 text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            </div>

            {isRegister && (
              <div>
                <label className="text-slate-300 font-medium">Institution / Laboratory</label>
                <input
                  type="text"
                  placeholder="IoT Research Lab, FAST NUCES"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-white placeholder-slate-600 focus:border-cyan-500 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center justify-center gap-2 transition-all shadow-md shadow-cyan-950"
            >
              <span>{loading ? "Authenticating..." : isRegister ? "Create Account" : "Access Console"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Demo Credentials Chips */}
          {!isRegister && (
            <div className="pt-4 border-t border-slate-800/80 space-y-2">
              <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-500 block">
                Quick Demo Accounts (Click to Autofill)
              </span>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => handleQuickLogin("admin@iot.dev")}
                  className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-cyan-800 text-left transition-colors"
                >
                  <div className="font-semibold text-cyan-300">Admin</div>
                  <div className="text-[10px] text-slate-500 truncate">admin@iot.dev</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleQuickLogin("researcher@iot.dev")}
                  className="p-2 rounded-lg bg-slate-950/80 border border-slate-800 hover:border-cyan-800 text-left transition-colors"
                >
                  <div className="font-semibold text-emerald-300">Researcher</div>
                  <div className="text-[10px] text-slate-500 truncate">researcher@iot.dev</div>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="text-center mt-6 text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-cyan-500" />
          <span>Secured with JWT & Neon PostgreSQL Cloud Database</span>
        </div>
      </div>
    </div>
  );
}
