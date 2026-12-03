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
      {/* Velos atmosféricos suaves */}
      <div
        className="absolute -top-32 -left-32 w-[28rem] h-[28rem] rounded-full blur-3xl opacity-75"
        style={{ backgroundColor: veil }}
      />
      <div
        className="absolute -bottom-32 -right-32 w-[26rem] h-[26rem] rounded-full blur-3xl opacity-70"
        style={{ backgroundColor: veil2 ?? veil }}
      />

      {/* Ornamento esquina superior derecha */}
      <div
        className="absolute top-12 right-2 sm:right-8 w-44 h-44 sm:w-64 sm:h-64 opacity-[0.14]"
        style={{ color: accent }}
      >
        {ornament === 'olivo' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <path
              d="M170 25C130 55 95 100 65 165"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <ellipse cx="130" cy="48" rx="14" ry="7" transform="rotate(-25 130 48)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="145" cy="72" rx="14" ry="7" transform="rotate(15 145 72)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="105" cy="80" rx="14" ry="7" transform="rotate(-30 105 80)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="120" cy="108" rx="14" ry="7" transform="rotate(12 120 108)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="82" cy="116" rx="13" ry="6.5" transform="rotate(-28 82 116)" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="52" cy="42" r="2.5" fill="currentColor" />
            <path d="M52 28V56M38 42H66" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        )}

        {ornament === 'estrellas' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <path
              d="M135 30L140 48L158 53L140 58L135 76L130 58L112 53L130 48L135 30Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M80 70L83 80L93 83L83 86L80 96L77 86L67 83L77 80L80 70Z"
              stroke="currentColor"
              strokeWidth="1.4"
            />
            <path
              d="M70 138C70 128 79 120 90 120C93 111 102 105 112 105C125 105 136 115 136 127C144 128 150 134 150 142C150 150 143 156 134 156H84C76 156 70 148 70 138Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        )}

        {ornament === 'botanico' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <rect x="24" y="24" width="152" height="152" rx="4" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" />
            <path
              d="M160 35C130 68 110 105 90 165"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path d="M132 68C115 62 106 52 108 38C122 40 130 52 132 68Z" stroke="currentColor" strokeWidth="1.4" />
            <path d="M118 98C136 92 148 84 152 70C136 72 125 83 118 98Z" stroke="currentColor" strokeWidth="1.4" />
            <path d="M104 126C86 120 77 108 80 95C94 98 102 110 104 126Z" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        )}

        {ornament === 'laurel' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <path
              d="M150 35C158 80 132 136 82 162"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <ellipse cx="136" cy="54" rx="12" ry="6" transform="rotate(-40 136 54)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="160" cy="64" rx="12" ry="6" transform="rotate(20 160 64)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="126" cy="86" rx="12" ry="6" transform="rotate(-35 126 86)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="152" cy="96" rx="12" ry="6" transform="rotate(22 152 96)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="108" cy="118" rx="12" ry="6" transform="rotate(-30 108 118)" stroke="currentColor" strokeWidth="1.5" />
            <ellipse cx="134" cy="130" rx="12" ry="6" transform="rotate(25 134 130)" stroke="currentColor" strokeWidth="1.5" />
            <path d="M62 42L66 54L78 58L66 62L62 74L58 62L46 58L58 54L62 42Z" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        )}

        {ornament === 'chispas' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <path
              d="M135 28L141 47L160 53L141 59L135 78L129 59L110 53L129 47L135 28Z"
              stroke="currentColor"
              strokeWidth="1.6"
            />
            <path
              d="M65 90C85 75 110 78 122 98C134 118 152 122 170 112"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx="82" cy="52" r="5" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="156" cy="144" r="4" fill="currentColor" />
            <path d="M98 134L102 146L114 150L102 154L98 166L94 154L82 150L94 146L98 134Z" stroke="currentColor" strokeWidth="1.4" />
          </svg>
        )}

        {ornament === 'geometrico' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <rect x="40" y="28" width="132" height="132" stroke="currentColor" strokeWidth="1.25" />
            <rect x="64" y="52" width="84" height="84" stroke="currentColor" strokeWidth="1.25" />
            <line x1="24" y1="28" x2="172" y2="28" stroke="currentColor" strokeWidth="1" />
            <line x1="172" y1="28" x2="172" y2="176" stroke="currentColor" strokeWidth="1" />
            <circle cx="106" cy="94" r="18" stroke="currentColor" strokeWidth="1.25" />
          </svg>
        )}

        {ornament === 'hojas' && (
          <svg viewBox="0 0 200 200" fill="none" className="w-full h-full">
            <path
              d="M158 36C116 52 84 96 68 158"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M148 48C122 48 106 64 102 88C126 84 142 68 148 48Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <path
              d="M112 96C88 96 74 110 70 132C92 128 106 114 112 96Z"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle cx="52" cy="54" r="14" stroke="currentColor" strokeWidth="1.2" strokeDasharray="3 3" />
          </svg>
        )}
      </div>

      {/* Ornamento sutil inferior izquierdo */}
      <div
        className="hidden sm:block absolute bottom-6 left-4 w-36 h-36 opacity-[0.1]"
        style={{ color: accent }}
      >
        <svg viewBox="0 0 120 120" fill="none" className="w-full h-full">
          <circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="60" cy="60" r="24" stroke="currentColor" strokeWidth="1" />
        </svg>
      </div>
    </div>
  );
}
