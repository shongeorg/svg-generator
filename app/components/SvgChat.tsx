'use client';

import { useState } from 'react';
import { Loader2, MessageSquare, Send } from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface SvgChatProps {
  svg: string;
  onSvgChange: (svg: string) => void;
  placeholder?: string;
}

export default function SvgChat({
  svg,
  onSvgChange,
  placeholder = 'Наприклад: зроби лінії товстішими, додай зірочку зверху...',
}: SvgChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || isSending) return;

    const history = messages;
    setMessages([...history, { role: 'user', content: text }]);
    setInput('');
    setIsSending(true);
    setError('');

    try {
      const response = await fetch('/api/chat-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, svg, history }),
      });
      const data = await response.json();

      if (!response.ok || !data.svg) {
        throw new Error(data.error || 'Не вдалося оновити SVG');
      }

      onSvgChange(data.svg);
      setMessages((prev) => [...prev, { role: 'assistant', content: 'SVG оновлено ✓' }]);
    } catch (err) {
      console.error('Chat error:', err);
      setError(err instanceof Error ? err.message : 'Помилка чату');
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Не вдалося оновити SVG' }]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-slate-900 dark:text-white">
        <MessageSquare className="w-5 h-5 text-purple-500" /> Чат з нейронкою
      </h3>

      {messages.length > 0 && (
        <div className="space-y-2 mb-4 max-h-56 overflow-y-auto pr-1">
          {messages.map((m, i) => (
            <div
              key={i}
              className={
                m.role === 'user'
                  ? 'bg-purple-50 dark:bg-purple-900/20 text-slate-800 dark:text-slate-100 rounded-xl px-3 py-2 text-sm ml-8'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-xl px-3 py-2 text-sm mr-8'
              }
            >
              {m.content}
            </div>
          ))}
        </div>
      )}

      <form onSubmit={sendMessage} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-purple-500 outline-none text-sm"
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="flex items-center justify-center gap-2 bg-purple-600 text-white px-4 py-3 rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
        >
          {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
        </button>
      </form>
      {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
        Напиши, що змінити в іконці — нейронка оновить SVG.
      </p>
    </div>
  );
}
