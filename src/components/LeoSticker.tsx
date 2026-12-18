import React from 'react';

export const LEO_STICKER_SRC =
  '/assets/aistudio/Meta_AI_leo_new_ai_bot_cutout_20261218_042838_87c1bb96.png';

interface LeoStickerProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  tilt?: 'left' | 'right' | 'none';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<LeoStickerProps['size']>, string> = {
  xs: 'w-12 h-12',
  sm: 'w-16 h-16',
  md: 'w-24 h-24',
  lg: 'w-28 h-28 md:w-32 md:h-32',
};

const TILT_CLASSES: Record<NonNullable<LeoStickerProps['tilt']>, string> = {
  left: '-rotate-3 hover:rotate-0',
  right: 'rotate-3 hover:rotate-0',
  none: 'rotate-0',
};

export const LeoSticker: React.FC<LeoStickerProps> = ({
  size = 'md',
  tilt = 'right',
  className = '',
}) => {
  return (
    <img
      src={LEO_STICKER_SRC}
      alt="Sticker Leo new AI bot"
      referrerPolicy="no-referrer"
      draggable={false}
      className={`leo-sticker object-contain select-none shrink-0 transition-transform duration-300 ease-out hover:scale-105 ${SIZE_CLASSES[size]} ${TILT_CLASSES[tilt]} ${className}`}
    />
  );
};
