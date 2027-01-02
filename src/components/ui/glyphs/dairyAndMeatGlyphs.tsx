import type { ProductSvgSpec } from './types';

/**
 * Ilustraciones diferenciadas para Leche & Queso y Carne & Pescado.
 * - Quesos blancos: siempre blancos/crema (#FFFFFF/#F8FAFC/#E2E8F0), nunca amarillos.
 * - Quesos rallados: bolsa/montón de hebras finas (blanco/amarillo/naranja según variedad).
 * - Quesos en lonchas: láminas apiladas claramente diferenciadas de cuñas.
 * - Carne picada/molida: hebras molidas en bandeja, claramente distinta de filetes/chuletones.
 */
export const DAIRY_AND_MEAT_GLYPHS: Record<string, ProductSvgSpec> = {
  // === LECHES, BEBIDAS, HUEVOS, MANTEQUILLA Y YOGURES ===
  'leche-entera': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <path d="M12 11h16l1 22H11l1-22z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
        <path d="M12 11l4-5h8l4 5H12z" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.3" />
        <rect x="12" y="18" width="16" height="8" fill="#2563EB" />
        <circle cx="20" cy="22" r="2.2" fill="#FFFFFF" />
      </g>
    ),
  },
  'leche-semi': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <path d="M12 11h16l1 22H11l1-22z" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.5" />
        <path d="M12 11l4-5h8l4 5H12z" fill="#22C55E" stroke="#15803D" strokeWidth="1.3" />
        <rect x="12" y="18" width="16" height="8" fill="#16A34A" />
        <rect x="17" y="20.5" width="6" height="3" rx="1" fill="#FFFFFF" />
      </g>
    ),
  },
  'leche-desnatada': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <path d="M12 11h16l1 22H11l1-22z" fill="#FFFFFF" stroke="#BE185D" strokeWidth="1.5" />
        <path d="M12 11l4-5h8l4 5H12z" fill="#EC4899" stroke="#BE185D" strokeWidth="1.3" />
        <rect x="12" y="18" width="16" height="8" fill="#DB2777" />
        <circle cx="20" cy="22" r="2" fill="#FBCFE8" />
      </g>
    ),
  },
  'leche-fresca': {
    bg: '#EFF6FF',
    render: () => (
      <g>
        <rect x="16" y="4" width="8" height="4" rx="1.5" fill="#2563EB" />
        <path d="M16 8h8l2 7v16a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V15l2-7z" fill="#FFFFFF" stroke="#60A5FA" strokeWidth="1.5" />
        <rect x="14" y="19" width="12" height="7" fill="#DBEAFE" />
        <path d="M14 23c2-1 10-1 12 0" stroke="#3B82F6" strokeWidth="1.2" fill="none" />
      </g>
    ),
  },
  'leche-condensada': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="11" y="9" width="18" height="23" rx="2.5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
        <ellipse cx="20" cy="9" rx="9" ry="2.2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
        <rect x="11" y="14" width="18" height="10" fill="#1D4ED8" />
        <path d="M15 20c2-3 8-3 10 0" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'leche-evaporada': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="11" y="10" width="18" height="22" rx="2.5" fill="#E2E8F0" stroke="#475569" strokeWidth="1.5" />
        <ellipse cx="20" cy="10" rx="9" ry="2.2" fill="#F8FAFC" stroke="#475569" strokeWidth="1.2" />
        <rect x="11" y="16" width="18" height="8" fill="#EF4444" />
        <circle cx="20" cy="20" r="2.2" fill="#FEF3C7" />
      </g>
    ),
  },
  'leche-polvo': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="10" width="22" height="22" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
        <rect x="8" y="7" width="24" height="5" rx="2" fill="#FEF08A" stroke="#854D0E" strokeWidth="1.3" />
        <circle cx="20" cy="21" r="5" fill="#FFFFFF" />
        <circle cx="20" cy="21" r="2.2" fill="#DC2626" />
      </g>
    ),
  },
  'batido-choco': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="12" y="12" width="16" height="20" rx="2.5" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
        <path d="M22 12V6l5-1" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="20" cy="22" r="4.5" fill="#FDE68A" />
        <circle cx="20" cy="22" r="2.2" fill="#451A03" />
      </g>
    ),
  },
  'batido-fresa': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <rect x="12" y="12" width="16" height="20" rx="2.5" fill="#FB7185" stroke="#9F1239" strokeWidth="1.5" />
        <path d="M22 12V6l5-1" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" fill="none" />
        <circle cx="20" cy="22" r="4.5" fill="#FFFFFF" />
        <circle cx="20" cy="22" r="2.2" fill="#E11D48" />
      </g>
    ),
  },
  'huevos-carton': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="6" y="19" width="28" height="12" rx="3" fill="#D6D3D1" stroke="#78716C" strokeWidth="1.4" />
        <ellipse cx="13" cy="18" rx="4" ry="5.5" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
        <ellipse cx="20" cy="17" rx="4" ry="5.8" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
        <ellipse cx="27" cy="18" rx="4" ry="5.5" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
      </g>
    ),
  },
  'claras-huevo': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <rect x="12" y="10" width="16" height="23" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        <rect x="15" y="6" width="10" height="4" rx="1.5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
        <ellipse cx="20" cy="22" rx="4.2" ry="5.2" fill="#F1F5F9" stroke="#CBD5E1" strokeWidth="1.3" />
      </g>
    ),
  },
  'mantequilla-bloque': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M6 26l22-2 6-5v6l-6 5H6v-4z" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.3" />
        <path d="M9 17h15l6-4v9l-6 4H9v-9z" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.4" />
        <path d="M9 17h15l6-4H15l-6 4z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />
      </g>
    ),
  },
  'margarina-tarrina': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M8 17h24l-2 13H10L8 17z" fill="#FACC15" stroke="#A16207" strokeWidth="1.4" />
        <rect x="6" y="13" width="28" height="5" rx="2" fill="#16A34A" stroke="#14532D" strokeWidth="1.3" />
        <rect x="13" y="21" width="14" height="5" rx="1.5" fill="#FFFFFF" />
      </g>
    ),
  },
  'crema-agria': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M9 15h22l-3 17H12L9 15z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <ellipse cx="20" cy="15" rx="11" ry="3.2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.3" />
        <path d="M12 22c3-2 13-2 16 0" stroke="#3B82F6" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'yogur-griego': {
    bg: '#EFF6FF',
    render: () => (
      <g>
        <path d="M9 14h22l-3 18H12L9 14z" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.5" />
        <ellipse cx="20" cy="14" rx="11" ry="3" fill="#BFDBFE" stroke="#1D4ED8" strokeWidth="1.3" />
        <rect x="11" y="20" width="18" height="5" fill="#1D4ED8" />
        <circle cx="20" cy="22.5" r="1.4" fill="#FFFFFF" />
      </g>
    ),
  },
  'yogur-bebible': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <rect x="15" y="6" width="10" height="4" rx="1.5" fill="#EC4899" />
        <path d="M15 10h10l2.5 9v11a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3V19l2.5-9z" fill="#FFFFFF" stroke="#DB2777" strokeWidth="1.5" />
        <rect x="13" y="20" width="14" height="6" fill="#F472B6" />
      </g>
    ),
  },
  'flan-quesillo': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <ellipse cx="20" cy="30" rx="14" ry="3.5" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.2" />
        <path d="M10 29l3-15h14l3 15H10z" fill="#FDE047" stroke="#A16207" strokeWidth="1.4" />
        <path d="M13 14h14c0 3-3 5-7 5s-7-2-7-5z" fill="#92400E" />
        <path d="M14 17c1 3 0 6-1 8" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    ),
  },
  'arroz-con-leche': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M7 20h26c0 7-5 12-13 12S7 27 7 20z" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
        <ellipse cx="20" cy="19" rx="12" ry="4.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
        <path d="M13 18l14 2" stroke="#92400E" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="17" cy="17" r="1" fill="#92400E" />
        <circle cx="23" cy="21" r="1" fill="#92400E" />
      </g>
    ),
  },
  'mousse-choco': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <path d="M9 18h22l-2.5 13h-17L9 18z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
        <path d="M11 19h18l-1.5 10h-15L11 19z" fill="#5C2D0C" />
        <path d="M13 18c0-4 3.5-5 7-5s7 1 7 5" fill="#78350F" />
        <circle cx="20" cy="13" r="2.2" fill="#FFFBEB" />
      </g>
    ),
  },

  // === QUESOS DIFERENCIADOS POR COLOR Y FORMATO ===
  'queso-feta': {
    bg: '#EFF6FF',
    render: () => (
      <g>
        <rect x="8" y="13" width="11" height="10" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <rect x="21" y="13" width="11" height="10" rx="2" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
        <rect x="14" y="21" width="12" height="10" rx="2" fill="#FFFFFF" stroke="#475569" strokeWidth="1.5" />
        <circle cx="12" cy="17" r="0.9" fill="#CBD5E1" />
        <circle cx="26" cy="18" r="0.9" fill="#CBD5E1" />
        <circle cx="20" cy="26" r="1" fill="#94A3B8" />
      </g>
    ),
  },
  'queso-cabra': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <rect x="8" y="13" width="24" height="14" rx="7" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.6" />
        <ellipse cx="26" cy="20" rx="5" ry="7" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.5" />
        <circle cx="25" cy="18" r="0.9" fill="#CBD5E1" />
        <circle cx="27" cy="22" r="0.9" fill="#CBD5E1" />
      </g>
    ),
  },
  'queso-parmesano-rallado': {
    bg: '#FFFBEB',
    render: () => (
      <g>
        <path d="M12 7h16l2 25H10L12 7z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.4" />
        <rect x="12" y="10" width="16" height="5" rx="1" fill="#15803D" />
        <path d="M14 21l3-1M21 20l4 1M15 25l4 1M22 25l3-1M16 29l3-1M22 29l3 1" stroke="#FFFDF7" strokeWidth="2.1" strokeLinecap="round" />
      </g>
    ),
  },
  'queso-cheddar-rallado': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M10 8h20l2 24H8L10 8z" fill="#FFF7ED" stroke="#C2410C" strokeWidth="1.4" />
        <rect x="10" y="10" width="20" height="5" rx="1" fill="#EA580C" />
        <path d="M13 21l4-2M22 20l4 2M14 25l4 1M21 25l5-1M15 29l4-1M22 29l4 1" stroke="#F97316" strokeWidth="2.2" strokeLinecap="round" />
      </g>
    ),
  },
  'queso-lonchas-amarillo': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="7" y="13" width="20" height="19" rx="2" fill="#FDE047" stroke="#A16207" strokeWidth="1.5" />
        <rect x="11" y="10" width="20" height="19" rx="2" fill="#FEF08A" stroke="#A16207" strokeWidth="1.5" />
        <rect x="15" y="7" width="18" height="19" rx="2" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
      </g>
    ),
  },
  'queso-lonchas-cheddar': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="7" y="13" width="20" height="19" rx="2" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
        <rect x="11" y="10" width="20" height="19" rx="2" fill="#FB923C" stroke="#9A3412" strokeWidth="1.5" />
        <rect x="15" y="7" width="18" height="19" rx="2" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
      </g>
    ),
  },
  'queso-agujeros': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M7 22L24 10l9 10v9L7 30v-8z" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
        <path d="M7 22l26-2" stroke="#FEF08A" strokeWidth="1.4" />
        <circle cx="14" cy="26" r="2.6" fill="#CA8A04" />
        <circle cx="24" cy="24" r="3" fill="#CA8A04" />
        <circle cx="29" cy="27" r="1.7" fill="#CA8A04" />
        <circle cx="20" cy="18" r="1.8" fill="#EAB308" />
      </g>
    ),
  },
  'queso-bola-roja': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <circle cx="20" cy="21" r="11" fill="#DC2626" stroke="#991B1B" strokeWidth="1.5" />
        <path d="M20 21l10.5-3.2A11 11 0 0 1 25 30.8L20 21z" fill="#FACC15" stroke="#A16207" strokeWidth="1.2" />
        <circle cx="15" cy="17" r="2" fill="#FCA5A5" opacity="0.55" />
      </g>
    ),
  },
  'queso-azul': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M8 22L21 10l12 9v10L8 30v-8z" fill="#F8FAFC" stroke="#475569" strokeWidth="1.5" />
        <path d="M13 24l3 2M17 19l4 3M23 23l3-2M26 26l3 1M19 27l2-3M14 28l3-1" stroke="#2563EB" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'queso-provolone': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <ellipse cx="20" cy="23" rx="12" ry="7" fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
        <ellipse cx="20" cy="19" rx="12" ry="6" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.5" />
        <circle cx="16" cy="18" r="1.2" fill="#D97706" opacity="0.5" />
        <circle cx="24" cy="20" r="1.4" fill="#D97706" opacity="0.5" />
      </g>
    ),
  },
  'quesitos-porciones': {
    bg: '#FFF7ED',
    render: () => (
      <g>
        <circle cx="20" cy="20" r="12" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
        <path d="M20 8v24M8 20h24M11.5 11.5l17 17M28.5 11.5l-17 17" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="3" fill="#EF4444" />
      </g>
    ),
  },

  // === AVES ===
  'pollo-pechuga': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M9 21c0-6 5-10 12-10 6 0 11 4 11 9s-5 10-12 10c-6 0-11-3.5-11-9z" fill="#FECDD3" stroke="#BE123C" strokeWidth="1.5" />
        <path d="M13 18c4-3 10-3 14 0M14 23c4-2 9-2 12 0" stroke="#FFF1F2" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'pollo-muslo': {
    bg: '#FFEDD5',
    render: () => (
      <g transform="rotate(-25 20 20)">
        <rect x="24" y="18" width="9" height="4" rx="2" fill="#FFFBEB" stroke="#9A3412" strokeWidth="1.2" />
        <circle cx="33" cy="18.2" r="2.2" fill="#FFFBEB" stroke="#9A3412" strokeWidth="1.2" />
        <circle cx="33" cy="21.8" r="2.2" fill="#FFFBEB" stroke="#9A3412" strokeWidth="1.2" />
        <ellipse cx="16" cy="20" rx="10" ry="7.5" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.5" />
        <ellipse cx="14" cy="18" rx="4.5" ry="2.2" fill="#FFEDD5" opacity="0.65" />
      </g>
    ),
  },
  'pollo-alitas': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M8 22c2-7 8-10 14-8l4 4c-2 6-9 9-16 8l-2-4z" fill="#FB923C" stroke="#9A3412" strokeWidth="1.5" />
        <path d="M16 14c3-5 10-6 15-3l2 4c-3 5-10 6-15 3l-2-4z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.4" />
        <circle cx="32" cy="12" r="2.2" fill="#FFFBEB" stroke="#92400E" strokeWidth="1.1" />
      </g>
    ),
  },
  'pollo-entero': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <ellipse cx="20" cy="22" rx="11" ry="8.5" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
        <ellipse cx="14" cy="26" rx="4.5" ry="3.2" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" />
        <ellipse cx="26" cy="26" rx="4.5" ry="3.2" fill="#EA580C" stroke="#9A3412" strokeWidth="1.2" />
        <path d="M12 28l-2 3M28 28l2 3" stroke="#FFFBEB" strokeWidth="2.8" strokeLinecap="round" />
        <ellipse cx="19" cy="17" rx="5" ry="2.2" fill="#FDBA74" opacity="0.6" />
      </g>
    ),
  },
  'pollo-troceado': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="6" y="13" width="28" height="17" rx="4" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="1.4" />
        <ellipse cx="14" cy="20" rx="5.5" ry="4" fill="#FDBA74" stroke="#9A3412" strokeWidth="1.3" />
        <ellipse cx="25" cy="19" rx="5.5" ry="3.8" fill="#FECDD3" stroke="#BE123C" strokeWidth="1.3" />
        <ellipse cx="20" cy="25" rx="6" ry="3.5" fill="#FED7AA" stroke="#9A3412" strokeWidth="1.3" />
      </g>
    ),
  },
  'carne-picada-ave': {
    bg: '#FFF1F2',
    render: () => (
      <g>
        <rect x="6" y="14" width="28" height="16" rx="4" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.4" />
        <path d="M10 20c3-2 6 2 9 0s6-2 10 0" stroke="#FDA4AF" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <path d="M10 24c4-2 7 2 10 0s5-2 9 0" stroke="#FB7185" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        <path d="M12 17c3 1 5-1 8 0s4 1 7 0" stroke="#FECDD3" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </g>
    ),
  },

  // === CARNES ROJAS, CERDO Y CORTES ===
  'hamburguesa-cruda': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <ellipse cx="20" cy="24" rx="12" ry="6.5" fill="#991B1B" stroke="#7F1D1D" strokeWidth="1.4" />
        <ellipse cx="20" cy="19" rx="12" ry="6.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
        <circle cx="14" cy="18" r="1.2" fill="#FECACA" />
        <circle cx="21" cy="20" r="1.3" fill="#FCA5A5" />
        <circle cx="26" cy="17.5" r="1" fill="#FECACA" />
      </g>
    ),
  },
  'filete-carne': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <path d="M7 22c0-6 6-11 14-10 7 .8 12 4.5 12 9.5S27 30 19 30C12 30 7 27 7 22z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
        <path d="M11 21c3-4 10-5 15-2" stroke="#FECACA" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M13 25c4-1 8 0 11-2" stroke="#FCA5A5" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'chuleton-hueso': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <path d="M7 21c0-7 6-12 15-11 7 .6 11 5 11 10 0 6-6 10-14 10-7 0-12-3.5-12-9z" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
        <path d="M19 11v18M12 20h14" stroke="#FFFBEB" strokeWidth="3" strokeLinecap="round" />
        <circle cx="19" cy="20" r="2.2" fill="#FDE68A" />
      </g>
    ),
  },
  'costillas': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="7" y="13" width="26" height="14" rx="5" fill="#9A3412" stroke="#431407" strokeWidth="1.5" />
        <path d="M12 11v18M18 11v18M24 11v18M30 12v16" stroke="#FFFBEB" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    ),
  },
  'ossobuco': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <ellipse cx="20" cy="21" rx="13" ry="9.5" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
        <ellipse cx="20" cy="21" rx="5.5" ry="4.2" fill="#FFFBEB" stroke="#92400E" strokeWidth="1.4" />
        <ellipse cx="20" cy="21" rx="2.7" ry="2" fill="#D97706" />
      </g>
    ),
  },
  'carne-guisar': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="8" y="16" width="11" height="10" rx="3" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.4" />
        <rect x="21" y="14" width="11" height="10" rx="3" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="10" rx="3" fill="#991B1B" stroke="#7F1D1D" strokeWidth="1.4" />
      </g>
    ),
  },
  'pernil-asado': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <ellipse cx="21" cy="21" rx="11" ry="8.5" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <path d="M10 23l-5 4" stroke="#FFFBEB" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M16 16c2 3 2 7 0 10M22 15c2 4 2 8 0 12" stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'pincho-moruno': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M6 34L34 6" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
        <rect x="10" y="21" width="7" height="7" rx="2" transform="rotate(-45 13.5 24.5)" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.2" />
        <rect x="16" y="15" width="7" height="7" rx="2" transform="rotate(-45 19.5 18.5)" fill="#F97316" stroke="#9A3412" strokeWidth="1.2" />
        <rect x="22" y="9" width="7" height="7" rx="2" transform="rotate(-45 25.5 12.5)" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.2" />
      </g>
    ),
  },

  // === EMBUTIDOS ===
  'bacon-tiras': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M6 16c5-4 10 4 15 0s10-3 13 0v4c-4-3-8 4-13 0s-10-4-15 0v-4z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.2" />
        <path d="M6 23c5-4 10 4 15 0s10-3 13 0v4c-4-3-8 4-13 0s-10-4-15 0v-4z" fill="#E11D48" stroke="#881337" strokeWidth="1.2" />
        <path d="M7 18c5-3 9 3 14 0s9-2 12 0M7 25c5-3 9 3 14 0s9-2 12 0" stroke="#FFF1F2" strokeWidth="1.5" fill="none" />
      </g>
    ),
  },
  'chorizo': {
    bg: '#FEE2E2',
    render: () => (
      <g transform="rotate(-20 20 20)">
        <rect x="7" y="15" width="26" height="10" rx="5" fill="#B91C1C" stroke="#7F1D1D" strokeWidth="1.5" />
        <path d="M7 20H4M33 20h3" stroke="#D6D3D1" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14" cy="18" r="1.4" fill="#FCA5A5" />
        <circle cx="22" cy="22" r="1.6" fill="#FDBA74" />
        <circle cx="27" cy="18" r="1.2" fill="#FCA5A5" />
      </g>
    ),
  },
  'morcilla': {
    bg: '#E7E5E4',
    render: () => (
      <g transform="rotate(-20 20 20)">
        <rect x="7" y="15" width="26" height="10" rx="5" fill="#292524" stroke="#0C0A09" strokeWidth="1.5" />
        <path d="M7 20H4M33 20h3" stroke="#A8A29E" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="15" cy="19" r="1.1" fill="#E7E5E4" />
        <circle cx="24" cy="21" r="1.2" fill="#E7E5E4" />
      </g>
    ),
  },
  'salchicha-fresca': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M8 22c0-7 7-11 12-11s12 4 12 11" fill="none" stroke="#FB7185" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M8 22c0-7 7-11 12-11s12 4 12 11" fill="none" stroke="#BE123C" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="3 4" />
        <path d="M8 22c0 3 3 6 12 6s12-3 12-6" fill="none" stroke="#F43F5E" strokeWidth="5.5" strokeLinecap="round" />
      </g>
    ),
  },
  'salchicha-frankfurt': {
    bg: '#FFEDD5',
    render: () => (
      <g transform="rotate(-15 20 20)">
        <rect x="6" y="13" width="28" height="6.5" rx="3.2" fill="#F97316" stroke="#9A3412" strokeWidth="1.3" />
        <rect x="6" y="21" width="28" height="6.5" rx="3.2" fill="#EA580C" stroke="#9A3412" strokeWidth="1.3" />
      </g>
    ),
  },
  'fuet-salchichon': {
    bg: '#F1F5F9',
    render: () => (
      <g transform="rotate(-25 20 20)">
        <rect x="6" y="14" width="28" height="12" rx="6" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.5" />
        <ellipse cx="28" cy="20" rx="4.5" ry="6" fill="#BE123C" stroke="#7F1D1D" strokeWidth="1.3" />
        <circle cx="27" cy="18" r="1" fill="#FFF1F2" />
        <circle cx="29" cy="22" r="1.1" fill="#FFF1F2" />
      </g>
    ),
  },
  'pate-tarro': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="9" y="14" width="22" height="17" rx="4" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
        <rect x="11" y="10" width="18" height="4.5" rx="2" fill="#FDE68A" stroke="#78350F" strokeWidth="1.3" />
        <rect x="12" y="19" width="16" height="7" rx="1.5" fill="#FFFBEB" />
      </g>
    ),
  },

  // === PESCADOS Y MARISCOS ===
  'salmon-lomo': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M6 21c0-6 6-10 14-10s14 4 14 10c0 5-6 9-14 9S6 26 6 21z" fill="#FB923C" stroke="#C2410C" strokeWidth="1.5" />
        <path d="M12 13l-2 15M18 11l-2 19M24 12l-2 17M30 14l-1.5 13" stroke="#FFF7ED" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    ),
  },
  'pescado-filete': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M6 23c2-7 9-11 18-10 6 .6 10 4 10 8s-5 8-14 8c-7 0-12-2-14-6z" fill="#F8FAFC" stroke="#0284C7" strokeWidth="1.5" />
        <path d="M11 21c4-3 12-3 18 0M13 25c4-1 10-1 14 0" stroke="#BAE6FD" strokeWidth="1.7" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'pescado-entero': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M6 20c4-7 13-9 21-4l7-4v16l-7-4c-8 5-17 3-21-4z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
        <circle cx="13" cy="18.5" r="1.5" fill="#0F172A" />
        <path d="M18 15c2 3 2 7 0 10" stroke="#E0F2FE" strokeWidth="1.4" fill="none" />
      </g>
    ),
  },
  'pescado-pequeno': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <path d="M6 15c4-4 11-5 17-2l5-2v8l-5-2c-6 3-13 2-17-2z" fill="#60A5FA" stroke="#1E40AF" strokeWidth="1.3" />
        <path d="M12 25c4-4 11-5 17-2l5-2v8l-5-2c-6 3-13 2-17-2z" fill="#93C5FD" stroke="#1E40AF" strokeWidth="1.3" />
        <circle cx="10.5" cy="14.5" r="1" fill="#0F172A" />
        <circle cx="16.5" cy="24.5" r="1" fill="#0F172A" />
      </g>
    ),
  },
  'gamba-langostino': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M27 12c-8-4-16 1-16 9 0 6 4 10 10 9 4-.6 6-3 6-6s-3-4-6-3" fill="none" stroke="#F97316" strokeWidth="6" strokeLinecap="round" />
        <path d="M27 12l4-2M27 12l4 2" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="24" cy="11" r="1.2" fill="#0F172A" />
      </g>
    ),
  },
  'calamar-sepia': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M20 6c6 0 9 6 7 15H13c-2-9 1-15 7-15z" fill="#F1F5F9" stroke="#64748B" strokeWidth="1.5" />
        <path d="M15 21l-2 11M18.5 21v12M22 21v12M25 21l2 11" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="17.5" cy="18" r="1" fill="#0F172A" />
        <circle cx="22.5" cy="18" r="1" fill="#0F172A" />
      </g>
    ),
  },
  'pulpo': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <circle cx="20" cy="15" r="8" fill="#DB2777" stroke="#831843" strokeWidth="1.5" />
        <path d="M13 21c-2 4-4 6-3 10M17 22c-1 4-1 8 1 11M23 22c1 4 1 8-1 11M27 21c2 4 4 6 3 10" stroke="#DB2777" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        <circle cx="17" cy="15" r="1.2" fill="#FFFFFF" />
        <circle cx="23" cy="15" r="1.2" fill="#FFFFFF" />
      </g>
    ),
  },
  'mejillon-almeja': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <path d="M8 23c0-8 7-14 13-14s11 6 11 14c0 4-5 7-12 7S8 27 8 23z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.4" />
        <ellipse cx="20" cy="24" rx="7" ry="4" fill="#F97316" />
      </g>
    ),
  },
  'surimi-gulas': {
    bg: '#FFE4E6',
    render: () => (
      <g transform="rotate(-18 20 20)">
        <rect x="7" y="13" width="26" height="6" rx="3" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.3" />
        <rect x="7" y="13" width="26" height="2.6" rx="1.3" fill="#F43F5E" />
        <rect x="7" y="21" width="26" height="6" rx="3" fill="#FFF1F2" stroke="#E11D48" strokeWidth="1.3" />
        <rect x="7" y="21" width="26" height="2.6" rx="1.3" fill="#F43F5E" />
      </g>
    ),
  },
  'caviar-tarro': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="10" y="16" width="20" height="14" rx="4" fill="#0F172A" stroke="#334155" strokeWidth="1.4" />
        <ellipse cx="20" cy="16" rx="10" ry="3.2" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
        <circle cx="16" cy="15.5" r="1.4" fill="#1E293B" />
        <circle cx="20" cy="16" r="1.4" fill="#1E293B" />
        <circle cx="24" cy="15.5" r="1.4" fill="#1E293B" />
      </g>
    ),
  },
};
