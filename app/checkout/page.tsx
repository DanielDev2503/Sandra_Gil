'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useCart } from '@/context/CartContext';
import {
  trackAddPaymentInfo,
  trackAddShippingInfo,
  trackBeginCheckout,
  trackWhatsAppClick,
} from '@/lib/analytics';
import { ArrowLeft, CreditCard, MessageCircle, ShoppingBag, Truck, ShieldCheck, AlertCircle } from 'lucide-react';
import FormField from '@/components/ui/FormField';
import LiveRegion from '@/components/ui/LiveRegion';

const WA_NUMBER = '573175752029';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import SkeletonImage from '@/components/SkeletonImage';
import {
  COLOMBIA_CITIES,
  getCityById,
  SHIPPING_ZONES,
  getEstimatedDeliveryInfo,
} from '@/lib/colombia-cities';

export default function CheckoutPage() {
  const { cart, cartTotal, cartCount } = useCart();
  const router = useRouter();

  // Form State
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    ciudadId: 'bogota', // Default to Bogota D.C.
    direccion: '',
    notas: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  const nombreRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const telefonoRef = useRef<HTMLInputElement>(null);
  const ciudadIdRef = useRef<HTMLSelectElement>(null);
  const direccionRef = useRef<HTMLInputElement>(null);
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const hasTrackedCheckout = useRef(false);

  // Redirect if cart is empty
  useEffect(() => {
    if (isClient && cart.length === 0) {
      router.push('/');
    } else if (isClient && cart.length > 0 && !hasTrackedCheckout.current) {
      hasTrackedCheckout.current = true;
      trackBeginCheckout({
        value: cartTotal,
        itemCount: cartCount,
        items: cart.map((item) => ({
          id: item.id,
          name: item.nombre,
          price: item.precio,
          quantity: item.cantidad,
          aroma: item.aroma || undefined,
        })),
      });
    }
  }, [cart, cartTotal, cartCount, isClient, router]);

  if (!isClient || cart.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 border-4 border-[#A68F81] border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-stone-600 text-sm">Cargando tu pedido...</p>
        </div>
      </div>
    );
  }

  const selectedCity = getCityById(formData.ciudadId);
  const shippingCost = SHIPPING_ZONES[selectedCity.zone].cost;
  const grandTotal = cartTotal + shippingCost;
  const deliveryInfo = getEstimatedDeliveryInfo(selectedCity);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (name === 'ciudadId') {
      const nextCity = getCityById(value);
      const nextShippingCost = SHIPPING_ZONES[nextCity.zone].cost;
      trackAddShippingInfo({
        value: cartTotal + nextShippingCost,
        shippingTier: SHIPPING_ZONES[nextCity.zone].name,
        shippingCost: nextShippingCost,
        city: nextCity.name,
        items: cart.map((item) => ({
          id: item.id,
          name: item.nombre,
          price: item.precio,
          quantity: item.cantidad,
          aroma: item.aroma || undefined,
        })),
      });
    }
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const tempErrors: Record<string, string> = {};

    if (!formData.nombre.trim()) tempErrors.nombre = 'El nombre es obligatorio';
    if (!formData.email.trim()) {
      tempErrors.email = 'El correo electrónico es obligatorio';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      tempErrors.email = 'El correo electrónico no es válido';
    }
    
    // Colombian Mobile phone validation (10 digits, starts with 3)
    if (!formData.telefono.trim()) {
      tempErrors.telefono = 'El teléfono celular es obligatorio';
    } else if (!/^3\d{9}$/.test(formData.telefono.replace(/\s+/g, ''))) {
      tempErrors.telefono = 'Debe ser un número celular de 10 dígitos (Ej: 3001234567)';
    }

    if (!formData.ciudadId) {
      tempErrors.ciudadId = 'Selecciona una ciudad o municipio de destino';
    }

    if (!formData.direccion.trim()) tempErrors.direccion = 'La dirección de envío es obligatoria';

    setErrors(tempErrors);

    const fieldRefs: Record<string, React.RefObject<HTMLElement | null>> = {
      nombre: nombreRef,
      email: emailRef,
      telefono: telefonoRef,
      ciudadId: ciudadIdRef,
      direccion: direccionRef,
    };
    const firstInvalidField = ['nombre', 'email', 'telefono', 'ciudadId', 'direccion'].find(
      (field) => Boolean(tempErrors[field])
    );
    if (firstInvalidField) {
      fieldRefs[firstInvalidField]?.current?.focus();
    }

    return Object.keys(tempErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!validate()) return;

    setIsLoading(true);

    const analyticsItems = cart.map((item) => ({
      id: item.id,
      name: item.nombre,
      price: item.precio,
      quantity: item.cantidad,
      aroma: item.aroma || undefined,
    }));

    trackAddShippingInfo({
      value: grandTotal,
      shippingTier: SHIPPING_ZONES[selectedCity.zone].name,
      shippingCost,
      city: selectedCity.name,
      items: analyticsItems,
    });

    try {
      // Create order in backend and get Wompi configuration
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cliente_nombre: formData.nombre,
          cliente_email: formData.email,
          cliente_telefono: formData.telefono.replace(/\s+/g, ''),
          ciudad_id: selectedCity.id,
          ciudad: selectedCity.name,
          departamento: selectedCity.departamento,
          region: selectedCity.departamento,
          direccion_envio: formData.direccion,
          notas_entrega: formData.notas,
          items: cart.map((item) => ({
            producto_id: item.id,
            cantidad: item.cantidad,
            precio_unitario: item.precio,
            aroma: item.aroma ?? undefined,
            variacion_id: item.variacionId ?? undefined,
            variacion_nombre: item.variacionNombre ?? undefined,
          })),
        }),
      });

      if (!response.ok) {
        throw new Error('Error al registrar el pedido.');
      }

      const data = await response.json();

      // Submit form programmatically to Wompi hosted checkout
      const wompiForm = document.createElement('form');
      wompiForm.method = 'GET';
      wompiForm.action = data.wompiUrl;

      const params = {
        'public-key': data.publicKey,
        'currency': 'COP',
        'amount-in-cents': data.amountInCents.toString(),
        'reference': data.reference,
        'signature:integrity': data.signature,
        'redirect-url': data.redirectUrl,
        'customer-data:email': formData.email,
        'customer-data:full-name': formData.nombre,
        'customer-data:phone-number': formData.telefono.replace(/\s+/g, ''),
        'shipping-address:address-line-1': formData.direccion,
        'shipping-address:city': selectedCity.name,
        'shipping-address:region': selectedCity.departamento,
        'shipping-address:country': 'CO',
        'shipping-address:phone-number': formData.telefono.replace(/\s+/g, ''),
      };

      for (const [key, value] of Object.entries(params)) {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = key;
        input.value = value;
        wompiForm.appendChild(input);
      }

      document.body.appendChild(wompiForm);
      trackAddPaymentInfo({
        value: grandTotal,
        paymentType: 'wompi',
        items: analyticsItems,
      });
      wompiForm.submit();
    } catch (err) {
      console.error(err);
      setSubmitError('Ocurrió un error al procesar tu pedido. Por favor intenta de nuevo.');
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col font-sans">
      {/* Mini Header */}
      <header className="py-4 sm:py-6 border-b border-stone-200 bg-white sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-1.5 text-stone-600 hover:text-stone-900 transition text-xs sm:text-sm font-medium min-h-[44px] py-2">
            <ArrowLeft className="w-4 h-4 shrink-0" /> <span className="truncate">Volver al catálogo</span>
          </Link>
          <span className="font-serif tracking-widest text-base sm:text-lg font-light text-stone-900">SANDRA GIL</span>
        </div>
      </header>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        <h1 className="text-2xl sm:text-3xl font-serif font-light text-stone-900 mb-6">
          Finalizar Compra
        </h1>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          
          {/* Left Column: Form */}
          <div className="lg:col-span-7 bg-white p-4 sm:p-8 rounded-lg border border-stone-200/60 shadow-xs">
            <h2 className="text-lg sm:text-xl font-serif font-medium text-stone-900 mb-5 sm:mb-6 flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#A68F81] shrink-0" /> Datos de Envío y Contacto
            </h2>

            <form onSubmit={handleSubmit} noValidate className="space-y-4 sm:space-y-5">
              {/* Full Name */}
              <FormField
                id="nombre"
                label="Nombre Completo"
                required
                error={errors.nombre}
              >
                {(fieldProps) => (
                  <input
                    ref={nombreRef}
                    type="text"
                    name="nombre"
                    autoComplete="name"
                    value={formData.nombre}
                    onChange={handleChange}
                    className={`w-full p-3 sm:p-3.5 text-base sm:text-sm min-h-[44px] bg-stone-50 border rounded-sm outline-hidden transition focus:bg-white focus:border-[#A68F81] focus-visible:ring-2 focus-visible:ring-[#A68F81]/40 ${
                      errors.nombre ? 'border-red-400' : 'border-stone-300'
                    }`}
                    placeholder="Ej: Carolina Restrepo"
                    {...fieldProps}
                  />
                )}
              </FormField>

              {/* Email & Phone (stacked on mobile, 2 columns on sm+) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  id="email"
                  label="Correo Electrónico"
                  required
                  error={errors.email}
                >
                  {(fieldProps) => (
                    <input
                      ref={emailRef}
                      type="email"
                      name="email"
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleChange}
                      className={`w-full p-3 sm:p-3.5 text-base sm:text-sm min-h-[44px] bg-stone-50 border rounded-sm outline-hidden transition focus:bg-white focus:border-[#A68F81] focus-visible:ring-2 focus-visible:ring-[#A68F81]/40 ${
                        errors.email ? 'border-red-400' : 'border-stone-300'
                      }`}
                      placeholder="ejemplo@correo.com"
                      {...fieldProps}
                    />
                  )}
                </FormField>

                <FormField
                  id="telefono"
                  label="Teléfono Celular"
                  labelRight={
                    <span className="text-[10px] lowercase text-stone-400 font-normal">Requerido Wompi</span>
                  }
                  required
                  error={errors.telefono}
                >
                  {(fieldProps) => (
                    <input
                      ref={telefonoRef}
                      type="tel"
                      name="telefono"
                      autoComplete="tel"
                      value={formData.telefono}
                      onChange={handleChange}
                      className={`w-full p-3 sm:p-3.5 text-base sm:text-sm min-h-[44px] bg-stone-50 border rounded-sm outline-hidden transition focus:bg-white focus:border-[#A68F81] focus-visible:ring-2 focus-visible:ring-[#A68F81]/40 ${
                        errors.telefono ? 'border-red-400' : 'border-stone-300'
                      }`}
                      placeholder="Ej: 3123456789"
                      {...fieldProps}
                    />
                  )}
                </FormField>
              </div>

              {/* City Selection */}
              <div>
                <FormField
                  id="ciudadId"
                  label="Ciudad o Municipio de Destino"
                  labelRight={
                    <span className="text-[10px] text-stone-400 font-normal">Aliado Servientrega</span>
                  }
                  required
                  error={errors.ciudadId}
                >
                  {(fieldProps) => (
                    <select
                      ref={ciudadIdRef}
                      name="ciudadId"
                      autoComplete="address-level2"
                      value={formData.ciudadId}
                      onChange={handleChange}
                      className="w-full p-3 sm:p-3.5 text-base sm:text-sm min-h-[44px] bg-stone-50 border border-stone-300 rounded-sm outline-hidden transition focus:bg-white focus:border-[#A68F81] focus-visible:ring-2 focus-visible:ring-[#A68F81]/40 cursor-pointer"
                      {...fieldProps}
                    >
                      {COLOMBIA_CITIES.map((city) => (
                        <option key={city.id} value={city.id}>
                          {city.name} ({city.departamento})
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>

                {/* Dynamic Delivery Time & Shipping Fee Alert Card below select */}
                <LiveRegion
                  politeness="polite"
                  role="status"
                  className="mt-3 bg-amber-50/70 border border-amber-200/80 rounded-md p-3.5 text-xs text-amber-950 space-y-1.5"
                >
                  <div className="flex items-center justify-between font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>Zona: {SHIPPING_ZONES[selectedCity.zone].name}</span>
                    </span>
                    <span className={shippingCost === 0 ? 'text-amber-700 font-bold' : 'text-amber-900 font-bold'}>
                      {shippingCost === 0 ? 'Envío GRATIS ($0 COP)' : `$${shippingCost.toLocaleString('es-CO')} COP`}
                    </span>
                  </div>
                  <p className="text-stone-600 text-[11px] leading-relaxed">
                    ⏱️ <strong>Tiempo estimado de entrega:</strong> {deliveryInfo.totalRangeText} ({deliveryInfo.breakdownText}).
                  </p>
                </LiveRegion>
              </div>

              {/* Shipping Address */}
              <FormField
                id="direccion"
                label="Dirección Completa (Calle, Cra, Apto, Casa)"
                required
                error={errors.direccion}
              >
                {(fieldProps) => (
                  <input
                    ref={direccionRef}
                    type="text"
                    name="direccion"
                    autoComplete="street-address"
                    value={formData.direccion}
                    onChange={handleChange}
                    className={`w-full p-3 sm:p-3.5 text-base sm:text-sm min-h-[44px] bg-stone-50 border rounded-sm outline-hidden transition focus:bg-white focus:border-[#A68F81] focus-visible:ring-2 focus-visible:ring-[#A68F81]/40 ${
                      errors.direccion ? 'border-red-400' : 'border-stone-300'
                    }`}
                    placeholder="Ej: Calle 127 # 45 - 20, Apto 402"
                    {...fieldProps}
                  />
                )}
              </FormField>

              {/* Delivery Notes */}
              <FormField
                id="notas"
                label="Notas de Entrega (Opcional)"
              >
                {(fieldProps) => (
                  <textarea
                    name="notas"
                    value={formData.notas}
                    onChange={handleChange}
                    rows={3}
                    className="w-full p-3 sm:p-3.5 text-base sm:text-sm bg-stone-50 border border-stone-300 rounded-sm outline-hidden transition focus:bg-white focus:border-[#A68F81] focus-visible:ring-2 focus-visible:ring-[#A68F81]/40 resize-none"
                    placeholder="Ej: Dejar en portería. Timbrar en el apto 402."
                    {...fieldProps}
                  />
                )}
              </FormField>

              {/* Inline submission error banner (always mounted live region) */}
              <LiveRegion role="alert" politeness="assertive">
                {submitError ? (
                  <div className="flex items-start gap-2.5 rounded-md border border-red-300 bg-red-50 px-3.5 py-3 text-xs text-red-800">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" aria-hidden="true" />
                    <span>{submitError}</span>
                  </div>
                ) : null}
              </LiveRegion>

              {/* Pay Button: Full width w-full with min-h-[44px] */}
              <button
                type="submit"
                disabled={isLoading}
                className={`w-full py-4 min-h-[44px] mt-6 text-xs sm:text-sm uppercase tracking-widest font-bold text-white transition-all duration-300 flex items-center justify-center gap-2 rounded-full cursor-pointer active:scale-98 ${
                  isLoading
                    ? 'bg-[#A68F81] cursor-not-allowed'
                    : 'bg-[#2C2A29] hover:bg-[#A68F81] shadow-md hover:shadow-lg'
                }`}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Procesando orden...
                  </>
                ) : (
                  <>
                    <CreditCard className="w-4 h-4 shrink-0" /> Proceder al pago seguro con Wompi (${grandTotal.toLocaleString('es-CO')} COP)
                  </>
                )}
              </button>

              <div className="pt-3 space-y-2.5 text-center">
                <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-stone-600">
                  <span className="px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200">Nequi</span>
                  <span className="px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200">Daviplata</span>
                  <span className="px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200">PSE</span>
                  <span className="px-2.5 py-1 rounded-full bg-stone-100 border border-stone-200">Visa / Mastercard</span>
                </div>
                <a
                  href={`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
                    `Hola Sandra, estoy en el checkout y prefiero confirmar o pagar por WhatsApp:\n${cart
                      .map(
                        (item) =>
                          `- ${item.cantidad}x ${item.nombre}${
                            item.aroma && item.aroma !== 'Aroma por defecto'
                              ? ` (${item.aroma})`
                              : ''
                          } — $${(item.precio * item.cantidad).toLocaleString('es-CO')} COP`
                      )
                      .join('\n')}\nCiudad: ${selectedCity.name} (${
                      shippingCost === 0 ? 'Envío GRATIS' : `Envío $${shippingCost.toLocaleString('es-CO')} COP`
                    })\nTotal: $${grandTotal.toLocaleString('es-CO')} COP`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    trackWhatsAppClick(
                      'checkout_whatsapp_assist',
                      cart.map((i) => i.nombre).slice(0, 3).join(', '),
                      grandTotal
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-[#855E16] hover:text-[#4A3210] underline underline-offset-4 decoration-[#B88A32]/60"
                >
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>¿Prefieres confirmar o pagar por WhatsApp?</span>
                </a>
              </div>
            </form>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5 bg-stone-100/70 p-4 sm:p-8 rounded-lg border border-stone-200/60 space-y-5 sm:space-y-6">
            <h2 className="text-base sm:text-lg font-serif font-medium text-stone-900 flex items-center gap-2 pb-3.5 border-b border-stone-200">
              <ShoppingBag className="w-5 h-5 text-stone-700 shrink-0" /> Resumen del Pedido
            </h2>

            {/* Cart Items */}
            <div className="divide-y divide-stone-200/70 max-h-80 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div key={item.id} className="flex gap-3 sm:gap-4 py-3 first:pt-0 last:pb-0">
                  <div className="relative w-14 h-14 sm:w-16 sm:h-16 bg-stone-200 rounded-xs shrink-0 overflow-hidden">
                    <SkeletonImage
                      src={item.url_imagen}
                      alt={`Vela artesanal ${item.nombre} Sandra Gil`}
                      className="w-full h-full object-cover"
                      fill
                      sizes="64px"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs font-medium text-stone-900 truncate">{item.nombre}</h3>
                    {item.variacionNombre && (
                      <p className="text-[10px] text-[#B88A32] font-semibold mt-0.5">{item.variacionNombre}</p>
                    )}
                    <p className="text-[10px] text-[#A68F81] mt-0.5">{item.aroma}</p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-stone-500">Cant: {item.cantidad}</span>
                      <span className="text-xs font-semibold text-stone-900">
                        ${(item.precio * item.cantidad).toLocaleString('es-CO')} COP
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Servientrega Shipping Summary Explanatory Card */}
            <div className="bg-white p-3.5 rounded-md border border-amber-200/80 space-y-1.5 text-xs font-sans">
              <div className="flex items-center gap-2 text-stone-900 font-semibold">
                <Truck className="w-4 h-4 text-brand-gold shrink-0" />
                <span>Aliado Oficial de Envíos: Servientrega</span>
              </div>
              <p className="text-stone-600 text-[11px] leading-relaxed">
                <strong>Tiempo total estimado:</strong> {deliveryInfo.totalRangeText} <br />
                <span className="text-stone-500">(1-2 días elaboración artesanal + {selectedCity.transitDaysText} transporte)</span>
              </p>
            </div>

            {/* Price Calculations */}
            <div className="pt-3.5 border-t border-stone-200 space-y-2.5 text-xs sm:text-sm">
              <div className="flex justify-between text-stone-600">
                <span>Productos ({cartCount})</span>
                <span>${cartTotal.toLocaleString('es-CO')} COP</span>
              </div>
              <div className="flex justify-between text-stone-600 items-center">
                <span className="flex items-center gap-1">Envío a {selectedCity.name}</span>
                {shippingCost === 0 ? (
                  <span className="font-bold text-amber-700">GRATIS ($0 COP)</span>
                ) : (
                  <span className="font-semibold text-stone-900">${shippingCost.toLocaleString('es-CO')} COP</span>
                )}
              </div>
              
              <div className="pt-3 border-t border-stone-200 flex justify-between items-center text-stone-900 font-medium">
                <span className="text-sm sm:text-base font-serif">Total a Pagar</span>
                <span className="text-base sm:text-lg font-serif font-bold text-[#2C2A29]">
                  ${grandTotal.toLocaleString('es-CO')} COP
                </span>
              </div>
            </div>

            {/* Payment security info */}
            <div className="bg-white p-3.5 sm:p-4 rounded-sm border border-stone-200/50 flex gap-2.5 sm:gap-3 items-start font-sans">
              <CreditCard className="w-5 h-5 text-[#A68F81] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-stone-850">Transacción 100% Protegida</p>
                <p className="text-[10px] text-stone-500 mt-1 leading-relaxed">
                  Pago seguro procesado por Wompi (Bancolombia). Aceptamos Nequi, PSE y Tarjetas. Tus datos están completamente encriptados.
                </p>
              </div>
            </div>

            {/* Delivery Guarantee Info */}
            <div className="bg-[#F5F2EC] p-3.5 sm:p-4 rounded-sm border border-[#A68F81]/40 flex gap-2.5 sm:gap-3 items-start font-sans">
              <ShieldCheck className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-stone-850">Garantía de Entrega Perfecta</p>
                <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                  Despachos protegidos con embalaje especial en alianzas con Servientrega. Garantía de entrega impecable.
                </p>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
