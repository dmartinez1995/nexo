import type { ShoppingCategory } from '../types/nexo';

/**
 * Catálogo amplio de emojis para la lista de la compra (incluye productos venezolanos,
 * españoles e internacionales).
 */
export const SHOPPING_EMOJIS: string[] = [
  // Venezolanos y básicos de cocina
  '🫓', '🌽', '🫘', '🍌', '🥑', '🧀', '🥩', '🍗', '🐟', '🦐',
  // Frutas y verduras
  '🍎', '🍐', '🍊', '🍋', '🍉', '🍈', '🍇', '🍓', '🫐', '🍍',
  '🥭', '🍑', '🍒', '🥝', '🍅', '🥒', '🥕', '🥦', '🥬', '🧅',
  '🧄', '🥔', '🍠', '🫑', '🌶️', '🍆', '🍄', '🫛', '🥗', '🥥',
  // Lácteos, panadería y desayuno
  '🥛', '🥚', '🧈', '🥣', '🍞', '🥖', '🥐', '🥯', '🥞', '🧇',
  '🍯', '🥜', '🫙', '🫒', '🧂', '🍝', '🍚', '🍜', '🥫', '🍲',
  // Snacks, dulces y bebidas
  '🍫', '🍪', '🍰', '🧁', '🍦', '🍿', '🥨', '🍩', '☕', '🍵',
  '🧃', '🥤', '💧', '🍺', '🍷', '🍾', '🧋', '🍕', '🌮', '🌭',
  // Limpieza, hogar y cuidado personal
  '🧻', '🧴', '🧼', '🧽', '🧹', '🧺', '🫧', '🗑️', '🪥', '🪒',
  '💊', '🩹', '🌡️', '🕯️', '💐', '🪴', '🔋', '💡', '🐶', '🐱',
];

interface MatchRule {
  keywords: string[];
  emoji: string;
  category: ShoppingCategory;
}

const MATCH_RULES: MatchRule[] = [
  // Productos venezolanos y latinoamericanos
  {
    keywords: ['harina pan', 'harina de maiz', 'arepa', 'arepas', 'cachapa', 'casabe', 'masa'],
    emoji: '🫓',
    category: 'despensa',
  },
  { keywords: ['caraota', 'caraotas', 'frijol', 'frijoles', 'lenteja', 'garbanzo', 'alubia', 'beans'], emoji: '🫘', category: 'despensa' },
  { keywords: ['maiz', 'jojoto', 'mazorca', 'corn'], emoji: '🌽', category: 'fruta_verdura' },
  { keywords: ['platano', 'tajada', 'tajadas', 'cambur', 'banano', 'banana', 'plantain'], emoji: '🍌', category: 'fruta_verdura' },
  { keywords: ['tequeno', 'tequenos', 'queso blanco', 'queso duro', 'queso llanero', 'queso de mano', 'queso telita', 'cheese', 'queso', 'mozzarella', 'parmesano', 'feta', 'gouda'], emoji: '🧀', category: 'lacteos' },
  { keywords: ['papelon', 'panela', 'azucar', 'miel', 'honey', 'sugar', 'mermelada', 'jam'], emoji: '🍯', category: 'despensa' },
  { keywords: ['yuca', 'batata', 'papa', 'papas', 'patata', 'patatas', 'potato', 'name', 'ocumo', 'apion', 'auyama'], emoji: '🥔', category: 'fruta_verdura' },
  { keywords: ['maltin', 'malta', 'refresco', 'frescolita', 'cola', 'soda', 'gaseosa'], emoji: '🥤', category: 'despensa' },
  { keywords: ['patilla', 'sandia', 'watermelon'], emoji: '🍉', category: 'fruta_verdura' },
  { keywords: ['lechosa', 'papaya', 'mango', 'parchita', 'maracuya', 'guayaba'], emoji: '🥭', category: 'fruta_verdura' },
  { keywords: ['pina', 'pineapple'], emoji: '🍍', category: 'fruta_verdura' },
  { keywords: ['melon'], emoji: '🍈', category: 'fruta_verdura' },
  { keywords: ['chicha', 'nata', 'suero', 'leche', 'milk', 'avena'], emoji: '🥛', category: 'lacteos' },

  // Fruta y verdura
  { keywords: ['aguacate', 'avocado', 'palta'], emoji: '🥑', category: 'fruta_verdura' },
  { keywords: ['tomate', 'tomato', 'cherry'], emoji: '🍅', category: 'fruta_verdura' },
  { keywords: ['cebolla', 'cebollin', 'onion', 'puerro', 'ajo porro', 'shallot'], emoji: '🧅', category: 'fruta_verdura' },
  { keywords: ['ajo', 'garlic'], emoji: '🧄', category: 'fruta_verdura' },
  { keywords: ['aji', 'pimenton', 'pimiento', 'morron', 'pepper', 'bell pepper'], emoji: '🫑', category: 'fruta_verdura' },
  { keywords: ['chile', 'picante', 'jalapeno', 'guindilla'], emoji: '🌶️', category: 'fruta_verdura' },
  { keywords: ['limon', 'lima', 'lemon', 'lime'], emoji: '🍋', category: 'fruta_verdura' },
  { keywords: ['naranja', 'mandarina', 'orange', 'tangerine'], emoji: '🍊', category: 'fruta_verdura' },
  { keywords: ['manzana', 'apple'], emoji: '🍎', category: 'fruta_verdura' },
  { keywords: ['pera', 'pear'], emoji: '🍐', category: 'fruta_verdura' },
  { keywords: ['fresa', 'frutilla', 'strawberry'], emoji: '🍓', category: 'fruta_verdura' },
  { keywords: ['arandano', 'blueberry', 'mora', 'frambuesa', 'berry'], emoji: '🫐', category: 'fruta_verdura' },
  { keywords: ['uva', 'uvas', 'grape'], emoji: '🍇', category: 'fruta_verdura' },
  { keywords: ['cereza', 'cherry'], emoji: '🍒', category: 'fruta_verdura' },
  { keywords: ['durazno', 'melocoton', 'peach'], emoji: '🍑', category: 'fruta_verdura' },
  { keywords: ['kiwi'], emoji: '🥝', category: 'fruta_verdura' },
  { keywords: ['coco', 'coconut'], emoji: '🥥', category: 'fruta_verdura' },
  { keywords: ['pepino', 'calabacin', 'cucumber', 'zucchini'], emoji: '🥒', category: 'fruta_verdura' },
  { keywords: ['zanahoria', 'carrot'], emoji: '🥕', category: 'fruta_verdura' },
  { keywords: ['brocoli', 'broccoli', 'coliflor'], emoji: '🥦', category: 'fruta_verdura' },
  { keywords: ['espinaca', 'lechuga', 'cilantro', 'perejil', 'albahaca', 'rucula', 'acelga', 'repollo', 'lettuce', 'spinach'], emoji: '🥬', category: 'fruta_verdura' },
  { keywords: ['ensalada', 'salad'], emoji: '🥗', category: 'fruta_verdura' },
  { keywords: ['berenjena', 'eggplant'], emoji: '🍆', category: 'fruta_verdura' },
  { keywords: ['champinon', 'seta', 'hongo', 'mushroom'], emoji: '🍄', category: 'fruta_verdura' },

  // Lácteos y huevos
  { keywords: ['huevo', 'huevos', 'egg', 'eggs'], emoji: '🥚', category: 'lacteos' },
  { keywords: ['yogur', 'yogurt', 'kefir'], emoji: '🥣', category: 'lacteos' },
  { keywords: ['mantequilla', 'margarina', 'butter'], emoji: '🧈', category: 'lacteos' },

  // Carnicería y pescadería
  { keywords: ['pollo', 'pechuga', 'muslo', 'chicken', 'pavo', 'turkey'], emoji: '🍗', category: 'carniceria' },
  { keywords: ['carne', 'res', 'mechada', 'molida', 'solomo', 'bistec', 'ternera', 'cerdo', 'chuleta', 'beef', 'pork', 'steak', 'jamon', 'tocineta', 'bacon'], emoji: '🥩', category: 'carniceria' },
  { keywords: ['salmon', 'pescado', 'atun', 'merluza', 'pargo', 'dorada', 'fish', 'tuna'], emoji: '🐟', category: 'carniceria' },
  { keywords: ['camaron', 'langostino', 'gamba', 'marisco', 'shrimp', 'prawn'], emoji: '🦐', category: 'carniceria' },
  { keywords: ['salchicha', 'chorizo', 'perro caliente', 'hot dog'], emoji: '🌭', category: 'carniceria' },

  // Despensa y panadería
  { keywords: ['pan', 'hogaza', 'molde', 'canilla', 'bread', 'toast'], emoji: '🍞', category: 'despensa' },
  { keywords: ['baguette', 'frances', 'barra de pan'], emoji: '🥖', category: 'despensa' },
  { keywords: ['croissant', 'cachito', 'bolleria', 'medialuna'], emoji: '🥐', category: 'despensa' },
  { keywords: ['pasta', 'espagueti', 'macarron', 'fideo', 'tagliatelle', 'spaghetti'], emoji: '🍝', category: 'despensa' },
  { keywords: ['arroz', 'rice'], emoji: '🍚', category: 'despensa' },
  { keywords: ['ramen', 'sopa instantanea', 'noodle'], emoji: '🍜', category: 'despensa' },
  { keywords: ['aceite', 'oliva', 'oil', 'olive oil', 'aceituna'], emoji: '🫒', category: 'despensa' },
  { keywords: ['sal', 'pimienta', 'especia', 'oregano', 'comino', 'onoto', 'salt', 'spice'], emoji: '🧂', category: 'despensa' },
  { keywords: ['salsa', 'mayonesa', 'ketchup', 'diablitos', 'enlatado', 'lata', 'conserva', 'sauce', 'tomato sauce'], emoji: '🥫', category: 'despensa' },
  { keywords: ['cafe', 'coffee', 'espresso', 'capuchino'], emoji: '☕', category: 'despensa' },
  { keywords: ['te ', 'tea', 'matcha', 'manzanilla', 'infusion'], emoji: '🍵', category: 'despensa' },
  { keywords: ['chocolate', 'cacao', 'cocoa', 'choco', 'nutella'], emoji: '🍫', category: 'despensa' },
  { keywords: ['galleta', 'cookie', 'oreo', 'maria', 'samba', 'cocotte'], emoji: '🍪', category: 'despensa' },
  { keywords: ['torta', 'pastel', 'cake', 'bizcocho'], emoji: '🍰', category: 'despensa' },
  { keywords: ['helado', 'ice cream'], emoji: '🍦', category: 'despensa' },
  { keywords: ['cotufa', 'palomita', 'popcorn', 'snack'], emoji: '🍿', category: 'despensa' },
  { keywords: ['mani', 'nuez', 'almendra', 'fruto seco', 'peanut', 'nut'], emoji: '🥜', category: 'despensa' },
  { keywords: ['agua', 'water', 'botellon'], emoji: '💧', category: 'despensa' },
  { keywords: ['jugo', 'zumo', 'juice'], emoji: '🧃', category: 'despensa' },
  { keywords: ['cerveza', 'polar', 'beer', 'birra'], emoji: '🍺', category: 'despensa' },
  { keywords: ['vino', 'wine', 'tinto', 'blanco'], emoji: '🍷', category: 'despensa' },
  { keywords: ['pizza'], emoji: '🍕', category: 'despensa' },
  { keywords: ['taco', 'tortilla', 'burrito'], emoji: '🌮', category: 'despensa' },
  { keywords: ['sopa', 'caldo', 'crema', 'soup', 'broth'], emoji: '🍲', category: 'despensa' },

  // Limpieza y hogar
  { keywords: ['papel higienico', 'papel de cocina', 'papel', 'servilleta', 'toilet paper', 'tissue'], emoji: '🧻', category: 'limpieza' },
  { keywords: ['detergente', 'suavizante', 'champu', 'shampoo', 'acondicionador', 'crema', 'gel', 'lotion'], emoji: '🧴', category: 'limpieza' },
  { keywords: ['jabon', 'lavaplatos', 'lavavajillas', 'cloro', 'lejia', 'desinfectante', 'soap', 'dish'], emoji: '🧼', category: 'limpieza' },
  { keywords: ['esponja', 'estropajo', 'sponge'], emoji: '🧽', category: 'limpieza' },
  { keywords: ['escoba', 'coleto', 'mopa', 'fregona', 'trapo', 'mop', 'broom'], emoji: '🧹', category: 'limpieza' },
  { keywords: ['bolsa de basura', 'basura', 'trash'], emoji: '🗑️', category: 'limpieza' },
  { keywords: ['cepillo de dientes', 'pasta dental', 'crema dental', 'dentifrico', 'toothpaste', 'toothbrush'], emoji: '🪥', category: 'limpieza' },
  { keywords: ['cuchilla', 'afeitar', 'razor'], emoji: '🪒', category: 'limpieza' },

  // Otros
  { keywords: ['medicina', 'pastilla', 'ibuprofeno', 'paracetamol', 'vitamina', 'farmacia', 'medicine', 'pill'], emoji: '💊', category: 'otros' },
  { keywords: ['curita', 'tirita', 'venda', 'bandage'], emoji: '🩹', category: 'otros' },
  { keywords: ['vela', 'candle'], emoji: '🕯️', category: 'otros' },
  { keywords: ['flor', 'flores', 'ramo', 'flower', 'flowers'], emoji: '💐', category: 'otros' },
  { keywords: ['planta', 'plant'], emoji: '🪴', category: 'otros' },
  { keywords: ['pila', 'pilas', 'bateria', 'battery'], emoji: '🔋', category: 'otros' },
  { keywords: ['bombillo', 'bombilla', 'foco', 'lightbulb'], emoji: '💡', category: 'otros' },
  { keywords: ['perro', 'dog', 'mascota'], emoji: '🐶', category: 'otros' },
  { keywords: ['gato', 'cat', 'arena de gato'], emoji: '🐱', category: 'otros' },
];

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Sugiere un emoji y categoría según el nombre del producto escrito (VE / ES / EN).
 */
export function suggestProductMeta(
  name: string
): { emoji: string; category: ShoppingCategory; matched: boolean } {
  const clean = normalizeText(name);
  if (!clean) {
    return { emoji: '🛒', category: 'despensa', matched: false };
  }

  for (const rule of MATCH_RULES) {
    for (const kw of rule.keywords) {
      if (clean.includes(kw.trim())) {
        return { emoji: rule.emoji, category: rule.category, matched: true };
      }
    }
  }

  return { emoji: '🛒', category: 'despensa', matched: false };
}
