"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";

interface Agent {
  id: string;
  name: string;
  domain: string;
  emoji: string;
  status: string;
  last_run: number;
  items_today: number;
  error_message: string | null;
}

interface Item {
  id: string;
  title: string;
  summary: string;
  importance_score: number;
  alert_tier: string;
  agent_name: string;
  emoji: string;
  agent_id: string;
  read: number;
}

interface Stats {
  total_today: number;
  unread: number;
  alerts: number;
}

interface DigestSection {
  emoji: string;
  name: string;
  stories: Array<{ title: string; summary: string }>;
}

function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function ImportanceBadge({ score }: { score: number }) {
  const s = Math.round(score * 10) / 10;
  if (score >= 8) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">🔴 {s}</span>;
  if (score >= 6) return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700">🟡 {s}</span>;
  return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">⚪ {s}</span>;
}

function StatusDot({ status }: { status: string }) {
  if (status === "running") return <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#d97706] pulse-dot" />;
  if (status === "error") return <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#dc2626]" />;
  return <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#16a34a] pulse-dot" />;
}

function MiniBar() {
  const bars = [3, 5, 2, 7, 4, 6, 8];
  const max = Math.max(...bars);
  return (
    <div className="flex items-end gap-[3px] h-5">
      {bars.map((v, i) => (
        <div key={i} className="w-[4px] bg-[#2563eb] rounded-sm opacity-60" style={{ height: `${(v / max) * 100}%` }} />
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [alerts, setAlerts] = useState<Item[]>([]);
  const [stats, setStats] = useState<Stats>({ total_today: 0, unread: 0, alerts: 0 });
  const [digest, setDigest] = useState<DigestSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchAll = useCallback(async () => {
    try {
      const [agentsRes, alertsRes, statsRes, digestRes] = await Promise.all([
        fetch("/api/agents"),
        fetch("/api/items?unread=true"),
        fetch("/api/stats"),
        fetch("/api/digest/today"),
      ]);
      const agentsData = await agentsRes.json();
      const alertsData = await alertsRes.json();
      const statsData = await statsRes.json();
      const digestData = await digestRes.json();

      setAgents(agentsData);
      setAlerts((alertsData as Item[]).filter((i: Item) => i.alert_tier === "critical" || i.alert_tier === "important"));
      setStats(statsData);
      setLastRefresh(new Date());

      if (digestData.content) {
        try {
          const parsed = JSON.parse(digestData.content);
          setDigest(parsed.sections || []);
        } catch {
          setDigest([]);
        }
      }
    } catch (err) {
      console.error("Failed to fetch:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const runAgent = async (id: string) => {
    await fetch(`/api/agents/${id}/run`, { method: "POST" });
    setTimeout(fetchAll, 1000);
  };

  const runAll = async () => {
    await Promise.all(agents.map((a) => fetch(`/api/agents/${a.id}/run`, { method: "POST" })));
    setTimeout(fetchAll, 2000);
  };

  const dismissAlert = async (id: string) => {
    await fetch(`/api/items/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ read: true }) });
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    setStats((prev) => ({ ...prev, alerts: Math.max(0, prev.alerts - 1), unread: Math.max(0, prev.unread - 1) }));
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 pt-20">
        <div className="skeleton h-12 w-48 mb-6" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-40 rounded-xl" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 pb-4">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#e5e7eb] -mx-4 px-4 py-3 mb-4">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-[#111827]">⚡ Agent Fleet</h1>
          <div className="flex items-center gap-3">
            <button onClick={runAll} className="px-3 py-1.5 bg-[#2563eb] text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
              Run All
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between mt-1">
          <p className="text-xs text-[#6b7280]">
            {stats.total_today} items today · {stats.unread} unread · {stats.alerts} alerts
          </p>
          <p className="text-xs text-[#6b7280]">Updated {lastRefresh.toLocaleTimeString()}</p>
        </div>
      </header>

      {/* Alert Queue */}
      {alerts.length > 0 && (
        <section className="mb-5">
          <h2 className="text-sm font-semibold text-[#111827] mb-2">
            {alerts.length} unread alert{alerts.length !== 1 ? "s" : ""} — tap to review
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4">
            {alerts.slice(0, 8).map((alert) => (
              <div
                key={alert.id}
                className={`flex-shrink-0 w-[260px] bg-white rounded-lg p-3 border border-[#e5e7eb] ${
                  alert.alert_tier === "critical" ? "alert-critical" : "alert-important"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <span className="text-sm">{alert.emoji} </span>
                    <span className="text-sm font-medium text-[#111827] line-clamp-1">{alert.title}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <ImportanceBadge score={alert.importance_score} />
                    <button onClick={() => dismissAlert(alert.id)} className="text-[#6b7280] hover:text-[#111827] text-lg leading-none">×</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Agent Grid */}
      <section className="mb-5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {agents.map((agent) => (
            <Link
              key={agent.id}
              href={`/feed/${agent.domain}`}
              className="bg-white rounded-xl p-4 border border-[#e5e7eb] card-hover block"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-3xl">{agent.emoji}</span>
                <StatusDot status={agent.status} />
              </div>
              <h3 className="text-sm font-semibold text-[#111827] mb-1">{agent.name}</h3>
              <p className="text-xs text-[#6b7280] mb-2">
                {agent.status === "running" ? "Running..." : `Last run: ${timeAgo(agent.last_run)}`}
              </p>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-[#6b7280]">{agent.items_today} items today</span>
                <MiniBar />
              </div>
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  runAgent(agent.id);
                }}
                className="w-full text-center text-xs font-medium text-[#2563eb] py-1.5 border border-[#2563eb] rounded-lg hover:bg-blue-50 transition-colors"
              >
                {agent.status === "running" ? "Running..." : "Run now"}
              </button>
            </Link>
          ))}
        </div>
      </section>

      {/* Today's Brief Preview */}
      <section className="mb-5">
        <div className="bg-white rounded-xl p-5 border border-[#e5e7eb]">
          <h2 className="text-base font-bold text-[#111827] mb-3">📰 Morning Brief</h2>
          {digest.length > 0 ? (
            <>
              <p className="text-sm text-[#6b7280] mb-3 leading-relaxed">
                {digest.slice(0, 3).map((s) => `${s.emoji} ${s.stories[0]?.title || s.name}`).join(" · ")}
              </p>
              <Link href="/brief" className="text-sm font-medium text-[#2563eb] hover:underline">
                Read full brief →
              </Link>
            </>
          ) : (
            <p className="text-sm text-[#6b7280]">Brief will be generated when agents run. <Link href="/brief" className="text-[#2563eb] hover:underline">View →</Link></p>
          )}
        </div>
      </section>
    </div>
  );
}
