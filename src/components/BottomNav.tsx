"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const mainTabs = [
  { href: "/", label: "Fleet", icon: "⚡" },
  { href: "/brief", label: "Brief", icon: "📰" },
  { href: "/feed/ai_tech", label: "AI/Tech", icon: "🤖" },
  { href: "/feed/markets", label: "Markets", icon: "📈" },
];

const moreTabs = [
  { href: "/feed/arsenal", label: "Arsenal", icon: "⚽" },
  { href: "/feed/travel", label: "Travel", icon: "✈️" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

export default function BottomNav() {
  const pathname = usePathname();
  const [showMore, setShowMore] = useState(false);

  return (
    <>
      {/* More menu overlay */}
      {showMore && (
        <div className="fixed inset-0 z-40" onClick={() => setShowMore(false)}>
          <div
            className="absolute bottom-[72px] right-4 bg-white rounded-xl shadow-lg border border-[#e5e7eb] overflow-hidden"
            style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
            onClick={(e) => e.stopPropagation()}
          >
            {moreTabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                onClick={() => setShowMore(false)}
                className={`flex items-center gap-3 px-5 py-3.5 text-[15px] hover:bg-gray-50 transition-colors ${
                  pathname === tab.href ? "text-[#2563eb] font-medium" : "text-[#111827]"
                }`}
              >
                <span className="text-lg">{tab.icon}</span>
                {tab.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Bottom nav bar */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#e5e7eb]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="flex items-center justify-around h-[60px] max-w-lg mx-auto">
          {mainTabs.map((tab) => {
            const isActive = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
            return (
              <Link
                key={tab.href}
                href={tab.href}
                className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] text-xs transition-colors ${
                  isActive ? "text-[#2563eb]" : "text-[#6b7280]"
                }`}
              >
                <span className="text-xl">{tab.icon}</span>
                <span className={`text-[11px] ${isActive ? "font-semibold" : ""}`}>{tab.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setShowMore(!showMore)}
            className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] text-xs transition-colors ${
              showMore || moreTabs.some((t) => pathname === t.href)
                ? "text-[#2563eb]"
                : "text-[#6b7280]"
            }`}
          >
            <span className="text-xl">•••</span>
            <span className="text-[11px]">More</span>
          </button>
        </div>
      </nav>
    </>
  );
}
