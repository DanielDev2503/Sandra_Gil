import {
  Baby,
  Briefcase,
  Cake,
  Feather,
  GraduationCap,
  Heart,
  Leaf,
  type LucideIcon,
} from 'lucide-react';

export const EVENTO_SLUGS = [
  'bautizos',
  'baby-showers',
  'bodas-aniversarios',
  'grados-academicos',
  'cumpleanos',
  'corporativos',
  'despedidas-homenajes',
] as const;

export type EventoSlug = (typeof EVENTO_SLUGS)[number];

export type OrnamentType =
  | 'olivo'
  | 'estrellas'
  | 'botanico'
  | 'laurel'
  | 'chispas'
  | 'geometrico'
  | 'hojas';

export interface EventoTheme {
  bg: string;
  veil: string;
  veil2?: string;
  accent: string;
  text: string;
  textMuted: string;
  border: string;
  badgeBg: string;
  ornament: OrnamentType;
  badgeExtra?: string;
}

export interface EventoRecordatorio {
  slug: EventoSlug;
  nombre: string;
  icon: LucideIcon;
  seoCopy: string;
  frase: string;
  theme: EventoTheme;
}

export function isEventoSlug(value: unknown): value is EventoSlug {
  return (
    typeof value === 'string' &&
    (EVENTO_SLUGS as readonly string[]).includes(value)
  );
}

export const EVENTOS: EventoRecordatorio[] = [
  {
    slug: 'bautizos',
    nombre: 'Bautizos',
    icon: Feather,
    seoCopy:
      'Recordatorios para bautizos en Bogotá en cera de soya, con etiqueta personalizada con el nombre y la fecha del bautizo.',
    frase:
      'Luz, pureza y ternura para agradecer a quienes acompañan el inicio de su camino.',
    theme: {
      bg: '#FDFCFB',
      veil: '#EBF3F9',
      accent: '#C59B38',
      text: '#4A3210',
      textMuted: '#5C4018',
      border: '#C59B38',
      badgeBg: '#EBF3F9',
      ornament: 'olivo',
    },
  },
  {
    slug: 'baby-showers',
    nombre: 'Baby Showers / Revelación de Género',
    icon: Baby,
    seoCopy:
      'Detalles para baby shower y revelación de género con aromas suaves y colores pastel personalizables.',
    frase:
      'Detalles llenos de dulzura y aroma para dar la bienvenida a una nueva vida.',
    theme: {
      bg: '#FFFBF7',
      veil: '#FCEEF2',
      veil2: '#EAF4FB',
      accent: '#B88A32',
      text: '#4A3210',
      textMuted: '#5C4018',
      border: '#B88A32',
      badgeBg: '#FCEEF2',
      ornament: 'estrellas',
    },
  },
  {
    slug: 'bodas-aniversarios',
    nombre: 'Bodas / Aniversarios',
    icon: Heart,
    seoCopy:
      'Recordatorios de bodas en cera de soya y detalles de aniversario con los nombres, la fecha y el aroma que elijas.',
    frase:
      'Recuerdos inolvidables creados a mano para celebrar el amor que perdura.',
    theme: {
      bg: '#FAF6F0',
      veil: '#F3E5E3',
      accent: '#B88A32',
      text: '#4A3210',
      textMuted: '#5C4018',
      border: '#B88A32',
      badgeBg: '#F3E5E3',
      ornament: 'botanico',
    },
  },
  {
    slug: 'grados-academicos',
    nombre: 'Grados Académicos',
    icon: GraduationCap,
    seoCopy:
      'Recordatorios para grados académicos con el nombre del graduando y los colores de la institución.',
    frase:
      'Un detalle simbólico para celebrar el esfuerzo, la meta cumplida y los nuevos comienzos.',
    theme: {
      bg: '#F8F7F4',
      veil: '#E2E8F0',
      accent: '#C59B38',
      text: '#1E293B',
      textMuted: '#334155',
      border: '#C59B38',
      badgeBg: '#E2E8F0',
      ornament: 'laurel',
    },
  },
  {
    slug: 'cumpleanos',
    nombre: 'Cumpleaños',
    icon: Cake,
    seoCopy:
      'Detalles de cumpleaños artesanales para invitados, adaptados a la temática y la paleta de la celebración.',
    frase:
      'Celebra un año más de vida regalando calidez, luz y aromas memorables.',
    theme: {
      bg: '#FFFDF9',
      veil: '#FEF3C7',
      veil2: '#FFEDD5',
      accent: '#D97706',
      text: '#4A3210',
      textMuted: '#5C4018',
      border: '#B88A32',
      badgeBg: '#FEF3C7',
      ornament: 'chispas',
    },
  },
  {
    slug: 'corporativos',
    nombre: 'Corporativos / de Marca',
    icon: Briefcase,
    seoCopy:
      'Regalos corporativos personalizados con logotipo y paleta de tu empresa para clientes, equipos y eventos de marca.',
    frase:
      'Regalos corporativos con identidad sensorial que dejan huella en clientes y equipos.',
    theme: {
      bg: '#F8FAFC',
      veil: '#F3F1ED',
      accent: '#A37628',
      text: '#1F2937',
      textMuted: '#374151',
      border: '#A37628',
      badgeBg: '#F3F1ED',
      ornament: 'geometrico',
      badgeExtra: 'Personalizable con logotipo y paleta de tu empresa',
    },
  },
  {
    slug: 'despedidas-homenajes',
    nombre: 'Despedidas / Homenajes',
    icon: Leaf,
    seoCopy:
      'Velas para homenajes, despedidas y conmemoraciones como símbolo de luz, gratitud y memoria.',
    frase:
      'Un símbolo de luz, gratitud y memoria para honrar los momentos más significativos.',
    theme: {
      bg: '#F7F7F5',
      veil: '#E7EDE9',
      accent: '#A38A5C',
      text: '#374151',
      textMuted: '#4B5563',
      border: '#A38A5C',
      badgeBg: '#E7EDE9',
      ornament: 'hojas',
    },
  },
];

export const EVENTOS_BY_SLUG: Record<EventoSlug, EventoRecordatorio> =
  EVENTOS.reduce(
    (acc, evento) => {
      acc[evento.slug] = evento;
      return acc;
    },
    {} as Record<EventoSlug, EventoRecordatorio>
  );
