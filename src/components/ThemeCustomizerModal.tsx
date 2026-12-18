import React from 'react';
import { Moon, Sun, X, Eye, Check, Palette, Music, Image as ImageIcon } from 'lucide-react';
import { CustomThemeSettings, ThemeMode, AccentColor } from '../types';

interface ThemeCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  themeSettings: CustomThemeSettings;
  setThemeSettings: React.Dispatch<React.SetStateAction<CustomThemeSettings>>;
  onCustomCoverChange?: (url: string | null) => void;
  onCustomAudioChange?: (url: string | null, title?: string) => void;
}

export const ThemeCustomizerModal: React.FC<ThemeCustomizerModalProps> = ({
  isOpen,
  onClose,
  themeSettings,
  setThemeSettings,
  onCustomCoverChange,
  onCustomAudioChange
}) => {
  if (!isOpen) return null;

  const modes: { id: ThemeMode; label: string; desc: string }[] = [
    { id: 'dark_oled', label: 'Oscuro OLED Negro Puro', desc: 'Máximo ahorro energético e impacto visual para pantallas OLED.' },
    { id: 'dark_twilight', label: 'Noche Elegante Twilight', desc: 'Tonalidades azuladas suaves ideadas para lectura nocturna prolongada.' },
    { id: 'sepia_reading', label: 'Sepia Lectura Relajante', desc: 'Tono cálido similar al papel impreso que reduce el brillo azul.' },
    { id: 'light_editorial', label: 'Luz Editorial Diurna', desc: 'Modo claro con alto contraste para entornos de alta luminosidad.' },
  ];

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onCustomCoverChange) return;
    const url = URL.createObjectURL(file);
    onCustomCoverChange(url);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !onCustomAudioChange) return;
    const url = URL.createObjectURL(file);
    const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
    onCustomAudioChange(url, cleanTitle);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/95 backdrop-blur-3xl animate-in fade-in duration-500">
      <div className="bg-[#0D0D0D] border border-[#1F1F1F] rounded-[2rem] max-w-lg w-full max-h-[90vh] overflow-y-auto p-8 shadow-[0_0_80px_rgba(0,0,0,0.8)] space-y-8 border-t-[#D4AF37]/50">
        <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-5">
          <div className="flex items-center gap-4">
            <Palette className="w-6 h-6 text-[#D4AF37]" />
            <h3 className="font-serif font-bold text-xl text-white tracking-tight">Sintonía del Nodo Leo</h3>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-[#161616] rounded-xl text-slate-500 hover:text-white transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Theme Modes */}
        <div className="space-y-4">
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] font-mono">
            Ambiente Cromático
          </label>

          <div className="grid grid-cols-1 gap-3">
            {modes.map((m) => {
              const isSelected = themeSettings.mode === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setThemeSettings({ ...themeSettings, mode: m.id })}
                  className={`p-5 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-4 ${
                    isSelected
                      ? 'bg-[#D4AF37]/5 border-[#D4AF37] text-white shadow-xl'
                      : 'bg-[#161616] border-[#1F1F1F] text-slate-500 hover:border-slate-700'
                  }`}
                >
                  <div>
                    <span className={`font-serif font-bold text-sm block ${isSelected ? 'text-white' : 'text-slate-400'}`}>{m.label}</span>
                    <span className="text-[10px] text-slate-600 leading-relaxed block mt-1 italic">{m.desc}</span>
                  </div>
                  {isSelected && <Check className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5 stroke-[3]" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Song Background & Entry Audio Customization */}
        {(onCustomCoverChange || onCustomAudioChange) && (
          <div className="space-y-3 pt-4 border-t border-[#1F1F1F]">
            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] font-mono flex items-center gap-2">
              <Music className="w-4 h-4 text-[#D4AF37]" />
              Fondo & Canción de Entrada (Mín. 10s, Sin Repetir)
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {onCustomCoverChange && (
                <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl bg-[#161616] border border-[#2A2A2A] hover:border-[#D4AF37]/50 cursor-pointer text-xs text-slate-300 transition-colors">
                  <ImageIcon className="w-4 h-4 text-[#D4AF37]" />
                  <span>Cambiar Imagen Fondo</span>
                  <input type="file" accept="image/*" onChange={handleCoverUpload} className="hidden" />
                </label>
              )}

              {onCustomAudioChange && (
                <label className="flex items-center justify-center gap-2 p-3.5 rounded-xl bg-[#161616] border border-[#2A2A2A] hover:border-[#D4AF37]/50 cursor-pointer text-xs text-slate-300 transition-colors">
                  <Music className="w-4 h-4 text-[#D4AF37]" />
                  <span>Subir Canción (MP3/WAV)</span>
                  <input type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
                </label>
              )}
            </div>
          </div>
        )}

        {/* Eye Strain Reduction Toggles */}
        <div className="space-y-4 pt-4 border-t border-[#1F1F1F]">
          <label className="block text-[10px] font-black text-slate-500 uppercase tracking-[0.3em] font-mono flex items-center gap-2">
            <Eye className="w-4 h-4 text-[#D4AF37]" />
            Ergonomía Neural
          </label>

          <div className="space-y-3">
            <label className="flex items-center justify-between p-4 rounded-2xl bg-[#161616] border border-[#1F1F1F] cursor-pointer group hover:border-[#D4AF37]/30 transition-all">
              <span className="text-xs text-slate-400 font-medium">Filtrado activo de luz azul</span>
              <input
                type="checkbox"
                checked={themeSettings.reduceEyeStrain}
                onChange={(e) => setThemeSettings({ ...themeSettings, reduceEyeStrain: e.target.checked })}
                className="w-5 h-5 rounded-lg border-[#333] bg-black text-[#D4AF37] focus:ring-offset-black focus:ring-[#D4AF37]"
              />
            </label>

            <label className="flex items-center justify-between p-4 rounded-2xl bg-[#161616] border border-[#1F1F1F] cursor-pointer group hover:border-[#D4AF37]/30 transition-all">
              <span className="text-xs text-slate-400 font-medium">Modo de alto contraste</span>
              <input
                type="checkbox"
                checked={themeSettings.highContrast}
                onChange={(e) => setThemeSettings({ ...themeSettings, highContrast: e.target.checked })}
                className="w-5 h-5 rounded-lg border-[#333] bg-black text-[#D4AF37] focus:ring-offset-black focus:ring-[#D4AF37]"
              />
            </label>
          </div>
        </div>

        <div className="pt-6 border-t border-[#1F1F1F]">
          <button
            onClick={onClose}
            className="w-full py-4 rounded-2xl bg-[#D4AF37] text-black font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-[#D4AF37]/20 hover:brightness-110 active:scale-95 transition-all"
          >
            Fijar Configuración
          </button>
        </div>
      </div>
    </div>
  );
};
