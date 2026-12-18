import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play, X, Disc3 } from 'lucide-react';
import { createEntrySongWavUrl } from '../utils/entrySongGenerator';

interface EntryAudioPlayerProps {
  coverImageUrl: string;
  customAudioUrl?: string | null;
  songTitle?: string;
}

const ENTRY_MIN_DURATION_SECONDS = 12;

export const EntryAudioPlayer: React.FC<EntryAudioPlayerProps> = ({
  coverImageUrl,
  customAudioUrl,
  songTitle = 'Echoes of the Archive'
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const generatedUrlRef = useRef<string | null>(null);
  const hasStartedOnceRef = useRef(false);
  const hasFinishedRef = useRef(false);

  const [status, setStatus] = useState<'idle' | 'awaiting_gesture' | 'playing' | 'finished'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(ENTRY_MIN_DURATION_SECONDS);

  useEffect(() => {
    if (hasFinishedRef.current) return;

    const audioSrc = customAudioUrl || createEntrySongWavUrl(ENTRY_MIN_DURATION_SECONDS);
    if (!customAudioUrl) {
      generatedUrlRef.current = audioSrc;
    }

    const audio = new Audio(audioSrc);
    audio.loop = false;
    audio.volume = 0.72;
    audioRef.current = audio;

    let stopTimer: number | undefined;

    const cleanupGestureListeners = () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };

    const finishPlayback = () => {
      if (hasFinishedRef.current) return;
      hasFinishedRef.current = true;
      cleanupGestureListeners();
      if (stopTimer) window.clearTimeout(stopTimer);
      audio.pause();
      setStatus('finished');
    };

    const startEntryPlayback = async () => {
      if (hasStartedOnceRef.current || hasFinishedRef.current) return;
      try {
        await audio.play();
        hasStartedOnceRef.current = true;
        cleanupGestureListeners();
        setStatus('playing');

        // For custom longer tracks, ensure at least 10-12 seconds play once without repeating
        const targetCapMs = Math.max(10500, Math.min(15000, (audio.duration && isFinite(audio.duration) ? audio.duration : ENTRY_MIN_DURATION_SECONDS) * 1000));
        if (customAudioUrl && audio.duration && audio.duration > 15) {
          stopTimer = window.setTimeout(() => {
            // Smooth 1s fade out before stopping
            const fadeInterval = window.setInterval(() => {
              if (audio.volume > 0.08) {
                audio.volume = Math.max(0, audio.volume - 0.08);
              } else {
                window.clearInterval(fadeInterval);
                finishPlayback();
              }
            }, 80);
          }, targetCapMs - 1000);
        }
      } catch {
        // Browser blocked autoplay until user gesture
        setStatus('awaiting_gesture');
      }
    };

    function handleFirstGesture() {
      if (!hasStartedOnceRef.current && !hasFinishedRef.current) {
        startEntryPlayback();
      }
    }

    const onLoadedMetadata = () => {
      if (audio.duration && isFinite(audio.duration)) {
        setDuration(customAudioUrl && audio.duration > 15 ? 15 : Math.ceil(audio.duration));
      }
    };

    const onTimeUpdate = () => {
      setElapsed(Math.floor(audio.currentTime));
    };

    const onEnded = () => {
      finishPlayback();
    };

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);

    // Arm one-time interaction listeners in case autoplay is blocked
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });

    // Attempt immediate entry playback once
    startEntryPlayback();

    return () => {
      cleanupGestureListeners();
      if (stopTimer) window.clearTimeout(stopTimer);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.pause();
      if (generatedUrlRef.current) {
        URL.revokeObjectURL(generatedUrlRef.current);
        generatedUrlRef.current = null;
      }
    };
  }, [customAudioUrl]);

  const handleManualPlay = async () => {
    if (!audioRef.current || hasFinishedRef.current) return;
    try {
      await audioRef.current.play();
      hasStartedOnceRef.current = true;
      setStatus('playing');
    } catch {
      // Ignore if still blocked
    }
  };

  const handleStopAndDismiss = () => {
    hasFinishedRef.current = true;
    hasStartedOnceRef.current = true;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setStatus('finished');
  };

  if (status === 'finished' || status === 'idle') {
    return null;
  }

  const progressPct = Math.min(100, Math.round((elapsed / Math.max(1, duration)) * 100));

  return (
    <div className="fixed bottom-6 left-6 z-50 max-w-xs w-full sm:w-auto">
      <div className="hologram-card rounded-2xl p-3.5 pr-4 flex items-center gap-3.5 shadow-[0_12px_40px_rgba(0,0,0,0.85)] border border-[#D4AF37]/40">
        {/* Song Cover Artwork Thumbnail */}
        <div className="relative w-11 h-11 rounded-xl overflow-hidden shrink-0 border border-[#D4AF37]/40 bg-[#121212]">
          <img
            src={coverImageUrl}
            alt={songTitle}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover ${status === 'playing' ? 'scale-105 transition-transform duration-1000' : ''}`}
          />
          <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
            <Disc3 className={`w-4 h-4 text-[#D4AF37] ${status === 'playing' ? 'animate-spin' : ''}`} />
          </div>
        </div>

        {/* Info & Progress */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-serif font-semibold text-white truncate">
              {songTitle}
            </p>
            <span className="text-[10px] font-mono tabular-nums text-[#D4AF37] shrink-0">
              {status === 'playing' ? `${String(elapsed).padStart(2, '0')}s / ${duration}s` : `${duration}s`}
            </span>
          </div>

          {status === 'awaiting_gesture' ? (
            <button
              onClick={handleManualPlay}
              className="flex items-center gap-1.5 text-[11px] font-mono text-cyan-300 hover:text-[#D4AF37] transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Reproducir tono de entrada</span>
            </button>
          ) : (
            <div className="space-y-1">
              <div className="h-1 w-full bg-[#222] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#D4AF37] to-cyan-400 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="text-[10px] font-mono text-slate-400 truncate">
                Tono de entrada · reproducción única
              </p>
            </div>
          )}
        </div>

        {/* Mute / Dismiss */}
        <button
          onClick={handleStopAndDismiss}
          title={status === 'playing' ? 'Silenciar tono de entrada' : 'Cerrar'}
          className="w-8 h-8 rounded-lg bg-[#1A1A1A] hover:bg-[#262626] border border-[#2D2D2D] flex items-center justify-center text-slate-400 hover:text-white transition-colors shrink-0"
        >
          {status === 'playing' ? <VolumeX className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
