"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface Item {
  id: string;
  title: string;
  url: string;
  source: string;
  summary: string;
  importance_score: number;
  trend_velocity: string;
  alert_tier: string;
  user_feedback: string | null;
  read: number;
  timestamp: number;
  emoji: string;
  agent_name: string;
}

interface Agent {
  id: string;
  name: string;
  domain: string;
  emoji: string;
  items_today: number;
}

const DOMAIN_MAP: Record<string, string> = {
  ai_tech: "ai-tech",
  markets: "markets",
  arsenal: "arsenal",
  travel: "travel",
};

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

function TrendBadge({ velocity }: { velocity: string }) {
  if (velocity === "rising") return <span className="text-xs text-[#059669] font-medium">↑ Rising</span>;
  if (velocity === "declining") return <span className="text-xs text-[#dc2626] font-medium">↓ Declining</span>;
  return <span className="text-xs text-[#6b7280]">→ Stable</span>;
}

export default function FeedPage() {
  const params = useParams();
  const domain = params.domain as string;
  const agentId = DOMAIN_MAP[domain] || domain;

  const [items, setItems] = useState<Item[]>([]);
  const [agent, setAgent] = useState<Agent | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [sort, setSort] = useState<"score" | "time">("score");
  const [loading, setLoading] = useState(true);
  const [askMoreId, setAskMoreId] = useState<string | null>(null);
  const [askQuestion, setAskQuestion] = useState("");
  const [askAnswer, setAskAnswer] = useState("");
  const [askLoading, setAskLoading] = useState(false);

  const fetchItems = useCallback(async () => {
    try {
      const [itemsRes, agentsRes] = await Promise.all([
        fetch(`/api/items?domain=${domain}`),
        fetch("/api/agents"),
      ]);
      const itemsData = await itemsRes.json();
      const agentsData = (await agentsRes.json()) as Agent[];
      setItems(itemsData);
      setAgent(agentsData.find((a: Agent) => a.domain === domain) || null);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [domain]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const filteredItems = items
    .filter((item) => {
      if (filter === "critical") return item.alert_tier === "critical";
      if (filter === "important") return item.alert_tier === "important";
      if (filter === "unread") return item.read === 0;
      return true;
    })
    .sort((a, b) => {
      if (sort === "time") return b.timestamp - a.timestamp;
      return b.importance_score - a.importance_score;
    });

  const handleFeedback = async (id: string, feedback: string) => {
    await fetch(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user_feedback: feedback }),
    });
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, user_feedback: feedback } : i));
  };

  const markRead = async (id: string) => {
    await fetch(`/api/items/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ read: true }),
    });
    setItems((prev) => prev.map((i) => i.id === id ? { ...i, read: 1 } : i));
  };

  const handleAskMore = async (item: Item) => {
    if (!askQuestion.trim()) return;
    setAskLoading(true);
    setAskAnswer("");
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: askQuestion, context: `${item.title}: ${item.summary}` }),
      });
      const data = await res.json();
      setAskAnswer(data.answer || "Sorry, I couldn't generate an answer.");
    } catch {
      setAskAnswer("Failed to get answer. Make sure ANTHROPIC_API_KEY is set.");
    } finally {
      setAskLoading(false);
    }
  };

  const triggerRun = async () => {
    if (!agentId) return;
    await fetch(`/api/agents/${agentId}/run`, { method: "POST" });
    setTimeout(fetchItems, 2000);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-16">
        <div className="skeleton h-8 w-48 mb-4" />
        <div className="skeleton h-6 w-32 mb-6" />
        {[1, 2, 3].map((i) => <div key={i} className="skeleton h-32 w-full mb-3 rounded-xl" />)}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pb-4">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#f9fafb] pt-4 pb-3 -mx-4 px-4 border-b border-[#e5e7eb] mb-4">
        <Link href="/" className="text-sm text-[#6b7280] hover:text-[#111827] mb-1 inline-block">← Fleet</Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[#111827]">{agent?.emoji} {agent?.name}</h1>
            <p className="text-xs text-[#6b7280]">{filteredItems.length} items</p>
          </div>
          <button onClick={triggerRun} className="px-3 py-1.5 bg-[#2563eb] text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors">
            Run now
          </button>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 mt-3 overflow-x-auto">
          {["all", "critical", "important", "unread"].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                filter === f
                  ? "bg-[#2563eb] text-white"
                  : "bg-white text-[#6b7280] border border-[#e5e7eb] hover:bg-gray-50"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
          <span className="text-[#e5e7eb] mx-1">|</span>
          <button
            onClick={() => setSort(sort === "score" ? "time" : "score")}
            className="px-3 py-1 rounded-full text-xs font-medium bg-white text-[#6b7280] border border-[#e5e7eb] hover:bg-gray-50 whitespace-nowrap"
          >
            Sort: {sort === "score" ? "By Score" : "By Time"}
          </button>
        </div>
      </header>

      {/* Items */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">{agent?.emoji || "📭"}</p>
          <p className="text-[#6b7280] text-sm">Agent hasn&apos;t run yet today — tap Run Now</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className={`bg-white rounded-xl p-4 border border-[#e5e7eb] ${item.read ? "opacity-70" : ""}`}
            >
              {/* Headline */}
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] font-semibold text-[#111827] hover:text-[#2563eb] transition-colors leading-snug block mb-1"
              >
                {item.title}
              </a>

              {/* Meta row */}
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <span className="text-xs text-[#6b7280]">{item.source}</span>
                <span className="text-[#e5e7eb]">·</span>
                <span className="text-xs text-[#6b7280]">{timeAgo(item.timestamp)}</span>
                <span className="text-[#e5e7eb]">·</span>
                <ImportanceBadge score={item.importance_score} />
                <TrendBadge velocity={item.trend_velocity} />
              </div>

              {/* Summary */}
              <p className="text-sm text-[#6b7280] leading-relaxed mb-3">{item.summary}</p>

              {/* Actions */}
              <div className="flex items-center gap-3 text-xs">
                <button
                  onClick={() => handleFeedback(item.id, "useful")}
                  className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                    item.user_feedback === "useful" ? "bg-green-100 text-green-700" : "text-[#6b7280] hover:bg-gray-100"
                  }`}
                >
                  👍 Useful
                </button>
                <button
                  onClick={() => handleFeedback(item.id, "not_useful")}
                  className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                    item.user_feedback === "not_useful" ? "bg-red-100 text-red-700" : "text-[#6b7280] hover:bg-gray-100"
                  }`}
                >
                  👎 Not useful
                </button>
                <button
                  onClick={() => { setAskMoreId(askMoreId === item.id ? null : item.id); setAskAnswer(""); setAskQuestion(""); }}
                  className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                    askMoreId === item.id ? "bg-blue-100 text-blue-700" : "text-[#6b7280] hover:bg-gray-100"
                  }`}
                >
                  💬 Ask more
                </button>
                {!item.read && (
                  <button
                    onClick={() => markRead(item.id)}
                    className="flex items-center gap-1 px-2 py-1 rounded text-[#6b7280] hover:bg-gray-100 transition-colors"
                  >
                    ✓ Read
                  </button>
                )}
              </div>

              {/* Ask more panel */}
              {askMoreId === item.id && (
                <div className="mt-3 p-3 bg-[#f9fafb] rounded-lg border border-[#e5e7eb]">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={askQuestion}
                      onChange={(e) => setAskQuestion(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAskMore(item)}
                      placeholder="Ask a follow-up question..."
                      className="flex-1 text-sm px-3 py-2 border border-[#e5e7eb] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:border-transparent"
                    />
                    <button
                      onClick={() => handleAskMore(item)}
                      disabled={askLoading}
                      className="px-3 py-2 bg-[#2563eb] text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
                    >
                      {askLoading ? "..." : "Ask"}
                    </button>
                  </div>
                  {askAnswer && (
                    <p className="mt-2 text-sm text-[#111827] leading-relaxed">{askAnswer}</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
