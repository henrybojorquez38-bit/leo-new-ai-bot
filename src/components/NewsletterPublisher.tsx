import React, { useState, useEffect } from 'react';
import {
  Mail,
  Eye,
  Smartphone,
  Monitor,
  Check,
  Download,
  Sparkles,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { NewsletterIssue, NewsArticle } from '../types';
import { buildLocalNewsletterHtml, fetchNewsletterHtml } from '../services/api';
import { LEO_STICKER_SRC } from './LeoSticker';

interface NewsletterPublisherProps {
  newsletters: NewsletterIssue[];
  setNewsletters: React.Dispatch<React.SetStateAction<NewsletterIssue[]>>;
  articles: NewsArticle[];
}

export const NewsletterPublisher: React.FC<NewsletterPublisherProps> = ({
  newsletters,
  articles,
}) => {
  const [selectedIssue, setSelectedIssue] = useState<NewsletterIssue>(
    newsletters[0] || {
      id: `nl-${Date.now()}`,
      title: 'Edición DEMO · The Daily LEO',
      subjectLine: '[DEMO The Daily LEO] Síntesis de Noticias',
      previewText: 'Borrador local de boletín editorial.',
      scheduledDate: new Date().toISOString(),
      status: 'Borrador',
      recipientsCount: 0,
      articleIds: articles.slice(0, 3).map((a) => a.id),
      customMessage:
        'Ejemplo DEMO: Selección de notas redactadas por Leo para vista previa local.',
      templateStyle: 'Modern',
    }
  );

  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [previewHtml, setPreviewHtml] = useState<string>('');
  const [isGeneratingServerHtml, setIsGeneratingServerHtml] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  // Local instant preview whenever articles/message change
  useEffect(() => {
    setPreviewHtml(buildLocalNewsletterHtml(selectedIssue, articles));
  }, [selectedIssue, articles]);

  const toggleArticleSelection = (articleId: string) => {
    const current = selectedIssue.articleIds;
    const updated = current.includes(articleId)
      ? current.filter((id) => id !== articleId)
      : [...current, articleId];
    setSelectedIssue({ ...selectedIssue, articleIds: updated });
  };

  const handleGenerateWithGemini = async () => {
    setIsGeneratingServerHtml(true);
    setServerError(null);
    try {
      const selectedArticles = articles.filter((a) =>
        selectedIssue.articleIds.includes(a.id)
      );
      const html = await fetchNewsletterHtml(selectedIssue, selectedArticles);
      if (html) {
        setPreviewHtml(html);
      } else {
        setServerError('El servidor devolvió HTML vacío.');
      }
    } catch (err: any) {
      setServerError(
        err?.message || 'No fue posible generar la plantilla con Gemini.'
      );
    } finally {
      setIsGeneratingServerHtml(false);
    }
  };

  const handleDownloadHtml = () => {
    const blob = new Blob([previewHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `boletin-leo-DEMO-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#0B0B0B]/90 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
              Boletín Editorial · Módulo DEMO (sin envío masivo real)
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-white">
              Diseñador Local de Boletín HTML (DEMO)
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Arma borradores HTML con las noticias del diario, previsualízalos en un iframe aislado y descárgalos localmente. No simula audiencia ni métricas de apertura falsas.
            </p>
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
        <div className="lg:col-span-5 bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-5">
          <h2 className="font-serif font-bold text-lg text-white border-b border-[#1F1F1F] pb-3 flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#D4AF37]" />
            <span>Configuración del borrador (DEMO)</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Título del boletín
              </label>
              <input
                type="text"
                value={selectedIssue.title}
                onChange={(e) =>
                  setSelectedIssue({ ...selectedIssue, title: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] text-sm text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Mensaje introductorio
              </label>
              <textarea
                rows={3}
                value={selectedIssue.customMessage || ''}
                onChange={(e) =>
                  setSelectedIssue({
                    ...selectedIssue,
                    customMessage: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0B] border border-[#242424] text-sm text-white resize-none"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-300">
                Artículos incluidos ({selectedIssue.articleIds.length})
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {articles.map((art) => {
                  const isSelected = selectedIssue.articleIds.includes(art.id);
                  return (
                    <button
                      key={art.id}
                      type="button"
                      onClick={() => toggleArticleSelection(art.id)}
                      className={`w-full text-left p-3 rounded-xl border text-xs flex items-start gap-2.5 transition-colors ${
                        isSelected
                          ? 'bg-[#D4AF37]/10 border-[#D4AF37]/40 text-white'
                          : 'bg-[#0B0B0B] border-[#222] text-slate-400'
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                          isSelected
                            ? 'bg-[#D4AF37] border-[#D4AF37] text-black'
                            : 'border-[#444]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </span>
                      <span className="font-semibold line-clamp-2">{art.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleGenerateWithGemini}
                disabled={isGeneratingServerHtml || selectedIssue.articleIds.length === 0}
                className="w-full py-3 px-4 rounded-xl bg-[#D4AF37] text-black font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-40"
              >
                {isGeneratingServerHtml ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generando HTML con Gemini...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Enriquecer plantilla con Gemini</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownloadHtml}
                className="w-full py-2.5 px-4 rounded-xl bg-[#1A1A1A] hover:bg-[#222] border border-[#2D2D2D] text-slate-200 font-semibold text-xs inline-flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4 text-[#D4AF37]" />
                <span>Descargar archivo .html</span>
              </button>
            </div>

            {serverError && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1F1F1F] pb-3">
            <div className="flex items-center gap-2">
              <Eye className="w-5 h-5 text-[#D4AF37]" />
              <h3 className="font-serif font-bold text-lg text-white">
                Vista previa aislada (DEMO)
              </h3>
            </div>

            <div className="flex items-center gap-2 bg-[#0B0B0B] p-1 rounded-xl border border-[#242424]">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  previewDevice === 'desktop' ? 'bg-[#D4AF37] text-black' : 'text-slate-400'
                }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                <span>Escritorio</span>
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  previewDevice === 'mobile' ? 'bg-[#D4AF37] text-black' : 'text-slate-400'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Móvil</span>
              </button>
            </div>
          </div>

          <div className="flex justify-center bg-[#090909] p-4 rounded-xl border border-[#222] overflow-auto">
            <div
              className={`bg-white rounded-xl overflow-hidden border border-[#333] ${
                previewDevice === 'mobile' ? 'w-[360px] h-[560px]' : 'w-full max-w-[620px] h-[560px]'
              }`}
            >
              <iframe
                title="Vista previa boletín DEMO"
                sandbox=""
                srcDoc={previewHtml}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
