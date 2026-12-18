import React, { useState } from 'react';
import {
  Radio,
  Send,
  BellRing,
  Share2,
  Copy,
  Check,
  Volume2,
  Zap,
} from 'lucide-react';
import { PushAlert, NewsArticle, NewsCategory } from '../types';
import { LEO_STICKER_SRC } from './LeoSticker';

interface PushAndSocialProps {
  pushAlerts: PushAlert[];
  setPushAlerts: React.Dispatch<React.SetStateAction<PushAlert[]>>;
  articles: NewsArticle[];
  initialArticleToPush?: NewsArticle | null;
  onNavigateToSocialRadar?: () => void;
}

export const PushAndSocial: React.FC<PushAndSocialProps> = ({
  pushAlerts,
  setPushAlerts,
  articles,
  initialArticleToPush,
  onNavigateToSocialRadar,
}) => {
  const [pushTitle, setPushTitle] = useState(
    initialArticleToPush
      ? `[DEMO] ${initialArticleToPush.title.slice(0, 50)}`
      : '[DEMO] Alerta informativa de prueba'
  );
  const [pushBody, setPushBody] = useState(
    initialArticleToPush
      ? initialArticleToPush.summary
      : 'Vista previa local de notificación push sin envío a dispositivos reales.'
  );
  const [pushCategory] = useState<NewsCategory>(
    initialArticleToPush?.category || 'Última Hora'
  );
  const [pushUrgency, setPushUrgency] = useState<'alta' | 'media' | 'baja'>('alta');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeToast, setActiveToast] = useState<PushAlert | null>(null);

  const [selectedArticleForShare, setSelectedArticleForShare] = useState<NewsArticle>(
    initialArticleToPush || articles[0]
  );
  const [copiedPlatform, setCopiedPlatform] = useState<string | null>(null);

  const handleSimulatePush = () => {
    const newAlert: PushAlert = {
      id: `push-${Date.now()}`,
      title: pushTitle,
      body: pushBody,
      category: pushCategory,
      timestamp: new Date().toISOString(),
      urgency: pushUrgency,
      deliveredCount: 0,
      clickCount: 0,
      soundEnabled,
    };

    setPushAlerts((prev) => [newAlert, ...prev]);
    setActiveToast(newAlert);

    if (soundEnabled && 'AudioContext' in window) {
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.18);
      } catch {
        // Ignore audio context block
      }
    }

    setTimeout(() => setActiveToast(null), 4500);
  };

  const copyToClipboard = (text: string, platform: string) => {
    navigator.clipboard.writeText(text);
    setCopiedPlatform(platform);
    setTimeout(() => setCopiedPlatform(null), 2000);
  };

  const socialShortCopy = selectedArticleForShare
    ? `${selectedArticleForShare.title}\n\n${selectedArticleForShare.summary.slice(0, 180)}...\n\nSíntesis editorial de The Daily LEO · Leo new AI bot`
    : '';

  const longSocialCopy = selectedArticleForShare
    ? `${selectedArticleForShare.title}\n\n${selectedArticleForShare.summary}\n\nPuntos clave:\n- ${selectedArticleForShare.keyTakeaways?.[0] || 'Síntesis de The Daily LEO'}\n\nFuente: ${selectedArticleForShare.source} (${selectedArticleForShare.location})`
    : '';

  return (
    <div className="space-y-8">
      <div className="bg-[#0B0B0B]/90 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300">
              Simulador Local Push & Social · DEMO (sin audiencia en vivo)
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-white">
              Simulador de Alertas y Textos Sociales (DEMO)
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Prueba cómo se vería una notificación en pantalla de forma local y copia borradores de texto para compartir noticias manualmente. No envía notificaciones reales ni inventa conteos de audiencia.
            </p>
            {onNavigateToSocialRadar && (
              <button
                type="button"
                onClick={onNavigateToSocialRadar}
                className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#161616] hover:bg-[#222] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Ir a Extractor Redes (DEMO)</span>
              </button>
            )}
          </div>
          <img
            src={LEO_STICKER_SRC}
            alt="Logo Leo new AI bot"
            referrerPolicy="no-referrer"
            className="leo-sticker w-20 h-20 object-contain hidden sm:block shrink-0"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Local Push DEMO */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <div className="flex items-center gap-2">
                <BellRing className="w-5 h-5 text-red-400" />
                <h2 className="font-serif font-bold text-lg text-white">
                  Probar notificación local (DEMO)
                </h2>
              </div>
              <span className="text-[11px] font-mono text-amber-300">Solo vista local</span>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Título de prueba
              </label>
              <input
                type="text"
                value={pushTitle}
                onChange={(e) => setPushTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Cuerpo del mensaje
              </label>
              <textarea
                rows={3}
                value={pushBody}
                onChange={(e) => setPushBody(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] text-sm text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={pushUrgency}
                onChange={(e) => setPushUrgency(e.target.value as any)}
                className="px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs text-white"
              >
                <option value="alta">Prioridad alta (DEMO)</option>
                <option value="media">Prioridad media (DEMO)</option>
                <option value="baja">Prioridad baja (DEMO)</option>
              </select>

              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold ${
                  soundEnabled
                    ? 'bg-[#D4AF37]/10 text-[#D4AF37] border-[#D4AF37]/40'
                    : 'bg-[#0B0B0B] text-slate-400 border-[#242424]'
                }`}
              >
                <Volume2 className="w-4 h-4" />
                <span>{soundEnabled ? 'Tono local activo' : 'Sin tono'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handleSimulatePush}
              disabled={!pushTitle.trim()}
              className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
              <span>Mostrar alerta DEMO en pantalla</span>
            </button>
          </div>

          <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-3">
            <h3 className="font-serif font-bold text-sm text-white border-b border-[#1F1F1F] pb-2">
              Historial de pruebas locales (DEMO)
            </h3>
            <div className="space-y-3">
              {pushAlerts.map((alert) => (
                <div
                  key={alert.id}
                  className="bg-[#0B0B0B] p-4 rounded-xl border border-[#222] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white text-sm">{alert.title}</span>
                    <span className="text-[11px] font-mono text-amber-300">DEMO</span>
                  </div>
                  <p className="text-xs text-slate-400">{alert.body}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Copy Snippets */}
        <div className="lg:col-span-6 bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-5">
          <div className="flex items-center gap-2 border-b border-[#1F1F1F] pb-3">
            <Share2 className="w-5 h-5 text-[#D4AF37]" />
            <h2 className="font-serif font-bold text-lg text-white">
              Borradores de texto para copiar
            </h2>
          </div>

          {selectedArticleForShare && (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Artículo seleccionado
                </label>
                <select
                  value={selectedArticleForShare.id}
                  onChange={(e) => {
                    const found = articles.find((a) => a.id === e.target.value);
                    if (found) setSelectedArticleForShare(found);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] text-xs text-white"
                >
                  {articles.map((art) => (
                    <option key={art.id} value={art.id}>
                      {art.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-[#0B0B0B] p-4 rounded-xl border border-[#222] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Formato breve</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(socialShortCopy, 'short')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1A1A1A] text-xs text-[#D4AF37]"
                  >
                    {copiedPlatform === 'short' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedPlatform === 'short' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {socialShortCopy}
                </p>
              </div>

              <div className="bg-[#0B0B0B] p-4 rounded-xl border border-[#222] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Formato extendido</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(longSocialCopy, 'long')}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#1A1A1A] text-xs text-[#D4AF37]"
                  >
                    {copiedPlatform === 'long' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedPlatform === 'long' ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <p className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed">
                  {longSocialCopy}
                </p>
              </div>
            </>
          )}
        </div>
      </div>

      {activeToast && (
        <div className="fixed bottom-8 right-6 z-50 max-w-sm w-full bg-[#161616] border border-red-500/50 rounded-2xl p-4 shadow-2xl">
          <div className="flex items-start gap-3">
            <Zap className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="text-[11px] font-mono text-amber-300 uppercase">
                Alerta DEMO local
              </span>
              <h4 className="font-serif font-bold text-sm text-white">{activeToast.title}</h4>
              <p className="text-xs text-slate-400 line-clamp-2">{activeToast.body}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
