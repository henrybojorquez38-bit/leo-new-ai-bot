import React, { useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  ShieldAlert,
  Target,
  Compass,
  CheckCircle2,
  Loader2,
  Sliders,
  Zap,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { PersonalizedAnalysisReport, NewsArticle } from '../types';
import { fetchPersonalizedAnalysis } from '../services/api';
import { LEO_STICKER_SRC } from './LeoSticker';

interface PersonalizedAnalysisProps {
  articles: NewsArticle[];
}

const INTEREST_TOPICS = [
  'Inteligencia Artificial & Agentes',
  'Macroeconomía & Finanzas',
  'Geopolítica & Ciberseguridad',
  'Transición Energética',
  'Biotecnología & Medicina',
  'Inversiones en Tecnología',
  'Sostenibilidad & Clima',
  'Exploración Espacial',
];

export const PersonalizedAnalysis: React.FC<PersonalizedAnalysisProps> = () => {
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'Inteligencia Artificial & Agentes',
    'Macroeconomía & Finanzas',
  ]);
  const [userRole, setUserRole] = useState('Dirección de Estrategia e Innovación');
  const [targetRegion, setTargetRegion] = useState('México y Latinoamérica');
  const [isGenerating, setIsGenerating] = useState(false);
  const [report, setReport] = useState<PersonalizedAnalysisReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleInterest = (topic: string) => {
    if (selectedInterests.includes(topic)) {
      setSelectedInterests(selectedInterests.filter((t) => t !== topic));
    } else {
      setSelectedInterests([...selectedInterests, topic]);
    }
  };

  const handleGenerateReport = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const data = await fetchPersonalizedAnalysis(
        selectedInterests,
        userRole,
        targetRegion
      );
      setReport(data);
    } catch (err: any) {
      setErrorMsg(
        err?.message || 'No fue posible generar el análisis en el servidor de Leo.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="bg-[#0B0B0B]/90 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-[#D4AF37]">
              Análisis Estratégico · Gemini Server-Side
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-white">
              Análisis de Impacto según Perfil
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Configura tus temas de interés, rol y región para generar un informe estratégico directamente con Gemini desde el servidor.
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

      {/* Configurator */}
      <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-6">
        <div className="flex items-center gap-2 border-b border-[#1F1F1F] pb-4">
          <Sliders className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="font-serif font-bold text-lg text-white">
            Configuración del perfil
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Rol profesional
            </label>
            <input
              type="text"
              value={userRole}
              onChange={(e) => setUserRole(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Región clave
            </label>
            <select
              value={targetRegion}
              onChange={(e) => setTargetRegion(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-[#0B0B0B] border border-[#242424] text-sm text-white focus:outline-none focus:border-[#D4AF37]"
            >
              <option value="México y Latinoamérica">México y Latinoamérica</option>
              <option value="Norteamérica">Norteamérica</option>
              <option value="Europa">Europa</option>
              <option value="Global">Global</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={handleGenerateReport}
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D4AF37] hover:brightness-110 text-black font-bold text-xs uppercase tracking-wider disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Generando informe...</span>
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  <span>Generar informe</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="space-y-2.5 pt-3 border-t border-[#1F1F1F]">
          <p className="text-xs font-semibold text-slate-300">
            Temas prioritarios ({selectedInterests.length} seleccionados)
          </p>
          <div className="flex flex-wrap gap-2">
            {INTEREST_TOPICS.map((topic) => {
              const isSelected = selectedInterests.includes(topic);
              return (
                <button
                  key={topic}
                  type="button"
                  onClick={() => toggleInterest(topic)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    isSelected
                      ? 'bg-[#D4AF37] text-black border-[#D4AF37]'
                      : 'bg-[#0C0C0C] text-slate-300 border-[#262626] hover:border-[#D4AF37]/40'
                  }`}
                >
                  {isSelected ? '✓ ' : '+ '}
                  {topic}
                </button>
              );
            })}
          </div>
        </div>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 text-red-200 text-xs flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {report ? (
        <div className="space-y-6">
          <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 md:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1F1F1F] pb-3">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-serif font-bold text-xl text-white">
                  Dictamen Ejecutivo
                </h3>
              </div>
              <span className="text-xs font-mono text-slate-400">{report.generatedAt}</span>
            </div>
            <p className="text-base text-slate-200 leading-relaxed font-serif italic">
              “{report.executiveSummary}”
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#1F1F1F] pb-3">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                <h3 className="font-serif font-bold text-lg text-white">
                  Macrotendencias
                </h3>
              </div>
              <div className="space-y-3">
                {report.macroTrends?.map((trend, idx) => (
                  <div
                    key={idx}
                    className="bg-[#0C0C0C] p-4 rounded-xl border border-[#222] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif font-bold text-white text-sm">
                        {trend.title}
                      </span>
                      <span className="text-[11px] font-mono text-[#D4AF37]">
                        Impacto {trend.impact}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {trend.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#1F1F1F] pb-3">
                <Target className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="font-serif font-bold text-lg text-white">
                  Oportunidades Estratégicas
                </h3>
              </div>
              <div className="space-y-3">
                {report.strategicOpportunities?.map((opp, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 bg-[#0C0C0C] p-4 rounded-xl border border-[#222]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span className="text-sm text-slate-300 leading-relaxed">{opp}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-[#1F1F1F] pb-3">
              <ShieldAlert className="w-5 h-5 text-amber-400" />
              <h3 className="font-serif font-bold text-lg text-white">Matriz de Riesgos</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {report.riskRadar?.map((risk, idx) => (
                <div
                  key={idx}
                  className="bg-[#0C0C0C] p-4 rounded-xl border border-[#222] space-y-2.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-slate-300 font-bold">{risk.category}</span>
                    <span className="text-amber-400 tabular-nums">
                      Nivel {risk.level}/10
                    </span>
                  </div>
                  <div className="w-full bg-[#1F1F1F] h-1.5 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-500 h-full"
                      style={{ width: `${Math.min(100, risk.level * 10)}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {risk.mitigation}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-[#0C0C0C] border border-dashed border-[#262626] rounded-2xl p-12 text-center space-y-3">
          <Compass className="w-10 h-10 text-slate-500 mx-auto" />
          <p className="text-sm text-slate-400">
            Presiona “Generar informe” para consultar al servidor de Leo con tu perfil seleccionado.
          </p>
        </div>
      )}
    </div>
  );
};
