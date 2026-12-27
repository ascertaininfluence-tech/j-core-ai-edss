'use client';

import Image from 'next/image';

interface BrandLogoProps {
  variant?: 'emblem' | 'full';
  className?: string;
  priority?: boolean;
}

const LOGO_SRC = '/assets/aistudio/image_6ef1fa90_6b824787.jpg';

export default function BrandLogo({
  variant = 'emblem',
  className = '',
  priority = false,
}: BrandLogoProps) {
  if (variant === 'full') {
    return (
      <div
        className={`relative aspect-[11/4] overflow-hidden bg-white select-none ${className}`}
      >
        <Image
          src={LOGO_SRC}
          alt="J-Core AI EDSS — Enterprise Decision Support System"
          width={1408}
          height={768}
          priority={priority}
          referrerPolicy="no-referrer"
          className="absolute left-1/2 top-1/2 w-[154%] h-[231%] max-w-none -translate-x-[50.1%] -translate-y-1/2 pointer-events-none"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-square overflow-hidden bg-white select-none ${className}`}
    >
      <Image
        src={LOGO_SRC}
        alt="J-Core AI EDSS Logo"
        width={1408}
        height={768}
        priority={priority}
        referrerPolicy="no-referrer"
        className="absolute left-1/2 top-1/2 w-[443.67%] h-[242%] max-w-none -translate-x-[28.45%] -translate-y-1/2 pointer-events-none"
      />
    </div>
  );
}
