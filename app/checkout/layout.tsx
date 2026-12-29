import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Finalizar Compra',
  description:
    'Completa tus datos de envío y finaliza tu compra segura de velas artesanales de cera de soya con Wompi en Sandra Gil Velas.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function CheckoutLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
