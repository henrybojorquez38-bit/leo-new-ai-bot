import React from 'react';
import { BookOpen, ExternalLink, Mail, Search, Sparkles, Cpu } from 'lucide-react';

interface OfficialGate {
  name: string;
  description: string;
  url: string;
  icon: React.ComponentType<{ className?: string }>;
  ctaLabel: string;
}

const OFFICIAL_ECOSYSTEM_GATES: OfficialGate[] = [
  {
    name: 'WWBookscaner',
    description: 'Búsqueda y escaneo editorial de libros y referencias.',
    url: 'https://wwbookscaner-search.ai.studio',
    icon: BookOpen,
    ctaLabel: 'Abrir WWBookscaner',
  },
  {
    name: 'Gmail',
    description: 'Correo electrónico oficial de Google.',
    url: 'https://mail.google.com',
    icon: Mail,
    ctaLabel: 'Ir a Gmail',
  },
  {
    name: 'Google',
    description: 'Buscador web oficial.',
    url: 'https://www.google.com',
    icon: Search,
    ctaLabel: 'Ir a Google',
  },
  {
    name: 'Gemini',
    description: 'Asistente web oficial de Google Gemini.',
    url: 'https://gemini.google.com',
    icon: Sparkles,
    ctaLabel: 'Ir a Gemini',
  },
  {
    name: 'Google AI Studio',
    description: 'Entorno oficial de desarrollo con modelos Gemini.',
    url: 'https://aistudio.google.com',
    icon: Cpu,
    ctaLabel: 'Ir a AI Studio',
  },
];

export const EcosystemSection: React.FC = () => {
  return (
    <section aria-label="WWBookscaner y Ecosistema Oficial" className="space-y-8 pt-4">
      {/* Promo local de WWBookscaner debajo del chat */}
      <div className="bg-[#121212]/95 border border-[#D4AF37]/30 rounded-2xl p-6 md:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
              Promo local · Herramienta recomendada
            </p>
            <h2 className="text-2xl font-serif font-bold text-white leading-tight">
              WWBookscaner — Buscador y escáner de libros
            </h2>
            <p className="text-sm text-slate-300 leading-relaxed">
              Complementa tus investigaciones periodísticas y lecturas estratégicas con WWBookscaner para localizar textos, títulos y referencias bibliográficas desde la puerta oficial.
            </p>
          </div>

          <a
            href="https://wwbookscaner-search.ai.studio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#D4AF37] text-black font-bold text-sm hover:brightness-110 transition-all shrink-0 whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            <span>Ir a WWBookscaner</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>

      {/* Sección Ecosistema (solo puertas oficiales) */}
      <div className="bg-[#111111]/95 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#1F1F1F] pb-4">
          <div>
            <h2 className="text-xl font-serif font-bold text-white">Ecosistema</h2>
            <p className="text-sm text-slate-400 mt-1">
              Accesos directos únicamente a plataformas oficiales verificadas.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            5 enlaces oficiales
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {OFFICIAL_ECOSYSTEM_GATES.map((gate) => {
            const Icon = gate.icon;
            return (
              <a
                key={gate.name}
                href={gate.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between p-5 rounded-xl bg-[#161616] hover:bg-[#1B1B1B] border border-[#242424] hover:border-[#D4AF37]/50 transition-all"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Icon className="w-5 h-5 text-[#D4AF37]" />
                    <ExternalLink className="w-4 h-4 text-slate-500 group-hover:text-[#D4AF37] transition-colors" />
                  </div>
                  <h3 className="font-serif font-bold text-base text-white group-hover:text-[#D4AF37] transition-colors">
                    {gate.name}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {gate.description}
                  </p>
                </div>

                <span className="mt-4 pt-3 border-t border-[#222] text-xs font-semibold text-[#D4AF37] inline-flex items-center gap-1.5">
                  <span>{gate.ctaLabel}</span>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
};
