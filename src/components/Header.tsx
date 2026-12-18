import React from 'react';
import {
  Newspaper,
  Sparkles,
  Mail,
  Radio,
  Wrench,
  Moon,
  Globe,
  MessageSquare,
  Share2,
} from 'lucide-react';
import { CustomThemeSettings, NewsArticle } from '../types';
import { LEO_STICKER_SRC } from './LeoSticker';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  themeSettings: CustomThemeSettings;
  onOpenThemeModal: () => void;
  breakingNews?: NewsArticle[];
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  isOnline,
  setIsOnline,
  onOpenThemeModal,
  breakingNews = [],
}) => {
  const latestBreaking = breakingNews.find((n) => n.isBreaking) || breakingNews[0];

  const tabs = [
    { id: 'chat', label: 'Chat con Leo', icon: MessageSquare },
    { id: 'news', label: 'The Daily LEO', icon: Newspaper },
    { id: 'social_radar', label: 'Extractor Redes (DEMO)', icon: Share2 },
    { id: 'analysis', label: 'Análisis', icon: Sparkles },
    { id: 'newsletter', label: 'Boletín (DEMO)', icon: Mail },
    { id: 'push_social', label: 'Push & Social (DEMO)', icon: Radio },
    { id: 'media_studio', label: 'Herramientas Locales', icon: Wrench },
    { id: 'sync_offline', label: 'Offline (DEMO)', icon: Globe },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#080808]/95 backdrop-blur-2xl border-b border-[#1F1F1F] text-[#E0E0E0] shadow-xl">
      {/* Breaking News / Edition Ticker */}
      {latestBreaking && (
        <div className="bg-[#000000] border-b border-[#1F1F1F] px-6 py-2 text-xs flex items-center justify-between gap-4 overflow-hidden">
          <div className="flex items-center gap-2.5 shrink-0">
            <span className="text-[#D4AF37] font-mono font-bold uppercase tracking-wider whitespace-nowrap">
              {latestBreaking.isDemo ? 'Edición DEMO · The Daily LEO' : 'The Daily LEO'}
            </span>
          </div>
          <p className="truncate text-slate-300 font-serif italic flex-1">
            [{latestBreaking.category}] {latestBreaking.title}
          </p>
          <button
            type="button"
            onClick={() => setActiveTab('news')}
            className="shrink-0 text-[#D4AF37] hover:text-white border-b border-[#D4AF37]/40 text-[11px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
          >
            Ver diario
          </button>
        </div>
      )}

      {/* Main Header Row */}
      <div className="max-w-[1400px] mx-auto px-6 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-6">
        {/* Brand Logo using existing LEO_STICKER_SRC */}
        <button
          type="button"
          onClick={() => setActiveTab('chat')}
          className="flex items-center gap-3.5 text-left group shrink-0"
        >
          <img
            src={LEO_STICKER_SRC}
            alt="Logo Leo new AI bot"
            referrerPolicy="no-referrer"
            className="leo-sticker w-12 h-12 object-contain shrink-0"
          />
          <div>
            <span className="font-serif text-xl sm:text-2xl tracking-tight text-white font-bold block leading-tight whitespace-nowrap">
              Leo new AI bot
            </span>
            <span className="text-[11px] text-slate-400 font-mono block whitespace-nowrap">
              The Daily LEO · LEO Intelligence (es-MX)
            </span>
          </div>
        </button>

        {/* Controls */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition-all whitespace-nowrap shrink-0 ${
              activeTab === 'chat'
                ? 'bg-[#D4AF37] text-black'
                : 'bg-[#161616] hover:bg-[#222] text-[#D4AF37] border border-[#D4AF37]/40'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Chat con Leo</span>
          </button>

          <button
            type="button"
            onClick={() => setIsOnline(!isOnline)}
            className={`px-3.5 py-2.5 rounded-xl text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
              isOnline
                ? 'bg-emerald-950/30 text-emerald-300 border-emerald-500/30'
                : 'bg-amber-950/30 text-amber-300 border-amber-500/30'
            }`}
            title="Alternar vista de estado de red"
          >
            {isOnline ? 'En línea' : 'Sin red (DEMO)'}
          </button>

          <button
            type="button"
            onClick={onOpenThemeModal}
            className="w-10 h-10 flex items-center justify-center rounded-xl bg-[#161616] hover:bg-[#222] text-[#D4AF37] border border-[#262626] transition-colors shrink-0"
            title="Configurar tema y entrada"
          >
            <Moon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="bg-[#050505]/80 border-t border-[#1F1F1F]">
        <div className="max-w-[1400px] mx-auto px-6 sm:px-10 overflow-x-auto scrollbar-none">
          <nav className="flex items-center gap-2 py-2">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors border ${
                    isActive
                      ? 'bg-[#181818] text-[#D4AF37] border-[#D4AF37]/40'
                      : 'text-slate-400 hover:text-white border-transparent hover:bg-[#121212]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
};
