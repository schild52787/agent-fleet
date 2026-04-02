import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const domain = searchParams.get('domain');
  const tier = searchParams.get('tier');
  const unread = searchParams.get('unread');

  const db = getDb();
  let query = 'SELECT items.*, agents.emoji, agents.name as agent_name FROM items JOIN agents ON items.agent_id = agents.id WHERE 1=1';
  const params: unknown[] = [];

  if (domain) {
    query += ' AND agents.domain = ?';
    params.push(domain);
  }
  if (tier) {
    query += ' AND items.alert_tier = ?';
    params.push(tier);
  }
  if (unread === 'true') {
    query += ' AND items.read = 0';
  }

  query += ' ORDER BY items.importance_score DESC, items.timestamp DESC';

  const items = db.prepare(query).all(...params);
  return NextResponse.json(items);
}
