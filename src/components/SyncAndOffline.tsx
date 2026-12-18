import React from 'react';
import {
  Globe,
  CheckCircle2,
  HardDrive,
  Laptop,
} from 'lucide-react';
import { LEO_STICKER_SRC } from './LeoSticker';

interface SyncAndOfflineProps {
  isOnline: boolean;
  setIsOnline: (online: boolean) => void;
  cachedArticlesCount: number;
}

export const SyncAndOffline: React.FC<SyncAndOfflineProps> = ({
  isOnline,
  setIsOnline,
  cachedArticlesCount,
}) => {
  return (
    <div className="space-y-8">
      <div className="bg-[#0B0B0B]/90 border border-[#1F1F1F] rounded-2xl p-6 md:p-8 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.2em] text-amber-300">
              Almacenamiento Local y Estado DEMO
            </p>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-white">
              Estado Local del Navegador (DEMO)
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Tu historial de conversaciones, memoria editable de Leo y preferencia de voz se guardan localmente en este navegador (localStorage). La vista multidispositivo es una referencia DEMO.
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
            <div className="flex items-center gap-2">
              <HardDrive className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-serif font-bold text-lg text-white">
                Persistencia real en este navegador
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setIsOnline(!isOnline)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border ${
                isOnline
                  ? 'bg-emerald-950/30 text-emerald-300 border-emerald-500/30'
                  : 'bg-amber-950/30 text-amber-300 border-amber-500/30'
              }`}
            >
              {isOnline ? 'En línea' : 'Sin red (DEMO)'}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-[#0B0B0B] p-4 rounded-xl border border-[#222]">
              <span className="text-xs text-slate-400 block">Notas cargadas (DEMO)</span>
              <span className="text-2xl font-serif font-bold text-[#D4AF37] tabular-nums">
                {cachedArticlesCount}
              </span>
            </div>
            <div className="bg-[#0B0B0B] p-4 rounded-xl border border-[#222]">
              <span className="text-xs text-slate-400 block">Historial y Memoria</span>
              <span className="text-lg font-serif font-bold text-emerald-400">
                localStorage activo
              </span>
            </div>
          </div>

          <ul className="space-y-2.5 text-xs text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Conversaciones y memoria editable guardadas localmente en este equipo.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>Herramientas locales (Canvas PNG, WebM, HTML sandbox, Código limpio) operan sin servidor.</span>
            </li>
          </ul>
        </div>

        <div className="bg-[#141414] border border-[#242424] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-[#1F1F1F] pb-3">
            <div className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#D4AF37]" />
              <h2 className="font-serif font-bold text-lg text-white">
                Sincronía en la nube
              </h2>
            </div>
            <span className="text-xs font-mono text-amber-300">DEMO</span>
          </div>

          <div className="bg-[#0B0B0B] p-5 rounded-xl border border-[#222] space-y-3">
            <div className="flex items-center gap-3">
              <Laptop className="w-5 h-5 text-[#D4AF37]" />
              <div>
                <p className="text-sm font-bold text-white">Este navegador</p>
                <p className="text-xs text-slate-400">
                  Los datos se conservan en el almacenamiento local de este dispositivo. No existe sincronización remota en tiempo real con otros equipos en esta edición.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
