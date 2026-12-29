'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, RotateCcw, Sparkles } from 'lucide-react';
import SkeletonImage from '@/components/SkeletonImage';
import { useCartActions } from '@/context/CartContext';
import {
  AROMA_FAMILIES,
  formatAromaLabel,
  type AromaFamilyId,
} from '@/lib/aromas';
import {
  buildProductImageAlt,
  formatProductTitle,
  getCategoryByDbTipo,
  isSoapTipo,
} from '@/lib/catalog-config';
import {
  BUDGETS,
  OCCASIONS,
  type BudgetId,
  type OccasionId,
  type QuizProduct,
} from '@/lib/quiz-scoring';
import {
  trackQuizComplete,
  trackQuizStep,
  trackSelectItem,
} from '@/lib/analytics';

export type { QuizProduct };

export default function CandleFinderQuiz() {
  const { addToCart } = useCartActions();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [occasion, setOccasion] = useState<OccasionId | null>(null);
  const [family, setFamily] = useState<AromaFamilyId | null>(null);
  const [budget, setBudget] = useState<BudgetId | null>(null);
  const [recommendations, setRecommendations] = useState<QuizProduct[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    if (step !== 4) return;

    const controller = new AbortController();
    const params = new URLSearchParams();
    if (occasion) params.set('occasion', occasion);
    if (family) params.set('family', family);
    if (budget) params.set('budget', budget);

    fetch(`/api/quiz-recommendations?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<{ recommendations?: QuizProduct[] }>;
      })
      .then((data) => {
        setRecommendations(Array.isArray(data.recommendations) ? data.recommendations : []);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setHasError(true);
        setRecommendations([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [step, occasion, family, budget, retryToken]);

  const handleReset = () => {
    setStep(1);
    setOccasion(null);
    setFamily(null);
    setBudget(null);
    setRecommendations([]);
    setIsLoading(false);
    setHasError(false);
  };

  return (
    <section
      aria-labelledby="candle-finder-heading"
      className="bg-[#F4EFE6]/70 border-y border-[#B88A32]/25 py-10 sm:py-12"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-3xl border border-[#B88A32]/30 shadow-xs p-5 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-stone-200/70 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] font-semibold text-[#855E16]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Buscador Guiado · 3 pasos</span>
              </span>
              <h2
                id="candle-finder-heading"
                className="text-xl sm:text-2xl font-serif text-[#4A3210] mt-0.5"
              >
                Encuentra tu vela o aroma ideal
              </h2>
            </div>

            {step > 1 && (
              <div className="flex items-center gap-3 text-xs">
                {step < 4 && (
                  <button
                    type="button"
                    onClick={() => setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : 1))}
                    className="inline-flex items-center gap-1 text-stone-600 hover:text-[#4A3210] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Atrás</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-[#855E16] hover:text-[#4A3210] font-medium cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reiniciar</span>
                </button>
              </div>
            )}
          </div>

          {step === 1 && (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-[#5C4018] font-medium">
                1. ¿Para qué ocasión o espacio la buscas?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {OCCASIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      trackQuizStep('occasion', opt.id);
                      setOccasion(opt.id);
                      setStep(2);
                    }}
                    className="text-left rounded-2xl border border-stone-200 hover:border-[#B88A32] bg-[#FAF8F5] hover:bg-[#F4EFE6] p-4 transition cursor-pointer"
                  >
                    <span className="block font-serif text-sm sm:text-base text-[#4A3210]">
                      {opt.label}
                    </span>
                    <span className="block text-[11px] text-stone-500 mt-1">
                      {opt.hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-[#5C4018] font-medium">
                2. ¿Qué sensación olfativa prefieres?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {AROMA_FAMILIES.map((fam) => (
                  <button
                    key={fam.id}
                    type="button"
                    onClick={() => {
                      trackQuizStep('family', fam.id);
                      setFamily(fam.id);
                      setStep(3);
                    }}
                    className="text-left rounded-2xl border border-stone-200 hover:border-[#B88A32] bg-[#FAF8F5] hover:bg-[#F4EFE6] p-4 transition cursor-pointer"
                  >
                    <span className="block font-serif text-sm sm:text-base text-[#4A3210]">
                      {fam.label}
                    </span>
                    <span className="block text-[11px] text-stone-500 mt-1">
                      {fam.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-[#5C4018] font-medium">
                3. ¿Cuál es tu presupuesto aproximado?
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {BUDGETS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      trackQuizStep('budget', opt.id);
                      trackQuizComplete(occasion || 'unknown', family || 'unknown', opt.id);
                      setBudget(opt.id);
                      setIsLoading(true);
                      setHasError(false);
                      setStep(4);
                    }}
                    className="text-center rounded-2xl border border-stone-200 hover:border-[#B88A32] bg-[#FAF8F5] hover:bg-[#F4EFE6] p-4 transition cursor-pointer"
                  >
                    <span className="font-serif text-base text-[#4A3210]">
                      {opt.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              {isLoading ? (
                <>
                  <p className="text-xs sm:text-sm text-[#5C4018]" role="status" aria-live="polite">
                    Buscando tus 3 recomendaciones ideales en stock…
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-busy="true">
                    {[0, 1, 2].map((idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5] overflow-hidden animate-pulse"
                      >
                        <div className="aspect-[4/3] bg-stone-200/70" />
                        <div className="p-3.5 space-y-2">
                          <div className="h-3 w-20 bg-stone-200/80 rounded" />
                          <div className="h-4 w-3/4 bg-stone-200 rounded" />
                          <div className="h-3 w-1/2 bg-stone-200/70 rounded" />
                          <div className="h-4 w-24 bg-stone-200 rounded mt-2" />
                        </div>
                        <div className="p-3.5 pt-0 grid grid-cols-2 gap-2">
                          <div className="h-8 rounded-full bg-stone-200/80" />
                          <div className="h-8 rounded-full bg-stone-200/80" />
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              ) : hasError ? (
                <div className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6 text-center space-y-3">
                  <p className="text-xs sm:text-sm text-[#5C4018]">
                    No pudimos cargar tus recomendaciones en este momento.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLoading(true);
                      setHasError(false);
                      setRetryToken((prev) => prev + 1);
                    }}
                    className="rounded-full py-2 px-5 text-xs font-semibold uppercase tracking-wider bg-[#855E16] hover:bg-[#5C4018] text-white cursor-pointer"
                  >
                    Intentar de nuevo
                  </button>
                </div>
              ) : (
                <>
                  <p className="text-xs sm:text-sm text-[#5C4018]">
                    Te recomendamos estas <strong>3 piezas reales en stock</strong> listas para Envío Gratis en Bogotá y Sabana:
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {recommendations.map((p) => {
                  const displayName = formatProductTitle(p.nombre);
                  const cat = getCategoryByDbTipo(p.tipo);
                  const soap = isSoapTipo(p.tipo);

                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-stone-200/90 bg-[#FAF8F5] overflow-hidden flex flex-col justify-between"
                    >
                      <div>
                        <Link
                          href={`/productos/${p.slug}`}
                          prefetch={false}
                          onClick={() =>
                            trackSelectItem('candle_finder_quiz', {
                              id: p.id,
                              name: displayName,
                              category: cat.label,
                              price: p.precio ?? 0,
                            })
                          }
                          className="relative aspect-[4/3] block bg-stone-100"
                        >
                          <SkeletonImage
                            src={p.url_imagen || '/logo-sandra.webp'}
                            alt={buildProductImageAlt(p)}
                            fill
                            sizes="(max-width: 640px) 90vw, 280px"
                            className="w-full h-full object-cover"
                          />
                        </Link>
                        <div className="p-3.5">
                          <p className="text-[10px] uppercase tracking-wider text-[#855E16] font-semibold">
                            {cat.singularLabel}
                          </p>
                          <Link
                            href={`/productos/${p.slug}`}
                            prefetch={false}
                            onClick={() =>
                              trackSelectItem('candle_finder_quiz', {
                                id: p.id,
                                name: displayName,
                                category: cat.label,
                                price: p.precio ?? 0,
                              })
                            }
                          >
                            <h3 className="font-serif text-sm sm:text-base text-[#4A3210] truncate mt-0.5 hover:text-[#855E16]">
                              {displayName}
                            </h3>
                          </Link>
                          {!soap && p.aroma && (
                            <p className="text-[11px] text-stone-500 mt-0.5 truncate">
                              {formatAromaLabel(p.aroma)}
                            </p>
                          )}
                          <p className="font-serif text-sm font-semibold text-[#855E16] mt-1.5">
                            ${(p.precio ?? 0).toLocaleString('es-CO')} COP
                          </p>
                        </div>
                      </div>
                      <div className="p-3.5 pt-0 grid grid-cols-2 gap-2">
                        <Link
                          href={`/productos/${p.slug}`}
                          prefetch={false}
                          onClick={() =>
                            trackSelectItem('candle_finder_quiz', {
                              id: p.id,
                              name: displayName,
                              category: cat.label,
                              price: p.precio ?? 0,
                            })
                          }
                          className="rounded-full py-2 px-2 text-[10px] font-semibold uppercase tracking-wider border border-stone-300 bg-white text-stone-800 hover:border-[#855E16] text-center"
                        >
                          Ver producto
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            addToCart(
                              {
                                id: p.id,
                                nombre: displayName,
                                precio: p.precio,
                                url_imagen: p.url_imagen,
                                aroma: soap ? null : p.aroma,
                                stock: p.stock,
                                esBajoPedido: false,
                              },
                              1,
                              soap ? undefined : p.aroma || undefined
                            )
                          }
                          className="rounded-full py-2 px-2 text-[10px] font-semibold uppercase tracking-wider bg-[#855E16] hover:bg-[#5C4018] text-white cursor-pointer"
                        >
                          Añadir
                        </button>
                      </div>
                    </div>
                  );
                })}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
