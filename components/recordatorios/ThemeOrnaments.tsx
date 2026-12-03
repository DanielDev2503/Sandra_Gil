import React from 'react';
import type { OrnamentType } from '@/lib/recordatorios-themes';

interface ThemeOrnamentsProps {
  ornament: OrnamentType;
  accent: string;
  veil: string;
  veil2?: string;
}

export default function ThemeOrnaments({
  ornament,
  accent,
  veil,
  veil2,
}: ThemeOrnamentsProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden select-none z-0"
    >
      {/* Lavado atmosférico superior editorial */}
      <div
        className="absolute inset-x-0 top-0 h-80 opacity-85"
        style={{
          background: veil2
            ? `linear-gradient(135deg, ${veil} 0%, ${veil2} 48%, transparent 85%)`
            : `linear-gradient(180deg, ${veil} 0%, transparent 100%)`,
        }}
      />

      {/* Motivo lineal fino en margen superior derecho */}
      <div
        className="hidden sm:block absolute top-14 right-6 w-40 h-40 opacity-[0.13]"
        style={{ color: accent }}
      >
        {ornament === 'olivo' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path
              d="M156 22C122 48 92 88 64 148"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <ellipse cx="122" cy="44" rx="12" ry="5.5" transform="rotate(-24 122 44)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="136" cy="66" rx="12" ry="5.5" transform="rotate(14 136 66)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="98" cy="74" rx="12" ry="5.5" transform="rotate(-28 98 74)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="112" cy="98" rx="11" ry="5" transform="rotate(12 112 98)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="78" cy="108" rx="11" ry="5" transform="rotate(-26 78 108)" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}

        {ornament === 'estrellas' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path
              d="M126 24L130 39L145 43L130 47L126 62L122 47L107 43L122 39L126 24Z"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M78 60L80 68L88 70L80 72L78 80L76 72L68 70L76 68L78 60Z"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M68 124C68 115 76 108 86 108C89 100 97 95 106 95C118 95 128 104 128 115C135 116 140 121 140 128C140 135 134 140 126 140H80C73 140 68 133 68 124Z"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        )}

        {ornament === 'botanico' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path
              d="M148 28C122 58 104 94 86 148"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <path d="M122 58C107 52 99 44 101 32C113 34 120 44 122 58Z" stroke="currentColor" strokeWidth="1" />
            <path d="M110 86C126 81 137 73 141 61C126 63 116 73 110 86Z" stroke="currentColor" strokeWidth="1" />
            <path d="M98 112C82 106 74 96 76 84C89 87 96 98 98 112Z" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}

        {ornament === 'laurel' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path
              d="M140 28C146 70 124 120 78 144"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <ellipse cx="126" cy="46" rx="10" ry="5" transform="rotate(-38 126 46)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="148" cy="56" rx="10" ry="5" transform="rotate(20 148 56)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="116" cy="76" rx="10" ry="5" transform="rotate(-34 116 76)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="140" cy="86" rx="10" ry="5" transform="rotate(22 140 86)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="98" cy="106" rx="10" ry="5" transform="rotate(-28 98 106)" stroke="currentColor" strokeWidth="1" />
            <ellipse cx="122" cy="116" rx="10" ry="5" transform="rotate(24 122 116)" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}

        {ornament === 'chispas' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path
              d="M126 24L131 41L148 46L131 51L126 68L121 51L104 46L121 41L126 24Z"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M58 84C76 70 100 72 112 90C124 108 140 112 156 102"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <circle cx="74" cy="48" r="4" stroke="currentColor" strokeWidth="1" />
            <path d="M90 120L93 130L103 133L93 136L90 146L87 136L77 133L87 130L90 120Z" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}

        {ornament === 'geometrico' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path d="M36 22H158V144" stroke="currentColor" strokeWidth="1" />
            <path d="M64 38H142V116" stroke="currentColor" strokeWidth="1" />
            <line x1="92" y1="54" x2="126" y2="54" stroke="currentColor" strokeWidth="1" />
            <line x1="126" y1="54" x2="126" y2="88" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}

        {ornament === 'hojas' && (
          <svg viewBox="0 0 180 180" fill="none" className="w-full h-full">
            <path
              d="M146 30C108 46 80 86 64 142"
              stroke="currentColor"
              strokeWidth="1"
              strokeLinecap="round"
            />
            <path
              d="M136 42C112 42 98 56 94 78C116 74 130 60 136 42Z"
              stroke="currentColor"
              strokeWidth="1"
            />
            <path
              d="M104 86C82 86 70 98 66 118C86 114 98 102 104 86Z"
              stroke="currentColor"
              strokeWidth="1"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
