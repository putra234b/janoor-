import React, { useState } from 'react';
import { Coffee } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackSubtitle?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackLabel,
  fallbackSubtitle,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full bg-[#EFE5D7] flex flex-col items-center justify-center p-6 text-center select-none grain-surface"
        role="img"
        aria-label={alt}
      >
        <div className="w-10 h-10 rounded-full border border-[#C8B29A] flex items-center justify-center mb-3 text-[#634431]">
          <Coffee className="w-4 h-4 stroke-[1.5]" />
        </div>
        <span className="font-editorial italic text-xl text-[#2B211D] leading-tight max-w-[180px]">
          {fallbackLabel || alt}
        </span>
        {fallbackSubtitle && (
          <span className="text-[11px] text-[#6E5A4D] mt-1 tracking-wide">
            {fallbackSubtitle}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
};
