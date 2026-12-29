'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useCartActions, useCartState } from '@/context/CartContext';
import {
  ShoppingBag,
  Menu,
  X,
  MessageCircle,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import AnnouncementBar from './AnnouncementBar';
import AccessibleOverlay, { AccessibleOverlayClose } from './AccessibleOverlay';
import NavLink, { isNavLinkActive } from './NavLink';

const WA_NUMBER = '573175752029';

interface HeaderNavItem {
  href: string;
  label: string;
  isExternal?: boolean;
}

const NAV_LINKS: HeaderNavItem[] = [
  { href: '/', label: 'Inicio' },
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/recordatorios', label: 'Recordatorios' },
  { href: '/personalizadas', label: 'Velas Personalizadas' },
  { href: '/envio-express', label: 'Envío Express' },
  { href: '/nosotros', label: 'Nosotros' },
  { href: '/preguntas-frecuentes', label: 'Preguntas Frecuentes' },
];

const HeaderCartButton = React.memo(function HeaderCartButton() {
  const { cartCount } = useCartState();
  const { openCart } = useCartActions();

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openCart();
      }}
      className="relative p-2.5 min-w-[44px] min-h-[44px] text-stone-700 hover:text-[#855E16] hover:bg-stone-100/80 rounded-full transition-all duration-300 active:scale-95 flex items-center justify-center cursor-pointer z-50"
      aria-label="Abrir carrito de compras"
    >
      <ShoppingBag className="w-5 h-5 text-stone-800" />
      {cartCount > 0 && (
        <span className="absolute top-0.5 right-0.5 bg-brand-brown text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-md font-sans border-2 border-white">
          {cartCount}
        </span>
      )}
    </button>
  );
});

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const [prevPathname, setPrevPathname] = useState(pathname);

  // Estado para el menú desplegable de Catálogo (desktop)
  const [catalogDropdownOpen, setCatalogDropdownOpen] = useState(false);
  const [velasFlyoutOpen, setVelasFlyoutOpen] = useState(false);

  // Estado para el acordeón de Catálogo en drawer móvil
  const isCatalogoActive = isNavLinkActive(pathname, '/catalogo');
  const [mobileCatalogoOpen, setMobileCatalogoOpen] = useState(isCatalogoActive);

  const catalogContainerRef = useRef<HTMLDivElement>(null);
  const catalogToggleRef = useRef<HTMLButtonElement>(null);
  const velasToggleRef = useRef<HTMLButtonElement>(null);

  // Sincronizar estados al cambiar de ruta durante el render (patrón recomendado por React)
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setCatalogDropdownOpen(false);
    setVelasFlyoutOpen(false);
    if (pathname.startsWith('/catalogo')) {
      setMobileCatalogoOpen(true);
    }
  }

  // Click outside listener y tecla Escape para cerrar disclosure en desktop
  useEffect(() => {
    if (!catalogDropdownOpen && !velasFlyoutOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        catalogContainerRef.current &&
        !catalogContainerRef.current.contains(event.target as Node)
      ) {
        setCatalogDropdownOpen(false);
        setVelasFlyoutOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (velasFlyoutOpen) {
          setVelasFlyoutOpen(false);
          velasToggleRef.current?.focus();
        } else if (catalogDropdownOpen) {
          setCatalogDropdownOpen(false);
          catalogToggleRef.current?.focus();
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [catalogDropdownOpen, velasFlyoutOpen]);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  // Detección estandarizada de ruta activa
  const isLinkActive = (href: string): boolean => isNavLinkActive(pathname, href);

  return (
    <>
      {/* Top rotating announcement carousel */}
      <AnnouncementBar />

      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/60 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between">

          {/* Left: Logo + Brand (Accesible sin duplicidad de texto) */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/"
              prefetch={false}
              className="flex items-center gap-2.5 group"
              aria-label="Sandra Gil Velas Artesanales - Inicio"
            >
              <div className="relative w-10 h-10 md:w-14 md:h-14 shrink-0">
                <Image
                  src="/logo-sandra.webp"
                  alt="Sandra Gil Velas Artesanales"
                  width={56}
                  height={56}
                  className="object-contain w-10 h-10 md:w-14 md:h-14"
                />
              </div>
              <span
                className="font-serif font-light text-base md:text-xl text-stone-900 tracking-wider hidden xs:inline-block"
                aria-hidden="true"
              >
                SANDRA GIL
              </span>
            </Link>
          </div>

          {/* Center: Desktop Navigation (lg and up) */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center space-x-4 xl:space-x-7 text-[11px] xl:text-xs uppercase tracking-wider text-stone-700 whitespace-nowrap"
          >
            {NAV_LINKS.map((link) => {
              if (link.isExternal) {
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-[#855E16] transition-colors duration-200 min-h-[44px] inline-flex items-center font-normal"
                  >
                    {link.label}
                  </a>
                );
              }

              // Elemento especial para Catálogo con Disclosure Navigation accesible (WAI-ARIA)
              if (link.href === '/catalogo') {
                return (
                  <div
                    key={link.href}
                    ref={catalogContainerRef}
                    className="relative group min-h-[44px] flex items-center"
                    onMouseEnter={() => setCatalogDropdownOpen(true)}
                    onMouseLeave={() => {
                      setCatalogDropdownOpen(false);
                      setVelasFlyoutOpen(false);
                    }}
                    onBlur={(e) => {
                      if (
                        catalogContainerRef.current &&
                        !catalogContainerRef.current.contains(e.relatedTarget as Node | null)
                      ) {
                        setCatalogDropdownOpen(false);
                        setVelasFlyoutOpen(false);
                      }
                    }}
                  >
                    <NavLink
                      href="/catalogo"
                      prefetch={false}
                      className="min-h-[44px] inline-flex items-center transition-colors duration-200 uppercase tracking-wider"
                      activeClassName="text-[#855E16] font-medium"
                      inactiveClassName="text-stone-700 hover:text-[#855E16] group-hover:text-[#855E16] font-normal"
                    >
                      <span className="relative py-1">
                        {link.label}
                        {isCatalogoActive && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#855E16] rounded-full" />
                        )}
                      </span>
                    </NavLink>

                    <button
                      ref={catalogToggleRef}
                      type="button"
                      id="catalog-disclosure-button"
                      aria-expanded={catalogDropdownOpen}
                      aria-controls="catalog-disclosure-panel"
                      aria-label="Submenú de Catálogo"
                      onClick={() => {
                        setCatalogDropdownOpen((prev) => {
                          if (prev) setVelasFlyoutOpen(false);
                          return !prev;
                        });
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setCatalogDropdownOpen((prev) => {
                            if (prev) setVelasFlyoutOpen(false);
                            return !prev;
                          });
                        } else if (e.key === 'Escape' && catalogDropdownOpen) {
                          e.preventDefault();
                          e.stopPropagation();
                          setVelasFlyoutOpen(false);
                          setCatalogDropdownOpen(false);
                          catalogToggleRef.current?.focus();
                        }
                      }}
                      className={`min-h-[44px] px-1.5 inline-flex items-center justify-center rounded-md transition-colors duration-200 cursor-pointer ${isCatalogoActive || catalogDropdownOpen
                          ? 'text-[#855E16]'
                          : 'text-stone-600 hover:text-[#855E16]'
                        }`}
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${catalogDropdownOpen ? 'rotate-180 text-[#855E16]' : ''
                          }`}
                        aria-hidden="true"
                      />
                    </button>

                    {/* Panel Disclosure Principal de Catálogo */}
                    <div
                      id="catalog-disclosure-panel"
                      aria-labelledby="catalog-disclosure-button"
                      className={`absolute left-0 top-full pt-2 w-60 z-50 transition-all duration-200 ease-out ${catalogDropdownOpen
                          ? 'opacity-100 translate-y-0 visible pointer-events-auto'
                          : 'opacity-0 -translate-y-1 invisible pointer-events-none'
                        }`}
                    >
                      <div className="bg-[#FAF8F5]/98 backdrop-blur-md border border-stone-200/80 rounded-2xl shadow-xl shadow-stone-900/10 p-2 text-stone-700">
                        {/* Opción 1: Ver Todo el Catálogo (Enlace directo superior sin emojis) */}
                        <NavLink
                          href="/catalogo"
                          exact
                          prefetch={false}
                          onClick={() => {
                            setCatalogDropdownOpen(false);
                            setVelasFlyoutOpen(false);
                          }}
                          className="block px-3.5 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition-colors"
                          activeClassName="bg-amber-50 text-amber-900"
                          inactiveClassName="text-stone-800 hover:bg-amber-50 hover:text-amber-900"
                        >
                          Ver Todo el Catálogo
                        </NavLink>

                        {/* Separador elegante */}
                        <div className="my-1 border-t border-stone-200/60" />

                        {/* Opción 2: Velas con Submenú Lateral (Disclosure Flyout) */}
                        <div
                          className="relative group/sub"
                          onMouseEnter={() => setVelasFlyoutOpen(true)}
                          onMouseLeave={() => setVelasFlyoutOpen(false)}
                          onBlur={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                              setVelasFlyoutOpen(false);
                            }
                          }}
                        >
                          <button
                            ref={velasToggleRef}
                            type="button"
                            id="velas-disclosure-button"
                            aria-expanded={velasFlyoutOpen}
                            aria-controls="velas-disclosure-panel"
                            onClick={() => setVelasFlyoutOpen((prev) => !prev)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setVelasFlyoutOpen((prev) => !prev);
                              } else if (e.key === 'Escape' && velasFlyoutOpen) {
                                e.preventDefault();
                                e.stopPropagation();
                                setVelasFlyoutOpen(false);
                                velasToggleRef.current?.focus();
                              }
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider cursor-pointer transition-colors ${velasFlyoutOpen
                                ? 'bg-amber-50 text-amber-900'
                                : 'text-stone-700 hover:bg-amber-50 hover:text-amber-900'
                              }`}
                          >
                            <span>Velas</span>
                            <ChevronRight
                              className={`w-4 h-4 transition-all ${velasFlyoutOpen
                                  ? 'text-amber-700 translate-x-0.5'
                                  : 'text-stone-600 group-hover/sub:text-amber-700 group-hover/sub:translate-x-0.5'
                                }`}
                              aria-hidden="true"
                            />
                          </button>

                          {/* Submenú lateral (Flyout) con puente invisible seguro */}
                          <div
                            id="velas-disclosure-panel"
                            aria-labelledby="velas-disclosure-button"
                            className={`absolute left-full top-0 pl-2 w-64 z-50 transition-all duration-200 ease-out before:absolute before:-left-2 before:top-0 before:w-4 before:h-full before:content-[''] ${velasFlyoutOpen
                                ? 'opacity-100 translate-x-0 visible pointer-events-auto'
                                : 'opacity-0 -translate-x-1 invisible pointer-events-none'
                              }`}
                          >
                            <div className="bg-[#FAF8F5]/98 backdrop-blur-md border border-stone-200/80 rounded-2xl shadow-xl shadow-stone-900/10 p-2 space-y-1">
                              {/* Velas Esculpidas */}
                              <NavLink
                                href="/catalogo/velas-esculpidas"
                                prefetch={false}
                                onClick={() => {
                                  setCatalogDropdownOpen(false);
                                  setVelasFlyoutOpen(false);
                                }}
                                className="block px-3.5 py-2 rounded-xl transition-colors hover:bg-amber-50 group/subitem"
                                activeClassName="bg-amber-50"
                              >
                                <p className="text-xs font-semibold uppercase tracking-wider text-stone-800 group-hover/subitem:text-amber-800">
                                  Velas Esculpidas
                                </p>
                                <p className="text-[11px] text-stone-500 font-normal tracking-normal lowercase first-letter:uppercase">
                                  Figuras y flores artesanales
                                </p>
                              </NavLink>

                              {/* Velas en Envase */}
                              <NavLink
                                href="/catalogo/velas-en-envase"
                                prefetch={false}
                                onClick={() => {
                                  setCatalogDropdownOpen(false);
                                  setVelasFlyoutOpen(false);
                                }}
                                className="block px-3.5 py-2 rounded-xl transition-colors hover:bg-amber-50 group/subitem"
                                activeClassName="bg-amber-50"
                              >
                                <p className="text-xs font-semibold uppercase tracking-wider text-stone-800 group-hover/subitem:text-amber-800">
                                  Velas en Envase
                                </p>
                                <p className="text-[11px] text-stone-500 font-normal tracking-normal lowercase first-letter:uppercase">
                                  Aromaterapia en frascos de vidrio
                                </p>
                              </NavLink>

                              {/* Velas Bajo Pedido (Sin badge "A MEDIDA") */}
                              <NavLink
                                href="/personalizadas"
                                prefetch={false}
                                onClick={() => {
                                  setCatalogDropdownOpen(false);
                                  setVelasFlyoutOpen(false);
                                }}
                                className="block px-3.5 py-2 rounded-xl transition-colors hover:bg-amber-50 group/subitem"
                                activeClassName="bg-amber-50"
                              >
                                <p className="text-xs font-semibold uppercase tracking-wider text-stone-800 group-hover/subitem:text-amber-800">
                                  Velas Bajo Pedido
                                </p>
                                <p className="text-[11px] text-stone-500 font-normal tracking-normal lowercase first-letter:uppercase">
                                  Diseños únicos para eventos
                                </p>
                              </NavLink>
                            </div>
                          </div>
                        </div>

                        {/* Opción 3: Jabones Artesanales */}
                        <NavLink
                          href="/catalogo/jabones-artesanales"
                          prefetch={false}
                          onClick={() => {
                            setCatalogDropdownOpen(false);
                            setVelasFlyoutOpen(false);
                          }}
                          className="block px-3.5 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition-colors"
                          activeClassName="bg-amber-50 text-amber-800"
                          inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                        >
                          Jabones Artesanales
                        </NavLink>

                        {/* Opción 4: Pebeteros */}
                        <NavLink
                          href="/catalogo/pebeteros"
                          prefetch={false}
                          onClick={() => {
                            setCatalogDropdownOpen(false);
                            setVelasFlyoutOpen(false);
                          }}
                          className="block px-3.5 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition-colors"
                          activeClassName="bg-amber-50 text-amber-800"
                          inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                        >
                          Pebeteros
                        </NavLink>

                        {/* Opción 5: Wax Melts */}
                        <NavLink
                          href="/catalogo/wax-melts"
                          prefetch={false}
                          onClick={() => {
                            setCatalogDropdownOpen(false);
                            setVelasFlyoutOpen(false);
                          }}
                          className="block px-3.5 py-2.5 rounded-xl text-xs font-medium uppercase tracking-wider transition-colors"
                          activeClassName="bg-amber-50 text-amber-800"
                          inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                        >
                          Wax Melts
                        </NavLink>
                      </div>
                    </div>
                  </div>
                );
              }

              const isActive = isLinkActive(link.href);
              return (
                <NavLink
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="transition-colors duration-200 min-h-[44px] inline-flex items-center"
                  activeClassName="text-[#855E16] font-medium"
                  inactiveClassName="text-stone-700 hover:text-[#855E16] font-normal"
                >
                  <span className="relative py-1">
                    {link.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#855E16] rounded-full" />
                    )}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Cart + Mobile Hamburger Button */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <HeaderCartButton />

            {/* Mobile hamburger button (visible up to lg breakpoint: block lg:hidden) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="block lg:hidden p-2.5 min-w-[44px] min-h-[44px] text-stone-700 hover:text-[#855E16] hover:bg-stone-100/80 rounded-full transition-all duration-200 flex items-center justify-center cursor-pointer"
              aria-label="Abrir menú de navegación"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay + Drawer (up to lg:hidden) */}
      <AccessibleOverlay
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        variant="drawer-right"
        title="Menú de navegación"
        responsiveClassName="lg:hidden"
        contentClassName="drawer-slide-in w-80 max-w-[85vw] bg-[#FAF8F5] shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out] motion-reduce:animate-none"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200/60">
          <div className="flex items-center gap-2">
            <Image
              src="/logo-sandra.webp"
              alt="Sandra Gil"
              width={36}
              height={36}
              className="object-contain"
            />
            <span className="font-serif text-sm font-light tracking-wider text-stone-900" aria-hidden="true">SANDRA GIL</span>
          </div>
          <AccessibleOverlayClose asChild>
            <button
              type="button"
              className="p-2 min-w-[44px] min-h-[44px] text-stone-500 hover:text-stone-800 hover:bg-stone-100 rounded-full transition flex items-center justify-center cursor-pointer"
              aria-label="Cerrar menú"
            >
              <X className="w-6 h-6" />
            </button>
          </AccessibleOverlayClose>
        </div>

            {/* Drawer Navigation */}
            <nav
              aria-label="Navegación móvil"
              className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto"
            >
              {NAV_LINKS.map((link) => {
                if (link.isExternal) {
                  return (
                    <a
                      key={link.href}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={closeMobileMenu}
                      className="flex items-center justify-between px-4 py-3.5 min-h-[44px] rounded-lg text-sm font-medium text-stone-700 hover:bg-stone-100 hover:text-[#855E16] transition-all duration-200"
                    >
                      <span>{link.label}</span>
                      <MessageCircle className="w-4 h-4 text-amber-600" />
                    </a>
                  );
                }

                // Acordeón de Catálogo en Drawer Móvil (sin emojis ni badges)
                if (link.href === '/catalogo') {
                  return (
                    <div key={link.href} className="space-y-1">
                      <button
                        type="button"
                        onClick={() => setMobileCatalogoOpen((prev) => !prev)}
                        aria-expanded={mobileCatalogoOpen}
                        className={`w-full flex items-center justify-between px-4 py-3.5 min-h-[44px] rounded-lg text-sm transition-all duration-200 cursor-pointer ${isCatalogoActive
                            ? 'bg-amber-50 text-[#855E16] font-medium'
                            : 'text-stone-700 hover:bg-stone-100 hover:text-[#855E16] font-normal'
                          }`}
                      >
                        <span>{link.label}</span>
                        <ChevronDown
                          className={`w-4 h-4 transition-transform duration-200 text-stone-600 ${mobileCatalogoOpen ? 'rotate-180 text-[#855E16]' : ''
                            }`}
                        />
                      </button>

                      {mobileCatalogoOpen && (
                        <div className="pl-4 pr-1 py-1 space-y-1 border-l-2 border-amber-200/70 ml-4">
                          <NavLink
                            href="/catalogo"
                            exact
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs font-semibold"
                            activeClassName="bg-amber-50 text-amber-900"
                            inactiveClassName="text-stone-800 hover:bg-amber-50 hover:text-amber-900"
                          >
                            Ver Todo el Catálogo
                          </NavLink>

                          <div className="pt-2 pb-0.5 px-3 text-[10px] uppercase font-bold tracking-wider text-amber-800/80">
                            Velas
                          </div>
                          <NavLink
                            href="/catalogo/velas-esculpidas"
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs"
                            activeClassName="bg-amber-50 text-amber-800 font-medium"
                            inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          >
                            Velas Esculpidas
                          </NavLink>
                          <NavLink
                            href="/catalogo/velas-en-envase"
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs"
                            activeClassName="bg-amber-50 text-amber-800 font-medium"
                            inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          >
                            Velas en Envase
                          </NavLink>
                          <NavLink
                            href="/personalizadas"
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs"
                            activeClassName="bg-amber-50 text-amber-800 font-medium"
                            inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          >
                            Velas Bajo Pedido
                          </NavLink>

                          <div className="pt-2 pb-0.5 px-3 text-[10px] uppercase font-bold tracking-wider text-amber-800/80">
                            Cuidado Personal
                          </div>
                          <NavLink
                            href="/catalogo/jabones-artesanales"
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs"
                            activeClassName="bg-amber-50 text-amber-800 font-medium"
                            inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          >
                            Jabones Artesanales
                          </NavLink>

                          <div className="pt-2 pb-0.5 px-3 text-[10px] uppercase font-bold tracking-wider text-amber-800/80">
                            Aromaterapia
                          </div>
                          <NavLink
                            href="/catalogo/pebeteros"
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs"
                            activeClassName="bg-amber-50 text-amber-800 font-medium"
                            inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          >
                            Pebeteros
                          </NavLink>
                          <NavLink
                            href="/catalogo/wax-melts"
                            prefetch={false}
                            onClick={closeMobileMenu}
                            className="block px-3 py-2 rounded-md text-xs"
                            activeClassName="bg-amber-50 text-amber-800 font-medium"
                            inactiveClassName="text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                          >
                            Wax Melts
                          </NavLink>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <NavLink
                    key={link.href}
                    href={link.href}
                    prefetch={false}
                    onClick={closeMobileMenu}
                    className="flex items-center px-4 py-3.5 min-h-[44px] rounded-lg text-sm transition-all duration-200"
                    activeClassName="bg-amber-50 text-[#855E16] font-medium"
                    inactiveClassName="text-stone-700 hover:bg-stone-100 hover:text-[#855E16] font-normal"
                  >
                    <span>{link.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Drawer Footer */}
            <div className="px-5 py-4 border-t border-stone-200/60 bg-stone-50/50">
              <a
                href={`https://wa.me/${WA_NUMBER}?text=Hola%20Sandra,%20me%20gustar%C3%ADa%20conocer%20m%C3%A1s%20sobre%20tus%20velas`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 w-full py-3.5 min-h-[44px] bg-[#855E16] hover:bg-[#704E11] text-white text-xs uppercase tracking-widest font-bold rounded-full transition-all duration-300 shadow-md active:scale-98"
              >
                <MessageCircle className="w-4 h-4 text-white" />
                Asesoría por WhatsApp
              </a>
            </div>
      </AccessibleOverlay>
    </>
  );
}
