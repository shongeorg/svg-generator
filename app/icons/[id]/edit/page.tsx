'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams, useRouter } from 'next/navigation';
import { Link } from 'next-view-transitions';
import {
  ChevronRight,
  Edit3,
  Folder,
  Home,
  Save,
  Sparkles,
  Loader2,
  X,
} from 'lucide-react';
import SvgChat from '@/app/components/SvgChat';

interface Icon {
  id: number;
  preset_id: number;
  name: string;
  svg_code: string;
  width: number;
  height: number;
  color: string;
  stroke_width: number;
}

interface Preset {
  id: number;
  name: string;
}

export default function EditIconPage() {
  const params = useParams();
  const router = useRouter();
  const iconId = parseInt(params.id as string);

  const [icon, setIcon] = useState<Icon | null>(null);
  const [preset, setPreset] = useState<Preset | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editedSvg, setEditedSvg] = useState('');
  const [editedName, setEditedName] = useState('');
  const [width, setWidth] = useState(128);
  const [height, setHeight] = useState(128);
  const [color, setColor] = useState('#ef4444');
  const [strokeWidth, setStrokeWidth] = useState(2);
  const [regenPrompt, setRegenPrompt] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState('');

  useEffect(() => {
    if (isNaN(iconId)) {
      notFound();
      return;
    }
    loadIcon();
  }, [iconId]);

  const loadIcon = async () => {
    try {
      const response = await fetch(`/api/icons/${iconId}`);
      if (!response.ok) {
        notFound();
        return;
      }
      const data = await response.json();
      setIcon(data.icon);
      setPreset(data.preset);
      setEditedSvg(data.icon.svg_code);
      setEditedName(data.icon.name);
      setRegenPrompt(data.icon.name);
      setWidth(data.icon.width);
      setHeight(data.icon.height);
      setColor(data.icon.color);
      setStrokeWidth(data.icon.stroke_width);
    } catch (error) {
      console.error('Error loading icon:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const updateIcon = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/icons', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: iconId,
          updates: {
            name: editedName.trim(),
            svg_code: editedSvg,
            width,
            height,
            color,
            stroke_width: strokeWidth,
          },
        }),
      });

      if (response.ok) {
        router.push(`/icons/${iconId}`);
      }
    } catch (error) {
      console.error('Error updating icon:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const changeSvgCode = (value: string) => {
    setEditedSvg(value);
    const match = value.match(/<svg\b[^>]*\bstroke-width="([\d.]+)"/);
    if (match) {
      const parsed = parseFloat(match[1]);
      if (!Number.isNaN(parsed)) setStrokeWidth(parsed);
    }
  };

  const regenerateIcon = async () => {
    if (!regenPrompt.trim()) return;

    setIsRegenerating(true);
    setRegenError('');
    try {
      const response = await fetch('/api/generate-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: regenPrompt.trim() }),
      });
      const data = await response.json();

      if (!response.ok || !data.svg) {
        throw new Error(data.error || 'Не вдалося згенерувати SVG');
      }

      setEditedSvg(data.svg);
    } catch (error) {
      console.error('Error regenerating icon:', error);
      setRegenError(error instanceof Error ? error.message : 'Не вдалося згенерувати SVG');
    } finally {
      setIsRegenerating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!icon || !preset) {
    notFound();
    return null;
  }

  const renderSvg = (svgCode: string) => {
    let finalSvg = svgCode;
    finalSvg = finalSvg.replace(/<svg/, `<svg width="${width}" height="${height}"`);
    finalSvg = finalSvg.replace(/currentColor/g, color);
    if (/<svg\b[^>]*\bstroke-width="/.test(finalSvg)) {
      finalSvg = finalSvg.replace(/(<svg\b[^>]*\bstroke-width=")[^"]*(")/, `$1${strokeWidth}$2`);
    } else if (finalSvg.includes('stroke-width')) {
      finalSvg = finalSvg.replace(/stroke-width="[^"]*"/g, `stroke-width="${strokeWidth}"`);
    }
    return <div dangerouslySetInnerHTML={{ __html: finalSvg }} />;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-8">
      <div className="max-w-6xl mx-auto">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500 dark:text-slate-400 mb-4">
          <Link href="/" className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
            <Home className="w-4 h-4" />
            Головна
          </Link>
          <ChevronRight className="w-4 h-4" />
          <Link
            href={`/presets/${preset.id}`}
            className="flex items-center gap-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            <Folder className="w-4 h-4" />
            {preset.name}
          </Link>
          <ChevronRight className="w-4 h-4" />
          <Link
            href={`/icons/${iconId}`}
            className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
          >
            {icon.name}
          </Link>
          <ChevronRight className="w-4 h-4" />
          <span className="text-slate-900 dark:text-white font-medium">Редагування</span>
        </nav>

        <header className="mb-8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/icons/${iconId}`}
              className="flex items-center gap-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 px-4 py-2 rounded-xl hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
            >
              <X className="w-4 h-4" /> Скасувати
            </Link>
            <h1 className="flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white ml-2">
              <Edit3 className="w-5 h-5 text-green-600" /> Редагування іконки
            </h1>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Editor */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Назва</h3>
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                className="w-full px-4 py-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-green-500 outline-none mb-4"
              />

              <div className="mb-4 pt-4 border-t border-slate-200 dark:border-slate-700">
                <h3 className="text-lg font-semibold mb-2 text-slate-900 dark:text-white">Перегенерувати іконку</h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={regenPrompt}
                    onChange={(e) => setRegenPrompt(e.target.value)}
                    placeholder="Опис іконки для генерації..."
                    className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl focus:ring-2 focus:ring-purple-500 outline-none"
                  />
                  <button
                    onClick={regenerateIcon}
                    disabled={isRegenerating || !regenPrompt.trim()}
                    className="flex items-center justify-center gap-2 bg-purple-600 text-white px-4 py-3 rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-semibold whitespace-nowrap"
                  >
                    {isRegenerating ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Генерація...</>
                    ) : (
                      <><Sparkles className="w-4 h-4" /> Згенерувати</>
                    )}
                  </button>
                </div>
                {regenError && <p className="text-sm text-red-500 mt-2">{regenError}</p>}
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                  Новий SVG з&apos;явиться у превью та редакторі. Натисніть &quot;Зберегти зміни&quot;, щоб застосувати.
                </p>
              </div>

              <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">SVG Код</h3>
              <textarea
                value={editedSvg}
                onChange={(e) => changeSvgCode(e.target.value)}
                className="w-full h-64 p-4 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-xl resize-none focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm"
              />
            </div>

            <SvgChat svg={editedSvg} onSvgChange={setEditedSvg} />
          </div>

          {/* Preview & Settings */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Попередній перегляд</h3>

              <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-xl min-h-[300px] border border-dashed border-slate-300 dark:border-slate-700 relative overflow-hidden mb-6">
                <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]" style={{
                  backgroundImage: 'radial-gradient(#000 1px, transparent 1px)',
                  backgroundSize: '20px 20px'
                }}></div>
                <div className="transition-all duration-200">
                  {renderSvg(editedSvg)}
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase">Ширина</label>
                    <input
                      type="range" min="16" max="512" value={width}
                      onChange={(e) => setWidth(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 mt-2"
                    />
                    <span className="text-sm font-mono text-blue-600 dark:text-blue-400">{width}px</span>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase">Висота</label>
                    <input
                      type="range" min="16" max="512" value={height}
                      onChange={(e) => setHeight(parseInt(e.target.value))}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 mt-2"
                    />
                    <span className="text-sm font-mono text-blue-600 dark:text-blue-400">{height}px</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase block mb-2">Колір</label>
                    <div className="flex gap-2">
                      <div className="relative w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                        <input
                          type="color" value={color}
                          onChange={(e) => setColor(e.target.value)}
                          className="absolute inset-[-10px] w-[200%] h-[200%] cursor-pointer"
                        />
                      </div>
                      <input
                        type="text" value={color}
                        onChange={(e) => setColor(e.target.value)}
                        className="flex-1 text-sm p-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg font-mono uppercase text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase">Товщина</label>
                    <input
                      type="range" min="0.5" max="4" step="0.5" value={strokeWidth}
                      onChange={(e) => setStrokeWidth(parseFloat(e.target.value))}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 mt-2"
                    />
                    <span className="text-sm font-mono text-blue-600 dark:text-blue-400">{strokeWidth}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={updateIcon}
                disabled={!editedName.trim() || isSaving}
                className="w-full mt-6 flex items-center justify-center gap-2 bg-green-600 text-white py-3 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 font-semibold"
              >
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
                Зберегти зміни
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
