import React from 'react';

export const ZitoshopLogo: React.FC<{ size?: number; className?: string }> = ({
  size = 28,
  className = '',
}) => {
  return (
    <div className={`flex items-center gap-2 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id="zitoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="50%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
          <linearGradient id="zitoAccent" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
        </defs>

        {/* Outer Rounded Container */}
        <rect width="40" height="40" rx="9" fill="#18181b" stroke="#3f3f46" strokeWidth="1.5" />
        
        {/* Geometric Stylized 'Z' with creative facets */}
        <path
          d="M 10 12 L 30 12 L 18 24 L 30 24 L 30 28 L 10 28 L 22 16 L 10 16 Z"
          fill="url(#zitoGrad)"
        />
        
        {/* Accent Diamond Dot */}
        <polygon points="31,10 34,13 31,16 28,13" fill="url(#zitoAccent)" />
      </svg>
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1">
          <span className="font-extrabold text-base tracking-tight text-zinc-100 font-sans">
            Zito<span className="text-cyan-400">shop</span>
          </span>
          <span className="px-1.5 py-0.2 bg-violet-600/30 border border-violet-500/40 text-violet-300 text-[10px] font-semibold rounded">
            v1.0 MVP
          </span>
        </div>
        <span className="text-[9px] text-zinc-400 font-medium tracking-wide">
          Pro Web Photo Studio
        </span>
      </div>
    </div>
  );
};
