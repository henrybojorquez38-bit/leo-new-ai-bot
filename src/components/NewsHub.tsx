import React, { useState } from 'react';
import {
  Sparkles,
  Search,
  Volume2,
  Square,
  Share2,
  Clock,
  CheckCircle2,
  Globe2,
  ArrowUpRight,
  Radio,
  Loader2,
  X,
  AlertTriangle,
  Newspaper,
} from 'lucide-react';
import { LeoVoiceId, NewsArticle, NewsCategory } from '../types';
import { fetchGeneratedNews } from '../services/api';
import { LEO_STICKER_SRC } from './LeoSticker';
import {
  LEO_VOICE_PRESETS,
  speakWithLeoVoice,
  stopLeoSpeech,
  isSpeechSynthesisSupported,
} from '../utils/leoSpeech';

interface NewsHubProps {
  articles: NewsArticle[];
  setArticles: React.Dispatch<React.SetStateAction<NewsArticle[]>>;
  isOnline: boolean;
  selectedVoiceId: LeoVoiceId;
  onChangeVoiceId: (id: LeoVoiceId) => void;
  onOpenMediaStudioWithArticle?: (article: NewsArticle) => void;
  onOpenPushModalWithArticle?: (article: NewsArticle) => void;
  onNavigateToSocialRadar?: () => void;
}

const CATEGORIES: (NewsCategory | 'Todas')[] = [
  'Todas',
  'Última Hora',
  'Tecnología & IA',
  'Geopolítica',
  'Economía',
  'Medio Ambiente',
  'Ciencia',
  'Cultura & Sociedad',
  'Deportes',
];

const ArticleCoverFallback: React.FC<{ article: NewsArticle }> = ({ article }) => (
  <div className="w-full h-full bg-gradient-to-br from-[#191714] via-[#101012] to-[#0B0B0D] flex flex-col justify-end p-4 border-b border-[#222]">
    <div className="flex items-center justify-between text-[11px] font-mono text-[#D4AF37]/80">
      <span>The Daily LEO</span>
      <span>{article.category}</span>
    </div>
  </div>
);

export const NewsHub: React.FC<NewsHubProps> = ({
  articles,
  setArticles,
  selectedVoiceId,
  onChangeVoiceId,
  onOpenMediaStudioWithArticle,
  onOpenPushModalWithArticle,
  onNavigateToSocialRadar,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<NewsCategory | 'Todas'>('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);

  // Generation modal state
  const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
  const [customPrompt, setCustomPrompt] = useState('');
  const [generateCategory, setGenerateCategory] = useState<NewsCategory>('Tecnología & IA');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);

  // Audio Speech Reader State
  const [speakingTag, setSpeakingTag] = useState<string | null>(null);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);

  // Broken image tracking
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  // Share modal
  const [shareArticle, setShareArticle] = useState<NewsArticle | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const filteredArticles = articles.filter((art) => {
    const matchesCat = selectedCategory === 'Todas' || art.category === selectedCategory;
    const matchesSearch =
      searchQuery === '' ||
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const handleGenerateNews = async () => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const newArticles = await fetchGeneratedNews(generateCategory, customPrompt);
      if (newArticles.length > 0) {
        setArticles((prev) => [...newArticles, ...prev]);
        setIsGenerateModalOpen(false);
        setCustomPrompt('');
      } else {
        setGenerateError('El servidor no devolvió artículos nuevos. Intenta con otra instrucción.');
      }
    } catch (err: any) {
      setGenerateError(
        err?.message || 'Error al generar noticias en el servidor de Leo.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSpeakText = (
    text: string,
    tagId: string,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();

    if (speakingTag === tagId) {
      stopLeoSpeech();
      setSpeakingTag(null);
      return;
    }

    if (!isSpeechSynthesisSupported()) {
      setSpeechNotice('Tu navegador no soporta lectura de voz (speechSynthesis).');
      return;
    }

    setSpeechNotice(null);
    speakWithLeoVoice(text, selectedVoiceId, {
      onStart: () => setSpeakingTag(tagId),
      onEnd: () => setSpeakingTag((curr) => (curr === tagId ? null : curr)),
      onError: () => setSpeakingTag((curr) => (curr === tagId ? null : curr)),
    });
  };

  const handleStopSpeech = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    stopLeoSpeech();
    setSpeakingTag(null);
  };

  const copyShareLink = (article: NewsArticle) => {
    navigator.clipboard.writeText(`${article.title}\n\n${article.summary}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  return (
    <div className="space-y-8">
      {/* Portada / Hero The Daily LEO */}
      <div className="rounded-2xl bg-[#0B0B0B]/90 backdrop-blur-md border border-[#1F1F1F] p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5 max-w-2xl">
            <img
              src={LEO_STICKER_SRC}
              alt="Logo The Daily LEO"
              referrerPolicy="no-referrer"
              className="leo-sticker w-20 h-20 md:w-24 md:h-24 object-contain shrink-0"
            />
            <div className="space-y-2">
              <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
                The Daily LEO · Redacción Periodística
              </p>
              <h1 className="text-2xl md:text-3xl font-serif font-bold text-white tracking-tight">
                Diario de Noticias y Síntesis Diaria
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Artículos iniciales marcados como ejemplo (DEMO). Usa “Redactar con Gemini” para generar análisis nuevos desde el servidor.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onNavigateToSocialRadar && (
              <button
                type="button"
                onClick={onNavigateToSocialRadar}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#161616] hover:bg-[#222] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <Radio className="w-4 h-4" />
                <span>Extractor Redes (DEMO)</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setGenerateError(null);
                setIsGenerateModalOpen(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:brightness-110 text-black font-bold text-xs uppercase tracking-wider transition-all"
            >
              <Sparkles className="w-4 h-4" />
              <span>Redactar con Gemini</span>
            </button>
          </div>
        </div>

        {/* Voice Selector Toolbar */}
        <div className="mt-6 pt-5 border-t border-[#1F1F1F] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="news-voice-select" className="text-xs text-slate-400 font-medium">
              Voz de lectura:
            </label>
            <select
              id="news-voice-select"
              value={selectedVoiceId}
              onChange={(e) => onChangeVoiceId(e.target.value as LeoVoiceId)}
              className="px-3 py-2 rounded-xl bg-[#161616] border border-[#2C2C2C] text-xs text-white focus:outline-none focus:border-[#D4AF37]"
            >
              {LEO_VOICE_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          {speakingTag && (
            <button
              type="button"
              onClick={(e) => handleStopSpeech(e)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-300 text-xs font-semibold"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Detener lectura</span>
            </button>
          )}
        </div>

        {speechNotice && (
          <p className="mt-3 text-xs text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-lg px-3 py-2">
            {speechNotice}
          </p>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#D4AF37]/70" />
            <input
              type="text"
              placeholder="Buscar por tema, palabra clave o país..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#141414] border border-[#242424] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div className="text-xs text-slate-400 font-mono self-end sm:self-center">
            Resultados: <strong className="text-[#D4AF37] tabular-nums">{filteredArticles.length}</strong>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-[#D4AF37] text-black'
                    : 'bg-[#141414] hover:bg-[#1E1E1E] text-slate-300 border border-[#242424]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* News Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredArticles.map((article) => {
          const cardSpeakId = `card-${article.id}`;
          const isSpeaking = speakingTag === cardSpeakId;
          const hasValidImage = Boolean(article.imageUrl) && !failedImages.has(article.id);

          return (
            <article
              key={article.id}
              onClick={() => setSelectedArticle(article)}
              className="group bg-[#141414] hover:bg-[#181818] border border-[#242424] hover:border-[#D4AF37]/40 rounded-2xl overflow-hidden shadow-xl transition-all flex flex-col justify-between cursor-pointer"
            >
              <div>
                {/* Cover Area */}
                <div className="relative h-44 w-full overflow-hidden bg-black">
                  {hasValidImage ? (
                    <img
                      src={article.imageUrl}
                      alt={article.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => new Set(prev).add(article.id))
                      }
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-85"
                    />
                  ) : (
                    <ArticleCoverFallback article={article} />
                  )}

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="px-2.5 py-1 rounded-md bg-black/80 text-[#D4AF37] border border-[#D4AF37]/30">
                      {article.category}
                    </span>
                    {article.isDemo && (
                      <span className="px-2 py-0.5 rounded bg-amber-950/90 text-amber-300 border border-amber-500/40 font-bold">
                        DEMO
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-[11px] text-slate-300 font-mono">
                    <span className="flex items-center gap-1 bg-black/70 px-2 py-0.5 rounded">
                      <Globe2 className="w-3 h-3 text-[#D4AF37]" />
                      {article.location}
                    </span>
                    <span className="flex items-center gap-1 bg-black/70 px-2 py-0.5 rounded">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {article.readTimeMinutes} min
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 font-mono">
                    <span className="text-[#D4AF37]">{article.source}</span>
                    <span>·</span>
                    <span>
                      {new Date(article.publishDate).toLocaleDateString('es-MX', {
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  </div>

                  <h3 className="font-serif font-bold text-lg text-white group-hover:text-[#D4AF37] transition-colors line-clamp-2 leading-snug">
                    {article.title}
                  </h3>

                  <p className="text-xs text-slate-300 line-clamp-3 leading-relaxed">
                    {article.summary}
                  </p>

                  {article.keyTakeaways?.[0] && (
                    <div className="bg-[#0C0C0C] p-3 rounded-xl border border-[#222] text-xs text-slate-300 space-y-1">
                      <span className="font-bold text-[#D4AF37] block text-[10px] uppercase tracking-wider">
                        Síntesis Leo
                      </span>
                      <p className="line-clamp-2 italic text-slate-400 font-serif">
                        “{article.keyTakeaways[0]}”
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="p-4 pt-3 border-t border-[#1F1F1F] flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) =>
                      handleSpeakText(
                        article.audioScript || `${article.title}. ${article.summary}`,
                        cardSpeakId,
                        e
                      )
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors ${
                      isSpeaking
                        ? 'bg-red-600/20 text-red-300 border-red-500/40'
                        : 'bg-[#101010] hover:bg-[#1D1D1D] text-[#D4AF37] border-[#262626]'
                    }`}
                  >
                    {isSpeaking ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>Detener</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Escuchar</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShareArticle(article);
                    }}
                    className="p-2 rounded-lg bg-[#101010] hover:bg-[#1D1D1D] text-slate-300 border border-[#262626]"
                    title="Compartir nota"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="text-[#D4AF37] font-bold text-xs inline-flex items-center gap-1">
                  Leer <ArrowUpRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </article>
          );
        })}
      </div>

      {/* ARTICLE FULL DETAIL MODAL */}
      {selectedArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 md:p-6 bg-black/90 backdrop-blur-xl overflow-y-auto">
          <div className="bg-[#0E0E0E] border border-[#262626] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <div className="sticky top-0 z-20 bg-[#0E0E0E]/95 backdrop-blur-md p-5 border-b border-[#1F1F1F] flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-[#D4AF37] font-bold">{selectedArticle.category}</span>
                <span>·</span>
                <span className="text-slate-400">{selectedArticle.location}</span>
                {selectedArticle.isDemo && (
                  <>
                    <span>·</span>
                    <span className="text-amber-300 font-bold">DEMO</span>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  handleStopSpeech();
                  setSelectedArticle(null);
                }}
                className="p-2 rounded-xl bg-[#1A1A1A] hover:bg-[#262626] text-slate-300 hover:text-white border border-[#333]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 md:p-10 space-y-6">
              <div className="space-y-3">
                <div className="text-xs text-slate-400 font-mono border-b border-[#1F1F1F] pb-3">
                  {selectedArticle.author} · {selectedArticle.source}
                </div>
                <h2 className="text-2xl md:text-4xl font-serif font-bold text-white leading-tight">
                  {selectedArticle.title}
                </h2>
              </div>

              {/* Audio Reader Bar */}
              <div className="bg-[#141414] p-4 rounded-xl border border-[#242424] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-bold text-white">Lectura en voz de Leo</p>
                  <p className="text-xs text-slate-400">
                    {LEO_VOICE_PRESETS.find((v) => v.id === selectedVoiceId)?.label}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeakText(
                        `${selectedArticle.title}. ${selectedArticle.summary}. ${selectedArticle.fullContent}`,
                        `detail-full-${selectedArticle.id}`
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#D4AF37] text-black text-xs font-bold"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Escuchar nota completa</span>
                  </button>
                  {speakingTag && (
                    <button
                      type="button"
                      onClick={() => handleStopSpeech()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-600/20 border border-red-500/40 text-red-300 text-xs font-bold"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>Detener</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Executive Summary Box with Escuchar Resumen */}
              <div className="bg-[#161616] border border-[#262626] p-6 rounded-2xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37]">
                    Síntesis ejecutiva Leo
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      handleSpeakText(
                        selectedArticle.summary,
                        `detail-sum-${selectedArticle.id}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D0D0D] border border-[#D4AF37]/30 text-xs font-semibold text-[#D4AF37]"
                  >
                    {speakingTag === `detail-sum-${selectedArticle.id}` ? (
                      <>
                        <Square className="w-3.5 h-3.5 text-red-400 fill-current" />
                        <span>Detener</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Escuchar resumen</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-base md:text-lg text-slate-200 leading-relaxed font-serif italic">
                  {selectedArticle.summary}
                </p>
              </div>

              {/* Body */}
              <div className="space-y-4 text-slate-300 text-base leading-relaxed">
                {selectedArticle.fullContent.split('\n\n').map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {/* Key Takeaways */}
              <div className="bg-[#0A0A0A] p-6 rounded-2xl border border-[#1F1F1F] space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4AF37] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Puntos clave</span>
                </h4>
                <ul className="space-y-2.5">
                  {selectedArticle.keyTakeaways?.map((t, i) => (
                    <li key={i} className="text-sm text-slate-300 flex items-start gap-2.5">
                      <span className="text-[#D4AF37] font-bold">·</span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 border-t border-[#1F1F1F] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShareArticle(selectedArticle)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-[#242424] text-slate-200 text-xs font-bold border border-[#333]"
                  >
                    <Share2 className="w-4 h-4 text-[#D4AF37]" />
                    <span>Compartir</span>
                  </button>
                  {onOpenPushModalWithArticle && (
                    <button
                      type="button"
                      onClick={() => {
                        const art = selectedArticle;
                        setSelectedArticle(null);
                        onOpenPushModalWithArticle(art);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1A1A1A] hover:bg-[#242424] text-amber-300 border border-amber-500/30 text-xs font-bold"
                    >
                      <Radio className="w-4 h-4" />
                      <span>Probar Push (DEMO)</span>
                    </button>
                  )}
                </div>

                {onOpenMediaStudioWithArticle && (
                  <button
                    type="button"
                    onClick={() => {
                      const art = selectedArticle;
                      setSelectedArticle(null);
                      onOpenMediaStudioWithArticle(art);
                    }}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-black text-xs font-bold"
                  >
                    <span>Llevar a Herramientas Locales</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REDACTAR CON GEMINI MODAL */}
      {isGenerateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="bg-[#0E0E0E] border border-[#242424] rounded-2xl max-w-lg w-full p-6 md:p-8 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-4">
              <div className="flex items-center gap-2">
                <Newspaper className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-serif font-bold text-xl text-white">
                  Redactar despachos con Gemini
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsGenerateModalOpen(false)}
                className="p-2 rounded-xl hover:bg-[#1A1A1A] text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Categoría objetivo
                </label>
                <select
                  value={generateCategory}
                  onChange={(e) => setGenerateCategory(e.target.value as NewsCategory)}
                  className="w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#262626] text-sm text-white focus:outline-none focus:border-[#D4AF37]"
                >
                  {CATEGORIES.filter((c) => c !== 'Todas').map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Tema o enfoque periodístico
                </label>
                <textarea
                  rows={4}
                  placeholder="Ej: Impacto económico de la robótica industrial en México durante 2026..."
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-[#161616] border border-[#262626] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-[#D4AF37] resize-none"
                />
              </div>

              {generateError && (
                <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  <span>{generateError}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#1F1F1F]">
              <button
                type="button"
                onClick={() => setIsGenerateModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-[#1A1A1A] text-slate-300 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleGenerateNews}
                disabled={isGenerating}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] text-black font-bold text-xs disabled:opacity-50"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Redactando...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generar artículos</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SHARE MODAL */}
      {shareArticle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md">
          <div className="bg-[#0E0E0E] border border-[#242424] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
              <h3 className="font-serif font-bold text-lg text-white">Compartir nota</h3>
              <button
                type="button"
                onClick={() => setShareArticle(null)}
                className="p-1.5 hover:bg-[#1A1A1A] rounded-lg text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-300 italic">“{shareArticle.title}”</p>
            <button
              type="button"
              onClick={() => copyShareLink(shareArticle)}
              className="w-full py-3 px-4 rounded-xl bg-[#D4AF37] text-black font-bold text-xs"
            >
              {copiedLink ? '¡Resumen copiado al portapapeles!' : 'Copiar titular y resumen'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
