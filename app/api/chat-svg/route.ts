import { NextRequest, NextResponse } from 'next/server';

const FREEAI_URL = 'https://www.freeai.com/api/v1/chat/completions';
const FREEAI_MODEL = 'cheaperinference/beam-contributor';

const SYSTEM_PROMPT = `You are an expert SVG icon designer and editor.
You modify an existing SVG icon according to the user's request, or create a new one if there is no SVG yet.
Return ONLY the complete updated SVG code, no markdown, no explanations.

RULES:
- Root <svg> must have viewBox="0 0 24 24", fill="none", stroke="currentColor", stroke-width="2", stroke-linecap="round", stroke-linejoin="round".
- Keep all coordinates inside 0-24 and center the drawing.
- Apply the user's requested change while keeping the rest of the icon intact unless they ask for a full redesign.
- Use simple recognizable shapes: circles, rects, lines and paths.
- For acronym badges (JS, CSS, API), use a stroked rounded square and centered bold <text fill="currentColor" stroke="none">.
- No background, no explanations, only the SVG.`;

function extractSvg(text: string): string {
  const cleaned = text.replace(/```(?:svg|xml)?\s*/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('<svg');
  const end = cleaned.lastIndexOf('</svg>');
  if (start === -1 || end === -1) return '';
  return cleaned.slice(start, end + 6);
}

export async function POST(request: NextRequest) {
  try {
    const { message, svg, history } = await request.json();

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }

    const currentSvg =
      typeof svg === 'string' && svg.includes('<svg')
        ? `Current SVG:\n${svg}`
        : 'No SVG yet. Create a new icon from the request.';

    // This model rejects requests that contain assistant messages in history,
    // so flatten the conversation into a single user message.
    const historyText = Array.isArray(history)
      ? history
          .filter((m: { role?: string; content?: string }) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
          .slice(-10)
          .map((m: { role: string; content: string }) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.trim()}`)
          .join('\n')
      : '';

    const userContent = [
      historyText ? `Conversation so far:\n${historyText}` : '',
      `Request: ${message.trim()}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    const apiResponse = await fetch(FREEAI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.FREEAI_API_KEY}`,
      },
      body: JSON.stringify({
        model: FREEAI_MODEL,
        messages: [
          { role: 'system', content: `${SYSTEM_PROMPT}\n\n${currentSvg}` },
          { role: 'user', content: userContent },
        ],
        temperature: 0.2,
        max_tokens: 4000,
        reasoning: { enabled: false },
      }),
    });

    if (!apiResponse.ok) {
      const errorText = await apiResponse.text();
      console.error('FreeAI chat error:', apiResponse.status, errorText);
      return NextResponse.json({ error: 'Не вдалося отримати відповідь від нейронки' }, { status: 500 });
    }

    const data = await apiResponse.json();
    const content = data.choices?.[0]?.message?.content || '';
    const newSvg = extractSvg(content);

    if (!newSvg) {
      return NextResponse.json({ error: 'Нейронка не повернула SVG' }, { status: 500 });
    }

    return NextResponse.json({ svg: newSvg });
  } catch (error) {
    console.error('Error in SVG chat:', error);
    return NextResponse.json({ error: 'Помилка чату з нейронкою' }, { status: 500 });
  }
}
