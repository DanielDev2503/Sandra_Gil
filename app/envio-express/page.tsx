import type { Metadata } from 'next';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ExpressShippingForm from './ExpressShippingForm';
import {
  MapPin,
  CircleDollarSign,
  Truck,
  Clock,
  ClipboardCheck,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { DELIVERY_TIMELINE_SHORT } from '@/lib/store-policies';

export const metadata: Metadata = {
  title: 'Envío Express el Mismo Día en Bogotá',
  description:
    'Conoce cobertura, tiempos de alistamiento artesanal y cómo solicitar Envío Express en Bogotá D.C. con tu Order ID e ID de transacción Wompi.',
  openGraph: {
    title: 'Envío Express en Bogotá',
    description:
      'Servicio de entrega rápida en Bogotá D.C. por mensajería de aplicación verificada.',
    url: 'https://sandragilvelas.com/envio-express',
  },
  alternates: {
    canonical: 'https://sandragilvelas.com/envio-express',
  },
};

const SERVICE_CONDITIONS = [
  {
    icon: MapPin,
    title: 'Cobertura exclusiva en Bogotá D.C.',
    desc: 'El servicio de Envío Express aplica únicamente dentro del perímetro urbano de Bogotá D.C.',
  },
  {
    icon: CircleDollarSign,
    title: 'Tarifa adicional según distancia',
    desc: 'El valor del domicilio express se cotiza aparte según la distancia exacta entre nuestro taller y tu dirección de entrega.',
  },
  {
    icon: Truck,
    title: 'Mensajería por aplicación verificada',
    desc: 'Despachamos mediante plataformas confiables de mensajería directa (Picap, Mensajeros Urbanos, Rappi o motorizado aliado).',
  },
  {
    icon: Clock,
    title: 'Alistamiento artesanal previo',
    desc: `El envío estándar tarda ${DELIVERY_TIMELINE_SHORT} (según temporada). Para Express verificamos disponibilidad de stock listo y alistamiento antes de despachar.`,
  },
  {
    icon: ClipboardCheck,
    title: 'Verificación de compra Wompi',
    desc: 'Para agendar un despacho prioritario necesitamos tu número de pedido y el ID de transacción de Wompi.',
  },
];

export default function ExpressShippingPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      <Header />

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Hero claro y directo */}
        <section className="bg-[#F4EFE6] py-10 sm:py-14 border-b border-stone-200/80">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center space-y-3">
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif text-[#2C2A29] leading-tight">
              Envío Express en Bogotá D.C.
            </h1>
            <p className="text-base text-stone-700 max-w-2xl mx-auto leading-relaxed">
              Si necesitas tu pedido con entrega rápida dentro de Bogotá, revisa primero la cobertura y cómo se calcula el domicilio. Después, completa el formulario con tu número de pedido (lo encuentras en la pantalla o correo de confirmación) y el ID de transacción de Wompi.
            </p>
          </div>
        </section>

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
          {/* 1. PRIMERO: Explicación clara del servicio */}
          <section className="space-y-6">
            <div className="text-center space-y-1.5">
              <h2 className="text-2xl sm:text-3xl font-serif text-[#2C2A29]">
                Cómo funciona el servicio Express
              </h2>
              <p className="text-sm sm:text-base text-stone-600">
                Información clave antes de solicitar tu despacho prioritario.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {SERVICE_CONDITIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white rounded-xl border border-stone-200/80 p-5 space-y-2.5"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#F4EFE6] text-[#855E16] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-serif text-lg text-[#2C2A29]">{item.title}</h3>
                    <p className="text-sm text-stone-600 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 2. DESPUÉS: Formulario post-compra */}
          <section className="max-w-4xl mx-auto space-y-4">
            <div className="text-center">
              <h2 className="text-2xl sm:text-3xl font-serif text-[#2C2A29]">
                Solicitar Envío Express para tu pedido
              </h2>
              <p className="text-sm text-stone-600 mt-1">
                ¿Ya pagaste tu compra en Wompi? Completa estos datos para cotizar y coordinar tu domiciliario por WhatsApp.
              </p>
            </div>
            <ExpressShippingForm />
          </section>

          {/* 3. Banner secundario al catálogo */}
          <section className="bg-[#23201E] text-[#FAF8F5] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-1 text-center sm:text-left">
              <h2 className="text-xl font-serif text-white">
                ¿Aún no has elegido tus productos?
              </h2>
              <p className="text-sm text-stone-300 max-w-md">
                Explora nuestro catálogo completo en stock antes de solicitar el Envío Express.
              </p>
            </div>

            <Link
              href="/catalogo"
              className="rounded-full btn-cta-purchase text-sm font-semibold px-6 py-3 min-h-[46px] inline-flex items-center justify-center gap-2 shrink-0"
            >
              <span>Ver catálogo</span>
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
