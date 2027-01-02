import { DAIRY_AND_MEAT_GLYPHS } from './glyphs/dairyAndMeatGlyphs';
import { HOME_AND_CARE_GLYPHS } from './glyphs/homeAndCareGlyphs';
import { PANTRY_AND_PRODUCE_GLYPHS } from './glyphs/pantryAndProduceGlyphs';
import type { ProductSvgSpec } from './glyphs/types';

/**
 * Ilustraciones vectoriales estilo Bring! para productos clave de supermercado,
 * despensa venezolana, bebés, mascotas, limpieza, farmacia y jardín.
 * Se guardan como `svg:<id>` en `ShoppingItem.emoji`.
 */
const BASE_SVG_SPECS: Record<string, ProductSvgSpec> = {
  'harina-pan': {
    bg: '#FFE14D',
    render: () => (
      <g>
        <rect x="9" y="5" width="22" height="30" rx="4" fill="#F5C400" stroke="#9C7A00" strokeWidth="1.5" />
        <rect x="11" y="13" width="18" height="10" rx="2" fill="#D62828" />
        <circle cx="20" cy="27" r="3.2" fill="#FFF4B8" />
        <text x="20" y="20.5" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#FFFFFF">PAN</text>
      </g>
    ),
  },
  'maltin': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <rect x="13" y="6" width="14" height="28" rx="4" fill="#1D4ED8" stroke="#1E3A8A" strokeWidth="1.4" />
        <rect x="13" y="14" width="14" height="11" fill="#FACC15" />
        <circle cx="20" cy="19.5" r="3.3" fill="#1D4ED8" />
      </g>
    ),
  },
  'tequenos': {
    bg: '#FEF3C7',
    render: () => (
      <g transform="rotate(-12 20 20)">
        <rect x="8" y="12" width="24" height="7" rx="3.5" fill="#D99B43" stroke="#925A14" strokeWidth="1.4" />
        <rect x="8" y="21" width="24" height="7" rx="3.5" fill="#E8AE52" stroke="#925A14" strokeWidth="1.4" />
        <path d="M13 12l4 7M21 12l4 7M13 21l4 7M21 21l4 7" stroke="#A66A1B" strokeWidth="1.1" strokeOpacity="0.6" />
      </g>
    ),
  },
  'queso-blanco': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <path d="M7 22L20 11l13 8v10L20 33 7 28z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.6" />
        <path d="M7 22l13 5 13-8" fill="none" stroke="#E2E8F0" strokeWidth="1.4" />
        <circle cx="15" cy="24" r="1.4" fill="#CBD5E1" />
        <circle cx="25" cy="25" r="1.8" fill="#CBD5E1" />
        <circle cx="21" cy="20" r="1.2" fill="#E2E8F0" />
      </g>
    ),
  },
  'cachapa': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M7 24C7 14 33 14 33 24c0 4-6 7-13 7s-13-3-13-7z" fill="#EAB308" stroke="#A16207" strokeWidth="1.5" />
        <path d="M11 22c4-3 14-3 18 0" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.3" />
        <circle cx="16" cy="26" r="1" fill="#A16207" opacity="0.5" />
        <circle cx="24" cy="26" r="1" fill="#A16207" opacity="0.5" />
      </g>
    ),
  },
  'caraotas': {
    bg: '#EDE9FE',
    render: () => (
      <g>
        <ellipse cx="14" cy="18" rx="5" ry="3.6" transform="rotate(-25 14 18)" fill="#1E1B18" />
        <ellipse cx="25" cy="16" rx="5" ry="3.6" transform="rotate(20 25 16)" fill="#2E2925" />
        <ellipse cx="20" cy="26" rx="5.2" ry="3.8" transform="rotate(-10 20 26)" fill="#1E1B18" />
        <circle cx="13" cy="17" r="1" fill="#57534E" />
        <circle cx="24" cy="15" r="1" fill="#57534E" />
      </g>
    ),
  },
  'lechosa': {
    bg: '#FFF7ED',
    render: () => (
      <g transform="rotate(-18 20 20)">
        <path
          d="M20 5c4.5 0 7.5 4.2 8.8 10.2C30.3 22 27.6 33 20 33S9.7 22 11.2 15.2C12.5 9.2 15.5 5 20 5z"
          fill="#65A30D"
          stroke="#3F6212"
          strokeWidth="1.5"
        />
        <path
          d="M20 7.4c3.4 0 5.8 3.4 6.8 8.2 1.2 5.7-.9 15-6.8 15s-8-9.3-6.8-15c1-4.8 3.4-8.2 6.8-8.2z"
          fill="#FB923C"
        />
        <path
          d="M20 11.2c2.1 0 3.7 2.4 4.2 5.8.6 4.1-.6 10.2-4.2 10.2s-4.8-6.1-4.2-10.2c.5-3.4 2.1-5.8 4.2-5.8z"
          fill="#FDBA74"
        />
        <ellipse cx="20" cy="20.2" rx="3.1" ry="6.2" fill="#FFF7ED" opacity="0.55" />
        <circle cx="19" cy="16" r="1.25" fill="#292524" />
        <circle cx="21.2" cy="17.2" r="1.2" fill="#1C1917" />
        <circle cx="18.7" cy="19.3" r="1.25" fill="#1C1917" />
        <circle cx="21.1" cy="20.5" r="1.2" fill="#292524" />
        <circle cx="19.1" cy="22.4" r="1.2" fill="#292524" />
        <circle cx="21" cy="23.6" r="1.15" fill="#1C1917" />
        <circle cx="19.9" cy="25.2" r="1.05" fill="#292524" />
      </g>
    ),
  },
  'yuca': {
    bg: '#FEF3C7',
    render: () => (
      <g transform="rotate(-24 20 20)">
        <path
          d="M6 19.5c0-2.5 2.5-4.4 6.5-4.8l14.5-.8c3.6-.2 6.8 2.2 6.8 5.6s-3.2 5.8-6.8 5.6l-14.5-.8C8.5 23.9 6 22 6 19.5z"
          fill="#78492A"
          stroke="#4A2B16"
          strokeWidth="1.5"
        />
        <path d="M11.5 16.5c1.5 1.8 1.5 4.2 0 6" fill="none" stroke="#5A351C" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M16.5 15.8c1.6 2.2 1.6 5.2 0 7.4" fill="none" stroke="#5A351C" strokeWidth="1.2" strokeLinecap="round" />
        <path d="M21.5 15.4c1.3 1.9 1.3 6.3 0 8.2" fill="none" stroke="#5A351C" strokeWidth="1.1" strokeLinecap="round" />
        <path d="M8.5 19.5l-3-.8M8.5 20.5l-2.5 1.3" stroke="#4A2B16" strokeWidth="1.2" strokeLinecap="round" />
        <ellipse cx="28.8" cy="19.5" rx="4.4" ry="5.5" fill="#FDE68A" stroke="#92400E" strokeWidth="1.2" />
        <ellipse cx="29.1" cy="19.5" rx="3.4" ry="4.5" fill="#FFFDF7" />
        <circle cx="29.1" cy="19.5" r="0.9" fill="#E7E0D0" />
      </g>
    ),
  },
  'panales': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M8 14h24v6c0 8-5 13-12 13S8 28 8 20v-6z" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="1.8" />
        <rect x="8" y="14" width="24" height="5" rx="2" fill="#BAE6FD" />
        <circle cx="13" cy="16.5" r="1.5" fill="#0284C7" />
        <circle cx="27" cy="16.5" r="1.5" fill="#0284C7" />
      </g>
    ),
  },
  'toallitas': {
    bg: '#ECFEFF',
    render: () => (
      <g>
        <rect x="7" y="14" width="26" height="16" rx="5" fill="#22D3EE" stroke="#0E7490" strokeWidth="1.4" />
        <rect x="13" y="16" width="14" height="8" rx="3" fill="#FFFFFF" />
        <path d="M16 14c1-5 5-6 8-4-1 3-3 4-8 4z" fill="#F8FAFC" stroke="#0E7490" strokeWidth="1" />
      </g>
    ),
  },
  'formula-bebe': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="10" y="10" width="20" height="23" rx="4" fill="#FDE68A" stroke="#D97706" strokeWidth="1.5" />
        <rect x="9" y="8" width="22" height="5" rx="2" fill="#3B82F6" />
        <circle cx="20" cy="22" r="5" fill="#FFFFFF" />
        <circle cx="20" cy="22" r="2.2" fill="#3B82F6" />
      </g>
    ),
  },
  'bolsas-caca': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <rect x="12" y="10" width="16" height="22" rx="4" fill="#10B981" stroke="#047857" strokeWidth="1.5" />
        <ellipse cx="20" cy="11" rx="8" ry="3" fill="#34D399" stroke="#047857" strokeWidth="1.4" />
        <ellipse cx="20" cy="11" rx="3.2" ry="1.3" fill="#1E293B" />
        <path d="M15 21h10" stroke="#A7F3D0" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'perrarina': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M10 9h20l2 23H8L10 9z" fill="#EA580C" stroke="#9A3412" strokeWidth="1.5" />
        <circle cx="20" cy="22" r="5.5" fill="#FFF7ED" />
        <circle cx="17.5" cy="19.5" r="1.3" fill="#9A3412" />
        <circle cx="22.5" cy="19.5" r="1.3" fill="#9A3412" />
        <ellipse cx="20" cy="23.5" rx="2.6" ry="2" fill="#9A3412" />
      </g>
    ),
  },
  'comida-humeda-perro': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M9 11h22l1.6 19.5a2.5 2.5 0 0 1-2.5 2.5H9.9a2.5 2.5 0 0 1-2.5-2.5L9 11z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
        <path d="M9 11h22l-1-3.5H10L9 11z" fill="#7DD3FC" stroke="#0369A1" strokeWidth="1.2" />
        <path d="M13 21.5c0-2.6 3.1-4.5 7-4.5s7 1.9 7 4.5v2.2a6 6 0 0 1-6 6h-2a6 6 0 0 1-6-6v-2.2z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />
        <ellipse cx="20" cy="21.5" rx="5.2" ry="2.2" fill="#B45309" />
        <circle cx="18" cy="21" r="1" fill="#FDE68A" />
        <circle cx="22" cy="21.5" r="1" fill="#FDE68A" />
      </g>
    ),
  },
  'gatarina': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <path d="M10 9h20l2 23H8L10 9z" fill="#9333EA" stroke="#6B21A8" strokeWidth="1.5" />
        <path d="M14 23l2-5 4 2 4-2 2 5c0 3-3 5-6 5s-6-2-6-5z" fill="#FAF5FF" />
      </g>
    ),
  },
  'arena-gato': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="7" y="16" width="26" height="15" rx="3" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
        <rect x="10" y="18" width="20" height="8" rx="2" fill="#E2E8F0" />
        <circle cx="15" cy="22" r="1.2" fill="#64748B" />
        <circle cx="21" cy="23" r="1.2" fill="#64748B" />
        <circle cx="26" cy="21" r="1.2" fill="#64748B" />
      </g>
    ),
  },
  'detergente': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <path d="M14 10h12v22a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V10z" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.4" />
        <rect x="16" y="5" width="8" height="5" rx="1.5" fill="#EF4444" />
        <rect x="15" y="17" width="10" height="10" rx="2" fill="#FFFFFF" />
        <circle cx="20" cy="22" r="2.8" fill="#60A5FA" />
      </g>
    ),
  },
  'suavizante': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <path d="M13 11h14v21a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V11z" fill="#F472B6" stroke="#BE185D" strokeWidth="1.4" />
        <rect x="16" y="5" width="8" height="6" rx="2" fill="#FBCFE8" stroke="#BE185D" strokeWidth="1.2" />
        <circle cx="20" cy="22" r="4" fill="#FFFFFF" />
        <circle cx="20" cy="22" r="1.8" fill="#EC4899" />
      </g>
    ),
  },
  'cloro': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M12 12h16l1 20a2 2 0 0 1-2 2H13a2 2 0 0 1-2-2l1-20z" fill="#FACC15" stroke="#A16207" strokeWidth="1.4" />
        <rect x="16" y="6" width="8" height="6" rx="1.5" fill="#2563EB" />
        <path d="M20 18l4 7h-8l4-7z" fill="#FFFFFF" />
      </g>
    ),
  },
  'aceite-oliva': {
    bg: '#ECFCCB',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="6" rx="1.5" fill="#78350F" />
        <path d="M16 11h8l3 9v11a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V20l3-9z" fill="#84CC16" stroke="#3F6212" strokeWidth="1.4" />
        <rect x="14" y="21" width="12" height="7" rx="1.5" fill="#FEFCE8" />
      </g>
    ),
  },
  'atun-lata': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="7" y="14" width="26" height="14" rx="3" fill="#0284C7" stroke="#075985" strokeWidth="1.5" />
        <ellipse cx="20" cy="14" rx="13" ry="3.5" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
        <path d="M14 21c3-2 9-2 12 0-3 2-9 2-12 0z" fill="#E0F2FE" />
      </g>
    ),
  },
  'mayonesa': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="12" y="11" width="16" height="22" rx="5" fill="#FFFBEB" stroke="#CA8A04" strokeWidth="1.4" />
        <rect x="14" y="6" width="12" height="5" rx="2" fill="#2563EB" />
        <rect x="13" y="18" width="14" height="7" fill="#FDE047" />
      </g>
    ),
  },
  'ketchup': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="13" y="11" width="14" height="22" rx="4" fill="#DC2626" stroke="#991B1B" strokeWidth="1.4" />
        <rect x="16" y="6" width="8" height="5" rx="1.5" fill="#FFFFFF" stroke="#991B1B" strokeWidth="1.2" />
        <rect x="14.5" y="18" width="11" height="8" rx="1.5" fill="#FFFFFF" />
        <circle cx="20" cy="22" r="2.2" fill="#DC2626" />
      </g>
    ),
  },
  'avena': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="10" y="7" width="20" height="26" rx="3" fill="#B45309" stroke="#78350F" strokeWidth="1.4" />
        <rect x="12" y="13" width="16" height="12" rx="2" fill="#FEF3C7" />
        <circle cx="20" cy="19" r="3" fill="#D97706" />
      </g>
    ),
  },
  'toallas-fem': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <rect x="7" y="11" width="26" height="18" rx="4" fill="#F472B6" stroke="#BE185D" strokeWidth="1.4" />
        <rect x="11" y="15" width="18" height="10" rx="5" fill="#FFFFFF" />
        <path d="M20 17v6M17 20h6" stroke="#EC4899" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'desodorante': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="14" y="12" width="12" height="21" rx="5" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" />
        <path d="M16 12c0-4 8-4 8 0" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.3" />
        <rect x="15" y="19" width="10" height="6" rx="1.5" fill="#E0F2FE" />
      </g>
    ),
  },
  'papelon': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M14 8h12l4 24H10L14 8z" fill="#92400E" stroke="#451A03" strokeWidth="1.5" />
        <circle cx="28" cy="27" r="5" fill="#84CC16" stroke="#3F6212" strokeWidth="1.3" />
      </g>
    ),
  },
  'azucar': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="9" y="8" width="22" height="24" rx="4" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        <rect x="9" y="18" width="22" height="7" fill="#38BDF8" />
        <circle cx="20" cy="13.5" r="2" fill="#E2E8F0" />
      </g>
    ),
  },
  'cafe-molido': {
    bg: '#EFEBE9',
    render: () => (
      <g>
        <rect x="10" y="7" width="20" height="26" rx="3" fill="#5D4037" stroke="#3E2723" strokeWidth="1.5" />
        <rect x="13" y="14" width="14" height="10" rx="2" fill="#D7CCC8" />
        <ellipse cx="20" cy="19" rx="3" ry="4" fill="#4E342E" />
      </g>
    ),
  },
  'agua-garrafon': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="4" rx="1" fill="#0284C7" />
        <rect x="10" y="9" width="20" height="24" rx="5" fill="#7DD3FC" stroke="#0369A1" strokeWidth="1.5" />
        <path d="M10 17h20M10 25h20" stroke="#38BDF8" strokeWidth="1.4" />
      </g>
    ),
  },
  'diablitos': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="9" y="12" width="22" height="18" rx="3" fill="#FFFFFF" stroke="#B91C1C" strokeWidth="1.6" />
        <rect x="9" y="12" width="22" height="6" rx="2" fill="#DC2626" />
        <circle cx="20" cy="23.5" r="3.8" fill="#DC2626" />
      </g>
    ),
  },
  'fregona': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="18.5" y="4" width="3" height="21" rx="1.5" fill="#B45309" />
        <path d="M11 25h18l3 9H8l3-9z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" />
        <path d="M14 25v9M20 25v9M26 25v9" stroke="#FFFFFF" strokeWidth="1.3" />
      </g>
    ),
  },
  'yogur': {
    bg: '#FDF2F8',
    render: () => (
      <g>
        <path d="M11 11h18l-2 21H13L11 11z" fill="#FFFFFF" stroke="#EC4899" strokeWidth="1.5" />
        <ellipse cx="20" cy="11" rx="9" ry="2.8" fill="#F472B6" />
        <circle cx="20" cy="22" r="3.5" fill="#FCE7F3" />
      </g>
    ),
  },
  'analgesico': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="8" y="9" width="24" height="22" rx="3.5" fill="#FFFFFF" stroke="#DC2626" strokeWidth="1.5" />
        <rect x="8" y="9" width="24" height="7" rx="2.5" fill="#EF4444" />
        <rect x="18" y="19" width="4" height="9" rx="1" fill="#EF4444" />
        <rect x="15.5" y="21.5" width="9" height="4" rx="1" fill="#EF4444" />
      </g>
    ),
  },
  'jarabe': {
    bg: '#EDE9FE',
    render: () => (
      <g>
        <rect x="15.5" y="5" width="9" height="4.5" rx="1.5" fill="#4C1D95" />
        <path d="M14 9.5h12l2 6v16a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3v-16l2-6z" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="1.4" />
        <rect x="13" y="18" width="14" height="9" rx="1.5" fill="#FFFFFF" />
        <circle cx="20" cy="22.5" r="2.6" fill="#C4B5FD" />
      </g>
    ),
  },
  'protector-solar': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M13 6h14l-1.5 22h-11L13 6z" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
        <rect x="15" y="28" width="10" height="6" rx="2" fill="#FFFFFF" stroke="#B45309" strokeWidth="1.3" />
        <circle cx="20" cy="16" r="4" fill="#FEF08A" />
        <path d="M20 9.5v2M20 20.5v2M13.5 16h2M24.5 16h2" stroke="#FEF08A" strokeWidth="1.3" strokeLinecap="round" />
      </g>
    ),
  },
  'suero-oral': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <rect x="15" y="5" width="10" height="4.5" rx="1.5" fill="#0284C7" />
        <rect x="11" y="9.5" width="18" height="24" rx="4.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.4" />
        <rect x="13" y="16" width="14" height="10" rx="2" fill="#FFFFFF" />
        <path d="M20 18c-1.8 2.4-2.8 3.6-2.8 4.8a2.8 2.8 0 0 0 5.6 0c0-1.2-1-2.4-2.8-4.8z" fill="#0284C7" />
      </g>
    ),
  },
  'termometro': {
    bg: '#F1F5F9',
    render: () => (
      <g transform="rotate(-35 20 20)">
        <rect x="16.5" y="5" width="7" height="23" rx="3.5" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
        <circle cx="20" cy="28" r="5" fill="#EF4444" stroke="#991B1B" strokeWidth="1.3" />
        <rect x="18.7" y="14" width="2.6" height="12" rx="1.3" fill="#EF4444" />
        <path d="M23.5 11h2M23.5 15h1.5M23.5 19h2" stroke="#64748B" strokeWidth="1.1" strokeLinecap="round" />
      </g>
    ),
  },
  'antiseptico': {
    bg: '#FFEDD5',
    render: () => (
      <g>
        <path d="M16 5h8v4l4 5v17a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V14l4-5V5z" fill="#C2410C" stroke="#7C2D12" strokeWidth="1.4" />
        <rect x="15" y="5" width="10" height="3.8" rx="1.2" fill="#FDE68A" stroke="#7C2D12" strokeWidth="1.2" />
        <rect x="13.5" y="18" width="13" height="9" rx="1.5" fill="#FFF7ED" />
        <path d="M20 20v5M17.5 22.5h5" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    ),
  },
  'vitaminas': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <rect x="13" y="5" width="14" height="5" rx="1.8" fill="#FFFFFF" stroke="#D97706" strokeWidth="1.4" />
        <rect x="11" y="10" width="18" height="24" rx="4" fill="#FACC15" stroke="#A16207" strokeWidth="1.4" />
        <rect x="13" y="16" width="14" height="11" rx="2" fill="#FFFFFF" />
        <text x="20" y="24" textAnchor="middle" fontSize="8" fontWeight="900" fill="#D97706">C+</text>
      </g>
    ),
  },
  'colirio': {
    bg: '#ECFEFF',
    render: () => (
      <g>
        <path d="M20 4l3.5 7h-7L20 4z" fill="#FFFFFF" stroke="#0891B2" strokeWidth="1.4" />
        <rect x="13" y="11" width="14" height="22" rx="4.5" fill="#FFFFFF" stroke="#0891B2" strokeWidth="1.5" />
        <path d="M20 17.5c-2.5 3.1-3.8 4.7-3.8 6.3a3.8 3.8 0 0 0 7.6 0c0-1.6-1.3-3.2-3.8-6.3z" fill="#06B6D4" />
      </g>
    ),
  },
  'spray-nasal': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <rect x="17.5" y="4" width="5" height="9" rx="2.5" fill="#FFFFFF" stroke="#1D4ED8" strokeWidth="1.3" />
        <rect x="12" y="11" width="16" height="3.5" rx="1.5" fill="#60A5FA" stroke="#1D4ED8" strokeWidth="1.2" />
        <rect x="13.5" y="14.5" width="13" height="19" rx="4" fill="#3B82F6" stroke="#1E40AF" strokeWidth="1.4" />
        <circle cx="20" cy="24" r="3.4" fill="#FFFFFF" />
      </g>
    ),
  },
  'gel-hidro': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <path d="M20 5h6M20 5v5" stroke="#047857" strokeWidth="2" strokeLinecap="round" />
        <rect x="16.5" y="8" width="7" height="4" rx="1.2" fill="#059669" />
        <rect x="11.5" y="12" width="17" height="22" rx="5" fill="#D1FAE5" stroke="#059669" strokeWidth="1.5" />
        <path d="M20 18.5c-2.2 2.7-3.3 4.1-3.3 5.5a3.3 3.3 0 0 0 6.6 0c0-1.4-1.1-2.8-3.3-5.5z" fill="#10B981" />
      </g>
    ),
  },
  'crema-piel': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <ellipse cx="20" cy="14" rx="12" ry="4" fill="#F9A8D4" stroke="#BE185D" strokeWidth="1.4" />
        <rect x="8" y="14" width="24" height="16" rx="4" fill="#FFFFFF" stroke="#BE185D" strokeWidth="1.5" />
        <path d="M12 22c3-2 13-2 16 0" stroke="#F472B6" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </g>
    ),
  },
  'pasta-dental': {
    bg: '#E0F2FE',
    render: () => (
      <g transform="rotate(-14 20 20)">
        <path d="M8 14h21l3 3v6l-3 3H8v-12z" fill="#FFFFFF" stroke="#0284C7" strokeWidth="1.5" />
        <rect x="30" y="17" width="4.5" height="6" rx="1.5" fill="#0284C7" />
        <path d="M10 18h14" stroke="#0EA5E9" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M10 22h11" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
      </g>
    ),
  },
  'champu': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <rect x="16" y="4.5" width="8" height="5" rx="2" fill="#7E22CE" />
        <path d="M13 10h14a3 3 0 0 1 3 3v18a4 4 0 0 1-4 4H14a4 4 0 0 1-4-4V13a3 3 0 0 1 3-3z" fill="#A855F7" stroke="#6B21A8" strokeWidth="1.4" />
        <rect x="13" y="17" width="14" height="11" rx="2" fill="#FAF5FF" />
        <circle cx="20" cy="22.5" r="3" fill="#C084FC" />
      </g>
    ),
  },
  'papel-cocina': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <rect x="10" y="8" width="20" height="25" rx="3" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.5" />
        <ellipse cx="20" cy="8.5" rx="10" ry="3.2" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
        <ellipse cx="20" cy="8.5" rx="3.4" ry="1.3" fill="#64748B" />
        <path d="M14 19h12M14 25h12" stroke="#CBD5E1" strokeWidth="1.3" strokeDasharray="2 2" />
      </g>
    ),
  },
  'aluminio-film': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="6" y="17" width="28" height="12" rx="2" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.5" />
        <rect x="8" y="12" width="24" height="6" rx="3" fill="#CBD5E1" stroke="#475569" strokeWidth="1.4" />
        <ellipse cx="8" cy="15" rx="2" ry="3" fill="#94A3B8" />
        <path d="M10 23h20" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="3 2" />
      </g>
    ),
  },

  // === QUESOS DIFERENCIADOS ===
  'queso-manchego': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M6 25L22 10l12 7v11L18 32 6 25z" fill="#FEF9C3" stroke="#92400E" strokeWidth="1.4" />
        <path d="M22 10l12 7v11l-4 1.3V18.5L22 10z" fill="#78716C" stroke="#44403C" strokeWidth="1.1" />
        <path d="M6 25l12 7 12-2.7" fill="none" stroke="#D97706" strokeWidth="1.2" />
        <circle cx="15" cy="24" r="1.4" fill="#FDE68A" />
        <circle cx="21" cy="21" r="1.1" fill="#FDE68A" />
        <circle cx="24" cy="26" r="1.5" fill="#FDE68A" />
      </g>
    ),
  },
  'queso-fresco': {
    bg: '#EFF6FF',
    render: () => (
      <g>
        <ellipse cx="20" cy="24" rx="13" ry="7.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.4" />
        <ellipse cx="20" cy="18" rx="13" ry="7.5" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        <path d="M11 16c4 2 14 2 18 0M11 20c4 2 14 2 18 0" stroke="#CBD5E1" strokeWidth="1.1" fill="none" />
        <path d="M20 10.5v15" stroke="#E2E8F0" strokeWidth="1" />
      </g>
    ),
  },
  'queso-mano': {
    bg: '#F8FAFC',
    render: () => (
      <g>
        <ellipse cx="20" cy="26" rx="13" ry="5.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.2" />
        <ellipse cx="20" cy="21" rx="12.5" ry="5.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.3" />
        <ellipse cx="20" cy="16" rx="11.5" ry="5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.3" />
        <path d="M13 16c3-1.5 11-1.5 14 0" stroke="#E2E8F0" strokeWidth="1.2" fill="none" strokeLinecap="round" />
      </g>
    ),
  },
  'queso-mozzarella': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <path d="M7 22h26c0 7-5.5 11-13 11S7 29 7 22z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.4" />
        <ellipse cx="20" cy="20" rx="8.5" ry="7.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.4" />
        <path d="M15.5 17c1.2-2 4-3 6-2.5" stroke="#E2E8F0" strokeWidth="1.5" fill="none" strokeLinecap="round" />
        <path d="M25 13c4-1 6 1.5 5 5-3.5 0-5.5-2-5-5z" fill="#22C55E" stroke="#15803D" strokeWidth="1.1" />
      </g>
    ),
  },
  'queso-parmesano': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M7 27L19 9l14 14-7 7L7 27z" fill="#FDE68A" stroke="#B45309" strokeWidth="1.4" />
        <path d="M19 9l14 14-14 2V9z" fill="#F59E0B" opacity="0.35" />
        <circle cx="15" cy="23" r="1.2" fill="#B45309" opacity="0.45" />
        <circle cx="20" cy="19" r="1.1" fill="#B45309" opacity="0.45" />
        <circle cx="25" cy="25" r="1.2" fill="#B45309" opacity="0.45" />
        <circle cx="10" cy="31" r="1.2" fill="#FCD34D" />
        <circle cx="15" cy="32.5" r="1" fill="#F59E0B" />
      </g>
    ),
  },
  'queso-crema': {
    bg: '#DBEAFE',
    render: () => (
      <g>
        <path d="M9 17h22l-2 13a3 3 0 0 1-3 2.5H14a3 3 0 0 1-3-2.5L9 17z" fill="#2563EB" stroke="#1E40AF" strokeWidth="1.4" />
        <ellipse cx="20" cy="16.5" rx="12.5" ry="4.5" fill="#EFF6FF" stroke="#1E40AF" strokeWidth="1.4" />
        <path d="M13 16c2.5-2 10-2 14 0" fill="none" stroke="#93C5FD" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="13" y="22" width="14" height="5" rx="2" fill="#FFFFFF" opacity="0.9" />
      </g>
    ),
  },
  'queso-rallado': {
    bg: '#FFFBEB',
    render: () => (
      <g>
        <rect x="10" y="7" width="20" height="26" rx="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
        <rect x="10" y="7" width="20" height="5.5" rx="2.5" fill="#2563EB" />
        <path d="M14 19l4 2M21 18l5 2.5M14 24l5-1M22 23l4 3M16 28l6-1.5" stroke="#D97706" strokeWidth="2.1" strokeLinecap="round" />
      </g>
    ),
  },
  'queso-brie': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <ellipse cx="20" cy="24" rx="13" ry="6.8" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.4" />
        <ellipse cx="20" cy="18.5" rx="13" ry="6.8" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.4" />
        <path d="M20 18.5L32.5 21a12 6 0 0 1-8 4.2L20 18.5z" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.1" />
        <path d="M23 23.5c1 2.2 2.4 3.4 3.8 2.2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1" strokeLinecap="round" />
      </g>
    ),
  },

  // === PAPEL, COCINA Y LIMPIEZA ===
  'servilletas': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="8" y="16" width="24" height="15" rx="2.5" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="1.3" />
        <path d="M8 24l12-10 12 10v5a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-5z" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.4" />
        <path d="M20 14L8 24h24L20 14z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
        <path d="M12 27.5h16" stroke="#CBD5E1" strokeWidth="1.1" strokeDasharray="2 2" />
      </g>
    ),
  },
  'papel-horno': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="6" y="17" width="28" height="12" rx="2" fill="#D6B994" stroke="#78350F" strokeWidth="1.4" />
        <rect x="8" y="11" width="24" height="7" rx="3.5" fill="#C49A6C" stroke="#78350F" strokeWidth="1.4" />
        <ellipse cx="8" cy="14.5" rx="2.2" ry="3.5" fill="#92400E" />
        <path d="M10 23h20" stroke="#92400E" strokeWidth="1.1" strokeDasharray="3 2" opacity="0.55" />
      </g>
    ),
  },
  'bolsas-basura': {
    bg: '#E2E8F0',
    render: () => (
      <g>
        <rect x="11" y="11" width="18" height="22" rx="4" fill="#334155" stroke="#0F172A" strokeWidth="1.5" />
        <ellipse cx="20" cy="11.5" rx="9" ry="3.4" fill="#475569" stroke="#0F172A" strokeWidth="1.4" />
        <ellipse cx="20" cy="11.5" rx="3.2" ry="1.3" fill="#0F172A" />
        <rect x="11" y="19" width="18" height="4" fill="#EF4444" />
      </g>
    ),
  },
  'bayeta': {
    bg: '#E0F2FE',
    render: () => (
      <g transform="rotate(-6 20 20)">
        <rect x="7" y="13" width="26" height="17" rx="3.5" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
        <rect x="7" y="13" width="26" height="5.5" rx="2.5" fill="#FACC15" stroke="#A16207" strokeWidth="1.2" />
        <path d="M11 23h18M11 26.5h13" stroke="#E0F2FE" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2.5 2.5" />
      </g>
    ),
  },
  'pastillas-lavavajillas': {
    bg: '#EFF6FF',
    render: () => (
      <g>
        <rect x="7" y="11" width="26" height="18" rx="5" fill="#FFFFFF" stroke="#2563EB" strokeWidth="1.6" />
        <rect x="9.5" y="13.5" width="10" height="13" rx="3" fill="#38BDF8" />
        <rect x="20.5" y="13.5" width="10" height="6" rx="2.5" fill="#2563EB" />
        <circle cx="25.5" cy="23.5" r="3.4" fill="#EF4444" />
      </g>
    ),
  },
  'limpiavidrios': {
    bg: '#E0F2FE',
    render: () => (
      <g>
        <path d="M15 8h10l3 4h-4l-1 4h-6l-1-4h-3l2-4z" fill="#0284C7" stroke="#0369A1" strokeWidth="1.3" />
        <path d="M14 16h12a4 4 0 0 1 4 4v11a3 3 0 0 1-3 3H13a3 3 0 0 1-3-3V20a4 4 0 0 1 4-4z" fill="#38BDF8" stroke="#0284C7" strokeWidth="1.4" />
        <circle cx="20" cy="25" r="4" fill="#E0F2FE" />
        <path d="M29 9l4-1M29.5 11l3.5 1" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    ),
  },
  'jabon-manos': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <path d="M15 9h10M20 9v5" stroke="#047857" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M25 9l3.5 1.5" stroke="#047857" strokeWidth="2" strokeLinecap="round" />
        <rect x="11" y="14" width="18" height="20" rx="6" fill="#6EE7B7" stroke="#059669" strokeWidth="1.5" />
        <rect x="14" y="20" width="12" height="8" rx="3" fill="#FFFFFF" />
        <path d="M20 22c-1.5 1.8-2 2.8-2 3.6a2 2 0 1 0 4 0c0-.8-.5-1.8-2-3.6z" fill="#10B981" />
      </g>
    ),
  },
  'fregasuelos': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <rect x="16" y="5" width="8" height="5" rx="1.8" fill="#15803D" />
        <path d="M11 10h18a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H11a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
        <rect x="24" y="14" width="5" height="9" rx="2.5" fill="#DCFCE7" />
        <circle cx="16.5" cy="23.5" r="4.5" fill="#FFFFFF" />
        <path d="M16.5 20l2.2 4.5h-4.4l2.2-4.5z" fill="#16A34A" />
      </g>
    ),
  },
  'bolsas-zip': {
    bg: '#ECFEFF',
    render: () => (
      <g>
        <rect x="9" y="8" width="22" height="25" rx="3.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.5" />
        <path d="M9 14h22" stroke="#2563EB" strokeWidth="2.6" />
        <path d="M14 21l2.5 2.5L21 19" stroke="#0EA5E9" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 27h12" stroke="#7DD3FC" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'papel-film': {
    bg: '#F0F9FF',
    render: () => (
      <g>
        <rect x="6" y="18" width="28" height="10" rx="2" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.4" />
        <rect x="8" y="12" width="24" height="6.5" rx="3.2" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="1.4" />
        <ellipse cx="8" cy="15.2" rx="2" ry="3.2" fill="#BAE6FD" />
        <path d="M8 18h24" stroke="#F43F5E" strokeWidth="1.4" strokeDasharray="2 1.5" />
      </g>
    ),
  },

  // === LÁCTEOS Y CARNES DIFERENCIADOS ===
  'leche-sin-lactosa': {
    bg: '#F3E8FF',
    render: () => (
      <g>
        <path d="M12 13l8-6 8 6v20a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V13z" fill="#FFFFFF" stroke="#7E22CE" strokeWidth="1.5" />
        <path d="M12 13h16v6H12z" fill="#A855F7" />
        <circle cx="20" cy="25" r="4.5" fill="#F3E8FF" stroke="#7E22CE" strokeWidth="1.2" />
        <path d="M17.5 27.5l5-5" stroke="#7E22CE" strokeWidth="1.4" strokeLinecap="round" />
      </g>
    ),
  },
  'bebida-vegetal': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <path d="M12 13l8-6 8 6v20a2 2 0 0 1-2 2H14a2 2 0 0 1-2-2V13z" fill="#FDE68A" stroke="#92400E" strokeWidth="1.4" />
        <rect x="12" y="19" width="16" height="10" fill="#ECFDF5" />
        <path d="M20 27c0-4 3-6.5 5-6.5-1 3.5-2.5 5.5-5 6.5z" fill="#16A34A" />
        <path d="M20 27c0-4-3-6.5-5-6.5 1 3.5 2.5 5.5 5 6.5z" fill="#22C55E" />
      </g>
    ),
  },
  'kefir': {
    bg: '#ECFDF5',
    render: () => (
      <g>
        <rect x="15.5" y="5" width="9" height="4.5" rx="2" fill="#10B981" />
        <path d="M14 10h12l2 7v14a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3V17l2-7z" fill="#FFFFFF" stroke="#059669" strokeWidth="1.5" />
        <rect x="12" y="19" width="16" height="8" fill="#A7F3D0" />
        <circle cx="17" cy="23" r="1.4" fill="#047857" />
        <circle cx="22.5" cy="22" r="1.1" fill="#047857" />
        <circle cx="20.5" cy="25" r="1.2" fill="#059669" />
      </g>
    ),
  },
  'nata': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <rect x="11" y="11" width="18" height="22" rx="3" fill="#FFF1F2" stroke="#DB2777" strokeWidth="1.5" />
        <rect x="11" y="11" width="18" height="7" rx="2" fill="#F472B6" />
        <path d="M15 26c0-3 2.5-5 5-5s5 2 5 5H15z" fill="#FDE68A" stroke="#DB2777" strokeWidth="1" />
      </g>
    ),
  },
  'jamon-serrano': {
    bg: '#FFE4E6',
    render: () => (
      <g transform="rotate(-10 20 20)">
        <rect x="7" y="12" width="26" height="7.5" rx="3.5" fill="#9F1239" stroke="#881337" strokeWidth="1.3" />
        <rect x="9" y="21" width="24" height="7.5" rx="3.5" fill="#BE123C" stroke="#881337" strokeWidth="1.3" />
        <path d="M11 15.5c5 1 12-1 18 .5M13 24.5c4-1 11 1 16-.5" stroke="#FFF1F2" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.85" />
      </g>
    ),
  },
  'jamon-york': {
    bg: '#FCE7F3',
    render: () => (
      <g>
        <ellipse cx="18" cy="23" rx="10" ry="7.5" fill="#F9A8D4" stroke="#DB2777" strokeWidth="1.3" />
        <ellipse cx="22.5" cy="18.5" rx="10" ry="7.5" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1.3" />
        <circle cx="19" cy="17" r="1.1" fill="#FFFFFF" opacity="0.7" />
        <circle cx="25" cy="20" r="1.2" fill="#FFFFFF" opacity="0.7" />
      </g>
    ),
  },
  'carne-picada': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="6" y="13" width="28" height="17" rx="4" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.4" />
        <path d="M10 18c2-2 18-2 20 0v8c-2 2-18 2-20 0v-8z" fill="#DC2626" />
        <path d="M12 19.5c2 2 1.5 5 4 5s2-4 5-4 2 4 5 4 2-3 2-5" stroke="#FCA5A5" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </g>
    ),
  },

  // === DESPENSA, SALSAS Y FRUTAS DIFERENCIADAS ===
  'salsa-soja': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <rect x="16.5" y="5" width="7" height="5" rx="1.5" fill="#DC2626" />
        <path d="M17 10h6l3 7v13a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3V17l3-7z" fill="#1E1B18" stroke="#0C0A09" strokeWidth="1.4" />
        <rect x="14.5" y="19" width="11" height="8" rx="1.5" fill="#DC2626" />
        <path d="M17 23h6" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'mostaza': {
    bg: '#FEF9C3',
    render: () => (
      <g>
        <path d="M17 6h6l-1 4h-4l-1-4z" fill="#CA8A04" />
        <rect x="12" y="10" width="16" height="23" rx="5" fill="#FACC15" stroke="#A16207" strokeWidth="1.5" />
        <rect x="14" y="18" width="12" height="9" rx="2" fill="#FEF9C3" />
        <path d="M16 22.5h8" stroke="#A16207" strokeWidth="1.6" strokeLinecap="round" />
      </g>
    ),
  },
  'pesto': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <rect x="13" y="8" width="14" height="5" rx="2" fill="#15803D" />
        <rect x="10" y="13" width="20" height="20" rx="5" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
        <ellipse cx="20" cy="23" rx="6" ry="5" fill="#DCFCE7" />
        <path d="M20 26c0-3 2.5-5 4.2-5-.8 3-2 4.5-4.2 5z" fill="#15803D" />
      </g>
    ),
  },
  'mermelada': {
    bg: '#FFE4E6',
    render: () => (
      <g>
        <rect x="12" y="7" width="16" height="6" rx="2" fill="#EF4444" stroke="#991B1B" strokeWidth="1.2" />
        <path d="M14 7v6M18 7v6M22 7v6M26 7v6" stroke="#FFFFFF" strokeWidth="1.2" />
        <rect x="10" y="13" width="20" height="20" rx="5.5" fill="#BE123C" stroke="#881337" strokeWidth="1.4" />
        <ellipse cx="20" cy="23" rx="5.5" ry="4.5" fill="#FFF1F2" />
        <circle cx="20" cy="23" r="2.2" fill="#E11D48" />
      </g>
    ),
  },
  'crema-cacao': {
    bg: '#F5EFE6',
    render: () => (
      <g>
        <rect x="13" y="7" width="14" height="5" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1.3" />
        <path d="M11 12h18l2 5v12a4 4 0 0 1-4 4H13a4 4 0 0 1-4-4V17l2-5z" fill="#5C3A21" stroke="#3B2314" strokeWidth="1.4" />
        <rect x="10" y="19" width="20" height="9" rx="1.5" fill="#FFFFFF" />
        <circle cx="20" cy="23.5" r="2.6" fill="#DC2626" />
      </g>
    ),
  },
  'crema-mani': {
    bg: '#FEF3C7',
    render: () => (
      <g>
        <rect x="13" y="7" width="14" height="5" rx="2" fill="#DC2626" />
        <rect x="10" y="12" width="20" height="21" rx="5" fill="#D97706" stroke="#92400E" strokeWidth="1.4" />
        <rect x="12" y="19" width="16" height="8" rx="2" fill="#FFFBEB" />
        <ellipse cx="18.2" cy="23" rx="2.1" ry="1.8" fill="#B45309" />
        <ellipse cx="21.8" cy="23" rx="2.1" ry="1.8" fill="#B45309" />
      </g>
    ),
  },
  'tomate-frito': {
    bg: '#FEE2E2',
    render: () => (
      <g>
        <rect x="11" y="9" width="18" height="24" rx="3" fill="#DC2626" stroke="#991B1B" strokeWidth="1.4" />
        <circle cx="20" cy="22" r="5.5" fill="#EF4444" stroke="#FEF2F2" strokeWidth="1.2" />
        <path d="M20 16.5c1.5-2 3.5-2 4.5-.8-1.5 1-3 1.2-4.5.8z" fill="#22C55E" />
      </g>
    ),
  },
  'platano-verde': {
    bg: '#ECFCCB',
    render: () => (
      <g transform="rotate(-12 20 20)">
        <path
          d="M12 8c5 3 15 11 16 23 0 2-3 3-4.5 1-1.5-9-9-16-14-20-1.5-1.2-.3-5.2 2.5-4z"
          fill="#65A30D"
          stroke="#3F6212"
          strokeWidth="1.5"
        />
        <path d="M13 11c5 4 10 10 12 18" stroke="#A3E635" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
    ),
  },
  'platano-maduro': {
    bg: '#FEF3C7',
    render: () => (
      <g transform="rotate(-12 20 20)">
        <path
          d="M12 8c5 3 15 11 16 23 0 2-3 3-4.5 1-1.5-9-9-16-14-20-1.5-1.2-.3-5.2 2.5-4z"
          fill="#F59E0B"
          stroke="#92400E"
          strokeWidth="1.5"
        />
        <circle cx="17" cy="14" r="1.2" fill="#451A03" />
        <circle cx="22" cy="20" r="1.4" fill="#451A03" />
        <circle cx="25" cy="26" r="1.1" fill="#451A03" />
      </g>
    ),
  },
  'cilantro': {
    bg: '#DCFCE7',
    render: () => (
      <g>
        <path d="M20 33V17M20 26l-5-7M20 24l5-8" stroke="#15803D" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="14.5" cy="16" r="4.5" fill="#22C55E" stroke="#15803D" strokeWidth="1.2" />
        <circle cx="25.5" cy="14" r="4.5" fill="#16A34A" stroke="#15803D" strokeWidth="1.2" />
        <circle cx="20" cy="12" r="4.8" fill="#4ADE80" stroke="#15803D" strokeWidth="1.2" />
      </g>
    ),
  },
  'pimienta': {
    bg: '#F1F5F9',
    render: () => (
      <g>
        <circle cx="20" cy="10" r="5" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
        <path d="M16 15h8l2 16a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2l2-16z" fill="#475569" stroke="#0F172A" strokeWidth="1.4" />
        <circle cx="19" cy="24" r="1" fill="#CBD5E1" />
        <circle cx="21.5" cy="27" r="1" fill="#CBD5E1" />
      </g>
    ),
  },
};

const SVG_SPECS: Record<string, ProductSvgSpec> = {
  ...BASE_SVG_SPECS,
  ...DAIRY_AND_MEAT_GLYPHS,
  ...PANTRY_AND_PRODUCE_GLYPHS,
  ...HOME_AND_CARE_GLYPHS,
};

interface ProductGlyphProps {
  value: string;
  size?: number;
  className?: string;
}

export function ProductGlyph({ value, size = 34, className = '' }: ProductGlyphProps) {
  if (value.startsWith('svg:')) {
    const id = value.slice(4);
    const spec = SVG_SPECS[id];
    if (spec) {
      return (
        <span
          className={`inline-flex items-center justify-center rounded-2xl shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.06)] ${className}`}
          style={{ width: size, height: size, backgroundColor: spec.bg }}
        >
          <svg
            viewBox="0 0 40 40"
            width={Math.round(size * 0.86)}
            height={Math.round(size * 0.86)}
            aria-hidden="true"
          >
            {spec.render()}
          </svg>
        </span>
      );
    }
  }

  return (
    <span
      className={`inline-flex items-center justify-center leading-none shrink-0 ${className}`}
      style={{ fontSize: Math.round(size * 0.84) }}
    >
      {value || '🛒'}
    </span>
  );
}
