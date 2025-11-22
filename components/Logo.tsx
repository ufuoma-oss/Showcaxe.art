
import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  theme?: 'light' | 'dark';
  showText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className = '', size = 'md', theme = 'light', showText = true }) => {
  // Adjusted gaps to be tighter (Showcaxe is not distance away)
  const containerSize = {
    sm: 'h-8 gap-1.5',
    md: 'h-10 gap-2',
    lg: 'h-16 gap-3',
    xl: 'h-24 gap-4'
  }[size];

  const textSize = {
    sm: 'text-xl',
    md: 'text-3xl',
    lg: 'text-5xl',
    xl: 'text-7xl'
  }[size];

  const textColor = theme === 'light' ? '#000000' : '#FFFFFF';

  return (
    <div className={`flex items-center ${containerSize} ${className} select-none`}>
      {/* 
         Magic Focus Icon:
         Combines a "Viewfinder/Frame" (Studio/Camera vibe) 
         with a central "Sparkle" (Edit/AI vibe).
      */}
      <svg 
        viewBox="0 0 100 100" 
        className="h-full w-auto aspect-square overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="brandGradient" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#000000" /> {/* Black (Structure) */}
            <stop offset="100%" stopColor="#FF5733" /> {/* Brand Accent (Magic) */}
          </linearGradient>
        </defs>
        
        {/* The Frame (Camera/Studio Focus) */}
        <path
          d="M30 20 H25 Q15 20 15 30 V35 M15 65 V70 Q15 80 25 80 H30 M70 80 H75 Q85 80 85 70 V65 M85 35 V30 Q85 20 75 20 H70"
          stroke="url(#brandGradient)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* The Sparkle (AI/Magic/Edit) */}
        <path
          d="M50 32 Q 55 45 68 50 Q 55 55 50 68 Q 45 55 32 50 Q 45 45 50 32"
          fill="url(#brandGradient)"
          stroke="none"
        />
      </svg>

      {/* Wordmark */}
      {showText && (
        <span 
          className={`font-sans font-bold tracking-tight ${textSize}`}
          style={{ 
              color: textColor, 
              fontFamily: "'Inter', sans-serif",
              lineHeight: 1,
              position: 'relative',
              top: '0' // Perfectly centered alignment
          }}
        >
          showcaxe
        </span>
      )}
    </div>
  );
};

export default Logo;
