import Database from 'better-sqlite3';
import path from 'path';
import { v4 as uuid } from 'uuid';

const DB_PATH = path.join(process.cwd(), 'agent-fleet.db');

let _db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH);
    _db.pragma('journal_mode = WAL');
    initDb(_db);
  }
  return _db;
}

function initDb(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS agents (
      id TEXT PRIMARY KEY,
      name TEXT,
      domain TEXT,
      emoji TEXT,
      cron_schedule TEXT,
      status TEXT DEFAULT 'idle',
      last_run INTEGER,
      items_today INTEGER DEFAULT 0,
      error_message TEXT
    );

    CREATE TABLE IF NOT EXISTS items (
      id TEXT PRIMARY KEY,
      agent_id TEXT,
      title TEXT,
      url TEXT,
      source TEXT,
      summary TEXT,
      importance_score REAL DEFAULT 5.0,
      trend_velocity TEXT DEFAULT 'stable',
      alert_tier TEXT DEFAULT 'info',
      user_feedback TEXT,
      read INTEGER DEFAULT 0,
      timestamp INTEGER,
      entities TEXT
    );

    CREATE TABLE IF NOT EXISTS digests (
      id TEXT PRIMARY KEY,
      date TEXT,
      content TEXT,
      generated_at INTEGER,
      delivered INTEGER DEFAULT 0
    );
  `);

  // Seed agents if empty
  const agentCount = db.prepare('SELECT COUNT(*) as c FROM agents').get() as { c: number };
  if (agentCount.c === 0) {
    seedAgents(db);
    seedItems(db);
  }
}

function seedAgents(db: Database.Database) {
  const agents = [
    { id: 'ai-tech', name: 'AI & Technology', domain: 'ai_tech', emoji: '🤖', cron_schedule: '0 */2 * * *' },
    { id: 'markets', name: 'Markets & Economy', domain: 'markets', emoji: '📈', cron_schedule: '0 */3 * * *' },
    { id: 'arsenal', name: 'Arsenal FC', domain: 'arsenal', emoji: '⚽', cron_schedule: '0 */4 * * *' },
    { id: 'travel', name: 'Travel & Rewards', domain: 'travel', emoji: '✈️', cron_schedule: '0 */6 * * *' },
  ];

  const stmt = db.prepare(
    'INSERT INTO agents (id, name, domain, emoji, cron_schedule, status, last_run, items_today) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  );

  const now = Date.now();
  for (const a of agents) {
    stmt.run(a.id, a.name, a.domain, a.emoji, a.cron_schedule, 'idle', now - Math.floor(Math.random() * 3600000), Math.floor(Math.random() * 8) + 2);
  }
}

function seedItems(db: Database.Database) {
  const now = Date.now();
  const items = [
    // AI & Tech (6 items)
    { agent_id: 'ai-tech', title: 'Claude 4 Sets New Benchmark Records Across All Categories', url: 'https://techcrunch.com/claude-4', source: 'TechCrunch', summary: 'Anthropic\'s Claude 4 model achieves state-of-the-art performance on reasoning, coding, and creative writing benchmarks. The model shows particular strength in agentic tasks and long-context understanding.', importance_score: 9.2, trend_velocity: 'rising', alert_tier: 'critical' },
    { agent_id: 'ai-tech', title: 'OpenAI Announces GPT-5 Release Timeline for Q3 2026', url: 'https://theverge.com/openai-gpt5', source: 'The Verge', summary: 'OpenAI confirms GPT-5 will launch in Q3 2026 with significant improvements in reasoning and multimodal capabilities. The company also announced a new enterprise pricing tier.', importance_score: 8.5, trend_velocity: 'rising', alert_tier: 'critical' },
    { agent_id: 'ai-tech', title: 'Google DeepMind Achieves Breakthrough in Protein-Drug Interaction Prediction', url: 'https://nature.com/deepmind-drug', source: 'Nature', summary: 'New AlphaFold variant can predict drug-protein interactions with 94% accuracy, potentially cutting drug discovery timelines by years. Pharma stocks surge on the news.', importance_score: 8.8, trend_velocity: 'rising', alert_tier: 'important' },
    { agent_id: 'ai-tech', title: 'EU AI Act Enforcement Begins: First Fines Issued to Social Media Companies', url: 'https://reuters.com/eu-ai-act', source: 'Reuters', summary: 'European regulators issue first penalties under the AI Act, targeting algorithmic transparency violations. Three major platforms face fines totaling €2.1 billion.', importance_score: 7.2, trend_velocity: 'mainstream', alert_tier: 'important' },
    { agent_id: 'ai-tech', title: 'Apple Integrates On-Device AI Across All Apps in iOS 20 Preview', url: 'https://macrumors.com/ios20-ai', source: 'MacRumors', summary: 'WWDC preview leaks show iOS 20 will feature deep AI integration in Messages, Photos, and Safari. All processing runs locally on the A19 chip.', importance_score: 6.5, trend_velocity: 'stable', alert_tier: 'info' },
    { agent_id: 'ai-tech', title: 'Hugging Face Surpasses 2M Models on Its Platform', url: 'https://venturebeat.com/hf-models', source: 'VentureBeat', summary: 'The open-source AI hub reaches a milestone with over 2 million hosted models. Enterprise adoption has doubled year-over-year.', importance_score: 4.3, trend_velocity: 'stable', alert_tier: 'info' },

    // Markets (5 items)
    { agent_id: 'markets', title: 'Fed Signals Rate Cut Coming in June as Inflation Cools to 2.1%', url: 'https://wsj.com/fed-rate-cut', source: 'WSJ', summary: 'Federal Reserve minutes indicate strong consensus for a 25bp cut in June. Core PCE dropped to 2.1%, the lowest since early 2021.', importance_score: 9.5, trend_velocity: 'rising', alert_tier: 'critical' },
    { agent_id: 'markets', title: 'S&P 500 Hits All-Time High on AI Earnings Surge', url: 'https://bloomberg.com/sp500-ath', source: 'Bloomberg', summary: 'The index crosses 6,200 for the first time, driven by blowout earnings from AI infrastructure companies. NVIDIA and Microsoft lead gains.', importance_score: 8.0, trend_velocity: 'rising', alert_tier: 'important' },
    { agent_id: 'markets', title: 'Bitcoin Breaks $120K as Institutional Adoption Accelerates', url: 'https://coindesk.com/btc-120k', source: 'CoinDesk', summary: 'Bitcoin reaches a new all-time high above $120,000, fueled by sovereign wealth fund allocations and spot ETF inflows exceeding $2B this week.', importance_score: 7.8, trend_velocity: 'rising', alert_tier: 'important' },
    { agent_id: 'markets', title: 'Housing Starts Rise 4.2% as Mortgage Rates Dip Below 6%', url: 'https://cnbc.com/housing-starts', source: 'CNBC', summary: 'New residential construction picks up as the 30-year fixed rate drops to 5.85%. Builders report strongest demand in 18 months.', importance_score: 5.5, trend_velocity: 'stable', alert_tier: 'info' },
    { agent_id: 'markets', title: 'Oil Prices Stabilize at $72 After OPEC+ Production Agreement', url: 'https://ft.com/opec-deal', source: 'Financial Times', summary: 'OPEC+ reaches consensus on gradual production increases through 2027. Brent crude stabilizes near $72/barrel after weeks of volatility.', importance_score: 4.8, trend_velocity: 'stable', alert_tier: 'info' },

    // Arsenal (5 items)
    { agent_id: 'arsenal', title: 'Arsenal Beat Man City 3-1 to Go Top of the Premier League', url: 'https://bbc.com/arsenal-mancity', source: 'BBC Sport', summary: 'Goals from Saka, Rice, and Havertz seal a dominant victory at the Etihad. Arsenal move two points clear with five games remaining.', importance_score: 9.8, trend_velocity: 'rising', alert_tier: 'critical' },
    { agent_id: 'arsenal', title: 'Arteta Signs New 5-Year Contract Extension Through 2031', url: 'https://arsenal.com/arteta-contract', source: 'Arsenal.com', summary: 'Mikel Arteta commits his future to the club with a new long-term deal. The manager says "we are building something special" as the title race intensifies.', importance_score: 8.2, trend_velocity: 'rising', alert_tier: 'important' },
    { agent_id: 'arsenal', title: 'Saka Named PFA Player of the Year 2025-26', url: 'https://skysports.com/saka-pfa', source: 'Sky Sports', summary: 'Bukayo Saka wins the prestigious award after a season of 18 goals and 14 assists. The 24-year-old is the youngest Arsenal player to receive the honor.', importance_score: 7.5, trend_velocity: 'mainstream', alert_tier: 'important' },
    { agent_id: 'arsenal', title: 'UCL Draw: Arsenal to Face Barcelona in Semi-Finals', url: 'https://uefa.com/ucl-draw', source: 'UEFA.com', summary: 'Arsenal draw Barcelona in the Champions League semis. First leg at the Emirates on April 29, return leg at Camp Nou on May 6.', importance_score: 8.9, trend_velocity: 'rising', alert_tier: 'critical' },
    { agent_id: 'arsenal', title: 'Transfer Rumor: Arsenal Monitoring Victor Osimhen Situation', url: 'https://theathletic.com/osimhen', source: 'The Athletic', summary: 'Arsenal are tracking Napoli striker Victor Osimhen as a potential summer signing. The Nigerian international has a €100M release clause.', importance_score: 5.2, trend_velocity: 'stable', alert_tier: 'info' },

    // Travel (4 items)
    { agent_id: 'travel', title: 'Amex Platinum Annual Fee Increasing to $795 with New Benefits', url: 'https://thepointsguy.com/amex-platinum', source: 'The Points Guy', summary: 'American Express raises the Platinum card fee but adds $200 airline credit and enhanced lounge access. Current cardholders grandfathered at $695 until renewal.', importance_score: 7.8, trend_velocity: 'rising', alert_tier: 'important' },
    { agent_id: 'travel', title: 'United Airlines Launches Direct Route: SFO to Cape Town', url: 'https://liveandletsfly.com/united-cape-town', source: 'Live and Let\'s Fly', summary: 'United announces a new nonstop route from San Francisco to Cape Town starting October 2026. Award seats available at 80K miles round-trip in economy.', importance_score: 6.2, trend_velocity: 'stable', alert_tier: 'info' },
    { agent_id: 'travel', title: 'Hyatt Globalist Status Match Extended Through 2027', url: 'https://onemileatatime.com/hyatt-status-match', source: 'One Mile at a Time', summary: 'World of Hyatt extends its status match program for Marriott Titanium and Hilton Diamond members. Globalist benefits include suite upgrades and free breakfast.', importance_score: 6.8, trend_velocity: 'stable', alert_tier: 'info' },
    { agent_id: 'travel', title: 'Japan Rail Pass Prices Drop 15% as Yen Weakens Further', url: 'https://nikkei.com/jr-pass', source: 'Nikkei Asia', summary: 'The 14-day Japan Rail Pass now costs under $300 for foreign tourists as the yen hits 170 to the dollar. Tourism officials expect record visitor numbers this summer.', importance_score: 5.5, trend_velocity: 'rising', alert_tier: 'info' },
  ];

  const stmt = db.prepare(
    'INSERT INTO items (id, agent_id, title, url, source, summary, importance_score, trend_velocity, alert_tier, timestamp, read) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
  );

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const ts = now - Math.floor(Math.random() * 86400000); // within last 24h
    stmt.run(uuid(), item.agent_id, item.title, item.url, item.source, item.summary, item.importance_score, item.trend_velocity, item.alert_tier, ts, 0);
  }
}
