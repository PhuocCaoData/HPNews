import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ArticleImageMeta } from '../config/siteConfig';

interface EditorialMediaProps {
  media: ArticleImageMeta;
  aspectClass?: string;
  darkSurface?: boolean;
  className?: string;
}

export function EditorialMedia({
  media,
  aspectClass = 'aspect-[16/10]',
  darkSurface = false,
  className = '',
}: EditorialMediaProps) {
  const [imgError, setImgError] = useState(false);

  if (media.src && !imgError) {
    return (
      <div
        className={`relative overflow-hidden ${
          darkSurface ? 'bg-[#1D2027]' : 'bg-[#E6D9CE]'
        } ${aspectClass} ${className}`}
      >
        <img
          src={media.src}
          alt={media.alt}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center p-4 text-center ${
        darkSurface
          ? 'bg-[#1E222A] border border-[#51555C] text-[#A8AAAD]'
          : 'bg-[#F2DFCE] border border-[#CCC1B7] text-[#66605C]'
      } ${aspectClass} ${className}`}
    >
      <BarChart3 className="w-6 h-6 opacity-60 mb-2" aria-hidden="true" />
      <span className="font-serif text-xs font-bold tracking-wide">{media.label}</span>
    </div>
  );
}
