'use client';

import { useEffect, useState } from 'react';
import { notFound, useParams } from 'next/navigation';
import { Link } from 'next-view-transitions';
import {
  ChevronRight,
  Download,
  Edit3,
  Folder,
  Home,
  Trash2,
} from 'lucide-react';
import ShareButton from '@/app/components/ShareButton';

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

export default function IconPage() {
  const params = useParams();
  const iconId = parseInt(params.id as string);

  const [icon, setIcon] = useState<Icon | null>(null);
  const [preset, setPreset] = useState<Preset | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
    } catch (error) {
      console.error('Error loading icon:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const deleteIcon = async () => {
    if (!confirm('Ви впевнені що хочете видалити цю іконку?')) return;

    try {
      await fetch(`/api/icons?id=${iconId}`, { method: 'DELETE' });
      window.location.href = preset ? `/presets/${preset.id}` : '/';
    } catch (error) {
      console.error('Error deleting icon:', error);
    }
  };

  const downloadSVG = () => {
    if (!icon) return;

    let finalSvg = icon.svg_code;
    finalSvg = finalSvg.replace(/<svg/, `<svg width="${icon.width}" height="${icon.height}"`);
    finalSvg = finalSvg.replace(/currentColor/g, icon.color);
    if (/<svg\b[^>]*\bstroke-width="/.test(finalSvg)) {
      finalSvg = finalSvg.replace(/(<svg\b[^>]*\bstroke-width=")[^"]*(")/, `$1${icon.stroke_width}$2`);
    } else if (finalSvg.includes('stroke-width')) {
      finalSvg = finalSvg.replace(/stroke-width="[^"]*"/g, `stroke-width="${icon.stroke_width}"`);
    }

    const svgBlob = new Blob([finalSvg], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const downloadLink = document.createElement('a');
    downloadLink.href = svgUrl;
    downloadLink.download = `${icon.name}_${icon.width}x${icon.height}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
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
    finalSvg = finalSvg.replace(/<svg/, `<svg width="${icon.width}" height="${icon.height}"`);
    finalSvg = finalSvg.replace(/currentColor/g, icon.color);
    if (/<svg\b[^>]*\bstroke-width="/.test(finalSvg)) {
      finalSvg = finalSvg.replace(/(<svg\b[^>]*\bstroke-width=")[^"]*(")/, `$1${icon.stroke_width}$2`);
    } else if (finalSvg.includes('stroke-width')) {
      finalSvg = finalSvg.replace(/stroke-width="[^"]*"/g, `stroke-width="${icon.stroke_width}"`);
    }
    return <div dangerouslySetInnerHTML={{ __html: finalSvg }} />;
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Breadcrumb Navigation */}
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
          <span className="text-slate-900 dark:text-white font-medium">{icon.name}</span>
        </nav>

        <header className="mb-8 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/icons/${iconId}/edit`}
              className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-colors"
            >
              <Edit3 className="w-4 h-4" />
              Редагувати
            </Link>
            <ShareButton title={icon.name} text={`Check out this ${icon.name} icon`} />
            <button
              onClick={deleteIcon}
              className="flex items-center gap-2 bg-red-600 text-white px-4 py-4 rounded-xl hover:bg-red-700 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Preview */}
          <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{icon.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              в папці <Link href={`/presets/${preset.id}`} className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 inline-flex"><Folder className="w-4 h-4"/> {preset.name}</Link>
            </p>

            <div className="flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-xl min-h-[300px] border border-dashed border-slate-300 dark:border-slate-700 relative overflow-hidden mb-6">
              <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.05]" style={{
                backgroundImage: 'radial-gradient(#000 1px, transparent 1px)',
                backgroundSize: '20px 20px'
              }}></div>
              <div className="transition-all duration-200">
                {renderSvg(icon.svg_code)}
              </div>
            </div>

            <button
              onClick={downloadSVG}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-4 rounded-xl hover:bg-blue-700 transition-colors font-semibold"
            >
              <Download className="w-5 h-5" /> Скачати SVG ({icon.width}x{icon.height})
            </button>
          </div>

          {/* Settings */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800">
              <h3 className="text-lg font-semibold mb-4 text-slate-900 dark:text-white">Налаштування</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Ширина</span>
                  <span className="font-mono text-slate-900 dark:text-white">{icon.width}px</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Висота</span>
                  <span className="font-mono text-slate-900 dark:text-white">{icon.height}px</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-500 dark:text-slate-400">Колір</span>
                  <span className="flex items-center gap-2 font-mono text-slate-900 dark:text-white">
                    <span className="inline-block w-4 h-4 rounded border border-slate-300 dark:border-slate-600" style={{ backgroundColor: icon.color }} />
                    {icon.color}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Товщина</span>
                  <span className="font-mono text-slate-900 dark:text-white">{icon.stroke_width}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
