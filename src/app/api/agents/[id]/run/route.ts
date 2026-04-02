import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { v4 as uuid } from 'uuid';

const BRAVE_API_KEY = 'BSAcFce4nB7H2tEcpUDoETzhRqAazMW';

const DOMAIN_QUERIES: Record<string, string> = {
  ai_tech: 'artificial intelligence technology news today',
  markets: 'stock market economy financial news today',
  arsenal: 'Arsenal FC football news today',
  travel: 'travel rewards credit card points airline news today',
};

interface BraveResult {
  title: string;
  url: string;
  description: string;
  meta_url?: { hostname?: string };
}

interface BraveResponse {
  web?: { results?: BraveResult[] };
}

interface ClaudeResponse {
  content?: Array<{ text?: string }>;
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();

  const agent = db.prepare('SELECT * FROM agents WHERE id = ?').get(id) as { id: string; domain: string } | undefined;
  if (!agent) {
    return NextResponse.json({ error: 'Agent not found' }, { status: 404 });
  }

  // Set status to running
  db.prepare('UPDATE agents SET status = ? WHERE id = ?').run('running', id);

  // Run in background (don't await)
  runAgent(agent.id, agent.domain).catch((err) => {
    db.prepare('UPDATE agents SET status = ?, error_message = ? WHERE id = ?').run('error', String(err), id);
  });

  return NextResponse.json({ status: 'running', agent_id: id });
}

async function runAgent(agentId: string, domain: string) {
  const db = getDb();
  const query = DOMAIN_QUERIES[domain] || domain;

  try {
    // Search with Brave
    const searchUrl = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&freshness=day&count=5`;
    const searchRes = await fetch(searchUrl, {
      headers: { 'X-Subscription-Token': BRAVE_API_KEY, Accept: 'application/json' },
    });
    const searchData = (await searchRes.json()) as BraveResponse;
    const results = searchData.web?.results || [];

    let itemsAdded = 0;

    for (const result of results.slice(0, 5)) {
      // Use Claude to analyze
      const analysis = await analyzeWithClaude(result.title, result.description, domain);

      db.prepare(
        'INSERT INTO items (id, agent_id, title, url, source, summary, importance_score, trend_velocity, alert_tier, timestamp, read) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(
        uuid(),
        agentId,
        result.title,
        result.url,
        result.meta_url?.hostname || new URL(result.url).hostname,
        analysis.summary,
        analysis.importance_score,
        analysis.trend_velocity,
        analysis.alert_tier,
        Date.now(),
        0
      );
      itemsAdded++;
    }

    // Update agent status
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayCount = db.prepare(
      'SELECT COUNT(*) as c FROM items WHERE agent_id = ? AND timestamp > ?'
    ).get(agentId, todayStart.getTime()) as { c: number };

    db.prepare('UPDATE agents SET status = ?, last_run = ?, items_today = ?, error_message = NULL WHERE id = ?').run(
      'idle', Date.now(), todayCount.c, agentId
    );
  } catch (err) {
    db.prepare('UPDATE agents SET status = ?, error_message = ? WHERE id = ?').run('error', String(err), agentId);
  }
}

async function analyzeWithClaude(title: string, description: string, domain: string) {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    // Fallback if no API key
    return {
      summary: description.slice(0, 200),
      importance_score: 5 + Math.random() * 4,
      trend_velocity: 'stable' as const,
      alert_tier: 'info' as const,
    };
  }

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: 300,
        messages: [{
          role: 'user',
          content: `Analyze this news item for the "${domain}" domain. Return JSON only.

Title: ${title}
Description: ${description}

Return: {"summary": "2-sentence summary", "importance_score": 1-10, "trend_velocity": "rising"|"stable"|"declining", "alert_tier": "critical"|"important"|"info"}`,
        }],
      }),
    });

    const data = (await res.json()) as ClaudeResponse;
    const text = data.content?.[0]?.text || '';
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
  } catch {
    // Fall through to default
  }

  return {
    summary: description.slice(0, 200),
    importance_score: 5 + Math.random() * 4,
    trend_velocity: 'stable',
    alert_tier: 'info',
  };
}
