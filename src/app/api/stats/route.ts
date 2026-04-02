import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const ts = todayStart.getTime();

  const totalToday = db.prepare('SELECT COUNT(*) as c FROM items WHERE timestamp > ?').get(ts) as { c: number };
  const unread = db.prepare('SELECT COUNT(*) as c FROM items WHERE read = 0').get() as { c: number };
  const alerts = db.prepare("SELECT COUNT(*) as c FROM items WHERE read = 0 AND alert_tier IN ('critical', 'important')").get() as { c: number };

  return NextResponse.json({
    total_today: totalToday.c,
    unread: unread.c,
    alerts: alerts.c,
  });
}
