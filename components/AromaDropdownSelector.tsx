'use client';

import React, { useState, useRef, useEffect, useMemo, useId } from 'react';
import { ChevronDown, Check, Wind, Droplets, Search, X } from 'lucide-react';
import {
  AROMA_FAMILIES,
  formatAromaLabel,
  getAromaFamily,
  getAromaProfile,
  type AromaFamilyId,
} from '@/lib/aromas';

interface AromaDropdownSelectorProps {
  aromas: string[];
  selectedAroma: string;
  onSelectAroma: (aroma: string) => void;
  productName?: string;
  isJabon?: boolean;
  tipoProducto?: string | null;
  showNotice?: boolean;
  showOlfactoryCard?: boolean;
  className?: string;
}

export default function AromaDropdownSelector({
  aromas,
  selectedAroma,
  onSelectAroma,
  isJabon = false,
  tipoProducto = null,
  className = '',
}: AromaDropdownSelectorProps) {
  const getTipoNombreSingular = () => {
    const norm = tipoProducto?.toLowerCase();
    if (norm === 'jabon' || isJabon) return 'Jabón';
    if (norm === 'pebetero') return 'Pebetero';
    if (norm === 'waxmell') return 'Wax Melt';
    return 'Vela';
  };
  const baseId = useId();
  const labelId = `${baseId}-label`;
  const listboxId = `${baseId}-listbox`;
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFamily, setActiveFamily] = useState<'all' | AromaFamilyId>('all');
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Handle Escape to close from anywhere inside the open popover
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && isOpen) {
        event.preventDefault();
        setIsOpen(false);
        buttonRef.current?.focus();
      }
    }

    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const activeProfile = getAromaProfile(selectedAroma);
  const activeFamilyMeta = getAromaFamily(selectedAroma);

  // Filter aromas based on family tab + search query
  const filteredAromas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return aromas.filter((a) => {
      if (activeFamily !== 'all' && getAromaFamily(a).id !== activeFamily) {
        return false;
      }
      if (!q) return true;
      const profile = getAromaProfile(a);
      return (
        a.toLowerCase().includes(q) ||
        formatAromaLabel(a).toLowerCase().includes(q) ||
        (profile.tag && profile.tag.toLowerCase().includes(q)) ||
        (profile.mood && profile.mood.toLowerCase().includes(q)) ||
        (profile.top && profile.top.toLowerCase().includes(q))
      );
    });
  }, [aromas, searchQuery, activeFamily]);

  const effectiveActiveIndex =
    filteredAromas.length === 0
      ? -1
      : activeIndex >= 0 && activeIndex < filteredAromas.length
        ? activeIndex
        : 0;

  const activeOptionId =
    isOpen && effectiveActiveIndex >= 0
      ? `${baseId}-option-${effectiveActiveIndex}`
      : undefined;

  // Scroll active option into view during keyboard navigation
  useEffect(() => {
    if (!isOpen || effectiveActiveIndex < 0) return;
    const activeEl = optionRefs.current[effectiveActiveIndex];
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isOpen, effectiveActiveIndex]);

  const handleSelectOption = (aroma: string) => {
    onSelectAroma(aroma);
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const handleComboboxKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (filteredAromas.length === 0) return;
      setActiveIndex((prev) =>
        prev < 0 || prev >= filteredAromas.length - 1 ? 0 : prev + 1
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (filteredAromas.length === 0) return;
      setActiveIndex((prev) =>
        prev <= 0 ? filteredAromas.length - 1 : prev - 1
      );
    } else if (event.key === 'Home') {
      event.preventDefault();
      if (filteredAromas.length === 0) return;
      setActiveIndex(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      if (filteredAromas.length === 0) return;
      setActiveIndex(filteredAromas.length - 1);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (effectiveActiveIndex >= 0 && filteredAromas[effectiveActiveIndex]) {
        handleSelectOption(filteredAromas[effectiveActiveIndex]);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      setIsOpen(false);
      buttonRef.current?.focus();
    }
  };

  const liveStatusMessage =
    filteredAromas.length === 0
      ? 'No se encontraron aromas'
      : filteredAromas.length === 1
        ? '1 aroma disponible'
        : `${filteredAromas.length} aromas disponibles`;

  return (
    <div className={`space-y-3 font-sans ${className}`} ref={dropdownRef}>
      {/* ── DROPDOWN MENU SELECTOR ── */}
      <div className="bg-white rounded-xl border border-stone-200/90 p-3.5 sm:p-4 shadow-xs space-y-2 relative">
        <label
          id={labelId}
          className="text-xs font-bold uppercase tracking-wider text-stone-800 flex items-center justify-between"
        >
          <span className="flex items-center gap-1.5">
            <Wind className="w-4 h-4 text-brand-gold shrink-0" aria-hidden="true" />
            <span>
              {`Selecciona el Aroma de tu ${getTipoNombreSingular()} (${aromas.length} disponibles):`}
            </span>
          </span>
        </label>

        {/* Dropdown Trigger Button */}
        <div className="relative">
          <button
            ref={buttonRef}
            type="button"
            onClick={() => {
              if (!isOpen) {
                setSearchQuery('');
                setActiveFamily('all');
                const selectedIdx = aromas.indexOf(selectedAroma);
                setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
                setIsOpen(true);
              } else {
                setIsOpen(false);
              }
            }}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listboxId : undefined}
            aria-describedby={labelId}
            className={`
              w-full min-h-[48px] sm:min-h-[52px] px-3.5 sm:px-4 py-2.5 rounded-xl text-left
              flex items-center justify-between gap-2.5
              border transition-all duration-200 cursor-pointer
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:ring-offset-2 focus-visible:border-brand-gold
              ${isOpen
                ? 'border-brand-gold bg-amber-50/40 shadow-sm ring-2 ring-brand-gold/20'
                : 'border-stone-300/80 bg-white hover:border-brand-gold/60 hover:bg-stone-50/50 shadow-xs'
              }
            `}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-amber-100/60 text-brand-gold flex items-center justify-center shrink-0 border border-amber-200/40">
                <Droplets className="w-4 h-4 text-brand-gold" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-semibold text-stone-900 truncate">
                    {formatAromaLabel(selectedAroma)}
                  </span>
                  <span className="text-[10px] font-medium bg-[#F4EFE6] text-[#5C4018] px-1.5 py-0.5 rounded text-nowrap border border-[#B88A32]/25">
                    {activeFamilyMeta.label}
                  </span>
                </div>
                <p className="text-[11px] text-stone-500 truncate font-light">
                  {activeProfile.mood}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-stone-400 shrink-0 ml-2">
              <span className="text-[11px] text-brand-gold font-medium hidden sm:inline">
                {isOpen ? 'Cerrar' : 'Cambiar aroma'}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`w-4 h-4 transition-transform duration-200 text-stone-500 ${
                  isOpen ? 'rotate-180 text-brand-gold' : ''
                }`}
              />
            </div>
          </button>

          {/* Combobox Disclosure Popover */}
          {isOpen && (
            <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden max-h-[360px] flex flex-col divide-y divide-stone-100 animate-in fade-in zoom-in-95 duration-150">
              {/* Header + Search combobox + Family filter chips (outside role="listbox") */}
              <div className="p-2.5 bg-[#FAF8F5] border-b border-stone-100 space-y-2 shrink-0">
                <div className="flex items-center justify-between text-[11px] text-stone-500 font-medium px-1">
                  <span>Fragancias botánicas ({aromas.length})</span>
                  <span className="text-brand-gold font-semibold">Elige 1</span>
                </div>
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    ref={searchInputRef}
                    type="text"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={isOpen}
                    aria-controls={listboxId}
                    aria-activedescendant={activeOptionId}
                    aria-label="Buscar aroma"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setActiveIndex(0);
                    }}
                    onKeyDown={handleComboboxKeyDown}
                    placeholder="Buscar aroma (ej. lavanda, coco, vainilla)..."
                    className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-stone-200 rounded-lg text-stone-800 placeholder:text-stone-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-gold focus-visible:border-brand-gold"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      aria-label="Limpiar búsqueda"
                      onClick={() => {
                        setSearchQuery('');
                        setActiveIndex(0);
                        searchInputRef.current?.focus();
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 p-0.5 cursor-pointer rounded"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5" role="group" aria-label="Filtrar por familia olfativa">
                  <button
                    type="button"
                    aria-pressed={activeFamily === 'all'}
                    onClick={() => {
                      setActiveFamily('all');
                      setActiveIndex(0);
                    }}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                      activeFamily === 'all'
                        ? 'bg-[#4A3210] text-white'
                        : 'bg-white border border-stone-200 text-stone-600 hover:border-[#B88A32]'
                    }`}
                  >
                    Todos ({aromas.length})
                  </button>
                  {AROMA_FAMILIES.map((fam) => (
                    <button
                      key={fam.id}
                      type="button"
                      aria-pressed={activeFamily === fam.id}
                      onClick={() => {
                        setActiveFamily(fam.id);
                        setActiveIndex(0);
                      }}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-semibold transition cursor-pointer ${
                        activeFamily === fam.id
                          ? 'bg-[#855E16] text-white'
                          : 'bg-white border border-stone-200 text-stone-600 hover:border-[#B88A32]'
                      }`}
                    >
                      {fam.label}
                    </button>
                  ))}
                </div>
                <div
                  role="status"
                  aria-live="polite"
                  aria-atomic="true"
                  className="sr-only"
                >
                  {liveStatusMessage}
                </div>
              </div>

              {/* Empty state outside role="listbox" so listbox only contains role="option" elements */}
              {filteredAromas.length === 0 && (
                <div className="p-4 text-center text-xs text-stone-500">
                  No encontramos aromas que coincidan con &quot;{searchQuery}&quot;.
                </div>
              )}

              {/* Aromas Listbox (only role="option" children) */}
              <div
                id={listboxId}
                role="listbox"
                aria-labelledby={labelId}
                className="overflow-y-auto flex-1 divide-y divide-stone-100"
              >
                {filteredAromas.map((aroma, index) => {
                  const isSelected = selectedAroma === aroma;
                  const isActive = index === effectiveActiveIndex;
                  const profile = getAromaProfile(aroma);
                  const fam = getAromaFamily(aroma);

                  return (
                    <button
                      key={aroma}
                      ref={(el) => {
                        optionRefs.current[index] = el;
                      }}
                      id={`${baseId}-option-${index}`}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => handleSelectOption(aroma)}
                      className={`
                        w-full px-3.5 sm:px-4 py-2.5 text-left flex items-center justify-between gap-3
                        transition-colors duration-150 cursor-pointer text-xs
                        ${isSelected
                          ? 'bg-amber-50/70 text-brand-brown font-semibold'
                          : isActive
                            ? 'bg-amber-50/40 text-stone-900'
                            : 'text-stone-700 hover:bg-stone-50 hover:text-stone-900'
                        }
                        ${isActive ? 'ring-2 ring-inset ring-brand-gold' : ''}
                      `}
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className={`text-xs sm:text-sm ${isSelected ? 'font-bold text-stone-900' : 'font-medium'}`}>
                            {formatAromaLabel(aroma)}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded font-normal ${
                            isSelected
                              ? 'bg-brand-gold/15 text-brand-brown font-semibold'
                              : 'bg-stone-100 text-stone-500'
                          }`}>
                            {fam.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 truncate font-light">
                          {profile.mood}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center">
                        {isSelected ? (
                          <div className="w-6 h-6 rounded-full bg-brand-gold text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded-full border border-stone-300 hover:border-brand-gold" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
