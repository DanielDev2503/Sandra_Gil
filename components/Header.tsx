'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useCartActions, useCartState } from '@/context/CartContext';
import {
  ShoppingBag,
  Menu,
  X,
  MessageCircle,
  ChevronDown,
  Search,
} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import AnnouncementBar from './AnnouncementBar';
import AccessibleOverlay, { AccessibleOverlayClose } from './AccessibleOverlay';
import NavLink, { isNavLinkActive } from './NavLink';
import {
  BRAND_NAME,
  BUSINESS_HOURS,
  WHATSAPP_NUMBER,
} from '@/lib/store-policies';

interface HeaderNavItem {
  href: string;
  label: string;
}

const NAV_LINKS: HeaderNavItem[] = [
  { href: '/catalogo', label: 'Catálogo' },
  { href: '/personalizadas', label: 'Personalizadas' },
  { href: '/recordatorios', label: 'Recordatorios' },
  { href: '/nosotros', label: 'Nosotros' },
];

const CATALOG_CATEGORIES = [
  { href: '/catalogo', label: 'Ver todo el catálogo', exact: true },
  { href: '/catalogo/velas-en-envase', label: 'Velas en Envase' },
  { href: '/catalogo/velas-esculpidas', label: 'Velas Esculpidas' },
  { href: '/catalogo/wax-melts', label: 'Wax Melts' },
  { href: '/catalogo/pebeteros', label: 'Pebeteros' },
  { href: '/catalogo/jabones-artesanales', label: 'Jabones Artesanales' },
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
      className="relative p-2 min-w-[44px] min-h-[44px] text-[#2C2A29] hover:text-[#2E4A3B] hover:bg-[#EFECE6]/70 rounded-full transition-colors flex items-center justify-center cursor-pointer"
      aria-label={`Abrir carrito de compras (${cartCount} ${cartCount === 1 ? 'producto' : 'productos'})`}
    >
      <ShoppingBag className="w-5 h-5" aria-hidden="true" />
      <span
        className={`absolute top-0.5 right-0.5 text-[11px] font-bold min-w-[20px] h-5 px-1 rounded-full flex items-center justify-center font-sans border-2 border-[#FAF8F5] price-tabular transition-colors ${
          cartCount > 0
            ? 'bg-[#2E4A3B] text-white'
            : 'bg-[#E5DFD3] text-[#5C4018]'
        }`}
      >
        {cartCount}
      </span>
    </button>
  );
});

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const pathname = usePathname();
  const router = useRouter();
  const [prevPathname, setPrevPathname] = useState(pathname);

  const [catalogDropdownOpen, setCatalogDropdownOpen] = useState(false);
  const isCatalogoActive = isNavLinkActive(pathname, '/catalogo');
  const [mobileCatalogoOpen, setMobileCatalogoOpen] = useState(isCatalogoActive);

  const catalogContainerRef = useRef<HTMLDivElement>(null);
  const catalogToggleRef = useRef<HTMLButtonElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMobileMenuOpen(false);
    setCatalogDropdownOpen(false);
    setMobileSearchOpen(false);
    if (pathname.startsWith('/catalogo')) {
      setMobileCatalogoOpen(true);
    }
  }

  useEffect(() => {
    if (mobileSearchOpen) {
      mobileSearchInputRef.current?.focus();
    }
  }, [mobileSearchOpen]);

  useEffect(() => {
    if (!catalogDropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        catalogContainerRef.current &&
        !catalogContainerRef.current.contains(event.target as Node)
      ) {
        setCatalogDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setCatalogDropdownOpen(false);
        catalogToggleRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [catalogDropdownOpen]);

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = searchTerm.trim();
    setMobileSearchOpen(false);
    setMobileMenuOpen(false);
    if (cleaned) {
      router.push(`/catalogo?q=${encodeURIComponent(cleaned)}`);
    } else {
      router.push('/catalogo');
    }
  };

  return (
    <>
      <AnnouncementBar />

      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-md border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex items-center justify-between gap-3">
          {/* Left: Clean Logo (no duplicate brand text next to logo mark) */}
          <Link
            href="/"
            prefetch={false}
            className="flex items-center gap-2 shrink-0 group"
            aria-label={`${BRAND_NAME} - Inicio`}
          >
            <Image
              src="/logo-sandra.webp"
              alt={BRAND_NAME}
              width={40}
              height={40}
              unoptimized
              priority
              className="object-contain w-9 h-9 md:w-10 md:h-10 shrink-0"
            />
            <span
              className="font-serif font-medium text-[1.08rem] md:text-xl text-[#2C2A29] tracking-wide whitespace-nowrap"
              aria-hidden="true"
            >
              Sandra Gil
            </span>
          </Link>

          {/* Center: Minimal 4-item Desktop Navigation */}
          <nav
            aria-label="Navegación principal"
            className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#2C2A29] whitespace-nowrap"
          >
            {NAV_LINKS.map((link) => {
              if (link.href === '/catalogo') {
                return (
                  <div
                    key={link.href}
                    ref={catalogContainerRef}
                    className="relative flex items-center min-h-[44px]"
                    onMouseEnter={() => setCatalogDropdownOpen(true)}
                    onMouseLeave={() => setCatalogDropdownOpen(false)}
                    onBlur={(e) => {
                      if (
                        catalogContainerRef.current &&
                        !catalogContainerRef.current.contains(e.relatedTarget as Node | null)
                      ) {
                        setCatalogDropdownOpen(false);
                      }
                    }}
                  >
                    <NavLink
                      href="/catalogo"
                      prefetch={false}
                      className="min-h-[44px] inline-flex items-center transition-colors"
                      activeClassName="text-[#2E4A3B] font-semibold"
                      inactiveClassName="text-[#2C2A29] hover:text-[#2E4A3B]"
                    >
                      <span className="relative py-1">
                        {link.label}
                        {isCatalogoActive && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2E4A3B] rounded-full" />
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
                      onClick={() => setCatalogDropdownOpen((prev) => !prev)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setCatalogDropdownOpen((prev) => !prev);
                        } else if (e.key === 'Escape' && catalogDropdownOpen) {
                          e.preventDefault();
                          e.stopPropagation();
                          setCatalogDropdownOpen(false);
                          catalogToggleRef.current?.focus();
                        }
                      }}
                      className="min-h-[44px] px-1 inline-flex items-center justify-center rounded-md text-stone-600 hover:text-[#2E4A3B] cursor-pointer"
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          catalogDropdownOpen ? 'rotate-180 text-[#2E4A3B]' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>

                    <div
                      id="catalog-disclosure-panel"
                      aria-labelledby="catalog-disclosure-button"
                      className={`absolute left-0 top-full pt-1.5 w-60 z-50 transition-all duration-150 ${
                        catalogDropdownOpen
                          ? 'opacity-100 translate-y-0 visible pointer-events-auto'
                          : 'opacity-0 -translate-y-1 invisible pointer-events-none'
                      }`}
                    >
                      <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl shadow-lg p-1.5 space-y-0.5">
                        {CATALOG_CATEGORIES.map((item) => (
                          <NavLink
                            key={item.href}
                            href={item.href}
                            exact={item.exact}
                            prefetch={false}
                            onClick={() => setCatalogDropdownOpen(false)}
                            className="block px-3.5 py-2.5 rounded-lg text-sm transition-colors"
                            activeClassName="bg-[#F4EFE6] text-[#2E4A3B] font-semibold"
                            inactiveClassName="text-[#2C2A29] hover:bg-[#F4EFE6] hover:text-[#2E4A3B]"
                          >
                            {item.label}
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              }

              const isActive = isNavLinkActive(pathname, link.href);
              return (
                <NavLink
                  key={link.href}
                  href={link.href}
                  prefetch={false}
                  className="transition-colors min-h-[44px] inline-flex items-center"
                  activeClassName="text-[#2E4A3B] font-semibold"
                  inactiveClassName="text-[#2C2A29] hover:text-[#2E4A3B]"
                >
                  <span className="relative py-1">
                    {link.label}
                    {isActive && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#2E4A3B] rounded-full" />
                    )}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Desktop Search + Mobile Search Toggle + Cart + Hamburger */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              aria-label="Buscar productos"
              className="hidden md:flex items-center bg-white border border-stone-300/90 rounded-full pl-3.5 pr-1.5 h-10 w-48 xl:w-64 focus-within:border-[#2E4A3B] focus-within:ring-2 focus-within:ring-[#2E4A3B]/15 transition"
            >
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar velas o aromas..."
                aria-label="Buscar velas o aromas"
                className="w-full bg-transparent text-sm text-[#2C2A29] placeholder:text-stone-500 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Ejecutar búsqueda"
                className="p-1.5 rounded-full text-[#5C4018] hover:text-[#2E4A3B] hover:bg-[#F4EFE6] transition-colors cursor-pointer shrink-0"
              >
                <Search className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              aria-label={mobileSearchOpen ? 'Cerrar buscador' : 'Buscar en el catálogo'}
              aria-expanded={mobileSearchOpen}
              className="md:hidden p-2 min-w-[44px] min-h-[44px] text-[#2C2A29] hover:text-[#2E4A3B] hover:bg-[#EFECE6]/70 rounded-full transition-colors flex items-center justify-center cursor-pointer"
            >
              {mobileSearchOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Search className="w-5 h-5" aria-hidden="true" />
              )}
            </button>

            <HeaderCartButton />

            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 min-w-[44px] min-h-[44px] text-[#2C2A29] hover:text-[#2E4A3B] hover:bg-[#EFECE6]/70 rounded-full transition-colors flex items-center justify-center cursor-pointer"
              aria-label="Abrir menú de navegación"
            >
              <Menu className="w-6 h-6" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Collapsible Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden border-t border-stone-200/70 bg-[#FAF8F5] px-4 py-2.5">
            <form onSubmit={handleSearchSubmit} role="search" className="flex items-center gap-2">
              <div className="flex-1 flex items-center bg-white border border-stone-300 rounded-lg px-3 h-11">
                <Search className="w-4 h-4 text-stone-500 mr-2 shrink-0" aria-hidden="true" />
                <input
                  ref={mobileSearchInputRef}
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar velas, aromas, pebeteros..."
                  aria-label="Buscar velas o aromas"
                  className="w-full bg-transparent text-base text-[#2C2A29] placeholder:text-stone-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-4 h-11 rounded-full bg-[#2E4A3B] text-white text-sm font-semibold shrink-0 cursor-pointer"
              >
                Buscar
              </button>
            </form>
          </div>
        )}
      </header>

      {/* Mobile Menu Drawer */}
      <AccessibleOverlay
        open={mobileMenuOpen}
        onOpenChange={setMobileMenuOpen}
        variant="drawer-right"
        title="Menú de navegación"
        responsiveClassName="lg:hidden"
        contentClassName="drawer-slide-in w-80 max-w-[85vw] bg-[#FAF8F5] shadow-2xl flex flex-col animate-[slideIn_0.25s_ease-out] motion-reduce:animate-none"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-stone-200/70">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo-sandra.webp"
              alt={BRAND_NAME}
              width={36}
              height={36}
              unoptimized
              className="object-contain"
            />
            <span className="font-serif text-base font-medium text-[#2C2A29]" aria-hidden="true">
              Sandra Gil
            </span>
          </div>
          <AccessibleOverlayClose asChild>
            <button
              type="button"
              className="p-2 min-w-[44px] min-h-[44px] text-stone-600 hover:text-[#2C2A29] hover:bg-[#EFECE6] rounded-full transition flex items-center justify-center cursor-pointer"
              aria-label="Cerrar menú"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </AccessibleOverlayClose>
        </div>

        <nav
          aria-label="Navegación móvil"
          className="flex-1 px-4 py-5 space-y-1 overflow-y-auto"
        >
          {NAV_LINKS.map((link) => {
            if (link.href === '/catalogo') {
              return (
                <div key={link.href} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setMobileCatalogoOpen((prev) => !prev)}
                    aria-expanded={mobileCatalogoOpen}
                    className={`w-full flex items-center justify-between px-4 py-3 min-h-[44px] rounded-lg text-base font-medium transition-colors cursor-pointer ${
                      isCatalogoActive
                        ? 'bg-[#F4EFE6] text-[#2E4A3B]'
                        : 'text-[#2C2A29] hover:bg-[#EFECE6]/70'
                    }`}
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        mobileCatalogoOpen ? 'rotate-180 text-[#2E4A3B]' : 'text-stone-500'
                      }`}
                      aria-hidden="true"
                    />
                  </button>

                  {mobileCatalogoOpen && (
                    <div className="pl-4 pr-1 py-1 space-y-0.5 border-l-2 border-[#B88A32]/40 ml-4">
                      {CATALOG_CATEGORIES.map((item) => (
                        <NavLink
                          key={item.href}
                          href={item.href}
                          exact={item.exact}
                          prefetch={false}
                          onClick={closeMobileMenu}
                          className="block px-3 py-2.5 rounded-lg text-sm"
                          activeClassName="bg-[#F4EFE6] text-[#2E4A3B] font-semibold"
                          inactiveClassName="text-stone-700 hover:bg-[#F4EFE6] hover:text-[#2E4A3B]"
                        >
                          {item.label}
                        </NavLink>
                      ))}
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
                className="flex items-center px-4 py-3 min-h-[44px] rounded-lg text-base font-medium transition-colors"
                activeClassName="bg-[#F4EFE6] text-[#2E4A3B]"
                inactiveClassName="text-[#2C2A29] hover:bg-[#EFECE6]/70"
              >
                {link.label}
              </NavLink>
            );
          })}

          <div className="pt-4 mt-4 border-t border-stone-200/70 space-y-1">
            <NavLink
              href="/envio-express"
              prefetch={false}
              onClick={closeMobileMenu}
              className="flex items-center px-4 py-2.5 rounded-lg text-sm text-stone-700 hover:bg-[#EFECE6]/70"
              activeClassName="text-[#2E4A3B] font-semibold"
              inactiveClassName="text-stone-700"
            >
              Envío Express en Bogotá
            </NavLink>
            <NavLink
              href="/preguntas-frecuentes"
              prefetch={false}
              onClick={closeMobileMenu}
              className="flex items-center px-4 py-2.5 rounded-lg text-sm text-stone-700 hover:bg-[#EFECE6]/70"
              activeClassName="text-[#2E4A3B] font-semibold"
              inactiveClassName="text-stone-700"
            >
              Preguntas Frecuentes
            </NavLink>
          </div>
        </nav>

        <div className="px-5 py-4 border-t border-stone-200/70 bg-[#F4EFE6]/60 space-y-2">
          <a
            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
              'Hola Sandra, me gustaría asesoría sobre las velas artesanales.'
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 w-full py-3 min-h-[44px] bg-[#2E4A3B] hover:bg-[#233A2E] text-white text-sm font-semibold rounded-full transition-colors shadow-xs"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            Asesoría por WhatsApp
          </a>
          <p className="text-xs text-center text-stone-600">{BUSINESS_HOURS}</p>
        </div>
      </AccessibleOverlay>
    </>
  );
}
