"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Story {
  title: string;
  summary: string;
  source: string;
  url: string;
  importance_score: number;
  trend_velocity: string;
}

interface Section {
  agentId: string;
  emoji: string;
  name: string;
  stories: Story[];
}

function TrendBadge({ velocity }: { velocity: string }) {
  if (velocity === "rising") return <span className="text-xs text-[#059669] font-medium">↑ Rising</span>;
  if (velocity === "declining") return <span className="text-xs text-[#dc2626] font-medium">↓ Declining</span>;
  return <span className="text-xs text-[#6b7280]">→ Stable</span>;
}

const CLOSINGS = [
  "That's your world in 5 minutes. Go make it count. ⚡",
  "Stay sharp out there. See you tomorrow. ✌️",
  "Knowledge is leverage. Use it wisely. 🧠",
];

export default function BriefPage() {
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/digest/today")
      .then((r) => r.json())
      .then((data) => {
        if (data.content) {
          try {
            const parsed = JSON.parse(data.content);
            setSections(parsed.sections || []);
          } catch {
            setSections([]);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const today = new Date();
  const dateStr = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).toUpperCase();

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-16">
        <div className="skeleton h-8 w-64 mb-4" />
        <div className="skeleton h-4 w-48 mb-8" />
        {[1, 2, 3].map((i) => (
          <div key={i} className="mb-6">
            <div className="skeleton h-6 w-40 mb-3" />
            <div className="skeleton h-20 w-full mb-2" />
            <div className="skeleton h-20 w-full" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 pb-8">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-[#f9fafb] pt-4 pb-3 -mx-4 px-4 border-b border-[#e5e7eb] mb-6">
        <Link href="/" className="text-sm text-[#6b7280] hover:text-[#111827] mb-1 inline-block">← Back to Fleet</Link>
        <h1 className="text-2xl font-bold text-[#111827]">📰 Morning Brief</h1>
        <p className="text-xs font-semibold tracking-wider text-[#6b7280] mt-1">{dateStr}</p>
        <p className="text-sm text-[#6b7280] mt-1 italic">Your world in 5 minutes.</p>
      </header>

      {sections.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-[#6b7280] text-sm">No brief yet today. Run your agents to generate one.</p>
        </div>
      ) : (
        <>
          {sections.map((section, idx) => (
            <section key={section.agentId} className="mb-8">
              {idx > 0 && <hr className="border-[#e5e7eb] mb-8" />}
              <h2 className="text-lg font-bold text-[#111827] mb-4">
                {section.emoji} {section.name}
              </h2>
              <div className="space-y-4">
                {section.stories.map((story, i) => (
                  <div key={i} className="bg-white rounded-lg p-4 border border-[#e5e7eb]">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <a
                        href={story.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[15px] font-semibold text-[#111827] hover:text-[#2563eb] transition-colors leading-snug"
                      >
                        {story.title}
                      </a>
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-[#6b7280]">{story.source}</span>
                      <span className="text-[#e5e7eb]">·</span>
                      <TrendBadge velocity={story.trend_velocity} />
                    </div>
                    <p className="text-sm text-[#6b7280] leading-relaxed">{story.summary}</p>
                  </div>
                ))}
              </div>
            </section>
          ))}

          {/* Closing */}
          <div className="text-center py-8 border-t border-[#e5e7eb] mt-8">
            <p className="text-sm text-[#6b7280] italic">
              {CLOSINGS[Math.floor(Date.now() / 86400000) % CLOSINGS.length]}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
