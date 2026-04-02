"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

interface Agent {
  id: string;
  name: string;
  domain: string;
  emoji: string;
  cron_schedule: string;
  status: string;
  items_today: number;
}

export default function SettingsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAgents = useCallback(async () => {
    const res = await fetch("/api/agents");
    setAgents(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => { fetchAgents(); }, [fetchAgents]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-16">
        <div className="skeleton h-8 w-32 mb-6" />
        {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-24 w-full mb-3 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pb-8">
      <header className="sticky top-0 z-30 bg-[#f9fafb] pt-4 pb-3 -mx-4 px-4 border-b border-[#e5e7eb] mb-6">
        <Link href="/" className="text-sm text-[#6b7280] hover:text-[#111827] mb-1 inline-block">← Fleet</Link>
        <h1 className="text-xl font-bold text-[#111827]">⚙️ Settings</h1>
      </header>

      {/* Agent Settings */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-[#6b7280] uppercase tracking-wider mb-3">Agent Configuration</h2>
        <div className="space-y-3">
          {agents.map((agent) => (
            <div key={agent.id} className="bg-white rounded-xl p-4 border border-[#e5e7eb]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{agent.emoji}</span>
                  <div>
                    <h3 className="text-sm font-semibold text-[#111827]">{agent.name}</h3>
                    <p className="text-xs text-[#6b7280]">ID: {agent.id}</p>
                  </div>
                </div>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700">
                  Active
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#6b7280] mb-1">Cron Schedule</label>
                  <input
                    type="text"
                    defaultValue={agent.cron_schedule}
                    className="w-full text-sm px-3 py-1.5 border border-[#e5e7eb] rounded-lg bg-[#f9fafb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]"
                    readOnly
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6b7280] mb-1">Items Today</label>
                  <p className="text-sm font-medium text-[#111827] px-3 py-1.5">{agent.items_today}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Alert Thresholds */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-[#6b7280] uppercase tracking-wider mb-3">Alert Thresholds</h2>
        <div className="bg-white rounded-xl p-4 border border-[#e5e7eb] space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#111827]">🔴 Critical</p>
              <p className="text-xs text-[#6b7280]">Importance ≥ 8.0</p>
            </div>
            <span className="text-sm text-[#6b7280]">8.0</span>
          </div>
          <hr className="border-[#e5e7eb]" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#111827]">🟡 Important</p>
              <p className="text-xs text-[#6b7280]">Importance ≥ 6.0</p>
            </div>
            <span className="text-sm text-[#6b7280]">6.0</span>
          </div>
          <hr className="border-[#e5e7eb]" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-[#111827]">⚪ Info</p>
              <p className="text-xs text-[#6b7280]">All other items</p>
            </div>
            <span className="text-sm text-[#6b7280]">&lt; 6.0</span>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-[#6b7280] uppercase tracking-wider mb-3">Stats</h2>
        <div className="bg-white rounded-xl p-4 border border-[#e5e7eb]">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-2xl font-bold text-[#111827]">{agents.reduce((s, a) => s + a.items_today, 0)}</p>
              <p className="text-xs text-[#6b7280]">Items Today</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#111827]">{agents.length}</p>
              <p className="text-xs text-[#6b7280]">Active Agents</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#111827]">4</p>
              <p className="text-xs text-[#6b7280]">Domains</p>
            </div>
          </div>
        </div>
      </section>

      {/* App Info */}
      <section>
        <div className="text-center py-4">
          <p className="text-xs text-[#6b7280]">Agent Fleet v1.0 · Port 3014</p>
          <p className="text-xs text-[#6b7280] mt-1">SQLite local database · Node-cron scheduling</p>
        </div>
      </section>
    </div>
  );
}
