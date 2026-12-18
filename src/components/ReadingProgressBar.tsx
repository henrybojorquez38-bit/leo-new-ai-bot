import React, { useState, useEffect } from 'react';

interface ReadingProgressBarProps {
  targetId?: string;
}

export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({ targetId }) => {
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      let currentProgress = 0;

      if (targetId) {
        const element = document.getElementById(targetId);
        if (element) {
          const totalHeight = element.scrollHeight - element.clientHeight;
          if (totalHeight > 0) {
            currentProgress = (element.scrollTop / totalHeight) * 100;
          }
        }
      } else {
        const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
        if (totalHeight > 0) {
          currentProgress = (window.scrollY / totalHeight) * 100;
        }
      }

      setScrollProgress(Math.min(100, Math.max(0, currentProgress)));
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    // Also check if targetId container scroll exists
    let targetEl: HTMLElement | null = null;
    if (targetId) {
      targetEl = document.getElementById(targetId);
      targetEl?.addEventListener('scroll', handleScroll, { passive: true });
    }

    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
      targetEl?.removeEventListener('scroll', handleScroll);
    };
  }, [targetId]);

  return (
    <div className="sticky top-0 z-40 w-full bg-[#0D0D0D]/95 backdrop-blur-2xl border-b border-[#1F1F1F]">
      <div className="h-[2px] w-full bg-[#1A1A1A] relative overflow-hidden">
        <div
          className="h-full bg-[#D4AF37] transition-all duration-300 ease-out shadow-[0_0_15px_rgba(212,175,55,0.4)]"
          style={{ width: `${scrollProgress}%` }}
        />
      </div>
      <div className="flex items-center justify-between px-6 md:px-10 py-1.5 text-[10px] text-slate-400 font-mono uppercase tracking-[0.2em] bg-[#0D0D0D]">
        <span>Progreso de lectura · The Daily LEO</span>
        <span className="text-[#D4AF37] tabular-nums">
          {Math.round(scrollProgress)}%
        </span>
      </div>
    </div>
  );
};
