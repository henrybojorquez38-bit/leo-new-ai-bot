import React, { useState } from 'react';
import {
  Search,
  Sparkles,
  Newspaper,
  BellRing,
  Film,
  Copy,
  Check,
  RefreshCw,
  AlertTriangle,
  Radio,
} from 'lucide-react';
import { NewsArticle, SocialPostExtracted } from '../types';
import { extractNewsFromSocial } from '../services/api';
import { LEO_STICKER_SRC } from './LeoSticker';

interface SocialNewsExtractorProps {
  articles: NewsArticle[];
  setArticles: React.Dispatch<React.SetStateAction<NewsArticle[]>>;
  onOpenPushModalWithArticle: (article: NewsArticle) => void;
  onOpenMediaStudioWithArticle: (article: NewsArticle) => void;
  setActiveTab: (tab: string) => void;
  isOnline: boolean;
}

export const SocialNewsExtractor: React.FC<SocialNewsExtractorProps> = ({
  setArticles,
  onOpenPushModalWithArticle,
  onOpenMediaStudioWithArticle,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(false);
  const [extractedPosts, setExtractedPosts] = useState<SocialPostExtracted[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [publishedPostIds, setPublishedPostIds] = useState<Set<string>>(new Set());

  const showToast = (message: string) => {
    setFeedbackToast(message);
    setTimeout(() => setFeedbackToast(null), 3500);
  };

  const handleExecuteExtraction = async (customQuery?: string) => {
    const queryToUse = customQuery !== undefined ? customQuery : searchQuery;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const results = await extractNewsFromSocial({
        query: queryToUse || 'Tendencias actuales de IA, ciencia y geopolítica',
        platform: selectedPlatform,
        isUrl: /^https?:\/\//i.test(queryToUse.trim()),
      });
      setExtractedPosts(results);
      showToast(`Síntesis completada (${results.length} borradores DEMO).`);
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'No fue posible obtener despachos desde el servidor de Leo.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePublishToNewsHub = (post: SocialPostExtracted) => {
    if (publishedPostIds.has(post.id)) return;
    const synth = post.synthesizedArticle;
    const newArticle: NewsArticle = {
      id: `article-social-${Date.now()}-${post.id}`,
      title: synth.title,
      summary: synth.summary,
      fullContent: synth.fullContent,
      category: synth.category,
      publishDate: new Date().toISOString(),
      isBreaking: false,
      imageUrl: '',
      readTimeMinutes: synth.readTimeMinutes || 3,
      location: synth.location || 'Redacción Global',
      source: `Síntesis DEMO · ${post.authorHandle}`,
      sourceReliability: post.credibilityScore || 85,
      keyTakeaways: synth.keyTakeaways || [],
      tags: [...(synth.suggestedTags || []), 'DEMO'],
      author: 'Leo (Síntesis Social DEMO)',
      sentiment: post.sentiment || 'neutral',
      audioScript: `${synth.title}. ${synth.summary}`,
      isDemo: true,
    };

    setArticles((prev) => [newArticle, ...prev]);
    setPublishedPostIds((prev) => new Set(prev).add(post.id));
    showToast('Nota incorporada a The Daily LEO.');
  };

  return (
    <div className="space-y-8">
      {feedbackToast && (
        <div className="fixed bottom-8 right-6 z-50 bg-[#161616] border border-[#D4AF37] text-white px-4 py-3 rounded-xl shadow-2xl text-xs font-mono">
          {feedbackToast}
        </div>
      )}

      <div className="bg-[#0B0B0B]/90 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300">
              Extractor Redes · Módulo DEMO (métricas estimadas, sin scraping en vivo)
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-white">
              Sintetizador de Temas Sociales (DEMO)
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Solicita a Gemini borradores periodísticos basados en un tema o tendencia. Las métricas mostradas son únicamente ilustrativas (DEMO).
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

      {/* Search Controls */}
      <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold text-slate-300">
            Plataforma de referencia (DEMO):
          </span>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Todas' },
              { id: 'x_twitter', label: 'X' },
              { id: 'reddit', label: 'Reddit' },
              { id: 'linkedin', label: 'LinkedIn' },
              { id: 'bluesky', label: 'Bluesky' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPlatform(p.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                  selectedPlatform === p.id
                    ? 'bg-[#D4AF37] text-black border-[#D4AF37]'
                    : 'bg-[#0C0C0C] text-slate-300 border-[#262626]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleExecuteExtraction()}
              placeholder="Escribe un tema o tendencia para generar síntesis DEMO..."
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#0B0B0B] border border-[#262626] focus:border-[#D4AF37] text-sm text-white focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => handleExecuteExtraction()}
            disabled={isLoading}
            className="px-6 py-3 rounded-xl bg-[#D4AF37] text-black font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>Generando...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Generar síntesis DEMO</span>
              </>
            )}
          </button>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Results */}
      {extractedPosts.length === 0 && !isLoading ? (
        <div className="bg-[#0C0C0C] border border-dashed border-[#262626] rounded-2xl p-12 text-center space-y-2">
          <Radio className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm text-slate-400">
            Ingresa un tema arriba y presiona “Generar síntesis DEMO” para crear borradores periodísticos con Gemini.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {extractedPosts.map((post) => {
            const isPublished = publishedPostIds.has(post.id);
            return (
              <div
                key={post.id}
                className="bg-[#141414] border border-[#242424] rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-[#D4AF37] font-bold">
                      {post.authorName} · {post.authorHandle}
                    </span>
                    <span className="text-amber-300">Métricas DEMO</span>
                  </div>

                  <p className="text-xs text-slate-300 bg-[#0B0B0B] p-3.5 rounded-xl border border-[#222] italic">
                    “{post.rawContent}”
                  </p>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs bg-[#0D0D0D] p-3 rounded-xl border border-[#202020] font-mono tabular-nums">
                    <div>
                      <span className="text-slate-500 block text-[10px]">Interacciones (DEMO)</span>
                      <strong className="text-white">
                        {post.metrics.likesOrUpvotes.toLocaleString('es-MX')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Compartidos (DEMO)</span>
                      <strong className="text-white">
                        {post.metrics.repostsOrShares.toLocaleString('es-MX')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block text-[10px]">Relevancia (DEMO)</span>
                      <strong className="text-[#D4AF37]">
                        {post.metrics.viralityScore}/100
                      </strong>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-serif font-bold text-base text-white">
                      {post.synthesizedArticle.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {post.synthesizedArticle.summary}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#222] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${post.synthesizedArticle.title}\n\n${post.synthesizedArticle.summary}`
                        );
                        showToast('Síntesis copiada.');
                      }}
                      className="p-2 rounded-lg bg-[#1C1C1C] text-slate-300 hover:text-white"
                      title="Copiar texto"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenPushModalWithArticle({
                          id: `temp-${post.id}`,
                          title: post.synthesizedArticle.title,
                          summary: post.synthesizedArticle.summary,
                          fullContent: post.synthesizedArticle.fullContent,
                          category: post.synthesizedArticle.category,
                          publishDate: new Date().toISOString(),
                          isBreaking: false,
                          imageUrl: '',
                          readTimeMinutes: 3,
                          location: post.synthesizedArticle.location || 'Global',
                          source: post.authorHandle,
                          sourceReliability: post.credibilityScore || 85,
                          keyTakeaways: post.synthesizedArticle.keyTakeaways || [],
                          tags: ['DEMO'],
                          author: 'Leo DEMO',
                          sentiment: post.sentiment || 'neutral',
                          isDemo: true,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#1C1C1C] text-amber-300 text-xs inline-flex items-center gap-1"
                    >
                      <BellRing className="w-3.5 h-3.5" />
                      <span>Push DEMO</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMediaStudioWithArticle({
                          id: `temp-studio-${post.id}`,
                          title: post.synthesizedArticle.title,
                          summary: post.synthesizedArticle.summary,
                          fullContent: post.synthesizedArticle.fullContent,
                          category: post.synthesizedArticle.category,
                          publishDate: new Date().toISOString(),
                          isBreaking: false,
                          imageUrl: '',
                          readTimeMinutes: 3,
                          location: post.synthesizedArticle.location || 'Global',
                          source: post.authorHandle,
                          sourceReliability: 85,
                          keyTakeaways: post.synthesizedArticle.keyTakeaways || [],
                          tags: ['DEMO'],
                          author: 'Leo DEMO',
                          sentiment: 'neutral',
                          isDemo: true,
                        })
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[#1C1C1C] text-[#D4AF37] text-xs inline-flex items-center gap-1"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Local</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handlePublishToNewsHub(post)}
                    disabled={isPublished}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 ${
                      isPublished
                        ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/40'
                        : 'bg-[#D4AF37] text-black'
                    }`}
                  >
                    {isPublished ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Agregado</span>
                      </>
                    ) : (
                      <>
                        <Newspaper className="w-3.5 h-3.5" />
                        <span>Agregar al diario</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
