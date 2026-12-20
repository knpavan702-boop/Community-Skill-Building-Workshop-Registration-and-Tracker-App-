import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import type { WorkshopCategory } from '../types';

interface WorkshopImageProps {
  src: string;
  title: string;
  category: WorkshopCategory | string;
  className?: string;
}

export function WorkshopImage({ src, title, category, className = 'w-full h-44 object-cover' }: WorkshopImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-slate-100 border-b border-slate-200 flex flex-col items-center justify-center px-4 text-center ${className}`}
      >
        <BookOpen className="w-6 h-6 text-slate-400 mb-1.5" />
        <span className="text-xs font-medium text-slate-600 line-clamp-1">{category}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={`${title} community workshop`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
