import React, { useEffect, useRef, useState } from 'react';
import {
  Image as ImageIcon,
  Film,
  Code2,
  FileCode,
  Download,
  Copy,
  Check,
  Play,
  Square,
  Sparkles,
  FileJson,
  FileText,
  Terminal,
} from 'lucide-react';
import { NewsArticle } from '../types';
import { LEO_STICKER_SRC } from './LeoSticker';

interface MediaStudioProps {
  articles: NewsArticle[];
  selectedArticleForStudio?: NewsArticle | null;
}

type ToolTab = 'canvas_png' | 'clip_webm' | 'html_sandbox' | 'clean_code';
type CanvasFormat = '1:1' | '16:9' | '4:3';
type CodeFormat = 'json' | 'txt' | 'js' | 'py';

const DEFAULT_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="es-MX">
<head>
  <meta charset="UTF-8" />
  <style>
    body {
      margin: 0;
      padding: 32px;
      font-family: Georgia, serif;
      background: #111111;
      color: #f4f4f5;
    }
    .card {
      max-width: 560px;
      margin: 0 auto;
      border: 1px solid #d4af37;
      border-radius: 14px;
      padding: 24px;
      background: #18181b;
    }
    h1 { color: #d4af37; margin-top: 0; font-size: 24px; }
    p { line-height: 1.6; color: #d4d4d8; font-family: sans-serif; }
  </style>
</head>
<body>
  <div class="card">
    <h1>The Daily LEO · Nota Local</h1>
    <p>Edita o pega cualquier HTML aquí para previsualizarlo de forma aislada y descargarlo en formato .html.</p>
  </div>
</body>
</html>`;

const CODE_TEMPLATES: Record<CodeFormat, string> = {
  json: JSON.stringify(
    {
      fuente: 'Leo new AI bot',
      edicion: 'The Daily LEO',
      idioma: 'es-MX',
      nota: 'Plantilla JSON local para editar y descargar',
    },
    null,
    2
  ),
  txt: `The Daily LEO — Nota de Redacción Local\n========================================\nIdioma: es-MX\nResumen: Texto limpio preparado localmente sin envío a servidores externos.`,
  js: `// Script local de ejemplo (Leo new AI bot)\nexport function formatearTitular(titulo) {\n  return String(titulo || '').trim();\n}\n\nconsole.log(formatearTitular('The Daily LEO · Síntesis'));\n`,
  py: `# Script Python local de ejemplo (Leo new AI bot)\ndef formatear_titular(titulo: str) -> str:\n    return (titulo or "").strip()\n\nif __name__ == "__main__":\n    print(formatear_titular("The Daily LEO · Síntesis"))\n`,
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const MediaStudio: React.FC<MediaStudioProps> = ({
  articles,
  selectedArticleForStudio,
}) => {
  const baseArticle = selectedArticleForStudio || articles[0];

  const [activeTool, setActiveTool] = useState<ToolTab>('canvas_png');

  // 1) Local Canvas PNG state
  const [canvasTitle, setCanvasTitle] = useState(
    baseArticle?.title || 'The Daily LEO · Edición Especial'
  );
  const [canvasSubtitle, setCanvasSubtitle] = useState(
    baseArticle?.summary?.slice(0, 120) ||
      'Motor no humano de inteligencia periodística y análisis estratégico.'
  );
  const [bgColor, setBgColor] = useState('#101014');
  const [accentColor, setAccentColor] = useState('#D4AF37');
  const [textColor, setTextColor] = useState('#F5F5F5');
  const [canvasFormat, setCanvasFormat] = useState<CanvasFormat>('1:1');
  const [includeLeoLogo, setIncludeLeoLogo] = useState(true);
  const [leoLogoScale, setLeoLogoScale] = useState(1);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const leoImgRef = useRef<HTMLImageElement | null>(null);
  const [logoLoaded, setLogoLoaded] = useState(false);

  // 2) Local 15s WebM Recording state
  const videoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const recordTimerRef = useRef<number | null>(null);

  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [clipSeconds, setClipSeconds] = useState(0);
  const [recordedWebmUrl, setRecordedWebmUrl] = useState<string | null>(null);
  const [clipStatusMsg, setClipStatusMsg] = useState<string | null>(null);

  const supportsWebmCapture =
    typeof window !== 'undefined' &&
    'MediaRecorder' in window &&
    typeof HTMLCanvasElement !== 'undefined' &&
    typeof HTMLCanvasElement.prototype.captureStream === 'function';

  // 3) Local HTML Editor + Sandbox state
  const [htmlCode, setHtmlCode] = useState(DEFAULT_HTML_TEMPLATE);

  // 4) Clean Code Tools state (JSON, TXT, JS, Python)
  const [activeCodeTab, setActiveCodeTab] = useState<CodeFormat>('json');
  const [codeBuffers, setCodeBuffers] = useState<Record<CodeFormat, string>>(CODE_TEMPLATES);
  const [copiedCodeFormat, setCopiedCodeFormat] = useState<CodeFormat | null>(null);

  // Preload LEO_STICKER_SRC for Canvas drawing
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      leoImgRef.current = img;
      setLogoLoaded(true);
    };
    img.src = LEO_STICKER_SRC;
  }, []);

  // Sync headline if selectedArticleForStudio updates
  useEffect(() => {
    if (selectedArticleForStudio) {
      setCanvasTitle(selectedArticleForStudio.title);
      setCanvasSubtitle(selectedArticleForStudio.summary.slice(0, 120));
    }
  }, [selectedArticleForStudio]);

  // Draw static PNG canvas whenever inputs change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dims: Record<CanvasFormat, { w: number; h: number }> = {
      '1:1': { w: 900, h: 900 },
      '16:9': { w: 1280, h: 720 },
      '4:3': { w: 1080, h: 810 },
    };
    const { w, h } = dims[canvasFormat];
    canvas.width = w;
    canvas.height = h;

    // Background
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Subtle editorial grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Outer frame
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, w - 56, h - 56);

    // Top kicker
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('THE DAILY LEO · LEO NEW AI BOT', 64, 88);

    // Leo sticker logo
    if (includeLeoLogo && leoImgRef.current && logoLoaded) {
      const baseSize = Math.min(w, h) * 0.28 * leoLogoScale;
      const img = leoImgRef.current;
      const ratio = img.width / Math.max(1, img.height);
      const drawW = baseSize * ratio;
      const drawH = baseSize;
      ctx.drawImage(img, w - drawW - 60, 56, drawW, drawH);
    }

    // Headline
    const textMaxW = includeLeoLogo ? w - 340 : w - 128;
    ctx.fillStyle = textColor;
    ctx.font = `bold ${canvasFormat === '16:9' ? 48 : 44}px Georgia, serif`;
    const titleLines = wrapCanvasText(ctx, canvasTitle || 'Sin titular', Math.max(360, textMaxW));
    let yCursor = 185;
    titleLines.slice(0, 5).forEach((line) => {
      ctx.fillText(line, 64, yCursor);
      yCursor += 56;
    });

    // Divider
    yCursor += 18;
    ctx.fillStyle = accentColor;
    ctx.fillRect(64, yCursor, 160, 4);
    yCursor += 44;

    // Subtitle
    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.85;
    ctx.font = '26px sans-serif';
    const subLines = wrapCanvasText(ctx, canvasSubtitle, w - 128);
    subLines.slice(0, 4).forEach((line) => {
      ctx.fillText(line, 64, yCursor);
      yCursor += 38;
    });
    ctx.globalAlpha = 1;

    // Footer stamp
    ctx.fillStyle = accentColor;
    ctx.font = '18px monospace';
    ctx.fillText('ARTE GENERADO LOCALMENTE EN NAVEGADOR', 64, h - 58);
  }, [
    canvasTitle,
    canvasSubtitle,
    bgColor,
    accentColor,
    textColor,
    canvasFormat,
    includeLeoLogo,
    leoLogoScale,
    logoLoaded,
    activeTool,
  ]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `leo-sticker-${Date.now()}.png`;
    a.click();
  };

  // Draw frame for 15s WebM Canvas
  const drawVideoFrame = (progress: number) => {
    const canvas = videoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 1280;
    const h = 720;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);

    // Animated scan accent bar
    const pulseX = (progress * w * 1.5) % w;
    const grad = ctx.createLinearGradient(pulseX - 180, 0, pulseX + 180, 0);
    grad.addColorStop(0, 'rgba(212,175,55,0)');
    grad.addColorStop(0.5, 'rgba(212,175,55,0.18)');
    grad.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 5;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    // Top bar
    ctx.fillStyle = accentColor;
    ctx.font = 'bold 24px monospace';
    ctx.fillText('THE DAILY LEO · CLIP LOCAL (15S)', 72, 92);

    // Leo Sticker
    if (leoImgRef.current && logoLoaded) {
      const img = leoImgRef.current;
      const drawH = 220;
      const drawW = drawH * (img.width / Math.max(1, img.height));
      const bob = Math.sin(progress * Math.PI * 4) * 6;
      ctx.drawImage(img, w - drawW - 72, 72 + bob, drawW, drawH);
    }

    // Scene selection across 15s (3 phases of 5s)
    const phase = progress < 0.34 ? 1 : progress < 0.68 ? 2 : 3;
    ctx.fillStyle = textColor;
    ctx.font = 'bold 48px Georgia, serif';

    const sceneHeading =
      phase === 1
        ? canvasTitle
        : phase === 2
        ? 'Síntesis Estratégica'
        : 'Leo new AI bot · The Daily LEO';

    const lines = wrapCanvasText(ctx, sceneHeading, w - 380);
    let y = 210;
    lines.slice(0, 4).forEach((l) => {
      ctx.fillText(l, 72, y);
      y += 60;
    });

    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.85;
    ctx.font = '28px sans-serif';
    const bodyText =
      phase === 1
        ? 'Edición local generada directamente en tu navegador.'
        : phase === 2
        ? canvasSubtitle
        : 'Herramienta local de grabación WebM sin servidores externos.';
    const subLines = wrapCanvasText(ctx, bodyText, w - 160);
    let sy = y + 32;
    subLines.slice(0, 3).forEach((l) => {
      ctx.fillText(l, 72, sy);
      sy += 40;
    });
    ctx.globalAlpha = 1;

    // Progress bar at bottom
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    ctx.fillRect(72, h - 76, w - 144, 10);
    ctx.fillStyle = accentColor;
    ctx.fillRect(72, h - 76, (w - 144) * Math.min(1, progress), 10);
  };

  useEffect(() => {
    if (activeTool === 'clip_webm' && !isRecordingClip) {
      drawVideoFrame(0.15);
    }
  }, [activeTool, bgColor, accentColor, textColor, canvasTitle, canvasSubtitle, logoLoaded]);

  const stopClipRecording = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    setIsRecordingClip(false);
  };

  const handleStart15sWebmRecording = () => {
    if (!supportsWebmCapture || !videoCanvasRef.current) {
      setClipStatusMsg(
        'Tu navegador no soporta MediaRecorder o canvas.captureStream. Descarga el Storyboard DEMO abajo.'
      );
      return;
    }

    setClipStatusMsg(null);
    if (recordedWebmUrl) {
      URL.revokeObjectURL(recordedWebmUrl);
      setRecordedWebmUrl(null);
    }

    const stream = videoCanvasRef.current.captureStream(30);
    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const supportedMime =
      mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';

    let recorder: MediaRecorder;
    try {
      recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);
    } catch {
      setClipStatusMsg(
        'No se pudo iniciar MediaRecorder WebM en este navegador. Usa el Storyboard DEMO.'
      );
      return;
    }

    const chunks: BlobPart[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: supportedMime || 'video/webm' });
      const url = URL.createObjectURL(blob);
      setRecordedWebmUrl(url);
      setClipStatusMsg('Clip WebM grabado localmente y listo para descargar.');
    };

    recorderRef.current = recorder;
    recorder.start(250);
    setIsRecordingClip(true);
    setClipSeconds(0);

    const startTime = performance.now();
    const durationMs = 15000;

    const renderLoop = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      drawVideoFrame(progress);
      if (elapsed < durationMs) {
        animFrameRef.current = requestAnimationFrame(renderLoop);
      } else {
        stopClipRecording();
      }
    };

    animFrameRef.current = requestAnimationFrame(renderLoop);

    recordTimerRef.current = window.setInterval(() => {
      const secs = Math.min(15, Math.floor((performance.now() - startTime) / 1000));
      setClipSeconds(secs);
    }, 250);
  };

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
    };
  }, []);

  const handleDownloadDemoStoryboard = () => {
    const storyboard = {
      tipo: 'DEMO Storyboard Local (sin renderizado WebM)',
      titulo: canvasTitle,
      subtitulo: canvasSubtitle,
      duracionTotalSegundos: 15,
      escenas: [
        { escena: 1, rango: '0s - 5s', texto: canvasTitle },
        { escena: 2, rango: '5s - 10s', texto: canvasSubtitle },
        { escena: 3, rango: '10s - 15s', texto: 'Leo new AI bot · The Daily LEO' },
      ],
    };
    const blob = new Blob([JSON.stringify(storyboard, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leo-storyboard-DEMO-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([htmlCode], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leo-pagina-local-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCleanFormatCode = (fmt: CodeFormat) => {
    const current = codeBuffers[fmt];
    if (fmt === 'json') {
      try {
        const parsed = JSON.parse(current);
        setCodeBuffers((prev) => ({
          ...prev,
          json: JSON.stringify(parsed, null, 2),
        }));
      } catch {
        // Keep raw if invalid JSON
      }
    } else {
      const cleaned = current
        .split('\n')
        .map((line) => line.replace(/\s+$/g, ''))
        .join('\n')
        .trim();
      setCodeBuffers((prev) => ({ ...prev, [fmt]: cleaned }));
    }
  };

  const handleCopyCode = (fmt: CodeFormat) => {
    navigator.clipboard.writeText(codeBuffers[fmt]);
    setCopiedCodeFormat(fmt);
    setTimeout(() => setCopiedCodeFormat(null), 2000);
  };

  const handleDownloadCode = (fmt: CodeFormat) => {
    const mimeMap: Record<CodeFormat, string> = {
      json: 'application/json',
      txt: 'text/plain',
      js: 'application/javascript',
      py: 'text/x-python',
    };
    const blob = new Blob([codeBuffers[fmt]], {
      type: `${mimeMap[fmt]};charset=utf-8`,
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leo-archivo-local.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="bg-[#0C0C0C]/90 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
              Herramientas Locales · Sin costos ni IA en la nube
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-white">
              Estudio Creativo Local de Leo
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Todas las herramientas de esta sección funcionan al 100% en tu navegador de forma local: creación de PNG en Canvas, grabación WebM de 15 segundos, vista previa HTML en sandbox y exportación de código limpio.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 bg-[#141414] p-1.5 rounded-xl border border-[#242424]">
            <button
              type="button"
              onClick={() => setActiveTool('canvas_png')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTool === 'canvas_png'
                  ? 'bg-[#D4AF37] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              <span>Canvas PNG (Local)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('clip_webm')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTool === 'clip_webm'
                  ? 'bg-[#D4AF37] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>Clip WebM 15s (Local)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('html_sandbox')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTool === 'html_sandbox'
                  ? 'bg-[#D4AF37] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Code2 className="w-4 h-4" />
              <span>HTML Sandbox (Local)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTool('clean_code')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                activeTool === 'clean_code'
                  ? 'bg-[#D4AF37] text-black'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <FileCode className="w-4 h-4" />
              <span>Código Limpio (Local)</span>
            </button>
          </div>
        </div>
      </div>

      {/* TOOL 1: Local Canvas PNG */}
      {activeTool === 'canvas_png' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-5">
            <h2 className="font-serif font-bold text-xl text-white border-b border-[#1F1F1F] pb-3">
              Editor Canvas de Sticker / Logo PNG (Local)
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Titular o texto principal
                </label>
                <input
                  type="text"
                  value={canvasTitle}
                  onChange={(e) => setCanvasTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#262626] focus:border-[#D4AF37] text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Subtítulo / Bajada
                </label>
                <textarea
                  rows={3}
                  value={canvasSubtitle}
                  onChange={(e) => setCanvasSubtitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#262626] focus:border-[#D4AF37] text-sm text-white focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Fondo</label>
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="w-full h-10 rounded-lg bg-[#0A0A0A] border border-[#262626] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Acento</label>
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-full h-10 rounded-lg bg-[#0A0A0A] border border-[#262626] cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Texto</label>
                  <input
                    type="color"
                    value={textColor}
                    onChange={(e) => setTextColor(e.target.value)}
                    className="w-full h-10 rounded-lg bg-[#0A0A0A] border border-[#262626] cursor-pointer"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Proporción del lienzo
                </label>
                <select
                  value={canvasFormat}
                  onChange={(e) => setCanvasFormat(e.target.value as CanvasFormat)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                >
                  <option value="1:1">1:1 Cuadrado (Sticker / Logo)</option>
                  <option value="16:9">16:9 Panorámico</option>
                  <option value="4:3">4:3 Editorial</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-2">
                <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeLeoLogo}
                    onChange={(e) => setIncludeLeoLogo(e.target.checked)}
                    className="w-4 h-4 accent-[#D4AF37]"
                  />
                  <span>Incluir logo oficial de Leo</span>
                </label>

                {includeLeoLogo && (
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>Escala</span>
                    <input
                      type="range"
                      min="0.6"
                      max="1.4"
                      step="0.1"
                      value={leoLogoScale}
                      onChange={(e) => setLeoLogoScale(parseFloat(e.target.value))}
                      className="w-24 accent-[#D4AF37]"
                    />
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleDownloadPng}
                className="w-full py-3.5 px-5 rounded-xl bg-[#D4AF37] text-black font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-110 transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Descargar PNG</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <h3 className="font-serif font-bold text-lg text-white">
                Vista previa en Canvas Local
              </h3>
              <span className="text-xs font-mono text-slate-400">
                Renderizado 100% local
              </span>
            </div>
            <div className="bg-[#090909] rounded-xl border border-[#222] p-4 flex items-center justify-center overflow-auto">
              <canvas
                ref={canvasRef}
                className="max-w-full max-h-[520px] rounded-lg shadow-2xl object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* TOOL 2: Local 15s WebM Canvas Recorder (or DEMO Storyboard) */}
      {activeTool === 'clip_webm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-5">
            <div className="border-b border-[#1F1F1F] pb-3">
              <h2 className="font-serif font-bold text-xl text-white">
                Clip WebM de 15 segundos (Local)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Graba el lienzo animado en tiempo real usando MediaRecorder y captureStream del navegador.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Titular del clip
                </label>
                <input
                  type="text"
                  value={canvasTitle}
                  onChange={(e) => setCanvasTitle(e.target.value)}
                  disabled={isRecordingClip}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Texto de síntesis (Escena 2)
                </label>
                <textarea
                  rows={3}
                  value={canvasSubtitle}
                  onChange={(e) => setCanvasSubtitle(e.target.value)}
                  disabled={isRecordingClip}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0A0A0A] border border-[#262626] text-sm text-white resize-none"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#0B0B0B] border border-[#242424] space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Soporte MediaRecorder WebM:</span>
                  <span className="font-mono font-bold text-[#D4AF37]">
                    {supportsWebmCapture ? 'Disponible' : 'No soportado (Modo DEMO)'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">Progreso de grabación:</span>
                  <span className="font-mono tabular-nums text-white">
                    {String(clipSeconds).padStart(2, '0')}s / 15s
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                {!isRecordingClip ? (
                  <button
                    type="button"
                    onClick={handleStart15sWebmRecording}
                    className="w-full py-3.5 px-5 rounded-xl bg-[#D4AF37] text-black font-bold text-sm inline-flex items-center justify-center gap-2 hover:brightness-110 transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Grabar clip WebM (15s)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopClipRecording}
                    className="w-full py-3.5 px-5 rounded-xl bg-red-600 text-white font-bold text-sm inline-flex items-center justify-center gap-2 hover:bg-red-500 transition-all"
                  >
                    <Square className="w-4 h-4 fill-current" />
                    <span>Detener grabación ({clipSeconds}s)</span>
                  </button>
                )}

                {recordedWebmUrl && (
                  <a
                    href={recordedWebmUrl}
                    download={`leo-clip-15s-${Date.now()}.webm`}
                    className="w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm inline-flex items-center justify-center gap-2 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Descargar WebM grabado</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleDownloadDemoStoryboard}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#222] border border-[#2D2D2D] text-slate-300 text-xs font-semibold inline-flex items-center justify-center gap-2"
                >
                  <Download className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Descargar Storyboard DEMO (.json)</span>
                </button>
              </div>

              {clipStatusMsg && (
                <p className="text-xs text-[#D4AF37] bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg p-3">
                  {clipStatusMsg}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <h3 className="font-serif font-bold text-lg text-white">
                Monitor de grabación WebM (1280×720)
              </h3>
              <span className="text-xs font-mono text-slate-400">
                {isRecordingClip ? 'Grabando en curso...' : 'Listo para grabar'}
              </span>
            </div>

            <div className="bg-[#090909] rounded-xl border border-[#222] p-4 flex items-center justify-center">
              <canvas
                ref={videoCanvasRef}
                className="w-full max-w-[640px] aspect-video rounded-lg shadow-2xl"
              />
            </div>

            {recordedWebmUrl && (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-semibold text-slate-300">
                  Reproducción del clip WebM generado localmente:
                </p>
                <video
                  src={recordedWebmUrl}
                  controls
                  className="w-full max-w-[640px] rounded-xl border border-[#262626]"
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* TOOL 3: Local HTML Editor + Sandboxed Iframe Preview */}
      {activeTool === 'html_sandbox' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F1F1F] pb-3">
              <div>
                <h2 className="font-serif font-bold text-xl text-white">
                  Editor HTML (Local)
                </h2>
                <p className="text-xs text-slate-400">
                  Pega o edita código HTML y previsualízalo en un iframe sandbox aislado.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHtmlCode(DEFAULT_HTML_TEMPLATE)}
                  className="px-3 py-2 rounded-lg bg-[#1A1A1A] hover:bg-[#242424] border border-[#2D2D2D] text-xs text-slate-300"
                >
                  Restaurar plantilla
                </button>
                <button
                  type="button"
                  onClick={handleDownloadHtml}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-black font-bold text-xs"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar .html</span>
                </button>
              </div>
            </div>

            <textarea
              rows={18}
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              spellCheck={false}
              className="w-full p-4 rounded-xl bg-[#090909] border border-[#262626] focus:border-[#D4AF37] text-xs font-mono text-slate-200 focus:outline-none resize-y"
            />
          </div>

          <div className="lg:col-span-6 bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <h3 className="font-serif font-bold text-lg text-white">
                Vista previa en iframe sandbox
              </h3>
              <span className="text-xs font-mono text-slate-400">
                sandbox=&quot;&quot; (sin ejecución de scripts)
              </span>
            </div>

            <div className="bg-white rounded-xl overflow-hidden border border-[#262626] h-[440px]">
              <iframe
                title="Vista previa HTML aislada en sandbox"
                sandbox=""
                srcDoc={htmlCode}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}

      {/* TOOL 4: Clean Code Local Exporter (JSON, TXT, JS, Python) */}
      {activeTool === 'clean_code' && (
        <div className="bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#1F1F1F] pb-4">
            <div>
              <h2 className="font-serif font-bold text-xl text-white">
                Código Limpio Local (JSON, TXT, JS y Python)
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Edita o pega contenido para limpiarlo localmente, copiarlo al portapapeles o descargarlo en cada formato.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: 'json', label: 'JSON', icon: FileJson },
                  { id: 'txt', label: 'TXT', icon: FileText },
                  { id: 'js', label: 'JavaScript', icon: Terminal },
                  { id: 'py', label: 'Python', icon: Sparkles },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const isSelected = activeCodeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveCodeTab(item.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
                      isSelected
                        ? 'bg-[#D4AF37] text-black'
                        : 'bg-[#1A1A1A] text-slate-300 hover:text-white border border-[#2A2A2A]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Code Editor */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-mono uppercase text-[#D4AF37]">
                Editando formato: .{activeCodeTab}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCleanFormatCode(activeCodeTab)}
                  className="px-3.5 py-2 rounded-lg bg-[#1A1A1A] hover:bg-[#242424] border border-[#2D2D2D] text-xs font-semibold text-slate-200"
                >
                  Limpiar / Formatear
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyCode(activeCodeTab)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1A1A] hover:bg-[#242424] border border-[#2D2D2D] text-xs font-semibold text-[#D4AF37]"
                >
                  {copiedCodeFormat === activeCodeTab ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {copiedCodeFormat === activeCodeTab ? 'Copiado' : 'Copiar'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadCode(activeCodeTab)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#D4AF37] text-black text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Descargar .{activeCodeTab}</span>
                </button>
              </div>
            </div>

            <textarea
              rows={13}
              value={codeBuffers[activeCodeTab]}
              onChange={(e) =>
                setCodeBuffers((prev) => ({
                  ...prev,
                  [activeCodeTab]: e.target.value,
                }))
              }
              spellCheck={false}
              className="w-full p-4 rounded-xl bg-[#090909] border border-[#262626] focus:border-[#D4AF37] text-xs font-mono text-slate-200 focus:outline-none resize-y"
            />
          </div>

          {/* Direct Copy & Download Grid for all 4 formats */}
          <div className="pt-4 border-t border-[#1F1F1F]">
            <p className="text-xs font-semibold text-slate-300 mb-3">
              Acciones rápidas por formato (Copiar y Descargar):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(['json', 'txt', 'js', 'py'] as CodeFormat[]).map((fmt) => (
                <div
                  key={fmt}
                  className="p-4 rounded-xl bg-[#0C0C0C] border border-[#222] flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-mono font-bold text-white uppercase">
                      .{fmt}
                    </span>
                    <span className="text-[11px] text-slate-500">
                      {codeBuffers[fmt].length} car.
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopyCode(fmt)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#1A1A1A] hover:bg-[#242424] border border-[#2D2D2D] text-xs text-slate-200"
                    >
                      {copiedCodeFormat === fmt ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCodeFormat === fmt ? 'Copiado' : 'Copiar'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadCode(fmt)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/40 text-xs text-[#D4AF37] font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.{fmt}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
