import type {
  ExpenseCategory,
  ExpenseScope,
  ExpenseSubcategory,
  MerchantRule,
  ReimbursementMode,
} from '../types/nexo';

export type ClassificationSource = 'rule' | 'catalog' | 'heuristic' | 'unknown';

export interface MerchantClassification {
  category: ExpenseCategory;
  subcategory: ExpenseSubcategory;
  scope: ExpenseScope;
  reimbursementMode?: ReimbursementMode;
  isCostco: boolean;
  countsTowardWaterfall?: boolean;
  source: ClassificationSource;
  confidence: 'high' | 'medium' | 'low';
  matchedLabel?: string;
}

export interface CatalogEntry {
  pattern: RegExp;
  label: string;
  category: ExpenseCategory;
  subcategory: ExpenseSubcategory;
  likelyHousehold: boolean;
  isCostco?: boolean;
  countsTowardWaterfall?: boolean;
}

export const SPAIN_MERCHANT_CATALOG: CatalogEntry[] = [
  // Supermercados
  { pattern: /\bcostco\b|\bkirkland\b/, label: 'Costco', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true, isCostco: true },
  { pattern: /\bmercadona\b/, label: 'Mercadona', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\bcarrefour\b/, label: 'Carrefour', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\blidl\b/, label: 'Lidl', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\baldi\b/, label: 'Aldi', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\bdia\b|supermercado\s+dia|market\s+dia/, label: 'Día', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\balcampo\b/, label: 'Alcampo', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\bahorramas\b/, label: 'Ahorramas', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\bsupercor\b|\bhipercor\b/, label: 'Supercor / Hipercor', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /\bbonarea\b|\bcaprabo\b|\beroski\b|\bconsum\b|\bgadis\b|\bmasymas\b|\bbm\s+super/, label: 'Supermercado', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },
  { pattern: /fruteria|carniceria|pescaderia|panaderia|charcuteria|primaprix/, label: 'Alimentación', category: 'supermercado', subcategory: 'supermercado', likelyHousehold: true },

  // Hogar / Bricolaje
  { pattern: /\bikea\b/, label: 'IKEA', category: 'otros', subcategory: 'hogar', likelyHousehold: true },
  { pattern: /leroy\s*merlin|obramat|bauhaus|bricomart|bricodepot|ferreteria|zara\s*home|maisons\s*du\s*monde/, label: 'Hogar / Bricolaje', category: 'otros', subcategory: 'hogar', likelyHousehold: true },
  { pattern: /\balquiler\b|\brenta\b|\bhipoteca\b|comunidad\s+de\s+prop|inmobiliaria/, label: 'Vivienda', category: 'alquiler', subcategory: 'hogar', likelyHousehold: true, countsTowardWaterfall: true },

  // Suministros y telecomunicaciones
  { pattern: /iberdrola|endesa|naturgy|octopus\s+energy|repsol\s+luz|holaluz|totalenergies/, label: 'Luz / Gas', category: 'suministros', subcategory: 'suministros', likelyHousehold: true, countsTowardWaterfall: true },
  { pattern: /canal\s+(?:de\s+)?isabel|aguas\s+de|aqualia|agbar|emasesa|emivasa/, label: 'Agua', category: 'suministros', subcategory: 'suministros', likelyHousehold: true, countsTowardWaterfall: true },
  { pattern: /\bdigi\b|movistar|\bo2\b|vodafone|orange|lowi|pepephone|masmovil|yoigo|jazztel|simyo|finetwork/, label: 'Fibra / Móvil', category: 'suministros', subcategory: 'suministros', likelyHousehold: true, countsTowardWaterfall: true },

  // Salud y Farmacia
  { pattern: /farmacia|parafarmacia|druni|primor|clinica|dentista|optica|fisio|adeslas|sanitas|asisa|dkv|mapfre\s+salud/, label: 'Salud / Farmacia', category: 'otros', subcategory: 'salud', likelyHousehold: true },

  // Transporte y gasolina
  { pattern: /repsol|cepsa|moeve|\bbp\b|galp|shell|petroprix|plenoil|ballenoil|gasolinera/, label: 'Gasolina', category: 'otros', subcategory: 'transporte', likelyHousehold: false },
  { pattern: /renfe|ouigo|iryo|metro\s+madrid|tmb|emt|alsa|blablacar|uber(?!\s*eats)|cabify|bolt|free\s*now|parking|autopista|peaje|aparcamiento|via-t/, label: 'Transporte', category: 'otros', subcategory: 'transporte', likelyHousehold: false },

  // Restaurantes y delivery
  { pattern: /glovo|uber\s*eats|just\s*eat|starbucks|mcdonald|burger\s*king|kfc|vips|goiko|tgb|foster|dominos|telepizza|tagliatella|ginos|cerveceria|restaurante|cafeteria|tapas|brunch|sushi|kebab|pizzeria/, label: 'Restaurantes / Delivery', category: 'ocio', subcategory: 'restaurantes', likelyHousehold: false },

  // Ocio y suscripciones
  { pattern: /netflix|spotify|disney\+?|prime\s+video|amazon\s+prime|hbo|\bmax\b|filmin|dazn|apple\.com\/bill|icloud|google\s*one|youtube\s*premium|chatgpt|openai|claude|playstation|xbox|nintendo|steam|cine|kinepolis|cinesa|yelmo|teatro|ticketmaster|entrad/, label: 'Ocio / Suscripciones', category: 'ocio', subcategory: 'ocio', likelyHousehold: false },

  // Mascotas / Familia
  { pattern: /kiwoko|tiendanimal|veterinar|zooplus|mascota|guarderia|colegio|pediatr/, label: 'Mascotas / Familia', category: 'otros', subcategory: 'familia_mascotas', likelyHousehold: true },

  // Préstamos, créditos y financiación
  { pattern: /prestamo|credito\s+personal|cuota\s+prestamo|amortizacion\s+prestamo|cetelem|cofidis|wizink|carrefour\s*pass|financiera\s+el\s+corte|klarna|sequra|aplazame|\boney\b|santander\s+consumer|bbva\s+consumer|financiacion|\brenting\b|\bleasing\b|intereses?\s+prestamo|cuota\s+financiada/, label: 'Préstamo / Crédito', category: 'otros', subcategory: 'deudas', likelyHousehold: false, countsTowardWaterfall: true },

  // Compras generales
  { pattern: /amazon|zara|pull\s*&\s*bear|bershka|stradivarius|massimo\s*dutti|hm\b|h&m|uniqlo|mango|primark|el\s+corte\s+ingles|decathlon|mediamarkt|pccomponentes|fnac|apple\s+store|sephora|ikea|temu|shein|aliexpress/, label: 'Compras', category: 'otros', subcategory: 'compras', likelyHousehold: false },
];

function normText(raw: string): string {
  return raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

export function cleanMerchantQueryName(raw: string): string {
  return raw
    .replace(/\b(?:pago\s+con\s+tarjeta|compra\s+con\s+tarjeta|bizum|recibo|adeudo|tarjeta|tpv|ref|aut|es|madrid|barcelona|valencia|sevilla|espana)\b/gi, ' ')
    .replace(/[•*xX]+\d+/g, ' ')
    .replace(/\b\d{2,}\b/g, ' ')
    .replace(/[^\p{L}\s&'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 48);
}

/**
 * Clasifica un gasto/movimiento 100% en local usando:
 * 1) Reglas aprendidas del usuario (`merchantRules`)
 * 2) Catálogo amplio de comercios en España
 * 3) Heurística por palabras clave
 */
export function classifyMerchantLocal(
  text: string,
  rules: MerchantRule[] = []
): MerchantClassification {
  const n = normText(text);

  // 1. Reglas aprendidas ("Recordar siempre")
  for (const rule of rules) {
    const pat = normText(rule.pattern);
    if (!pat) continue;
    if (n.includes(pat)) {
      return {
        category: rule.category,
        subcategory: rule.subcategory ?? mapCategoryToSubcategory(rule.category),
        scope: rule.scope,
        reimbursementMode: rule.reimbursementMode,
        isCostco: Boolean(rule.isCostco),
        countsTowardWaterfall: rule.countsTowardWaterfall,
        source: 'rule',
        confidence: 'high',
        matchedLabel: rule.label || rule.pattern,
      };
    }
  }

  // 2. Catálogo de España
  for (const entry of SPAIN_MERCHANT_CATALOG) {
    if (entry.pattern.test(n)) {
      return {
        category: entry.category,
        subcategory: entry.subcategory,
        scope: entry.likelyHousehold ? 'household' : 'personal',
        isCostco: Boolean(entry.isCostco),
        countsTowardWaterfall: entry.countsTowardWaterfall,
        source: 'catalog',
        confidence: 'high',
        matchedLabel: entry.label,
      };
    }
  }

  // 3. Heurística básica por palabras clave
  if (/(prestamo|credito|cuota\s+financi|amortizacion|cetelem|cofidis|wizink|klarna|sequra|aplazame)/.test(n)) {
    return {
      category: 'otros',
      subcategory: 'deudas',
      scope: 'personal',
      isCostco: false,
      countsTowardWaterfall: true,
      source: 'heuristic',
      confidence: 'medium',
    };
  }
  if (/(mercado|super|compra|pan|fruta|carne|comida\s+casa)/.test(n)) {
    return {
      category: 'supermercado',
      subcategory: 'supermercado',
      scope: 'household',
      isCostco: false,
      source: 'heuristic',
      confidence: 'medium',
    };
  }
  if (/(alquiler|renta|hipoteca|comunidad|piso)/.test(n)) {
    return {
      category: 'alquiler',
      subcategory: 'hogar',
      scope: 'household',
      isCostco: false,
      countsTowardWaterfall: true,
      source: 'heuristic',
      confidence: 'medium',
    };
  }
  if (/(luz|gas|agua|internet|fibra|electric|telefono|movil)/.test(n)) {
    return {
      category: 'suministros',
      subcategory: 'suministros',
      scope: 'household',
      isCostco: false,
      countsTowardWaterfall: true,
      source: 'heuristic',
      confidence: 'medium',
    };
  }
  if (/(cine|bar|cafe|cena|hotel|viaje|vuelo|ocio|copas)/.test(n)) {
    return {
      category: 'ocio',
      subcategory: 'ocio',
      scope: 'personal',
      isCostco: false,
      source: 'heuristic',
      confidence: 'medium',
    };
  }

  return {
    category: 'otros',
    subcategory: 'otros',
    scope: 'personal',
    isCostco: false,
    source: 'unknown',
    confidence: 'low',
  };
}

export function mapCategoryToSubcategory(cat: ExpenseCategory): ExpenseSubcategory {
  switch (cat) {
    case 'supermercado':
      return 'supermercado';
    case 'alquiler':
      return 'hogar';
    case 'suministros':
      return 'suministros';
    case 'ocio':
      return 'ocio';
    default:
      return 'otros';
  }
}

export function suggestLikelyHousehold(
  text: string,
  category: ExpenseCategory,
  subcategory?: ExpenseSubcategory
): boolean {
  if (category === 'supermercado' || category === 'alquiler' || category === 'suministros') return true;
  if (subcategory === 'hogar' || subcategory === 'salud' || subcategory === 'familia_mascotas') return true;
  const n = normText(text);
  for (const entry of SPAIN_MERCHANT_CATALOG) {
    if (entry.pattern.test(n) && entry.likelyHousehold) return true;
  }
  return false;
}

export interface MerchantLookupResult {
  found: boolean;
  query: string;
  title?: string;
  description?: string;
  suggestedCategory: ExpenseCategory;
  suggestedSubcategory: ExpenseSubcategory;
  suggestedScope: ExpenseScope;
  googleFallbackUrl: string;
}

/**
 * Consulta ligera de apoyo (solo se ejecuta tras consentimiento explícito del usuario
 * y clic manual en "Identificar"). Envía ÚNICAMENTE el nombre limpio del comercio,
 * nunca importes, fechas, IBAN ni nombres de personas.
 */
export async function lookupUnknownMerchantOnline(
  rawConcept: string
): Promise<MerchantLookupResult> {
  const query = cleanMerchantQueryName(rawConcept) || rawConcept.trim().slice(0, 36);
  const googleFallbackUrl = `https://www.google.com/search?q=${encodeURIComponent(
    `${query} España empresa`
  )}`;

  if (!query || query.length < 3) {
    return {
      found: false,
      query,
      suggestedCategory: 'otros',
      suggestedSubcategory: 'otros',
      suggestedScope: 'personal',
      googleFallbackUrl,
    };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);

  try {
    const url = `https://es.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(
      query
    )}&limit=2&namespace=0&format=json&origin=*`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error('HTTP error');
    const data = (await res.json()) as [string, string[], string[], string[]];
    const titles = Array.isArray(data?.[1]) ? data[1] : [];
    const descs = Array.isArray(data?.[2]) ? data[2] : [];

    if (titles.length === 0) {
      return {
        found: false,
        query,
        suggestedCategory: 'otros',
        suggestedSubcategory: 'otros',
        suggestedScope: 'personal',
        googleFallbackUrl,
      };
    }

    const title = titles[0];
    const description = descs[0] || '';
    const combined = `${title} ${description}`;
    const n = normText(combined);

    let suggestedCategory: ExpenseCategory = 'otros';
    let suggestedSubcategory: ExpenseSubcategory = 'compras';
    let suggestedScope: ExpenseScope = 'personal';

    if (/(supermercado|hipermercado|alimentacion|cadena de tiendas de comida)/.test(n)) {
      suggestedCategory = 'supermercado';
      suggestedSubcategory = 'supermercado';
      suggestedScope = 'household';
    } else if (/(electricidad|energia|gas natural|telecomunicacion|telefonia|operador)/.test(n)) {
      suggestedCategory = 'suministros';
      suggestedSubcategory = 'suministros';
      suggestedScope = 'household';
    } else if (/(farmacia|salud|hospital|clinica|medicament|seguro medico)/.test(n)) {
      suggestedCategory = 'otros';
      suggestedSubcategory = 'salud';
      suggestedScope = 'household';
    } else if (/(restaurante|comida rapida|cafeteria|cervec|reparto a domicilio)/.test(n)) {
      suggestedCategory = 'ocio';
      suggestedSubcategory = 'restaurantes';
      suggestedScope = 'personal';
    } else if (/(streaming|musica|pelicula|cine|videojuego|suscripcion|plataforma)/.test(n)) {
      suggestedCategory = 'ocio';
      suggestedSubcategory = 'ocio';
      suggestedScope = 'personal';
    } else if (/(petrolera|combustible|gasolinera|ferrocarril|aerolinea|transporte|movilidad)/.test(n)) {
      suggestedCategory = 'otros';
      suggestedSubcategory = 'transporte';
      suggestedScope = 'personal';
    } else if (/(mueble|bricolaje|decoracion|hogar|ferreteria)/.test(n)) {
      suggestedCategory = 'otros';
      suggestedSubcategory = 'hogar';
      suggestedScope = 'household';
    } else if (/(mascota|veterinar|animales)/.test(n)) {
      suggestedCategory = 'otros';
      suggestedSubcategory = 'familia_mascotas';
      suggestedScope = 'household';
    }

    return {
      found: true,
      query,
      title,
      description: description || undefined,
      suggestedCategory,
      suggestedSubcategory,
      suggestedScope,
      googleFallbackUrl,
    };
  } catch {
    return {
      found: false,
      query,
      suggestedCategory: 'otros',
      suggestedSubcategory: 'otros',
      suggestedScope: 'personal',
      googleFallbackUrl,
    };
  } finally {
    clearTimeout(timeout);
  }
}
