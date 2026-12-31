import {
  DELIVERY_TIMELINE_LONG,
  FREE_SHIPPING_LIST_TEXT,
  MAX_BURN_HOURS,
  WHATSAPP_DISPLAY,
  WICK_TRIM_MM,
} from './store-policies';

export interface FAQItem {
  id: string;
  pregunta: string;
  respuesta: string;
  categoria: string;
  orden: number;
  activo: boolean;
}

export const FAQ_CATEGORIES = [
  'Todas',
  'Envíos y Entregas',
  'Cuidados de la Vela',
  'Pedidos y Pagos',
  'Aromas y Colecciones',
  'Personalizadas y Eventos',
] as const;

export type FAQCategory = (typeof FAQ_CATEGORIES)[number];

export const INITIAL_FAQS: FAQItem[] = [
  {
    id: 'faq-envios-1',
    pregunta: '¿Hacen envíos en Bogotá y municipios aledaños?',
    respuesta: `Sí, ofrecemos **Envío GRATIS ($0 COP)** en **${FREE_SHIPPING_LIST_TEXT}**. Para el resto del país despachamos vía Servientrega por una tarifa estándar de $9.000 COP y $24.000 COP para trayectos especiales.`,
    categoria: 'Envíos y Entregas',
    orden: 1,
    activo: true,
  },
  {
    id: 'faq-envios-2',
    pregunta: '¿Cuánto tiempo tarda en llegar mi pedido?',
    respuesta: `El tiempo estimado de entrega es de **${DELIVERY_TIMELINE_LONG}**. Si te encuentras en Bogotá D.C. y necesitas tu pedido el mismo día, puedes consultar nuestro servicio de **Envío Express** con costo adicional según distancia.`,
    categoria: 'Envíos y Entregas',
    orden: 2,
    activo: true,
  },
  {
    id: 'faq-envios-3',
    pregunta: '¿Cómo protegen las velas y flores artesanales durante el transporte?',
    respuesta:
      'Utilizamos un sistema de embalaje multicapa con papel kraft corrugado, burbuja amortiguadora y cajas rígidas reforzadas. Si tu pedido llega con algún daño de transporte, repórtalo con fotos o video dentro de las **primeras 48 horas** y lo repondremos o reembolsaremos sin costo adicional.',
    categoria: 'Envíos y Entregas',
    orden: 3,
    activo: true,
  },
  {
    id: 'faq-envios-4',
    pregunta: '¿Puedo recoger mi pedido personalmente en el taller?',
    respuesta: `Sí, contamos con punto de entrega coordinado en nuestro taller en Bogotá. Al realizar tu compra o escribirnos por WhatsApp (${WHATSAPP_DISPLAY}), indícanos que deseas recogida presencial para agendar tu horario.`,
    categoria: 'Envíos y Entregas',
    orden: 4,
    activo: true,
  },
  {
    id: 'faq-cuidados-1',
    pregunta: '¿Cómo debo encender mi vela la primera vez para evitar el efecto túnel?',
    respuesta: `En el primer encendido permite que la piscina de cera se derrita de forma pareja sin superar las **${MAX_BURN_HOURS} horas continuas** de quemado. Antes de volver a encenderla, deja que se enfríe por completo y recorta el pabilo a **${WICK_TRIM_MM} mm**.`,
    categoria: 'Cuidados de la Vela',
    orden: 5,
    activo: true,
  },
  {
    id: 'faq-cuidados-2',
    pregunta: '¿Por qué debo recortar el pabilo y cuál es el tiempo máximo de encendido?',
    respuesta: `Antes de cada uso, **recorta el pabilo a ${WICK_TRIM_MM} mm** para mantener una llama estable, sin humo ni hollín, y evitar que el envase se sobrecaliente. Además, deja la vela encendida **máximo ${MAX_BURN_HOURS} horas continuas** sobre una superficie plana resistente al calor y fuera del alcance de niños y mascotas.`,
    categoria: 'Cuidados de la Vela',
    orden: 6,
    activo: true,
  },
  {
    id: 'faq-cuidados-3',
    pregunta: '¿Qué precauciones debo tener con las flores artesanales e incrustaciones?',
    respuesta:
      'Nuestras flores artesanales y decoraciones están dispuestas en la superficie. A medida que la cera se consume, si algún elemento decorativo se acerca a la llama, retíralo suavemente con unas pinzas o apártalo hacia el borde para mantener una llama limpia.',
    categoria: 'Cuidados de la Vela',
    orden: 7,
    activo: true,
  },
  {
    id: 'faq-cuidados-4',
    pregunta: '¿Por qué la cera de soya queda con textura rugosa después de apagarse?',
    respuesta:
      'La textura ligeramente irregular después de enfriarse es característica natural de la cera de soya vegetal sin mezclas de parafina. No afecta su aroma ni desempeño.',
    categoria: 'Cuidados de la Vela',
    orden: 8,
    activo: true,
  },
  {
    id: 'faq-cuidados-5',
    pregunta: '¿Cómo puedo limpiar y reutilizar el envase cuando se termine la vela?',
    respuesta:
      'Cuando quede aproximadamente 1 cm de cera, retira los residuos con agua tibia y jabón suave. Puedes reutilizar el recipiente como joyero, maceta pequeña, portalápices o pieza decorativa.',
    categoria: 'Cuidados de la Vela',
    orden: 9,
    activo: true,
  },
  {
    id: 'faq-pagos-1',
    pregunta: '¿Qué métodos de pago aceptan en la tienda?',
    respuesta:
      'Contamos con pasarela de pagos segura **Wompi** que procesa tarjetas de crédito y débito (Visa, Mastercard, American Express), PSE, Nequi, Daviplata y corresponsales Bancolombia.',
    categoria: 'Pedidos y Pagos',
    orden: 10,
    activo: true,
  },
  {
    id: 'faq-pagos-2',
    pregunta: '¿Puedo enviar una vela como regalo con una tarjeta dedicatoria?',
    respuesta:
      'Sí. En las notas de tu pedido al pagar o por WhatsApp, déjanos tu mensaje y lo incluiremos en una tarjeta de regalo sin costo adicional.',
    categoria: 'Pedidos y Pagos',
    orden: 11,
    activo: true,
  },
  {
    id: 'faq-pagos-3',
    pregunta: '¿Cómo sé si mi pedido fue confirmado con éxito?',
    respuesta:
      'Tan pronto se aprueba tu pago en Wompi, verás la pantalla de confirmación con tu número de pedido y recibirás seguimiento por WhatsApp sobre el alistamiento y despacho.',
    categoria: 'Pedidos y Pagos',
    orden: 12,
    activo: true,
  },
  {
    id: 'faq-aromas-1',
    pregunta: '¿Qué hace diferente a una vela de soya frente a una vela convencional?',
    respuesta:
      'La cera de soya es de origen vegetal, renovable y no tóxica. Quema a menor temperatura, dura más tiempo y libera el aroma de forma gradual sin humo negro de parafina.',
    categoria: 'Aromas y Colecciones',
    orden: 13,
    activo: true,
  },
  {
    id: 'faq-aromas-2',
    pregunta: '¿Qué tipo de fragancias y esencias utilizan?',
    respuesta:
      'Utilizamos esencias aromáticas de grado cosmético libres de ftalatos y parabenos, seleccionadas en 28 aromas agrupados en 4 familias olfativas: Relajantes, Frescos & Cítricos, Dulces & Cálidos y Florales.',
    categoria: 'Aromas y Colecciones',
    orden: 14,
    activo: true,
  },
  {
    id: 'faq-aromas-3',
    pregunta: '¿Ofrecen talleres presenciales de creación de velas?',
    respuesta:
      'Sí, organizamos talleres didácticos de creación de velas y aromaterapia en Bogotá. Escríbenos por WhatsApp para consultar fechas disponibles y cupos.',
    categoria: 'Aromas y Colecciones',
    orden: 15,
    activo: true,
  },
  {
    id: 'faq-personalizadas-1',
    pregunta: '¿Elaboran recordatorios para bodas, bautizos y eventos corporativos?',
    respuesta:
      'Sí, personalizamos nuestros diseños base para bodas, bautizos, baby showers, comuniones y regalos corporativos: color, aroma, etiqueta con nombre o logotipo y empaque listo para entregar.',
    categoria: 'Personalizadas y Eventos',
    orden: 16,
    activo: true,
  },
  {
    id: 'faq-personalizadas-2',
    pregunta: '¿Con cuánto tiempo de antelación debo solicitar un pedido personalizado?',
    respuesta:
      'Para lotes de eventos o más de 20 unidades recomendamos contactarnos con 2 a 3 semanas de anticipación. Para pedidos menores en Bogotá, consúltanos disponibilidad por WhatsApp.',
    categoria: 'Personalizadas y Eventos',
    orden: 17,
    activo: true,
  },
];
