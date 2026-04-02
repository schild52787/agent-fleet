import { NextRequest, NextResponse } from 'next/server';

interface ClaudeResponse {
  content?: Array<{ text?: string }>;
}

export async function POST(request: NextRequest) {
  const { question, context } = await request.json();
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ answer: 'ANTHROPIC_API_KEY not configured. Set it in your environment to enable follow-up Q&A.' });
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
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: `Context: ${context}\n\nQuestion: ${question}\n\nProvide a concise, informative answer in 2-3 sentences.`,
        }],
      }),
    });

    const data = (await res.json()) as ClaudeResponse;
    const answer = data.content?.[0]?.text || 'No response generated.';
    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json({ answer: 'Failed to generate answer.' }, { status: 500 });
  }
}
