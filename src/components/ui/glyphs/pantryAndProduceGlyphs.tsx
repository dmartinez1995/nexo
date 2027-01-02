import type { ProductSvgSpec } from './types';

/**
 * Ilustraciones diferenciadas para Frutas & vegetales, Pan & Pasteles,
 * Ingredientes & Especias, Congelados & Conveniencia, Cereales & Pasta,
 * Aperitivos & Dulces y Bebidas.
 */
export const PANTRY_AND_PRODUCE_GLYPHS: Record<string, ProductSvgSpec> = {
  // === FRUTAS & VEGETALES ===
  'lima': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <ellipse cx="20" cy="21" rx="11" ry="9" transform="rotate(-15 20 21)" fill="#65A30D" stroke="#3F6212" strokeWidth="1.5" />
        <ellipse cx="17" cy="18" rx="4" ry="2" transform="rotate(-15 17 18)" fill="#A3E635" opacity="0.65" />
        <circle cx="11" cy="24" r="1.6" fill="#3F6212" />
      </g>
    ),
  },
  'uva-blanca': {
    bg: '#F0FDF4',
    render: () => (
      <g>
        <path d="M20 11V6" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 8c3-3 6-2 7 0-3 2-5 2-7 0z" fill="#16A34A" />
        <circle cx="15" cy="15" r="4.2" fill="#BEF264" stroke="#65A30D" strokeWidth="1.1" />
        <circle cx="25" cy="15" r="4.2" fill="#A3E635" stroke="#65A30D" strokeWidth="1.1" />
        <circle cx="20" cy="15" r="4.2" fill="#D9F99D" stroke="#65A30D" strokeWidth="1.1" />
        <circle cx="17.5" cy="22" r="4.2" fill="#A3E635" stroke="#65A30D" strokeWidth="1.1" />
        <circle cx="22.5" cy="22" r="4.2" fill="#BEF264" stroke="#65A30D" strokeWidth="1.1" />
        <circle cx="20" cy="28" r="4.2" fill="#D9F99D" stroke="#65A30D" strokeWidth="1.1" />
      </g>
    ),
  },
  'frambuesa': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M16 11l4-4 4 4" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
        <circle cx="15" cy="17" r="4.5" fill="#E11D48" />
        <circle cx="25" cy="17" r="4.5" fill="#E11D48" />
        <circle cx="20" cy="16" r="4.5" fill="#FB7185" />
        <circle cx="16.5" cy="24" r="4.2" fill="#BE123C" />
        <circle cx="23.5" cy="24" r="4.2" fill="#BE123C" />
        <circle cx="20" cy="28" r="4" fill="#E11D48" />
      </g>
    ),
  },
  'mora': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <path d="M16 11l4-4 4 4" fill="#16A34A" stroke="#14532D" strokeWidth="1.2" />
        <circle cx="15" cy="17" r="4.4" fill="#3B0764" />
        <circle cx="25" cy="17" r="4.4" fill="#3B0764" />
        <circle cx="20" cy="16" r="4.4" fill="#581C87" />
        <circle cx="16.5" cy="24" r="4.2" fill="#1E1B4B" />
        <circle cx="23.5" cy="24" r="4.2" fill="#1E1B4B" />
        <circle cx="20" cy="28" r="4" fill="#3B0764" />
      </g>
    ),
  },
  'granada': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M16 10l2-4 2 3 2-3 2 4" fill="#BE123C" stroke="#881337" strokeWidth="1.2" />
        <circle cx="20" cy="22" r="11" fill="#BE123C" stroke="#881337" strokeWidth="1.5" />
        <path d="M14 21a6 6 0 0 1 12 0" fill="#FFE4E6" opacity="0.25" />
        <circle cx="17" cy="25" r="1.4" fill="#FDA4AF" />
        <circle cx="21" cy="26" r="1.4" fill="#FDA4AF" />
        <circle cx="24" cy="23" r="1.2" fill="#FDA4AF" />
      </g>
    ),
  },
  'guayaba': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <circle cx="20" cy="21" r="10.5" fill="#A3E635" stroke="#4D7C0F" strokeWidth="1.5" />
        <circle cx="20" cy="21" r="7.5" fill="#FB7185" />
        <circle cx="17.5" cy="20" r="0.9" fill="#FEF3C7" />
        <circle cx="22.5" cy="21" r="0.9" fill="#FEF3C7" />
        <circle cx="20" cy="24" r="0.9" fill="#FEF3C7" />
        <circle cx="19" cy="17.5" r="0.9" fill="#FEF3C7" />
      </g>
    ),
  },
  'parchita': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <circle cx="20" cy="21" r="11" fill="#7E22CE" stroke="#581C87" strokeWidth="1.5" />
        <circle cx="20" cy="21" r="8.2" fill="#FACC15" />
        <circle cx="17" cy="19" r="1.2" fill="#422006" />
        <circle cx="22.5" cy="19.5" r="1.2" fill="#422006" />
        <circle cx="19.5" cy="24" r="1.2" fill="#422006" />
        <circle cx="24" cy="23.5" r="1" fill="#422006" />
      </g>
    ),
  },
  'pimiento-rojo': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <path d="M20 11c0-3 2-5 4-5" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M10 17c0-5 4-7 10-7s10 2 10 7c0 9-3 15-10 15s-10-6-10-15z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.5" />
        <path d="M15 15c0 5 .5 10 1.5 14M25 15c0 5-.5 10-1.5 14" stroke="#FCA5A5" strokeWidth="1.3" fill="none" />
      </g>
    ),
  },
  'pimiento-verde': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <path d="M20 11c0-3 2-5 4-5" stroke="#14532D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M10 17c0-5 4-7 10-7s10 2 10 7c0 9-3 15-10 15s-10-6-10-15z" fill="#22C55E" stroke="#166534" strokeWidth="1.5" />
        <path d="M15 15c0 5 .5 10 1.5 14M25 15c0 5-.5 10-1.5 14" stroke="#BBF7D0" strokeWidth="1.3" fill="none" />
      </g>
    ),
  },
  'pimiento-amarillo': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M20 11c0-3 2-5 4-5" stroke="#15803D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M10 17c0-5 4-7 10-7s10 2 10 7c0 9-3 15-10 15s-10-6-10-15z" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
        <path d="M15 15c0 5 .5 10 1.5 14M25 15c0 5-.5 10-1.5 14" stroke="#FEF9C3" strokeWidth="1.3" fill="none" />
      </g>
    ),
  },
  'cebolla-blanca': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M20 7l-2 5h4l-2-5z" fill="#D6D3D1" />
        <path d="M9 22c0-6 5-10 11-10s11 4 11 10-5 10-11 10S9 28 9 22z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        <path d="M20 12v20M14 14c-2 4-2 12 0 16M26 14c2 4 2 12 0 16" stroke="#E2E8F0" strokeWidth="1.2" fill="none" />
      </g>
    ),
  },
  'cebolla-morada': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <path d="M20 7l-2 5h4l-2-5z" fill="#9333EA" />
        <path d="M9 22c0-6 5-10 11-10s11 4 11 10-5 10-11 10S9 28 9 22z" fill="#9333EA" stroke="#581C87" strokeWidth="1.5" />
        <path d="M20 12v20M14 14c-2 4-2 12 0 16M26 14c2 4 2 12 0 16" stroke="#D8B4FE" strokeWidth="1.2" fill="none" />
      </g>
    ),
  },
  'cebollin': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <path d="M12 31l14-24M16 32l12-23M20 33l11-21" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
        <path d="M12 31l4-7M16 32l3.5-7M20 33l3-6" stroke="#F8FAFC" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    ),
  },
  'tomate-cherry': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <path d="M12 10c6 2 12 2 16 6" stroke="#15803D" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <circle cx="14" cy="18" r="5" fill="#EF4444" stroke="#991B1B" strokeWidth="1.3" />
        <circle cx="26" cy="20" r="5" fill="#DC2626" stroke="#991B1B" strokeWidth="1.3" />
        <circle cx="19" cy="27" r="5" fill="#EF4444" stroke="#991B1B" strokeWidth="1.3" />
      </g>
    ),
  },
  'tomate-verde': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <circle cx="20" cy="21" r="10.5" fill="#65A30D" stroke="#3F6212" strokeWidth="1.5" />
        <path d="M16 11l4 3 4-3-2-3-2 2-2-2z" fill="#14532D" />
        <ellipse cx="16" cy="18" rx="3" ry="1.8" fill="#BEF264" opacity="0.6" />
      </g>
    ),
  },
  'coliflor': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M10 24c0 5 4 8 10 8s10-3 10-8z" fill="#22C55E" stroke="#15803D" strokeWidth="1.4" />
        <circle cx="14" cy="19" r="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        <circle cx="26" cy="19" r="6" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        <circle cx="20" cy="15" r="7" fill="#FFFBEB" stroke="#94A3B8" strokeWidth="1.4" />
      </g>
    ),
  },
  'lombarda': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <circle cx="20" cy="20" r="11.5" fill="#9333EA" stroke="#581C87" strokeWidth="1.5" />
        <path d="M12 16c4 2 10 2 14-2M12 24c5-2 11 0 15 3" stroke="#E9D5FF" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'calabacin': {
    bg: '#DCFCE7',
    render: () => (
      <g transform="rotate(-30 20 20)">
        <rect x="6" y="15" width="28" height="10" rx="5" fill="#16A34A" stroke="#14532D" strokeWidth="1.5" />
        <path d="M10 18h18" stroke="#86EFAC" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="33" y="18.5" width="3" height="3" rx="1" fill="#78350F" />
      </g>
    ),
  },
  'esparrago-verde': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <path d="M13 33l4-24M20 33V8M27 33l-4-24" stroke="#16A34A" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="17" cy="9" r="2.2" fill="#15803D" />
        <circle cx="20" cy="8" r="2.2" fill="#15803D" />
        <circle cx="23" cy="9" r="2.2" fill="#15803D" />
      </g>
    ),
  },
  'esparrago-blanco': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M13 33l4-24M20 33V8M27 33l-4-24" stroke="#FEF9C3" strokeWidth="3.6" strokeLinecap="round" />
        <path d="M13 33l4-24M20 33V8M27 33l-4-24" stroke="#CA8A04" strokeWidth="1" strokeLinecap="round" />
        <circle cx="17" cy="9" r="2.2" fill="#FDE68A" stroke="#A16207" strokeWidth="1" />
        <circle cx="20" cy="8" r="2.2" fill="#FDE68A" stroke="#A16207" strokeWidth="1" />
        <circle cx="23" cy="9" r="2.2" fill="#FDE68A" stroke="#A16207" strokeWidth="1" />
      </g>
    ),
  },
  'alcachofa': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <path d="M20 28v6" stroke="#4D7C0F" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M11 22c0-7 4-13 9-13s9 6 9 13c0 5-4 8-9 8s-9-3-9-8z" fill="#65A30D" stroke="#365314" strokeWidth="1.4" />
        <path d="M14 23l6-10 6 10M12 18l8 8 8-8" stroke="#D9F99D" strokeWidth="1.2" fill="none" />
      </g>
    ),
  },
  'remolacha': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <path d="M20 12c-3-4-7-4-9-2M20 12c0-5 2-7 4-7M20 12c3-4 7-4 9-2" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M11 20c0-5 4-8 9-8s9 3 9 8-4 11-9 13c-5-2-9-8-9-13z" fill="#9D174D" stroke="#500724" strokeWidth="1.5" />
      </g>
    ),
  },
  'rabano': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <path d="M20 12c-3-4-6-3-7-1M20 12c2-4 5-4 7-1" stroke="#16A34A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M12 21c0-5 4-8 8-8s8 3 8 8c0 5-5 10-8 12-3-2-8-7-8-12z" fill="#E11D48" stroke="#881337" strokeWidth="1.4" />
        <path d="M15 26c3 2 7 2 10 0l-5 6-5-6z" fill="#FFFFFF" />
      </g>
    ),
  },
  'jengibre': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M8 23c0-3 3-5 6-5 1-4 4-6 8-5 2-3 6-3 8 0 2 3 1 7-2 9-2 5-8 7-14 6-4-.5-6-2.5-6-5z" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
        <path d="M14 22c3 0 6-1 8-3M19 26c3-1 6-2 7-4" stroke="#FDE68A" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'guisantes-judias': {
    bg: '#DCFCE7',
    render: () => (
      <g transform="rotate(-25 20 20)">
        <path d="M5 21c4-7 26-7 30 0-4 7-26 7-30 0z" fill="#16A34A" stroke="#14532D" strokeWidth="1.4" />
        <circle cx="13" cy="21" r="2.8" fill="#86EFAC" />
        <circle cx="20" cy="21" r="2.8" fill="#86EFAC" />
        <circle cx="27" cy="21" r="2.8" fill="#86EFAC" />
      </g>
    ),
  },
  'hojas-platano': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <path d="M7 29C7 14 19 7 33 10c-2 14-12 22-26 19z" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
        <path d="M7 29L33 10M15 23l-2-6M22 18l-2-6M18 22l6 2M24 17l6 1" stroke="#14532D" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    ),
  },

  // === PAN & PASTELES ===
  'pan-barra': {
    bg: '#FEF3C7',
    render: () => (
      <g transform="rotate(-20 20 20)">
        <rect x="5" y="14" width="30" height="12" rx="6" fill="#D97706" stroke="#78350F" strokeWidth="1.5" />
        <path d="M12 15l3 5M19 15l3 5M26 15l3 5" stroke="#FEF3C7" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  },
  'pan-molde': {
    bg: '#FFFBEB',
    render: () => (
      <g>
        <path d="M9 17c0-5 5-8 11-8s11 3 11 8c0 2-1 3-2 4v10H11V21c-1-1-2-2-2-4z" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.6" />
        <path d="M12 18c0-3 3.5-5 8-5s8 2 8 5v10H12V18z" fill="#FFFFFF" />
      </g>
    ),
  },
  'pan-molde-integral': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <path d="M9 17c0-5 5-8 11-8s11 3 11 8c0 2-1 3-2 4v10H11V21c-1-1-2-2-2-4z" fill="#B45309" stroke="#78350F" strokeWidth="1.6" />
        <path d="M12 18c0-3 3.5-5 8-5s8 2 8 5v10H12V18z" fill="#D6B588" />
        <circle cx="17" cy="20" r="1" fill="#78350F" />
        <circle cx="22" cy="23" r="1" fill="#78350F" />
        <circle cx="19" cy="26" r="0.9" fill="#78350F" />
      </g>
    ),
  },
  'pan-hamburguesa': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M8 22c0-7 5-12 12-12s12 5 12 12H8z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
        <rect x="8" y="25" width="24" height="5" rx="2.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
        <circle cx="15" cy="15" r="1" fill="#FFFBEB" />
        <circle cx="20" cy="13" r="1" fill="#FFFBEB" />
        <circle cx="25" cy="16" r="1" fill="#FFFBEB" />
      </g>
    ),
  },
  'pan-rallado': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="10" y="9" width="20" height="23" rx="4" fill="#FDE68A" stroke="#B45309" strokeWidth="1.5" />
        <rect x="12" y="13" width="16" height="8" rx="2" fill="#D97706" />
        <circle cx="15" cy="26" r="1.2" fill="#92400E" />
        <circle cx="20" cy="25" r="1.2" fill="#B45309" />
        <circle cx="25" cy="27" r="1.2" fill="#92400E" />
      </g>
    ),
  },
  'pan-tostado': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="7" y="14" width="18" height="17" rx="3" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <rect x="14" y="10" width="18" height="17" rx="3" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
        <circle cx="20" cy="16" r="1" fill="#FEF3C7" />
        <circle cx="26" cy="20" r="1.1" fill="#FEF3C7" />
      </g>
    ),
  },
  'tortilla-wrap': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <circle cx="20" cy="20" r="12" fill="#FEF3C7" stroke="#CA8A04" strokeWidth="1.5" />
        <circle cx="15" cy="16" r="1.4" fill="#D97706" opacity="0.55" />
        <circle cx="24" cy="22" r="1.8" fill="#D97706" opacity="0.45" />
        <circle cx="19" cy="26" r="1.1" fill="#B45309" opacity="0.5" />
      </g>
    ),
  },
  'masa-fresca': {
    bg: '#F8FAFC',
    render: () => (
      <g transform="rotate(-18 20 20)">
        <rect x="7" y="14" width="26" height="12" rx="6" fill="#FEF3C7" stroke="#CA8A04" strokeWidth="1.5" />
        <ellipse cx="29" cy="20" rx="4" ry="6" fill="#FFFFFF" stroke="#CA8A04" strokeWidth="1.3" />
        <circle cx="29" cy="20" r="1.6" fill="#EAB308" />
      </g>
    ),
  },
  'churros': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="8" y="11" width="24" height="6" rx="3" transform="rotate(-15 20 14)" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <rect x="8" y="21" width="24" height="6" rx="3" transform="rotate(12 20 24)" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
      </g>
    ),
  },

  // === INGREDIENTES & ESPECIAS ===
  'aceite-girasol': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="6" rx="1.5" fill="#F59E0B" />
        <path d="M16 11h8l3 9v11a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V20l3-9z" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.4" />
        <circle cx="20" cy="24" r="3.2" fill="#FFFFFF" />
        <circle cx="20" cy="24" r="1.6" fill="#78350F" />
      </g>
    ),
  },
  'aceite-spray': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <rect x="14" y="12" width="12" height="21" rx="3" fill="#A3E635" stroke="#3F6212" strokeWidth="1.5" />
        <rect x="16" y="7" width="8" height="5" rx="1.5" fill="#FFFFFF" stroke="#3F6212" strokeWidth="1.2" />
        <path d="M25 8l4-2M26 10h4" stroke="#65A30D" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'vinagre': {
    bg: '#EDE9FE',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="6" rx="1.5" fill="#581C87" />
        <path d="M16 11h8l3 9v11a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V20l3-9z" fill="#7E22CE" stroke="#3B0764" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="7" rx="1.5" fill="#FEF3C7" />
      </g>
    ),
  },
  'sal-bote': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="12" y="12" width="16" height="20" rx="3" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <rect x="14" y="7" width="12" height="5" rx="2" fill="#94A3B8" stroke="#475569" strokeWidth="1.3" />
        <rect x="12" y="19" width="16" height="7" fill="#3B82F6" />
        <circle cx="17" cy="9.5" r="0.8" fill="#1E293B" />
        <circle cx="20" cy="9.5" r="0.8" fill="#1E293B" />
        <circle cx="23" cy="9.5" r="0.8" fill="#1E293B" />
      </g>
    ),
  },
  'azucar-moreno': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="10" y="9" width="20" height="23" rx="3.5" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <rect x="12" y="14" width="16" height="10" rx="2" fill="#FEF3C7" />
        <circle cx="16" cy="28" r="1.1" fill="#FDE68A" />
        <circle cx="22" cy="28" r="1.1" fill="#FDE68A" />
      </g>
    ),
  },
  'azucar-glas': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <rect x="10" y="9" width="20" height="23" rx="3.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        <rect x="12" y="14" width="16" height="9" rx="2" fill="#E0F2FE" />
        <path d="M14 27h12" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" strokeDasharray="1 3" />
      </g>
    ),
  },
  'salsa-bbq': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="6" rx="1.5" fill="#1E293B" />
        <rect x="12" y="11" width="16" height="21" rx="4" fill="#7C2D12" stroke="#431407" strokeWidth="1.5" />
        <rect x="13" y="17" width="14" height="9" rx="1.5" fill="#FEF3C7" />
        <circle cx="20" cy="21.5" r="2.2" fill="#DC2626" />
      </g>
    ),
  },
  'salsa-picante': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="17" y="4" width="6" height="6" rx="1.5" fill="#16A34A" />
        <path d="M16 10h8l2 9v11a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V19l2-9z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="7" rx="1.5" fill="#FACC15" />
      </g>
    ),
  },
  'salsa-blanca': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <rect x="11" y="13" width="18" height="19" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <rect x="13" y="8" width="14" height="5" rx="1.5" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
        <rect x="13" y="19" width="14" height="7" rx="1.5" fill="#E2E8F0" />
      </g>
    ),
  },
  'guasacaca-chimichurri': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <rect x="11" y="13" width="18" height="19" rx="4" fill="#4ADE80" stroke="#15803D" strokeWidth="1.5" />
        <rect x="13" y="8" width="14" height="5" rx="1.5" fill="#166534" />
        <circle cx="16" cy="22" r="1.4" fill="#15803D" />
        <circle cx="24" cy="25" r="1.5" fill="#166534" />
        <circle cx="21" cy="19" r="1.1" fill="#DCFCE7" />
      </g>
    ),
  },
  'caldo-brick': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="11" y="9" width="18" height="24" rx="2.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
        <rect x="13" y="14" width="14" height="10" rx="2" fill="#FFFBEB" />
        <path d="M16 19c1.5-2 6.5-2 8 0" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'caldo-cubito': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="16" width="13" height="12" rx="2" fill="#FACC15" stroke="#854D0E" strokeWidth="1.4" />
        <rect x="18" y="12" width="13" height="12" rx="2" fill="#F59E0B" stroke="#854D0E" strokeWidth="1.4" />
        <path d="M18 18h13" stroke="#FEF3C7" strokeWidth="1.2" />
      </g>
    ),
  },
  'conserva-lata': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="10" y="11" width="20" height="21" rx="2.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.5" />
        <ellipse cx="20" cy="11" rx="10" ry="2.5" fill="#F1F5F9" stroke="#475569" strokeWidth="1.3" />
        <rect x="10" y="17" width="20" height="9" fill="#F97316" />
        <circle cx="20" cy="21.5" r="2.6" fill="#FEF3C7" />
      </g>
    ),
  },
  'conserva-tarro': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <rect x="11" y="12" width="18" height="20" rx="4" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <rect x="13" y="7" width="14" height="5" rx="1.5" fill="#16A34A" />
        <circle cx="17" cy="22" r="2.5" fill="#84CC16" />
        <circle cx="23" cy="20" r="2.3" fill="#65A30D" />
        <circle cx="21" cy="26" r="2.3" fill="#A3E635" />
      </g>
    ),
  },
  'especia-frasco': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="14" y="6" width="12" height="6" rx="2" fill="#B91C1C" />
        <rect x="12" y="12" width="16" height="20" rx="3.5" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.4" />
        <rect x="13" y="18" width="14" height="8" rx="1.5" fill="#FFFBEB" />
      </g>
    ),
  },
  'especia-hierba': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <rect x="14" y="6" width="12" height="6" rx="2" fill="#166534" />
        <rect x="12" y="12" width="16" height="20" rx="3.5" fill="#65A30D" stroke="#365314" strokeWidth="1.4" />
        <rect x="13" y="18" width="14" height="8" rx="1.5" fill="#F0FDF4" />
        <circle cx="18" cy="22" r="1.1" fill="#15803D" />
        <circle cx="22" cy="22" r="1.1" fill="#15803D" />
      </g>
    ),
  },
  'harina-trigo': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <rect x="10" y="7" width="20" height="26" rx="3.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <rect x="12" y="15" width="16" height="9" rx="2" fill="#2563EB" />
        <path d="M16 11c2 0 4 2 4 3 0-1 2-3 4-3" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'levadura-sobre': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="11" width="22" height="19" rx="2.5" fill="#EF4444" stroke="#991B1B" strokeWidth="1.4" />
        <rect x="12" y="15" width="16" height="10" rx="1.5" fill="#FEF3C7" />
        <circle cx="20" cy="20" r="2.6" fill="#F59E0B" />
      </g>
    ),
  },
  'cacao-polvo': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="10" y="10" width="20" height="22" rx="3" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
        <rect x="9" y="7" width="22" height="4.5" rx="1.5" fill="#D97706" />
        <rect x="12" y="16" width="16" height="9" rx="2" fill="#FDE68A" />
      </g>
    ),
  },

  // === CONGELADOS & CONVENIENCIA ===
  'hielo-bolsa': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="9" y="9" width="22" height="23" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
        <rect x="13" y="14" width="7" height="7" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        <rect x="21" y="18" width="7" height="7" rx="1.5" fill="#FFFFFF" opacity="0.9" />
        <rect x="14" y="22" width="6" height="6" rx="1.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
      </g>
    ),
  },
  'patatas-congeladas': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="10" width="22" height="22" rx="3.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.4" />
        <rect x="13" y="14" width="3.5" height="14" rx="1" fill="#FACC15" stroke="#A16207" strokeWidth="0.9" />
        <rect x="18" y="12" width="3.5" height="16" rx="1" fill="#FDE047" stroke="#A16207" strokeWidth="0.9" />
        <rect x="23" y="15" width="3.5" height="13" rx="1" fill="#FACC15" stroke="#A16207" strokeWidth="0.9" />
      </g>
    ),
  },
  'croquetas-fritos': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <ellipse cx="14" cy="22" rx="7" ry="4.5" transform="rotate(-15 14 22)" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <ellipse cx="25" cy="18" rx="7" ry="4.5" transform="rotate(15 25 18)" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
        <ellipse cx="22" cy="27" rx="6.5" ry="4" fill="#B45309" stroke="#78350F" strokeWidth="1.3" />
      </g>
    ),
  },
  'pizza-congelada': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="7" y="7" width="26" height="26" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
        <circle cx="20" cy="20" r="9.5" fill="#F59E0B" stroke="#92400E" strokeWidth="1.3" />
        <circle cx="20" cy="20" r="7" fill="#FEF08A" />
        <circle cx="17" cy="18" r="1.6" fill="#DC2626" />
        <circle cx="23" cy="21" r="1.6" fill="#DC2626" />
      </g>
    ),
  },
  'verduras-congeladas': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="9" y="9" width="22" height="23" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
        <circle cx="16" cy="20" r="4" fill="#22C55E" />
        <circle cx="24" cy="19" r="3.5" fill="#F97316" />
        <circle cx="20" cy="26" r="3.5" fill="#84CC16" />
      </g>
    ),
  },
  'pescado-congelado': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="8" y="9" width="24" height="23" rx="4" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.4" />
        <path d="M12 21c3-4.5 9-5.5 14-2l4-2.5v9L26 23c-5 3.5-11 2.5-14-2z" fill="#F8FAFC" stroke="#0369A1" strokeWidth="1.3" />
        <circle cx="16" cy="20.2" r="1" fill="#0F172A" />
      </g>
    ),
  },
  'helado-tarrina': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <path d="M9 17h22l-3 14H12L9 17z" fill="#FFFFFF" stroke="#BE185D" strokeWidth="1.4" />
        <ellipse cx="20" cy="17" rx="11" ry="3.2" fill="#F472B6" stroke="#BE185D" strokeWidth="1.3" />
        <path d="M11 22h18" stroke="#FBCFE8" strokeWidth="3" />
      </g>
    ),
  },
  'helado-polo': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="18" y="25" width="4" height="9" rx="2" fill="#D97706" />
        <rect x="12" y="7" width="16" height="19" rx="8" fill="#FB7185" stroke="#BE123C" strokeWidth="1.5" />
        <path d="M16 12v8" stroke="#FFE4E6" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  },
  'hummus-guacamole': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <ellipse cx="20" cy="23" rx="12" ry="7" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
        <ellipse cx="20" cy="20" rx="10" ry="5" fill="#84CC16" stroke="#3F6212" strokeWidth="1.2" />
        <circle cx="17" cy="20" r="1.1" fill="#DC2626" />
        <circle cx="23" cy="19" r="1" fill="#14532D" />
      </g>
    ),
  },
  'gazpacho-botella': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="4" rx="1.5" fill="#16A34A" />
        <path d="M16 9h8l2 9v13a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V18l2-9z" fill="#EF4444" stroke="#991B1B" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="7" rx="1.5" fill="#FEF3C7" />
      </g>
    ),
  },
  'ensalada-bolsa': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <rect x="9" y="8" width="22" height="24" rx="4" fill="#F0FDF4" stroke="#16A34A" strokeWidth="1.5" />
        <circle cx="16" cy="21" r="4.5" fill="#4ADE80" />
        <circle cx="24" cy="19" r="4" fill="#22C55E" />
        <circle cx="21" cy="25" r="3" fill="#EF4444" />
      </g>
    ),
  },
  'plato-preparado': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="6" y="15" width="28" height="14" rx="4" fill="#E2E8F0" stroke="#475569" strokeWidth="1.4" />
        <rect x="9" y="18" width="22" height="8" rx="2" fill="#F59E0B" />
        <circle cx="16" cy="22" r="2.2" fill="#DC2626" />
        <circle cx="24" cy="22" r="2.2" fill="#16A34A" />
      </g>
    ),
  },

  // === CEREALES & PASTA ===
  'harina-pan-amarilla': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="5" width="22" height="30" rx="4" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
        <rect x="11" y="13" width="18" height="10" rx="2" fill="#DC2626" />
        <text x="20" y="20.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#FFFFFF">PAN</text>
      </g>
    ),
  },
  'arroz-bolsa': {
    bg: '#EFF6FF',
    render: () => (
      <g>
        <rect x="10" y="8" width="20" height="24" rx="4" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.5" />
        <rect x="10" y="12" width="20" height="7" fill="#2563EB" />
        <ellipse cx="16" cy="25" rx="2" ry="1.1" fill="#CBD5E1" />
        <ellipse cx="22" cy="26" rx="2" ry="1.1" fill="#CBD5E1" />
        <ellipse cx="20" cy="23" rx="2" ry="1.1" fill="#CBD5E1" />
      </g>
    ),
  },
  'arroz-integral': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="10" y="8" width="20" height="24" rx="4" fill="#FDE68A" stroke="#92400E" strokeWidth="1.5" />
        <rect x="10" y="12" width="20" height="7" fill="#92400E" />
        <ellipse cx="17" cy="25" rx="2" ry="1.1" fill="#78350F" />
        <ellipse cx="23" cy="26" rx="2" ry="1.1" fill="#78350F" />
      </g>
    ),
  },
  'legumbres-secas': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <ellipse cx="14" cy="18" rx="4.5" ry="3.5" fill="#D97706" stroke="#78350F" strokeWidth="1.2" />
        <ellipse cx="25" cy="17" rx="4.5" ry="3.5" fill="#B45309" stroke="#78350F" strokeWidth="1.2" />
        <ellipse cx="20" cy="26" rx="4.8" ry="3.8" fill="#F59E0B" stroke="#78350F" strokeWidth="1.2" />
      </g>
    ),
  },
  'pasta-larga': {
    bg: '#FEF9C3',
    render: () => (
      <g transform="rotate(-20 20 20)">
        <path d="M8 14h24M8 18h24M8 22h24M8 26h24" stroke="#EAB308" strokeWidth="2.8" strokeLinecap="round" />
        <rect x="16" y="12" width="8" height="16" rx="1" fill="#1D4ED8" opacity="0.85" />
      </g>
    ),
  },
  'pasta-corta': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="14" width="12" height="6" rx="3" transform="rotate(-25 15 17)" fill="#FACC15" stroke="#A16207" strokeWidth="1.3" />
        <rect x="18" y="16" width="12" height="6" rx="3" transform="rotate(20 24 19)" fill="#FDE047" stroke="#A16207" strokeWidth="1.3" />
        <rect x="13" y="24" width="12" height="6" rx="3" transform="rotate(5 19 27)" fill="#EAB308" stroke="#A16207" strokeWidth="1.3" />
      </g>
    ),
  },
  'pasta-fresca': {
    bg: '#FFFBEB',
    render: () => (
      <g>
        <rect x="8" y="12" width="12" height="10" rx="2" fill="#FDE047" stroke="#A16207" strokeWidth="1.3" />
        <rect x="20" y="18" width="12" height="10" rx="2" fill="#FEF08A" stroke="#A16207" strokeWidth="1.3" />
        <circle cx="14" cy="17" r="2.2" fill="#F59E0B" />
        <circle cx="26" cy="23" r="2.2" fill="#F59E0B" />
      </g>
    ),
  },
  'fideos-orientales': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <rect x="9" y="13" width="22" height="17" rx="3" fill="#EF4444" stroke="#991B1B" strokeWidth="1.4" />
        <path d="M12 22c2-2 4 2 6 0s4-2 6 0 4 2 4 0" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        <path d="M12 26c2-2 4 2 6 0s4-2 6 0 4 2 4 0" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'cereales-caja': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="10" y="7" width="20" height="26" rx="3" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
        <circle cx="20" cy="21" r="6" fill="#FFFFFF" />
        <circle cx="18" cy="20" r="1.5" fill="#FACC15" />
        <circle cx="22" cy="22" r="1.5" fill="#EAB308" />
        <circle cx="21" cy="19" r="1.2" fill="#F59E0B" />
      </g>
    ),
  },
  'semillas-bolsa': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="11" y="9" width="18" height="23" rx="4" fill="#E2E8F0" stroke="#475569" strokeWidth="1.4" />
        <circle cx="17" cy="21" r="1.4" fill="#1E293B" />
        <circle cx="23" cy="20" r="1.3" fill="#475569" />
        <circle cx="20" cy="25" r="1.4" fill="#1E293B" />
        <circle cx="16" cy="26" r="1.1" fill="#64748B" />
      </g>
    ),
  },

  // === APERITIVOS & DULCES ===
  'patatas-bolsa': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M10 8h20l-2 24H12L10 8z" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
        <ellipse cx="20" cy="21" rx="6" ry="4" fill="#FDE047" stroke="#CA8A04" strokeWidth="1.2" />
      </g>
    ),
  },
  'nachos-bolsa': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M10 8h20l-2 24H12L10 8z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
        <path d="M20 14l6 11H14l6-11z" fill="#FACC15" stroke="#92400E" strokeWidth="1.2" />
      </g>
    ),
  },
  'frutos-secos': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <ellipse cx="14" cy="20" rx="4.5" ry="6.5" transform="rotate(-20 14 20)" fill="#B45309" stroke="#78350F" strokeWidth="1.3" />
        <ellipse cx="25" cy="21" rx="5" ry="6" transform="rotate(15 25 21)" fill="#D97706" stroke="#78350F" strokeWidth="1.3" />
      </g>
    ),
  },
  'galletas-paquete': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <circle cx="16" cy="22" r="7" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <circle cx="24" cy="18" r="7" fill="#F59E0B" stroke="#78350F" strokeWidth="1.4" />
        <circle cx="22" cy="16" r="1" fill="#78350F" />
        <circle cx="26" cy="20" r="1" fill="#78350F" />
        <circle cx="23" cy="21" r="1" fill="#78350F" />
      </g>
    ),
  },
  'galletas-choco': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <circle cx="20" cy="20" r="10.5" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
        <circle cx="20" cy="20" r="6" fill="#FFFFFF" opacity="0.2" />
        <path d="M14 20h12" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      </g>
    ),
  },
  'tableta-choco-negro': {
    bg: '#E7E5E4',
    render: () => (
      <g>
        <rect x="9" y="7" width="22" height="26" rx="3" fill="#451A03" stroke="#1C1917" strokeWidth="1.5" />
        <path d="M9 15h22M9 23h22M20 7v26" stroke="#78350F" strokeWidth="1.2" />
      </g>
    ),
  },
  'tableta-choco-leche': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="9" y="7" width="22" height="26" rx="3" fill="#78350F" stroke="#451A03" strokeWidth="1.5" />
        <path d="M9 15h22M9 23h22M20 7v26" stroke="#B45309" strokeWidth="1.2" />
      </g>
    ),
  },
  'tableta-choco-blanco': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="9" y="7" width="22" height="26" rx="3" fill="#FFFBEB" stroke="#CA8A04" strokeWidth="1.5" />
        <path d="M9 15h22M9 23h22M20 7v26" stroke="#FDE68A" strokeWidth="1.2" />
      </g>
    ),
  },
  'dulce-leche': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="10" y="13" width="20" height="19" rx="4" fill="#B45309" stroke="#78350F" strokeWidth="1.5" />
        <rect x="12" y="8" width="16" height="5" rx="1.5" fill="#FDE68A" stroke="#78350F" strokeWidth="1.2" />
        <rect x="12" y="19" width="16" height="7" rx="1.5" fill="#FFFBEB" />
      </g>
    ),
  },
  'chuches-gominolas': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <circle cx="14" cy="18" r="5" fill="#EC4899" />
        <circle cx="25" cy="17" r="4.5" fill="#22C55E" />
        <circle cx="19" cy="26" r="5" fill="#FACC15" />
      </g>
    ),
  },

  // === BEBIDAS ===
  'agua-con-gas': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="16" y="4" width="8" height="4" rx="1.5" fill="#0284C7" />
        <path d="M16 8h8l2 9v13a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V17l2-9z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
        <circle cx="18" cy="21" r="1.3" fill="#FFFFFF" />
        <circle cx="22" cy="25" r="1.6" fill="#FFFFFF" />
        <circle cx="20" cy="17" r="1.1" fill="#FFFFFF" />
      </g>
    ),
  },
  'refresco-cola': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="12" y="8" width="16" height="25" rx="3" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.5" />
        <ellipse cx="20" cy="8" rx="8" ry="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.1" />
        <path d="M12 21c4-3 12 3 16 0" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
      </g>
    ),
  },
  'refresco-naranja': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="12" y="8" width="16" height="25" rx="3" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
        <ellipse cx="20" cy="8" rx="8" ry="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.1" />
        <circle cx="20" cy="21" r="4.5" fill="#FACC15" />
      </g>
    ),
  },
  'refresco-limon': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="12" y="8" width="16" height="25" rx="3" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
        <ellipse cx="20" cy="8" rx="8" ry="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.1" />
        <circle cx="20" cy="21" r="4.5" fill="#FDE047" />
      </g>
    ),
  },
  'bebida-isotonica': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="15" y="5" width="10" height="5" rx="2" fill="#0F172A" />
        <path d="M14 10h12l2 10v10a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V20l2-10z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.4" />
        <path d="M21 15l-4 7h3l-1 6 4-7h-3l1-6z" fill="#FACC15" />
      </g>
    ),
  },
  'zumo-brick': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <rect x="11" y="9" width="18" height="23" rx="2.5" fill="#F97316" stroke="#9A3412" strokeWidth="1.5" />
        <rect x="13" y="13" width="14" height="10" rx="2" fill="#FFFBEB" />
        <circle cx="20" cy="18" r="3.5" fill="#F59E0B" />
      </g>
    ),
  },
  'cafe-capsulas': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <path d="M10 14h10l2 11H8l2-11z" fill="#78350F" stroke="#451A03" strokeWidth="1.4" />
        <path d="M20 17h10l2 11H18l2-11z" fill="#B45309" stroke="#451A03" strokeWidth="1.4" />
        <ellipse cx="15" cy="14" rx="5" ry="1.8" fill="#FDE68A" />
        <ellipse cx="25" cy="17" rx="5" ry="1.8" fill="#FDE68A" />
      </g>
    ),
  },
  'te-infusion': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <rect x="9" y="11" width="22" height="20" rx="3" fill="#16A34A" stroke="#14532D" strokeWidth="1.4" />
        <path d="M20 16c-3 2-3 8 0 10 3-2 3-8 0-10z" fill="#DCFCE7" />
      </g>
    ),
  },
  'cerveza-lata': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="12" y="8" width="16" height="25" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="1.5" />
        <ellipse cx="20" cy="8" rx="8" ry="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.1" />
        <rect x="12" y="15" width="16" height="8" fill="#DC2626" />
        <circle cx="20" cy="19" r="2.2" fill="#FFFFFF" />
      </g>
    ),
  },
  'vino-tinto': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <rect x="17" y="4" width="6" height="8" rx="1" fill="#881337" />
        <path d="M16 12h8l2 7v12a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 14 31V19l2-7z" fill="#581C87" stroke="#3B0764" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="7" fill="#FEF3C7" />
      </g>
    ),
  },
  'vino-blanco': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="17" y="4" width="6" height="8" rx="1" fill="#CA8A04" />
        <path d="M16 12h8l2 7v12a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 14 31V19l2-7z" fill="#A3E635" stroke="#3F6212" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="7" fill="#FFFFFF" />
      </g>
    ),
  },
  'licor-botella': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="17" y="4" width="6" height="6" rx="1" fill="#78350F" />
        <path d="M16 10h8l4 8v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 12 31V18l4-8z" fill="#D97706" stroke="#78350F" strokeWidth="1.4" />
        <rect x="13" y="20" width="14" height="8" rx="1.5" fill="#FFFBEB" />
      </g>
    ),
  },
};
