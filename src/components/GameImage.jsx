import React, { useEffect, useState } from 'react';
import { BrainCircuit, Bone, Cpu, Eye, Footprints, Hand, HeartPulse, MapPinned, ShieldHalf, UserRound } from 'lucide-react';
import { useApp } from '../context/AppContext';
import WeaponIcon from './WeaponIcon';

const SLOT_ICONS = {
  'Operating System': Cpu,
  Face: Eye,
  'Frontal Cortex': BrainCircuit,
  Skeleton: Bone,
  Integumentary: ShieldHalf,
  Legs: Footprints,
  Arms: Hand,
  Circulatory: HeartPulse,
};

function Fallback({ type, item, size }) {
  const cls = size === 'sm' ? 'h-6 w-6' : 'h-16 w-16';
  if (type === 'weapons') {
    return (
      <WeaponIcon
        category={item.category}
        className={size === 'sm' ? 'h-auto w-3/5 text-ink-secondary' : 'h-auto w-2/3 max-w-[260px] text-ink-secondary'}
      />
    );
  }
  const Icon = type === 'cyberware' ? SLOT_ICONS[item.slot] || Cpu : type === 'characters' ? UserRound : MapPinned;
  return <Icon className={`${cls} text-graphite-500`} strokeWidth={1.25} aria-hidden="true" />;
}

/**
 * Показує скриншот із public/images/<type>/<item.image>.*
 * Поки файлу немає, на його місці силует, тому сторінка завжди виглядає завершеною.
 */
export default function GameImage({ type, item, variant = '', size = 'lg', className = '', alt }) {
  const { media } = useApp();
  const url = media[type]?.[item.image + variant];
  const [broken, setBroken] = useState(false);
  // Зброя й імпланти вирізані з тла: показуємо їх цілком на освітленій підкладці.
  const cutout = !variant && (type === 'weapons' || type === 'cyberware');
  useEffect(() => {
    setBroken(false);
  }, [url]);

  return (
    <span className={`relative flex items-center justify-center overflow-hidden ${url ? 'image-stage' : 'bg-graphite-850'} ${className}`}>
      {url && !broken ? (
        <img
          src={url}
          alt={alt ?? item.titleUa ?? item.nameUa ?? item.name}
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
          className={`absolute inset-0 h-full w-full ${cutout ? `object-contain ${size === 'sm' ? 'p-1' : 'p-4'}` : 'object-cover'}`}
          style={cutout ? undefined : { objectPosition: item.imageFocus || '50% 50%' }}
        />
      ) : (
        <Fallback type={type} item={item} size={size} />
      )}
    </span>
  );
}

export function useHasImage(type, slug) {
  return Boolean(useApp().media[type]?.[slug]);
}
