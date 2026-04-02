import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface ItemRow {
  title: string;
  summary: string;
  source: string;
  importance_score: number;
  agent_name: string;
  emoji: string;
  agent_id: string;
  url: string;
  trend_velocity: string;
}

export async function GET() {
  const db = getDb();
  const today = new Date().toISOString().split('T')[0];

  // Check for existing digest
  const existing = db.prepare('SELECT * FROM digests WHERE date = ?').get(today);
  if (existing) {
    return NextResponse.json(existing);
  }

  // Generate from top items
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const items = db.prepare(`
    SELECT items.*, agents.name as agent_name, agents.emoji
    FROM items JOIN agents ON items.agent_id = agents.id
    WHERE items.timestamp > ?
    ORDER BY items.importance_score DESC
    LIMIT 12
  `).all(startOfDay.getTime()) as ItemRow[];

  // If no items today, get most recent
  const topItems = items.length > 0 ? items : db.prepare(`
    SELECT items.*, agents.name as agent_name, agents.emoji
    FROM items JOIN agents ON items.agent_id = agents.id
    ORDER BY items.importance_score DESC
    LIMIT 12
  `).all() as ItemRow[];

  // Group by agent
  const grouped: Record<string, ItemRow[]> = {};
  for (const item of topItems) {
    if (!grouped[item.agent_id]) grouped[item.agent_id] = [];
    grouped[item.agent_id].push(item);
  }

  // Build brief content
  const sections = Object.entries(grouped).map(([, agentItems]) => {
    const first = agentItems[0];
    const stories = agentItems.slice(0, 3).map(i =>
      `**${i.title}** — ${i.summary} *(${i.source})*`
    ).join('\n\n');
    return `## ${first.emoji} ${first.agent_name}\n\n${stories}`;
  }).join('\n\n---\n\n');

  const content = JSON.stringify({
    date: today,
    sections: Object.entries(grouped).map(([agentId, agentItems]) => ({
      agentId,
      emoji: agentItems[0].emoji,
      name: agentItems[0].agent_name,
      stories: agentItems.slice(0, 3).map(i => ({
        title: i.title,
        summary: i.summary,
        source: i.source,
        url: i.url,
        importance_score: i.importance_score,
        trend_velocity: i.trend_velocity,
      })),
    })),
    rawMarkdown: sections,
  });

  const digest = {
    id: `digest-${today}`,
    date: today,
    content,
    generated_at: Date.now(),
    delivered: 0,
  };

  db.prepare('INSERT OR REPLACE INTO digests (id, date, content, generated_at, delivered) VALUES (?, ?, ?, ?, ?)').run(
    digest.id, digest.date, digest.content, digest.generated_at, digest.delivered
  );

  return NextResponse.json(digest);
}
