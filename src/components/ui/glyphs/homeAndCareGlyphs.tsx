import type { ProductSvgSpec } from './types';

/**
 * Ilustraciones diferenciadas para Hogar, Aseo & Salud,
 * Productos para mascotas y Jardín & Hogar.
 */
export const HOME_AND_CARE_GLYPHS: Record<string, ProductSvgSpec> = {
  // === HOGAR ===
  'papel-higienico': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="10" y="12" width="20" height="19" rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <ellipse cx="20" cy="12" rx="10" ry="3.6" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.4" />
        <ellipse cx="20" cy="12" rx="3.4" ry="1.3" fill="#94A3B8" />
        <path d="M14 23h12" stroke="#CBD5E1" strokeWidth="1.3" strokeDasharray="2 2" />
      </g>
    ),
  },
  'detergente-capsulas': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <rect x="8" y="11" width="24" height="19" rx="6" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
        <path d="M10 20c0-4 3-7 7-7h6c4 0 7 3 7 7s-3 7-7 7h-6c-4 0-7-3-7-7z" fill="#3B82F6" />
        <circle cx="15.5" cy="20" r="3.5" fill="#F97316" />
        <circle cx="24.5" cy="20" r="3.5" fill="#22C55E" />
      </g>
    ),
  },
  'lavavajillas-mano': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <rect x="17" y="4" width="6" height="5" rx="1.5" fill="#EF4444" />
        <path d="M15 9h10l3 8v13a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V17l3-8z" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
        <rect x="14" y="20" width="12" height="7" rx="1.5" fill="#FFFFFF" />
      </g>
    ),
  },
  'estropajo': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="7" y="16" width="26" height="13" rx="3" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
        <rect x="7" y="13" width="26" height="5" rx="2" fill="#15803D" stroke="#14532D" strokeWidth="1.3" />
        <circle cx="13" cy="23" r="1.2" fill="#CA8A04" />
        <circle cx="22" cy="24" r="1.4" fill="#CA8A04" />
        <circle cx="27" cy="22" r="1" fill="#CA8A04" />
      </g>
    ),
  },
  'spray-limpiador': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M14 14h12l2 18H12l2-18z" fill="#F97316" stroke="#9A3412" strokeWidth="1.4" />
        <path d="M16 14v-5h11l-2 5" fill="#FFFFFF" stroke="#9A3412" strokeWidth="1.3" />
        <rect x="15" y="20" width="10" height="7" rx="1.5" fill="#FEF3C7" />
      </g>
    ),
  },
  'gel-wc': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M17 6l6-1 1 6h-8l1-5z" fill="#1D4ED8" />
        <path d="M13 11h14l2 21H11l2-21z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
        <rect x="14" y="19" width="12" height="7" rx="1.5" fill="#FFFFFF" />
      </g>
    ),
  },
  'guantes-goma': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M13 31V14a2 2 0 1 1 4 0v5h1v-7a2 2 0 1 1 4 0v7h1v-6a2 2 0 1 1 4 0v18H13z" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" strokeLinejoin="round" />
      </g>
    ),
  },
  'ambientador-hogar': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <rect x="13" y="13" width="14" height="19" rx="4" fill="#A855F7" stroke="#6B21A8" strokeWidth="1.4" />
        <rect x="16" y="8" width="8" height="5" rx="1.5" fill="#E9D5FF" stroke="#6B21A8" strokeWidth="1.2" />
        <path d="M25 8l4-2M26 11h4" stroke="#A855F7" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'pilas-bombilla': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="10" y="12" width="10" height="20" rx="2" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
        <rect x="10" y="18" width="10" height="14" fill="#1E293B" />
        <rect x="13" y="9" width="4" height="3" fill="#CBD5E1" />
        <rect x="22" y="14" width="9" height="18" rx="2" fill="#22C55E" stroke="#14532D" strokeWidth="1.4" />
        <rect x="24.5" y="11" width="4" height="3" fill="#CBD5E1" />
      </g>
    ),
  },
  'tupper-botella': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="7" y="16" width="26" height="14" rx="3" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
        <rect x="6" y="13" width="28" height="4.5" rx="2" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.3" />
      </g>
    ),
  },
  'papeleria-cinta': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <circle cx="20" cy="20" r="11" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="5" fill="#FFFFFF" stroke="#92400E" strokeWidth="1.3" />
      </g>
    ),
  },

  // === ASEO & SALUD ===
  'gel-ducha': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="5" rx="1.5" fill="#0284C7" />
        <rect x="12" y="10" width="16" height="22" rx="5" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
        <circle cx="20" cy="21" r="4" fill="#FFFFFF" />
      </g>
    ),
  },
  'acondicionador-pelo': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="5" rx="1.5" fill="#BE185D" />
        <rect x="12" y="10" width="16" height="22" rx="5" fill="#F472B6" stroke="#9D174D" strokeWidth="1.5" />
        <rect x="14" y="18" width="12" height="6" rx="2" fill="#FCE7F3" />
      </g>
    ),
  },
  'serum-facial': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="18" y="4" width="4" height="5" rx="2" fill="#1E293B" />
        <rect x="15" y="9" width="10" height="4" rx="1" fill="#94A3B8" />
        <rect x="12" y="13" width="16" height="19" rx="4" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
        <rect x="14" y="19" width="12" height="8" rx="1.5" fill="#FFFFFF" />
      </g>
    ),
  },
  'balsamo-labial': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <rect x="14" y="16" width="12" height="16" rx="3" fill="#EC4899" stroke="#9D174D" strokeWidth="1.4" />
        <path d="M16 16v-6c0-2 8-3 8 0v6" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.2" />
      </g>
    ),
  },
  'perfume-frasco': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <rect x="16" y="7" width="8" height="5" rx="1.5" fill="#F59E0B" />
        <rect x="11" y="13" width="18" height="19" rx="5" fill="#C084FC" stroke="#6B21A8" strokeWidth="1.5" />
        <rect x="14" y="19" width="12" height="7" rx="1.5" fill="#FAF5FF" />
      </g>
    ),
  },
  'afeitado-cuchilla': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="11" y="9" width="18" height="7" rx="2" fill="#3B82F6" stroke="#1E40AF" strokeWidth="1.4" />
        <path d="M14 11h12M14 14h12" stroke="#E2E8F0" strokeWidth="1.2" />
        <rect x="18" y="16" width="4" height="16" rx="2" fill="#64748B" />
      </g>
    ),
  },
  'cepillo-dientes': {
    bg: '#ECFDF5',
    render: () => (
      <g transform="rotate(-35 20 20)">
        <rect x="5" y="18" width="28" height="4.5" rx="2.2" fill="#10B981" stroke="#047857" strokeWidth="1.3" />
        <rect x="24" y="13" width="8" height="5" rx="1" fill="#FFFFFF" stroke="#047857" strokeWidth="1.2" />
      </g>
    ),
  },
  'algodon-discos': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <ellipse cx="17" cy="23" rx="8" ry="5" fill="#FFFFFF" stroke="#F472B6" strokeWidth="1.4" />
        <ellipse cx="22" cy="18" rx="8" ry="5" fill="#FFFFFF" stroke="#EC4899" strokeWidth="1.4" />
      </g>
    ),
  },
  'tiritas-botiquin': {
    bg: '#FEF3C7',
    render: () => (
      <g transform="rotate(-30 20 20)">
        <rect x="6" y="14" width="28" height="12" rx="6" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
        <rect x="15" y="14" width="10" height="12" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.1" />
        <circle cx="11" cy="20" r="0.9" fill="#B45309" />
        <circle cx="29" cy="20" r="0.9" fill="#B45309" />
      </g>
    ),
  },
  'pomada-tubo': {
    bg: '#EFF6FF',
    render: () => (
      <g transform="rotate(-20 20 20)">
        <path d="M9 14h20l2 12H9l-2-6 2-6z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
        <rect x="30" y="17" width="4" height="6" rx="1" fill="#DC2626" />
        <rect x="12" y="18" width="13" height="4" rx="1" fill="#2563EB" />
      </g>
    ),
  },

  // === MASCOTAS ===
  'snacks-mascota': {
    bg: '#FEF3C7',
    render: () => (
      <g transform="rotate(-20 20 20)">
        <rect x="12" y="17" width="16" height="6" rx="2" fill="#F59E0B" stroke="#92400E" strokeWidth="1.3" />
        <circle cx="12" cy="17" r="3" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
        <circle cx="12" cy="23" r="3" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
        <circle cx="28" cy="17" r="3" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
        <circle cx="28" cy="23" r="3" fill="#F59E0B" stroke="#92400E" strokeWidth="1.2" />
      </g>
    ),
  },
  'antiparasitario': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <path d="M18 7h4l3 7v15a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3V14l3-7z" fill="#16A34A" stroke="#14532D" strokeWidth="1.5" />
        <path d="M20 16l4 5h-8l4-5z" fill="#FFFFFF" />
      </g>
    ),
  },
  'champu-mascota': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="5" rx="1.5" fill="#EA580C" />
        <rect x="12" y="10" width="16" height="22" rx="4" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.4" />
        <circle cx="20" cy="23" r="2.6" fill="#9A3412" />
        <circle cx="16.5" cy="19" r="1.3" fill="#9A3412" />
        <circle cx="20" cy="17.8" r="1.3" fill="#9A3412" />
        <circle cx="23.5" cy="19" r="1.3" fill="#9A3412" />
      </g>
    ),
  },
  'comida-humeda-gato': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <rect x="9" y="13" width="22" height="16" rx="3" fill="#9333EA" stroke="#581C87" strokeWidth="1.5" />
        <ellipse cx="20" cy="13" rx="11" ry="2.5" fill="#E9D5FF" stroke="#581C87" strokeWidth="1.3" />
        <path d="M16 23l2-4 2 2 2-2 2 4c0 2-2 3-4 3s-4-1-4-3z" fill="#FFFFFF" />
      </g>
    ),
  },
  'accesorio-mascota': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <ellipse cx="20" cy="22" rx="12" ry="7" fill="none" stroke="#2563EB" strokeWidth="4" />
        <circle cx="20" cy="29" r="3" fill="#FACC15" stroke="#854D0E" strokeWidth="1.1" />
      </g>
    ),
  },

  // === JARDÍN & HOGAR ===
  'sustrato-abono': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="9" y="8" width="22" height="24" rx="4" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
        <path d="M20 24v-7M20 19c-3-2-5-1-6 1 2 1 4 1 6-1zM20 19c3-2 5-1 6 1-2 1-4 1-6-1z" stroke="#4ADE80" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'maceta-planta': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <path d="M12 20h16l-2 12H14l-2-12z" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.4" />
        <path d="M20 20v-8M20 16c-5-4-7-2-8 1 3 2 6 1 8-1zM20 14c5-4 7-2 8 1-3 2-6 1-8-1z" fill="#22C55E" stroke="#15803D" strokeWidth="1.2" />
      </g>
    ),
  },
  'regadera-riego': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="12" y="16" width="15" height="14" rx="3" fill="#16A34A" stroke="#14532D" strokeWidth="1.4" />
        <path d="M27 21l7-5" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M12 18c-5 0-5 8 0 8" fill="none" stroke="#16A34A" strokeWidth="2.8" />
      </g>
    ),
  },
  'carbon-barbacoa': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="9" y="8" width="22" height="24" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
        <path d="M20 14c3 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" fill="#F97316" />
      </g>
    ),
  },
  'herramientas-bricolaje': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <path d="M10 30l14-14" stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
        <circle cx="26" cy="14" r="5" fill="#94A3B8" stroke="#334155" strokeWidth="1.5" />
        <rect x="23" y="11" width="6" height="6" rx="1" transform="rotate(-45 26 14)" fill="#E2E8F0" />
      </g>
    ),
  },
  'pintura-rodillo': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <rect x="8" y="9" width="20" height="8" rx="3" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.4" />
        <path d="M28 13h3v7H20v12" fill="none" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    ),
  },
  'coche-cuidado': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M8 22l3-7h18l3 7v6H8v-6z" fill="#2563EB" stroke="#1E3A8A" strokeWidth="1.4" />
        <rect x="12" y="16.5" width="16" height="4.5" rx="1" fill="#BAE6FD" />
        <circle cx="13" cy="28" r="2.8" fill="#1E293B" />
        <circle cx="27" cy="28" r="2.8" fill="#1E293B" />
      </g>
    ),
  },
  'regleta-enchufe': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="6" y="15" width="28" height="10" rx="3" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
        <circle cx="13" cy="20" r="2.4" fill="#CBD5E1" />
        <circle cx="20" cy="20" r="2.4" fill="#CBD5E1" />
        <rect x="26" y="18" width="4" height="4" rx="1" fill="#EF4444" />
      </g>
    ),
  },
};
