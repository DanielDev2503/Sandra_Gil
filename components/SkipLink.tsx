import React from 'react';

export default function SkipLink() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:inline-flex focus:items-center focus:px-4 focus:py-2.5 focus:rounded-lg focus:bg-[#4A3210] focus:text-[#FAF8F5] focus:text-sm focus:font-semibold focus:shadow-lg focus:outline-2 focus:outline-offset-2 focus:outline-[#D4A359]"
    >
      Saltar al contenido principal
    </a>
  );
}
