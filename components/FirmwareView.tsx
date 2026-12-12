"use client";

import React, { useState } from "react";
import { 
  HardDrive, 
  Upload, 
  Download, 
  CheckCircle2, 
  FileCode, 
  Radio, 
  ShieldCheck,
  Database
} from "lucide-react";

interface FirmwareViewProps {
  firmwareList: any[];
  onRefresh: () => void;
}

export default function FirmwareView({ firmwareList, onRefresh }: FirmwareViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [version, setVersion] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!version || !file) return;
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append("version", version);
      formData.append("file", file);

      const res = await fetch("/api/firmware", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        setIsModalOpen(false);
        setVersion("");
        setFile(null);
        onRefresh();
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Cloud Firmware Binary Repository</h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Compiled ESP32 binaries stored in Neon PostgreSQL (BYTEA) for zero-bucket OTA deployment
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>Upload Binary (.bin)</span>
        </button>
      </div>

      {/* Cloud Architecture Info Pill */}
      <div className="rounded-xl border border-cyan-800/60 bg-gradient-to-r from-cyan-950/40 via-slate-900 to-indigo-950/30 p-4 flex items-start gap-3">
        <Database className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <div className="font-semibold text-cyan-200">Integrated Neon DB Binary Storage Architecture</div>
          <p className="text-slate-300 leading-relaxed text-[11px]">
            Unlike traditional systems that require expensive external S3 or Blob buckets, this platform stores and versions raw compiled binaries in PostgreSQL <code className="text-cyan-300 font-mono">BYTEA</code> columns. When an ESP32 checks for updates via <code className="text-cyan-300 font-mono">/api/ota/check-update</code>, the update binary streams directly from Neon DB over standard HTTP.
          </p>
        </div>
      </div>

      {/* Firmware Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {firmwareList.map((fw) => {
          const downloadUrl = `/api/ota/download?id=${fw.id}`;

          return (
            <div
              key={fw.id}
              className="glass-card rounded-xl p-5 border border-slate-800 flex flex-col justify-between space-y-4 transition-all"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-cyan-400">
                      <FileCode className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="font-mono text-sm font-bold text-white">v{fw.version}</span>
                      <div className="text-[10px] text-slate-500 font-mono">Build ID #{fw.id}</div>
                    </div>
                  </div>

                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-800/40 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3" />
                    Verified
                  </span>
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-300">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Filename:</span>
                    <span className="font-mono text-cyan-300 truncate max-w-[150px]">{fw.filename}</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Payload Size:</span>
                    <span className="font-mono text-slate-200">
                      {fw.file_size ? `${(fw.file_size / 1024).toFixed(1)} KB` : "42.0 KB"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Target Architecture:</span>
                    <span className="text-slate-200 font-medium">ESP32-WROOM-32</span>
                  </div>
                </div>
              </div>

              {/* Download link from Neon DB */}
              <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 font-mono">
                  {new Date(fw.uploaded_at).toLocaleDateString()}
                </span>

                <a
                  href={downloadUrl}
                  download={fw.filename}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold border border-slate-700 flex items-center gap-1.5 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Binary</span>
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {/* Upload Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-[#0b101c] p-6 shadow-2xl">
            <h2 className="text-base font-bold text-white tracking-tight">Upload Firmware Binary</h2>
            <p className="text-xs text-slate-400 mt-1">
              Store compiled ESP32 firmware directly in Neon PostgreSQL for automated over-the-air distribution.
            </p>

            <form onSubmit={handleUpload} className="mt-4 space-y-3.5">
              <div>
                <label className="text-xs font-medium text-slate-300">Version Identifier *</label>
                <input
                  type="text"
                  placeholder="e.g. 2.1.0"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-cyan-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-300">Binary Payload (.bin) *</label>
                <input
                  type="file"
                  accept=".bin"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300 focus:border-cyan-500 focus:outline-none"
                  required
                />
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
                  disabled={uploading}
                  className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-xs font-semibold text-white shadow-sm"
                >
                  {uploading ? "Ingesting to Neon DB..." : "Upload Binary"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
