import type { ReactNode } from 'react';

/**
 * Ilustraciones vectoriales estilo Bring! para productos clave de supermercado,
 * despensa venezolana, bebés, mascotas y limpieza que no tienen un emoji fiel.
 * Se guardan como `svg:<id>` en `ShoppingItem.emoji`.
 */
const SVG_SPECS: Record<string, { bg: string; render: () => ReactNode }> = {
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
