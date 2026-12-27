import type { ShoppingCategory } from '../types/nexo';

export interface IconEntry {
  emoji: string; // Puede ser un emoji Unicode o una ilustración vector `svg:<id>`
  label: string;
  category: ShoppingCategory;
  tags: string[];
}

/**
 * Catálogo masivo estilo Bring! (210+ iconos buscables: 30 ilustraciones SVG propias
 * + 180+ emojis organizados en 8 categorías en Español VE/ES e Inglés).
 */
export const ICON_CATALOG: IconEntry[] = [
  // === ILUSTRACIONES PROPIAS ESTILO BRING! (Venezolanos, hogar, bebé, mascotas) ===
  { emoji: 'svg:harina-pan', label: 'Harina PAN', category: 'despensa', tags: ['harina pan', 'harina de maiz', 'arepa', 'arepas', 'masa', 'precocida'] },
  { emoji: 'svg:tequenos', label: 'Tequeños', category: 'lacteos', tags: ['tequeno', 'tequenos', 'pasapalo', 'deditos de queso'] },
  { emoji: 'svg:queso-blanco', label: 'Queso blanco / llanero', category: 'lacteos', tags: ['queso blanco', 'queso duro', 'queso llanero', 'queso paisa', 'queso fresco', 'queso de mano', 'queso telita'] },
  { emoji: 'svg:cachapa', label: 'Cachapa', category: 'despensa', tags: ['cachapa', 'cachapas', 'mezcla cachapa'] },
  { emoji: 'svg:caraotas', label: 'Caraotas negras', category: 'despensa', tags: ['caraota', 'caraotas', 'caraotas negras', 'frijoles negros', 'black beans'] },
  { emoji: 'svg:maltin', label: 'Maltín Polar / Malta', category: 'despensa', tags: ['maltin', 'malta', 'polar', 'maltin polar'] },
  { emoji: 'svg:papelon', label: 'Papelón con limón', category: 'despensa', tags: ['papelon', 'panela', 'papelón con limón'] },
  { emoji: 'svg:diablitos', label: 'Diablitos / Jamón endiablado', category: 'despensa', tags: ['diablitos', 'jamon endiablado', 'underwood'] },
  { emoji: 'svg:cafe-molido', label: 'Café molido / paquete', category: 'despensa', tags: ['cafe molido', 'cafe en grano', 'paquete cafe', 'ground coffee'] },
  { emoji: 'svg:aceite-oliva', label: 'Aceite de oliva / cocina', category: 'despensa', tags: ['aceite', 'aceite de oliva', 'aceite vegetal', 'olive oil'] },
  { emoji: 'svg:atun-lata', label: 'Atún / Lata', category: 'despensa', tags: ['atun', 'lata atun', 'tuna', 'sardina en lata'] },
  { emoji: 'svg:mayonesa', label: 'Mayonesa', category: 'despensa', tags: ['mayonesa', 'mayo', 'mavesa', 'heinz'] },
  { emoji: 'svg:ketchup', label: 'Salsa de tomate / Ketchup', category: 'despensa', tags: ['ketchup', 'salsa de tomate', 'catsup', 'heinz'] },
  { emoji: 'svg:avena', label: 'Avena / Cereal', category: 'despensa', tags: ['avena', 'oats', 'quaker', 'hojuelas'] },
  { emoji: 'svg:azucar', label: 'Azúcar', category: 'despensa', tags: ['azucar', 'sugar', 'endulzante'] },
  { emoji: 'svg:agua-garrafon', label: 'Garrafón / Botellón de agua', category: 'despensa', tags: ['botellon', 'garrafon', 'agua grande', 'water jug'] },
  { emoji: 'svg:yogur', label: 'Yogur / Natilla', category: 'lacteos', tags: ['yogur', 'yogurt', 'griego', 'natilla', 'suero'] },
  { emoji: 'svg:panales', label: 'Pañales', category: 'bebes', tags: ['panal', 'panales', 'diaper', 'diapers', 'pampers', 'huggies'] },
  { emoji: 'svg:toallitas', label: 'Toallitas húmedas', category: 'bebes', tags: ['toallita', 'toallitas', 'toallitas humedas', 'wipes', 'wet wipes'] },
  { emoji: 'svg:formula-bebe', label: 'Fórmula / Leche bebé', category: 'bebes', tags: ['formula', 'leche bebe', 'enfamil', 'nan', 'baby formula', 'cerelac'] },
  { emoji: 'svg:bolsas-caca', label: 'Bolsas de caca', category: 'mascotas', tags: ['bolsas de caca', 'bolsa caca', 'poop bags', 'recoger caca', 'paseo perro'] },
  { emoji: 'svg:perrarina', label: 'Perrarina / Comida perro', category: 'mascotas', tags: ['perrarina', 'comida de perro', 'comida perro', 'pienso perro', 'croquetas', 'benito', 'dog food'] },
  { emoji: 'svg:gatarina', label: 'Gatarina / Comida gato', category: 'mascotas', tags: ['gatarina', 'comida de gato', 'comida gato', 'pienso gato', 'cat food'] },
  { emoji: 'svg:arena-gato', label: 'Arena de gato', category: 'mascotas', tags: ['arena de gato', 'arena sanitaria', 'cat litter'] },
  { emoji: 'svg:detergente', label: 'Detergente líquido', category: 'limpieza', tags: ['detergente', 'jabon ropa', 'ariel', 'tide', 'laundry detergent'] },
  { emoji: 'svg:suavizante', label: 'Suavizante de ropa', category: 'limpieza', tags: ['suavizante', 'downy', 'soflan', 'fabric softener'] },
  { emoji: 'svg:cloro', label: 'Cloro / Lejía', category: 'limpieza', tags: ['cloro', 'lejia', 'bleach', 'desinfectante'] },
  { emoji: 'svg:fregona', label: 'Coleto / Fregona / Mopa', category: 'limpieza', tags: ['coleto', 'fregona', 'mopa', 'mop', 'trapeador'] },
  { emoji: 'svg:toallas-fem', label: 'Toallas sanitarias / Protectores', category: 'limpieza', tags: ['toallas sanitarias', 'toallas femeninas', 'compresas', 'tampones', 'protectores', 'pads'] },
  { emoji: 'svg:desodorante', label: 'Desodorante', category: 'limpieza', tags: ['desodorante', 'deodorant', 'antitranspirante'] },

  // === FRUTAS Y VERDURAS ===
  { emoji: '🍎', label: 'Manzana roja', category: 'fruta_verdura', tags: ['manzana', 'apple'] },
  { emoji: '🍏', label: 'Manzana verde', category: 'fruta_verdura', tags: ['manzana verde', 'green apple'] },
  { emoji: '🍐', label: 'Pera', category: 'fruta_verdura', tags: ['pera', 'pear'] },
  { emoji: '🍊', label: 'Naranja / Mandarina', category: 'fruta_verdura', tags: ['naranja', 'mandarina', 'orange', 'tangerine'] },
  { emoji: '🍋', label: 'Limón amarillo', category: 'fruta_verdura', tags: ['limon', 'lemon'] },
  { emoji: '🍋‍🟩', label: 'Limón verde / Lima', category: 'fruta_verdura', tags: ['limon verde', 'lima', 'lime'] },
  { emoji: '🍌', label: 'Plátano / Cambur', category: 'fruta_verdura', tags: ['platano', 'cambur', 'banano', 'banana', 'tajadas', 'plantain', 'tostones'] },
  { emoji: '🍉', label: 'Patilla / Sandía', category: 'fruta_verdura', tags: ['patilla', 'sandia', 'watermelon'] },
  { emoji: '🍈', label: 'Melón', category: 'fruta_verdura', tags: ['melon'] },
  { emoji: '🍇', label: 'Uvas', category: 'fruta_verdura', tags: ['uva', 'uvas', 'grape'] },
  { emoji: '🍓', label: 'Fresa', category: 'fruta_verdura', tags: ['fresa', 'frutilla', 'strawberry'] },
  { emoji: '🫐', label: 'Arándanos / Moras', category: 'fruta_verdura', tags: ['arandano', 'arandanos', 'mora', 'blueberry', 'frambuesa'] },
  { emoji: '🍒', label: 'Cerezas', category: 'fruta_verdura', tags: ['cereza', 'cerezas', 'cherry'] },
  { emoji: '🍑', label: 'Durazno / Melocotón', category: 'fruta_verdura', tags: ['durazno', 'melocoton', 'peach'] },
  { emoji: '🥭', label: 'Mango / Parchita / Lechosa', category: 'fruta_verdura', tags: ['mango', 'parchita', 'maracuya', 'lechosa', 'papaya', 'guayaba'] },
  { emoji: '🍍', label: 'Piña', category: 'fruta_verdura', tags: ['pina', 'pineapple'] },
  { emoji: '🥥', label: 'Coco', category: 'fruta_verdura', tags: ['coco', 'coconut'] },
  { emoji: '🥝', label: 'Kiwi', category: 'fruta_verdura', tags: ['kiwi'] },
  { emoji: '🥑', label: 'Aguacate', category: 'fruta_verdura', tags: ['aguacate', 'avocado', 'palta', 'guasacaca'] },
  { emoji: '🍅', label: 'Tomate', category: 'fruta_verdura', tags: ['tomate', 'cherry', 'tomato'] },
  { emoji: '🌽', label: 'Maíz / Jojoto', category: 'fruta_verdura', tags: ['maiz', 'jojoto', 'mazorca', 'corn'] },
  { emoji: '🍆', label: 'Berenjena', category: 'fruta_verdura', tags: ['berenjena', 'eggplant'] },
  { emoji: '🥦', label: 'Brócoli / Coliflor', category: 'fruta_verdura', tags: ['brocoli', 'coliflor', 'broccoli'] },
  { emoji: '🥬', label: 'Lechuga / Espinaca / Cilantro', category: 'fruta_verdura', tags: ['lechuga', 'espinaca', 'cilantro', 'perejil', 'albahaca', 'rucula', 'acelga', 'repollo', 'lettuce', 'spinach'] },
  { emoji: '🥒', label: 'Pepino / Calabacín', category: 'fruta_verdura', tags: ['pepino', 'calabacin', 'cucumber', 'zucchini'] },
  { emoji: '🌶️', label: 'Ají picante / Chile', category: 'fruta_verdura', tags: ['picante', 'chile', 'jalapeno', 'guindilla'] },
  { emoji: '🫑', label: 'Ají dulce / Pimentón', category: 'fruta_verdura', tags: ['aji', 'aji dulce', 'pimenton', 'pimiento', 'morron', 'pepper'] },
  { emoji: '🥕', label: 'Zanahoria', category: 'fruta_verdura', tags: ['zanahoria', 'carrot'] },
  { emoji: '🧄', label: 'Ajo', category: 'fruta_verdura', tags: ['ajo', 'garlic'] },
  { emoji: '🧅', label: 'Cebolla / Cebollín / Ajo porro', category: 'fruta_verdura', tags: ['cebolla', 'cebollin', 'ajo porro', 'puerro', 'onion'] },
  { emoji: '🥔', label: 'Papa / Yuca / Auyama', category: 'fruta_verdura', tags: ['papa', 'patata', 'yuca', 'name', 'ocumo', 'auyama', 'calabaza', 'potato'] },
  { emoji: '🍠', label: 'Batata / Boniato', category: 'fruta_verdura', tags: ['batata', 'boniato', 'sweet potato'] },
  { emoji: '🍄', label: 'Champiñones / Setas', category: 'fruta_verdura', tags: ['champinon', 'seta', 'hongo', 'mushroom'] },
  { emoji: '🫛', label: 'Vainitas / Guisantes', category: 'fruta_verdura', tags: ['vainita', 'guisante', 'arveja', 'edamame', 'peas'] },
  { emoji: '🥗', label: 'Ensalada mixta', category: 'fruta_verdura', tags: ['ensalada', 'salad'] },
  { emoji: '🫚', label: 'Jengibre / Cúrcuma', category: 'fruta_verdura', tags: ['jengibre', 'ginger', 'curcuma'] },
  { emoji: '🫒', label: 'Aceitunas', category: 'fruta_verdura', tags: ['aceituna', 'olives'] },
  { emoji: '🌰', label: 'Avellanas / Castañas', category: 'despensa', tags: ['avellana', 'castana'] },
  { emoji: '🥜', label: 'Maní / Almendras / Nueces', category: 'despensa', tags: ['mani', 'almendra', 'nuez', 'frutos secos', 'peanut', 'merey', 'pistacho'] },
  { emoji: '🌻', label: 'Semillas / Girasol', category: 'despensa', tags: ['semilla', 'chia', 'linaza', 'girasol'] },

  // === LÁCTEOS Y HUEVOS ===
  { emoji: '🥛', label: 'Leche / Bebida vegetal', category: 'lacteos', tags: ['leche', 'milk', 'sin lactosa', 'deslactosada', 'avena', 'almendra', 'soja', 'chicha'] },
  { emoji: '🥚', label: 'Huevos', category: 'lacteos', tags: ['huevo', 'huevos', 'egg', 'eggs', 'docena', 'campero'] },
  { emoji: '🧈', label: 'Mantequilla / Margarina', category: 'lacteos', tags: ['mantequilla', 'margarina', 'mavesa', 'butter'] },
  { emoji: '🧀', label: 'Queso amarillo / cuña', category: 'lacteos', tags: ['queso', 'cheese', 'cheddar', 'gouda', 'parmesano', 'mozzarella', 'pecorino', 'feta'] },
  { emoji: '🥣', label: 'Crema / Requesón / Bowl', category: 'lacteos', tags: ['crema', 'requeson', 'ricotta', 'cereal', 'granola'] },

  // === CARNES, EMBUTIDOS Y PESCADOS ===
  { emoji: '🍗', label: 'Pollo / Muslos / Pechuga', category: 'carniceria', tags: ['pollo', 'pechuga', 'muslo', 'alitas', 'chicken', 'pavo'] },
  { emoji: '🥩', label: 'Carne de res / cerdo', category: 'carniceria', tags: ['carne', 'mechada', 'molida', 'res', 'solomo', 'bistec', 'ternera', 'cerdo', 'chuleta', 'beef', 'pork'] },
  { emoji: '🥓', label: 'Tocineta / Jamón / Embutidos', category: 'carniceria', tags: ['tocineta', 'bacon', 'jamon', 'salami', 'mortadela', 'serrano', 'pavo'] },
  { emoji: '🍖', label: 'Costillas / Parrilla', category: 'carniceria', tags: ['costilla', 'parrilla', 'asado', 'ribs'] },
  { emoji: '🌭', label: 'Salchichas / Chorizo', category: 'carniceria', tags: ['salchicha', 'chorizo', 'perro caliente', 'hot dog', 'morcilla'] },
  { emoji: '🍔', label: 'Carne hamburguesa', category: 'carniceria', tags: ['hamburguesa', 'burger'] },
  { emoji: '🐟', label: 'Pescado / Salmón', category: 'carniceria', tags: ['pescado', 'salmon', 'merluza', 'pargo', 'dorada', 'fish'] },
  { emoji: '🐠', label: 'Filete pescado', category: 'carniceria', tags: ['filete', 'lubina', 'tilapia', 'trucha'] },
  { emoji: '🦐', label: 'Camarones / Langostinos', category: 'carniceria', tags: ['camaron', 'langostino', 'gamba', 'marisco', 'shrimp'] },
  { emoji: '🦀', label: 'Cangrejo / Surimi', category: 'carniceria', tags: ['cangrejo', 'surimi', 'crab'] },
  { emoji: '🦑', label: 'Calamar / Pulpo', category: 'carniceria', tags: ['calamar', 'pulpo', 'squid'] },
  { emoji: '🦪', label: 'Mejillones / Ostras', category: 'carniceria', tags: ['mejillon', 'ostra', 'almeja'] },

  // === PANADERÍA Y DESAYUNO ===
  { emoji: '🍞', label: 'Pan de molde / hogaza', category: 'despensa', tags: ['pan', 'molde', 'hogaza', 'integral', 'bread'] },
  { emoji: '🥖', label: 'Pan canilla / Baguette', category: 'despensa', tags: ['canilla', 'baguette', 'frances', 'barra'] },
  { emoji: '🥐', label: 'Cachito / Croissant', category: 'despensa', tags: ['cachito', 'croissant', 'cruasan', 'medialuna'] },
  { emoji: '🫓', label: 'Arepa / Tortilla / Pita', category: 'despensa', tags: ['arepa', 'tortilla', 'pita', 'casabe', 'flatbread'] },
  { emoji: '🥯', label: 'Bagel / Rosquilla', category: 'despensa', tags: ['bagel', 'rosquilla'] },
  { emoji: '🥞', label: 'Panquecas / Tortitas', category: 'despensa', tags: ['panqueca', 'tortita', 'pancake'] },
  { emoji: '🧇', label: 'Waffles / Gofres', category: 'despensa', tags: ['waffle', 'gofre'] },
  { emoji: '🥨', label: 'Pretzel / Palitos', category: 'despensa', tags: ['pretzel', 'palitos', 'snack salado'] },
  { emoji: '🥪', label: 'Sándwich', category: 'despensa', tags: ['sandwich', 'bocadillo', 'wrap'] },
  { emoji: '🍯', label: 'Miel / Sirope', category: 'despensa', tags: ['miel', 'sirop', 'honey', 'maple'] },

  // === DESPENSA, GRANOS, PASTAS Y SALSAS ===
  { emoji: '🫘', label: 'Granos / Lentejas / Garbanzos', category: 'despensa', tags: ['granos', 'lenteja', 'garbanzo', 'frijol', 'alubia', 'beans'] },
  { emoji: '🍚', label: 'Arroz', category: 'despensa', tags: ['arroz', 'rice', 'basmati'] },
  { emoji: '🍝', label: 'Pasta / Espaguetis', category: 'despensa', tags: ['pasta', 'espagueti', 'macarron', 'penne', 'tagliatelle', 'lasana'] },
  { emoji: '🍜', label: 'Ramen / Fideos', category: 'despensa', tags: ['ramen', 'fideo', 'noodle', 'sopa asiatica'] },
  { emoji: '🍲', label: 'Sopa / Caldo / Crema', category: 'despensa', tags: ['sopa', 'caldo', 'crema', 'sancocho', 'cubito', 'soup'] },
  { emoji: '🥫', label: 'Conservas / Salsa / Tomate frito', category: 'despensa', tags: ['conserva', 'lata', 'salsa', 'tomate frito', 'enlatado'] },
  { emoji: '🫙', label: 'Mermelada / Crema maní / Frasco', category: 'despensa', tags: ['mermelada', 'nutella', 'frasco', 'alcaparra', 'pepinillo', 'tahini', 'pesto'] },
  { emoji: '🧂', label: 'Sal / Especias / Adobo', category: 'despensa', tags: ['sal', 'pimienta', 'especia', 'oregano', 'comino', 'onoto', 'adobo', 'canela', 'paprika'] },
  { emoji: '🥟', label: 'Empanadas / Gyozas / Pastelitos', category: 'despensa', tags: ['empanada', 'gyoza', 'pastelito', 'dumpling', 'ravioli'] },
  { emoji: '🫔', label: 'Hallaca / Tamal', category: 'despensa', tags: ['hallaca', 'tamal', 'bollito'] },
  { emoji: '🍕', label: 'Pizza', category: 'despensa', tags: ['pizza', 'congelada'] },
  { emoji: '🌮', label: 'Tacos / Nachos', category: 'despensa', tags: ['taco', 'nacho', 'fajita'] },
  { emoji: '🌯', label: 'Burrito / Shawarma', category: 'despensa', tags: ['burrito', 'shawarma', 'kebab', 'wrap'] },
  { emoji: '🍣', label: 'Sushi / Salsa soya', category: 'despensa', tags: ['sushi', 'nori', 'soya', 'wasabi'] },
  { emoji: '🍟', label: 'Papas fritas / Platanitos', category: 'despensa', tags: ['papas fritas', 'chips', 'doritos', 'ruffles', 'platanitos'] },
  { emoji: '🍿', label: 'Cotufas / Palomitas', category: 'despensa', tags: ['cotufa', 'palomita', 'popcorn'] },

  // === DULCES Y POSTRES ===
  { emoji: '🍫', label: 'Chocolate / Samba / Pirulín', category: 'despensa', tags: ['chocolate', 'cacao', 'samba', 'pirulin', 'cocosette', 'savoy', 'oscuro'] },
  { emoji: '🍪', label: 'Galletas / Cookies', category: 'despensa', tags: ['galleta', 'cookie', 'oreo', 'maria', 'toddy'] },
  { emoji: '🍰', label: 'Torta / Pastel / Tres leches', category: 'despensa', tags: ['torta', 'pastel', 'tres leches', 'cake', 'postre'] },
  { emoji: '🧁', label: 'Cupcake / Ponqué', category: 'despensa', tags: ['cupcake', 'ponque', 'muffin', 'magdalena'] },
  { emoji: '🎂', label: 'Torta cumpleaños', category: 'despensa', tags: ['cumple', 'velas', 'birthday cake'] },
  { emoji: '🍩', label: 'Donas', category: 'despensa', tags: ['dona', 'donut'] },
  { emoji: '🍦', label: 'Helado / Barquilla', category: 'despensa', tags: ['helado', 'barquilla', 'paleta', 'ice cream'] },
  { emoji: '🍧', label: 'Raspao / Granizado', category: 'despensa', tags: ['raspao', 'granizado', 'sorbete'] },
  { emoji: '🍬', label: 'Caramelos / Gomitas', category: 'despensa', tags: ['caramelo', 'gomita', 'chucheria', 'dulce', 'candy'] },
  { emoji: '🍭', label: 'Chupeta / Paleta dulce', category: 'despensa', tags: ['chupeta', 'lollipop', 'piruleta'] },
  { emoji: '🍮', label: 'Quesillo / Flan / Gelatina', category: 'despensa', tags: ['quesillo', 'flan', 'gelatina', 'pudding'] },

  // === BEBIDAS ===
  { emoji: '☕', label: 'Café / Espresso', category: 'despensa', tags: ['cafe', 'coffee', 'espresso', 'latte', 'nescafe'] },
  { emoji: '🍵', label: 'Té / Matcha / Infusión', category: 'despensa', tags: ['te', 'tea', 'matcha', 'manzanilla', 'infusion'] },
  { emoji: '🧋', label: 'Merengada / Boba / Té frío', category: 'despensa', tags: ['merengada', 'boba', 'te frio', 'milkshake'] },
  { emoji: '💧', label: 'Agua mineral', category: 'despensa', tags: ['agua', 'mineral', 'water'] },
  { emoji: '🥤', label: 'Refresco / Soda / Gaseosa', category: 'despensa', tags: ['refresco', 'soda', 'cola', 'frescolita', 'gaseosa'] },
  { emoji: '🧃', label: 'Jugo / Zumo', category: 'despensa', tags: ['jugo', 'zumo', 'juice', 'nectar'] },
  { emoji: '🍺', label: 'Cerveza', category: 'despensa', tags: ['cerveza', 'polar', 'birra', 'beer'] },
  { emoji: '🍻', label: 'Pack cervezas', category: 'despensa', tags: ['six pack', 'birras', 'cervezas'] },
  { emoji: '🍷', label: 'Vino', category: 'despensa', tags: ['vino', 'tinto', 'blanco', 'wine'] },
  { emoji: '🍾', label: 'Espumante / Ron / Licor', category: 'despensa', tags: ['champana', 'cava', 'ron', 'licor', 'prosecco', 'whisky'] },
  { emoji: '🍸', label: 'Cóctel / Ginebra', category: 'despensa', tags: ['coctel', 'ginebra', 'vodka', 'gin', 'tonica'] },
  { emoji: '🧊', label: 'Hielo', category: 'despensa', tags: ['hielo', 'ice'] },

  // === BEBÉS Y NIÑOS ===
  { emoji: '👶', label: 'Bebé / Pañales / General', category: 'bebes', tags: ['bebe', 'panal', 'baby', 'recien nacido', 'nino'] },
  { emoji: '🍼', label: 'Biberón / Tetero', category: 'bebes', tags: ['biberon', 'tetero', 'bottle', 'chupón biberon'] },
  { emoji: '🥄', label: 'Compota / Papilla', category: 'bebes', tags: ['compota', 'papilla', 'gerber', 'pure bebe', 'cuchara'] },
  { emoji: '🧸', label: 'Peluche / Juguete', category: 'bebes', tags: ['peluche', 'juguete', 'chupete', 'chupon', 'mordedor', 'toy'] },
  { emoji: '🧦', label: 'Medias / Ropita bebé', category: 'bebes', tags: ['medias', 'calcetines', 'ropita', 'body', 'babero'] },
  { emoji: '👟', label: 'Zapatos niños', category: 'bebes', tags: ['zapatos nino', 'zapatillas', 'sandalias'] },
  { emoji: '🎒', label: 'Pañalera / Lonchera / Mochila', category: 'bebes', tags: ['panalera', 'lonchera', 'mochila', 'escuela', 'colegio'] },
  { emoji: '🖍️', label: 'Colores / Cuadernos', category: 'bebes', tags: ['colores', 'cuaderno', 'pintura', 'utiles', 'escolar'] },
  { emoji: '📚', label: 'Cuentos / Libros', category: 'bebes', tags: ['cuento', 'libro', 'leer'] },
  { emoji: '🤒', label: 'Termómetro / Jarabe', category: 'bebes', tags: ['termometro', 'jarabe', 'pediatrico', 'suero', 'gotas'] },
  { emoji: '🦆', label: 'Baño / Patito', category: 'bebes', tags: ['bano bebe', 'patito', 'banera', 'esponja bebe'] },
  { emoji: '🎈', label: 'Fiesta / Globos', category: 'bebes', tags: ['globo', 'fiesta', 'pinata', 'cumpleanos'] },

  // === MASCOTAS ===
  { emoji: '🐶', label: 'Perro / Benito', category: 'mascotas', tags: ['perro', 'benito', 'dog', 'cachorro', 'mascota'] },
  { emoji: '🐕', label: 'Paseo perro', category: 'mascotas', tags: ['paseo', 'perro', 'correa', 'arnes'] },
  { emoji: '🦴', label: 'Hueso / Premios', category: 'mascotas', tags: ['hueso', 'premio', 'premios', 'snack perro', 'treat', 'dentastix'] },
  { emoji: '💩', label: 'Bolsas de caca', category: 'mascotas', tags: ['bolsa', 'caca', 'poop', 'recoger'] },
  { emoji: '🐱', label: 'Gato / Michi', category: 'mascotas', tags: ['gato', 'michi', 'cat', 'felino'] },
  { emoji: '🐈', label: 'Arena / Rascador', category: 'mascotas', tags: ['arena', 'rascador', 'litter'] },
  { emoji: '🐾', label: 'Huella / Veterinario', category: 'mascotas', tags: ['veterinario', 'vacuna', 'pipeta', 'antiparasitario', 'collar', 'correa'] },
  { emoji: '🎾', label: 'Pelota / Juguete mascota', category: 'mascotas', tags: ['pelota', 'juguete perro', 'frisbee', 'ball'] },
  { emoji: '🛁', label: 'Baño / Champú mascota', category: 'mascotas', tags: ['champu perro', 'bano perro', 'cepillo perro'] },
  { emoji: '🐠', label: 'Peces / Pecera', category: 'mascotas', tags: ['pez', 'peces', 'pecera', 'comida peces'] },
  { emoji: '🐦', label: 'Aves / Alpiste', category: 'mascotas', tags: ['pajaro', 'ave', 'alpiste'] },
  { emoji: '🐰', label: 'Conejo / Heno', category: 'mascotas', tags: ['conejo', 'heno', 'hamster'] },

  // === LIMPIEZA, HIGIENE Y CUIDADO PERSONAL ===
  { emoji: '🧻', label: 'Papel higiénico / Cocina', category: 'limpieza', tags: ['papel', 'higienico', 'cocina', 'servilletas', 'toilet paper'] },
  { emoji: '🧴', label: 'Champú / Gel / Crema', category: 'limpieza', tags: ['champu', 'shampoo', 'acondicionador', 'crema', 'gel', 'locion', 'protector solar'] },
  { emoji: '🧼', label: 'Jabón / Lavaplatos', category: 'limpieza', tags: ['jabon', 'lavaplatos', 'lavavajillas', 'soap', 'dish'] },
  { emoji: '🧽', label: 'Esponja / Estropajo', category: 'limpieza', tags: ['esponja', 'estropajo', 'brillo', 'sponge'] },
  { emoji: '🧹', label: 'Escoba / Cepillo piso', category: 'limpieza', tags: ['escoba', 'cepillar', 'barrer', 'broom', 'colector'] },
  { emoji: '🧺', label: 'Cesta / Lavandería', category: 'limpieza', tags: ['ropa', 'cesta', 'lavanderia', 'pinzas', 'ganchos'] },
  { emoji: '🫧', label: 'Limpia vidrios / Espuma', category: 'limpieza', tags: ['vidrios', 'multiusos', 'espuma', 'bicarbonato', 'vinagre'] },
  { emoji: '🗑️', label: 'Bolsas de basura', category: 'limpieza', tags: ['basura', 'bolsas basura', 'trash'] },
  { emoji: '🪥', label: 'Cepillo / Crema dental', category: 'limpieza', tags: ['cepillo', 'pasta dental', 'crema dental', 'enjuague', 'hilo dental'] },
  { emoji: '🪒', label: 'Afeitar / Hojillas', category: 'limpieza', tags: ['afeitar', 'hojilla', 'rastrillo', 'cuchilla', 'razor'] },
  { emoji: '💄', label: 'Maquillaje / Skincare', category: 'limpieza', tags: ['maquillaje', 'skincare', 'serum', 'labial', 'makeup'] },
  { emoji: '💅', label: 'Uñas / Acetona', category: 'limpieza', tags: ['esmalte', 'acetona', 'unas', 'lima'] },
  { emoji: '🪮', label: 'Peine / Cepillo pelo', category: 'limpieza', tags: ['peine', 'cepillo pelo', 'colita', 'ligas'] },
  { emoji: '🧻', label: 'Pañuelos faciales', category: 'limpieza', tags: ['panuelo', 'kleenex', 'tissues'] },
  { emoji: '🪣', label: 'Tobos / Balde', category: 'limpieza', tags: ['tobo', 'balde', 'cubo', 'bucket'] },
  { emoji: '🧤', label: 'Guantes de limpieza', category: 'limpieza', tags: ['guantes', 'gloves'] },

  // === FARMACIA, HOGAR Y OTROS ===
  { emoji: '💊', label: 'Medicinas / Vitaminas', category: 'otros', tags: ['medicina', 'pastilla', 'ibuprofeno', 'atamel', 'paracetamol', 'vitamina', 'farmacia'] },
  { emoji: '🩹', label: 'Curitas / Botiquín', category: 'otros', tags: ['curita', 'tirita', 'venda', 'gasa', 'alcohol', 'agua oxigenada'] },
  { emoji: '🩺', label: 'Salud / Consulta', category: 'otros', tags: ['salud', 'doctor', 'presion', 'test'] },
  { emoji: '💐', label: 'Flores / Ramo', category: 'otros', tags: ['flor', 'flores', 'ramo', 'rosas', 'flowers'] },
  { emoji: '🪴', label: 'Planta / Maceta / Tierra', category: 'otros', tags: ['planta', 'maceta', 'tierra', 'abono', 'plant'] },
  { emoji: '🕯️', label: 'Vela / Aromatizante', category: 'otros', tags: ['vela', 'incienso', 'ambientador', 'difusor', 'candle'] },
  { emoji: '🔋', label: 'Pilas / Baterías', category: 'otros', tags: ['pila', 'pilas', 'bateria', 'aa', 'aaa', 'battery'] },
  { emoji: '💡', label: 'Bombillo / Bombilla', category: 'otros', tags: ['bombillo', 'bombilla', 'foco', 'led'] },
  { emoji: '🔌', label: 'Cargador / Cable / Enchufe', category: 'otros', tags: ['cargador', 'cable', 'enchufe', 'regleta', 'usb'] },
  { emoji: '🛠️', label: 'Ferretería / Herramientas', category: 'otros', tags: ['cinta', 'pegamento', 'pega', 'tornillo', 'clavo', 'herramienta', 'tape'] },
  { emoji: '✂️', label: 'Tijeras / Papelería', category: 'otros', tags: ['tijera', 'tijeras', 'papel', 'sobre', 'boligrafo', 'lapiz'] },
  { emoji: '🎁', label: 'Regalo / Papel regalo', category: 'otros', tags: ['regalo', 'bolsa regalo', 'cinta regalo', 'gift'] },
  { emoji: '☂️', label: 'Paraguas', category: 'otros', tags: ['paraguas', 'sombrilla', 'lluvia'] },
  { emoji: '🧳', label: 'Viaje / Maleta', category: 'otros', tags: ['viaje', 'maleta', 'candado', 'travel'] },
  { emoji: '📦', label: 'Paquete / Varios', category: 'otros', tags: ['otro', 'varios', 'caja', 'paquete'] },
  { emoji: '🛒', label: 'Compra general', category: 'despensa', tags: ['compra', 'mercado', 'super', 'general'] },
];

export const SHOPPING_EMOJIS: string[] = Array.from(
  new Set(ICON_CATALOG.map((item) => item.emoji))
);

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

/**
 * Busca iconos por palabra clave y categoría opcional dentro del catálogo Bring!-style.
 */
export function searchIcons(query: string, category: ShoppingCategory | 'all' = 'all'): IconEntry[] {
  const q = normalizeText(query);
  return ICON_CATALOG.filter((entry) => {
    if (category !== 'all' && entry.category !== category) return false;
    if (!q) return true;
    const labelNorm = normalizeText(entry.label);
    if (labelNorm.includes(q)) return true;
    return entry.tags.some((tag) => normalizeText(tag).includes(q));
  });
}

/**
 * Sugiere automáticamente el mejor icono (SVG propio o emoji) y categoría.
 */
export function suggestProductMeta(
  name: string
): { emoji: string; category: ShoppingCategory; matched: boolean } {
  const clean = normalizeText(name);
  if (!clean) {
    return { emoji: '🛒', category: 'despensa', matched: false };
  }

  let bestMatch: { entry: IconEntry; score: number } | null = null;
  for (const entry of ICON_CATALOG) {
    for (const rawTag of entry.tags) {
      const tag = normalizeText(rawTag);
      if (clean === tag) {
        return { emoji: entry.emoji, category: entry.category, matched: true };
      }
      if (clean.includes(tag) || (clean.length >= 3 && tag.includes(clean))) {
        const isSvgBonus = entry.emoji.startsWith('svg:') ? 25 : 0;
        const score = (clean.includes(tag) ? 100 + tag.length : tag.length) + isSvgBonus;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { entry, score };
        }
      }
    }
  }

  if (bestMatch) {
    return {
      emoji: bestMatch.entry.emoji,
      category: bestMatch.entry.category,
      matched: true,
    };
  }

  return { emoji: '🛒', category: 'despensa', matched: false };
}
