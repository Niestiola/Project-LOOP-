import { useState } from 'react';

interface AvatarProps {
  src?: string;
  name: string;
  initials: string;
  size?: 'sm' | 'md' | 'lg';
  tone?: 'primary' | 'secondary' | 'neutral';
}

export function Avatar({ src, name, initials, size = 'md', tone = 'primary' }: AvatarProps) {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === 'sm'
      ? 'w-7 h-7 text-[11px]'
      : size === 'lg'
      ? 'w-10 h-10 text-[13px]'
      : 'w-9 h-9 text-[12px]';

  const toneClass =
    tone === 'primary'
      ? 'bg-primary-fixed text-on-primary-fixed'
      : tone === 'secondary'
      ? 'bg-secondary-fixed text-on-secondary-fixed'
      : 'bg-surface-container-high text-on-surface';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-surface-container`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClass} ${toneClass} rounded-full font-display font-bold flex items-center justify-center shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
