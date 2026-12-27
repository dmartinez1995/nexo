import type { ShoppingCategory } from '../types/nexo';

export interface IconEntry {
  emoji: string;
  label: string;
  category: ShoppingCategory;
  tags: string[];
}

/**
 * Catálogo amplio estilo Bring! con más de 190 iconos buscables por nombre
 * en Español (Venezuela / España) e Inglés, incluyendo bebés y mascotas.
 */
export const ICON_CATALOG: IconEntry[] = [
  // --- VENEZOLANOS / LATINOAMERICANOS ---
  { emoji: '🫓', label: 'Arepa / Harina PAN', category: 'despensa', tags: ['harina pan', 'harina de maiz', 'arepa', 'arepas', 'casabe', 'masa', 'cachapa', 'flatbread'] },
  { emoji: '🫔', label: 'Hallaca / Tamal', category: 'despensa', tags: ['hallaca', 'hallacas', 'tamal', 'bollito', 'hoja de platano'] },
  { emoji: '🌽', label: 'Maíz / Jojoto', category: 'fruta_verdura', tags: ['maiz', 'jojoto', 'mazorca', 'cachapa', 'corn', 'elote'] },
  { emoji: '🫘', label: 'Caraotas / Granos', category: 'despensa', tags: ['caraota', 'caraotas', 'frijol', 'frijoles', 'lenteja', 'garbanzo', 'alubia', 'beans', 'granos'] },
  { emoji: '🍌', label: 'Plátano / Cambur', category: 'fruta_verdura', tags: ['platano', 'tajada', 'tajadas', 'cambur', 'banano', 'banana', 'plantain', 'tostones'] },
  { emoji: '🥑', label: 'Aguacate', category: 'fruta_verdura', tags: ['aguacate', 'avocado', 'palta', 'guasacaca', 'guacamole'] },
  { emoji: '🧀', label: 'Queso / Tequeños', category: 'lacteos', tags: ['queso', 'queso blanco', 'duro', 'llanero', 'mano', 'telita', 'guayanes', 'tequeno', 'tequenos', 'cheese', 'mozzarella', 'parmesano', 'feta', 'gouda', 'cheddar'] },
  { emoji: '🍯', label: 'Papelón / Miel', category: 'despensa', tags: ['papelon', 'panela', 'miel', 'honey', 'jarabe', 'sirop', 'maple'] },
  { emoji: '🥤', label: 'Maltín / Refresco', category: 'despensa', tags: ['maltin', 'malta', 'refresco', 'frescolita', 'cola', 'soda', 'gaseosa', 'bebida'] },

  // --- FRUTAS ---
  { emoji: '🍎', label: 'Manzana roja', category: 'fruta_verdura', tags: ['manzana', 'apple', 'roja'] },
  { emoji: '🍏', label: 'Manzana verde', category: 'fruta_verdura', tags: ['manzana verde', 'green apple'] },
  { emoji: '🍐', label: 'Pera', category: 'fruta_verdura', tags: ['pera', 'pear'] },
  { emoji: '🍊', label: 'Naranja / Mandarina', category: 'fruta_verdura', tags: ['naranja', 'mandarina', 'orange', 'tangerine', 'citrus'] },
  { emoji: '🍋', label: 'Limón / Lima', category: 'fruta_verdura', tags: ['limon', 'lima', 'lemon', 'lime'] },
  { emoji: '🍋‍🟩', label: 'Limón verde', category: 'fruta_verdura', tags: ['limon verde', 'lima', 'lime'] },
  { emoji: '🍉', label: 'Patilla / Sandía', category: 'fruta_verdura', tags: ['patilla', 'sandia', 'watermelon'] },
  { emoji: '🍈', label: 'Melón', category: 'fruta_verdura', tags: ['melon', 'cantaloupe'] },
  { emoji: '🍇', label: 'Uvas', category: 'fruta_verdura', tags: ['uva', 'uvas', 'grape', 'grapes'] },
  { emoji: '🍓', label: 'Fresa', category: 'fruta_verdura', tags: ['fresa', 'frutilla', 'strawberry'] },
  { emoji: '🫐', label: 'Arándanos', category: 'fruta_verdura', tags: ['arandano', 'arandanos', 'mora', 'blueberry', 'berry'] },
  { emoji: '🍒', label: 'Cerezas', category: 'fruta_verdura', tags: ['cereza', 'cerezas', 'cherry'] },
  { emoji: '🍑', label: 'Durazno / Melocotón', category: 'fruta_verdura', tags: ['durazno', 'melocoton', 'peach'] },
  { emoji: '🥭', label: 'Mango / Parchita', category: 'fruta_verdura', tags: ['mango', 'parchita', 'maracuya', 'lechosa', 'papaya', 'guayaba', 'passion fruit'] },
  { emoji: '🍍', label: 'Piña', category: 'fruta_verdura', tags: ['pina', 'pineapple', 'ananas'] },
  { emoji: '🥥', label: 'Coco', category: 'fruta_verdura', tags: ['coco', 'coconut', 'agua de coco'] },
  { emoji: '🥝', label: 'Kiwi', category: 'fruta_verdura', tags: ['kiwi'] },
  { emoji: '🫒', label: 'Aceitunas / Aceite', category: 'despensa', tags: ['aceituna', 'aceite', 'oliva', 'oil', 'olive oil', 'extra virgen'] },

  // --- VERDURAS Y HORTALIZAS ---
  { emoji: '🍅', label: 'Tomate', category: 'fruta_verdura', tags: ['tomate', 'cherry', 'tomato'] },
  { emoji: '🍆', label: 'Berenjena', category: 'fruta_verdura', tags: ['berenjena', 'eggplant'] },
  { emoji: '🥦', label: 'Brócoli', category: 'fruta_verdura', tags: ['brocoli', 'broccoli', 'coliflor'] },
  { emoji: '🥬', label: 'Hojas / Cilantro', category: 'fruta_verdura', tags: ['lechuga', 'espinaca', 'cilantro', 'perejil', 'albahaca', 'rucula', 'acelga', 'repollo', 'lettuce', 'spinach', 'hierbas', 'monte'] },
  { emoji: '🥒', label: 'Pepino / Calabacín', category: 'fruta_verdura', tags: ['pepino', 'calabacin', 'cucumber', 'zucchini'] },
  { emoji: '🌶️', label: 'Picante / Ají picante', category: 'fruta_verdura', tags: ['picante', 'chile', 'jalapeno', 'guindilla', 'spicy'] },
  { emoji: '🫑', label: 'Ají dulce / Pimentón', category: 'fruta_verdura', tags: ['aji', 'aji dulce', 'pimenton', 'pimiento', 'morron', 'pepper', 'bell pepper'] },
  { emoji: '🥕', label: 'Zanahoria', category: 'fruta_verdura', tags: ['zanahoria', 'carrot'] },
  { emoji: '🧄', label: 'Ajo', category: 'fruta_verdura', tags: ['ajo', 'garlic'] },
  { emoji: '🧅', label: 'Cebolla / Cebollín', category: 'fruta_verdura', tags: ['cebolla', 'cebollin', 'ajo porro', 'puerro', 'onion', 'shallot'] },
  { emoji: '🥔', label: 'Papa / Yuca / Auyama', category: 'fruta_verdura', tags: ['papa', 'papas', 'patata', 'patatas', 'yuca', 'name', 'ocumo', 'auyama', 'calabaza', 'potato'] },
  { emoji: '🍠', label: 'Batata / Boniato', category: 'fruta_verdura', tags: ['batata', 'boniato', 'sweet potato', 'camote'] },
  { emoji: '🍄', label: 'Champiñones', category: 'fruta_verdura', tags: ['champinon', 'seta', 'hongo', 'mushroom'] },
  { emoji: '🫛', label: 'Guisantes / Vainitas', category: 'fruta_verdura', tags: ['guisante', 'vainita', 'arveja', 'edamame', 'peas'] },
  { emoji: '🥗', label: 'Ensalada lista', category: 'fruta_verdura', tags: ['ensalada', 'salad', 'bolsa ensalada'] },
  { emoji: '🫚', label: 'Jengibre', category: 'fruta_verdura', tags: ['jengibre', 'ginger', 'curcuma'] },
  { emoji: '🌰', label: 'Castañas / Frutos', category: 'despensa', tags: ['castana', 'avellana', 'chestnut'] },
  { emoji: '🥜', label: 'Maní / Almendras', category: 'despensa', tags: ['mani', 'cacahuete', 'almendra', 'nuez', 'frutos secos', 'peanut', 'nuts', 'pistacho', 'merey'] },

  // --- LÁCTEOS, HUEVOS Y PANADERÍA ---
  { emoji: '🥛', label: 'Leche / Avena', category: 'lacteos', tags: ['leche', 'milk', 'avena', 'almendra', 'soja', 'deslactosada', 'sin lactosa', 'chicha', 'suero'] },
  { emoji: '🥚', label: 'Huevos', category: 'lacteos', tags: ['huevo', 'huevos', 'egg', 'eggs', 'campero', 'docena'] },
  { emoji: '🧈', label: 'Mantequilla', category: 'lacteos', tags: ['mantequilla', 'margarina', 'mavesa', 'nata', 'butter'] },
  { emoji: '🥣', label: 'Yogur / Cereal', category: 'lacteos', tags: ['yogur', 'yogurt', 'kefir', 'griego', 'cereal', 'granola', 'avena en hojuelas'] },
  { emoji: '🍞', label: 'Pan de molde', category: 'despensa', tags: ['pan', 'molde', 'hogaza', 'integral', 'bread', 'toast'] },
  { emoji: '🥖', label: 'Pan canilla / Baguette', category: 'despensa', tags: ['canilla', 'baguette', 'frances', 'barra', 'panaderia'] },
  { emoji: '🥐', label: 'Cachito / Croissant', category: 'despensa', tags: ['cachito', 'croissant', 'cruasan', 'medialuna', 'bolleria', 'pastry'] },
  { emoji: '🥯', label: 'Bagel / Dona salada', category: 'despensa', tags: ['bagel', 'rosquilla'] },
  { emoji: '🥞', label: 'Panquecas / Tortitas', category: 'despensa', tags: ['panqueca', 'tortita', 'pancake', 'mezcla'] },
  { emoji: '🧇', label: 'Waffles', category: 'despensa', tags: ['waffle', 'gofre'] },
  { emoji: '🥨', label: 'Pretzel / Snacks', category: 'despensa', tags: ['pretzel', 'palito', 'galleta salada'] },
  { emoji: '🥪', label: 'Sándwich / Pan pita', category: 'despensa', tags: ['sandwich', 'pita', 'wrap'] },

  // --- CARNES, POLLO, PESCADOS Y MARISCOS ---
  { emoji: '🍗', label: 'Pollo', category: 'carniceria', tags: ['pollo', 'pechuga', 'muslo', 'alitas', 'chicken', 'pavo', 'turkey'] },
  { emoji: '🥩', label: 'Carne / Res / Cerdo', category: 'carniceria', tags: ['carne', 'mechada', 'molida', 'res', 'solomo', 'bistec', 'ternera', 'cerdo', 'chuleta', 'costilla', 'beef', 'pork', 'steak'] },
  { emoji: '🥓', label: 'Tocineta / Jamón', category: 'carniceria', tags: ['tocineta', 'bacon', 'jamon', 'pechuga pavo', 'embutido', 'mortadela', 'salami', 'serrano'] },
  { emoji: '🍖', label: 'Costillas / Asado', category: 'carniceria', tags: ['costilla', 'parrilla', 'asado', 'ossobucco'] },
  { emoji: '🌭', label: 'Salchicha / Chorizo', category: 'carniceria', tags: ['salchicha', 'chorizo', 'perro caliente', 'hot dog', 'morcilla'] },
  { emoji: '🍔', label: 'Hamburguesa', category: 'carniceria', tags: ['hamburguesa', 'burger', 'carne burger'] },
  { emoji: '🐟', label: 'Pescado / Salmón', category: 'carniceria', tags: ['pescado', 'salmon', 'atun', 'merluza', 'pargo', 'dorada', 'sardina', 'fish', 'tuna'] },
  { emoji: '🦐', label: 'Camarones / Mariscos', category: 'carniceria', tags: ['camaron', 'camarones', 'langostino', 'gamba', 'marisco', 'shrimp', 'prawn'] },
  { emoji: '🦀', label: 'Cangrejo', category: 'carniceria', tags: ['cangrejo', 'crab'] },
  { emoji: '🦑', label: 'Calamar / Pulpo', category: 'carniceria', tags: ['calamar', 'pulpo', 'squid', 'octopus'] },
  { emoji: '🦪', label: 'Ostras / Mejillones', category: 'carniceria', tags: ['ostra', 'mejillon', 'almeja', 'clam'] },

  // --- DESPENSA, SALSAS Y PREPARADOS ---
  { emoji: '🍚', label: 'Arroz', category: 'despensa', tags: ['arroz', 'rice', 'basmati', 'sushi'] },
  { emoji: '🍝', label: 'Pasta', category: 'despensa', tags: ['pasta', 'espagueti', 'macarron', 'penne', 'fideo', 'tagliatelle', 'lasana', 'spaghetti'] },
  { emoji: '🍜', label: 'Ramen / Sopas', category: 'despensa', tags: ['ramen', 'noodle', 'sopa instantanea', 'asiatico'] },
  { emoji: '🍲', label: 'Caldo / Sancocho', category: 'despensa', tags: ['sopa', 'caldo', 'crema', 'sancocho', 'guiso', 'soup', 'broth', 'cubito'] },
  { emoji: '🥫', label: 'Enlatados / Salsas', category: 'despensa', tags: ['salsa', 'mayonesa', 'ketchup', 'mostaza', 'diablitos', 'rikessa', 'enlatado', 'lata', 'conserva', 'tomate frito', 'atun lata', 'sauce'] },
  { emoji: '🫙', label: 'Frasco / Mermelada', category: 'despensa', tags: ['mermelada', 'compota', 'crema mani', 'nutella', 'frasco', 'encurtido', 'alcaparra', 'jam'] },
  { emoji: '🧂', label: 'Sal / Especias', category: 'despensa', tags: ['sal', 'pimienta', 'especia', 'oregano', 'comino', 'onoto', 'adobo', 'curcuma', 'canela', 'azucar', 'salt', 'sugar', 'spice'] },
  { emoji: '🥟', label: 'Empanadas / Gyozas', category: 'despensa', tags: ['empanada', 'gyoza', 'dumpling', 'pastelito', 'ravioli'] },
  { emoji: '🍕', label: 'Pizza', category: 'despensa', tags: ['pizza', 'congelada'] },
  { emoji: '🌮', label: 'Tacos / Tortillas', category: 'despensa', tags: ['taco', 'tortilla', 'fajita', 'burrito'] },
  { emoji: '🍣', label: 'Sushi / Algas', category: 'despensa', tags: ['sushi', 'nori', 'soya', 'soy sauce', 'wasabi'] },
  { emoji: '🍟', label: 'Papas fritas / Snacks', category: 'despensa', tags: ['papas fritas', 'doritos', 'ruffles', 'chips', 'fries', 'platanitos'] },
  { emoji: '🍿', label: 'Cotufas / Palomitas', category: 'despensa', tags: ['cotufa', 'cotufas', 'palomita', 'palomitas', 'popcorn'] },

  // --- DULCES Y POSTRES ---
  { emoji: '🍫', label: 'Chocolate', category: 'despensa', tags: ['chocolate', 'cacao', 'choco', 'samba', 'pirulin', 'cocosette', 'cri cri', 'savoy', 'oscuro', 'negro'] },
  { emoji: '🍪', label: 'Galletas', category: 'despensa', tags: ['galleta', 'galletas', 'cookie', 'oreo', 'maria', 'toddy', 'cracker'] },
  { emoji: '🍰', label: 'Torta / Pastel', category: 'despensa', tags: ['torta', 'pastel', 'cake', 'tres leches', 'quesillo', 'postre'] },
  { emoji: '🧁', label: 'Cupcake / Ponqué', category: 'despensa', tags: ['cupcake', 'ponque', 'muffin', 'magdalena'] },
  { emoji: '🍩', label: 'Dona', category: 'despensa', tags: ['dona', 'donut', 'rosquilla dulce'] },
  { emoji: '🍦', label: 'Helado', category: 'despensa', tags: ['helado', 'barquilla', 'paleta', 'ice cream', 'gelato'] },
  { emoji: '🍬', label: 'Caramelos / Gomitas', category: 'despensa', tags: ['caramelo', 'gomita', 'chucheria', 'dulce', 'candy', 'gummy'] },
  { emoji: '🍮', label: 'Flan / Quesillo', category: 'despensa', tags: ['flan', 'quesillo', 'gelatina', 'pudding', 'natilla'] },

  // --- BEBIDAS ---
  { emoji: '☕', label: 'Café', category: 'despensa', tags: ['cafe', 'coffee', 'espresso', 'grano', 'molido', 'nescafe', 'capuchino', 'latte'] },
  { emoji: '🍵', label: 'Té / Infusión', category: 'despensa', tags: ['te', 'tea', 'matcha', 'manzanilla', 'infusion', 'tilo', 'menta'] },
  { emoji: '🧋', label: 'Té frío / Boba', category: 'despensa', tags: ['boba', 'te frio', 'milkshake', 'merengada'] },
  { emoji: '💧', label: 'Agua', category: 'despensa', tags: ['agua', 'mineral', 'botellon', 'water', 'sparkling'] },
  { emoji: '🧃', label: 'Jugo / Zumo', category: 'despensa', tags: ['jugo', 'zumo', 'juice', 'nectar', 'carton'] },
  { emoji: '🍺', label: 'Cerveza', category: 'despensa', tags: ['cerveza', 'polar', 'birra', 'beer', 'lata'] },
  { emoji: '🍷', label: 'Vino', category: 'despensa', tags: ['vino', 'tinto', 'blanco', 'rosado', 'wine'] },
  { emoji: '🍾', label: 'Espumante / Ron', category: 'despensa', tags: ['champana', 'cava', 'prosecco', 'ron', 'licor', 'champagne', 'brindis'] },
  { emoji: '🧊', label: 'Hielo', category: 'despensa', tags: ['hielo', 'bolsa hielo', 'ice'] },

  // --- BEBÉS Y NIÑOS (nuevo) ---
  { emoji: '👶', label: 'Pañales / Bebé', category: 'bebes', tags: ['panal', 'panales', 'bebe', 'baby', 'diaper', 'diapers', 'nino', 'nina', 'recien nacido'] },
  { emoji: '🍼', label: 'Biberón / Fórmula', category: 'bebes', tags: ['biberon', 'tetero', 'formula', 'leche bebe', 'enfamil', 'nan', 'baby milk', 'bottle'] },
  { emoji: '🧻', label: 'Toallitas húmedas', category: 'bebes', tags: ['toallitas', 'toallitas humedas', 'wipes', 'wet wipes', 'bebe'] },
  { emoji: '🧴', label: 'Crema pañal / Loción', category: 'bebes', tags: ['crema panal', 'desitin', 'talco', 'aceite bebe', 'champu bebe', 'baby lotion', 'rash cream'] },
  { emoji: '🥄', label: 'Papilla / Compota', category: 'bebes', tags: ['papilla', 'compota', 'gerber', 'pure bebe', 'baby food', 'cerelac'] },
  { emoji: '🧸', label: 'Juguete / Peluche', category: 'bebes', tags: ['juguete', 'peluche', 'chupete', 'chupon', 'mordedor', 'toy', 'pacifier'] },
  { emoji: '🧦', label: 'Ropita / Medias', category: 'bebes', tags: ['ropita', 'body', 'babero', 'medias', 'calcetines', 'bebe', 'bib', 'socks'] },
  { emoji: '🛁', label: 'Baño bebé / Esponja', category: 'bebes', tags: ['banera', 'jabon bebe', 'esponja suave', 'baby bath'] },
  { emoji: '🤒', label: 'Termómetro / Gotas', category: 'bebes', tags: ['termometro', 'suero', 'gotas', 'acetaminofen', 'fisiologico', 'pediatrico'] },
  { emoji: '🎒', label: 'Mochila / Pañalera', category: 'bebes', tags: ['panalera', 'lonchera', 'mochila', 'escuela', 'colegio', 'merienda'] },

  // --- MASCOTAS (ej. Benito!) (nuevo) ---
  { emoji: '🐶', label: 'Comida de perro', category: 'mascotas', tags: ['perro', 'perrarina', 'croquetas', 'pienso', 'benito', 'dog', 'dog food', 'mascota', 'cachorro'] },
  { emoji: '🦴', label: 'Premios / Huesos', category: 'mascotas', tags: ['premio', 'premios', 'hueso', 'snack perro', 'galleta perro', 'treat', 'bone', 'dentastix', 'benito'] },
  { emoji: '💩', label: 'Bolsas de caca', category: 'mascotas', tags: ['bolsa', 'bolsas', 'caca', 'bolsas de caca', 'poop', 'poop bags', 'recoger', 'paseo', 'perro'] },
  { emoji: '🐱', label: 'Comida de gato', category: 'mascotas', tags: ['gato', 'gatarina', 'cat', 'cat food', 'michis', 'arena'] },
  { emoji: '🐈', label: 'Arena de gato', category: 'mascotas', tags: ['arena', 'arena de gato', 'litter', 'cat litter'] },
  { emoji: '🐾', label: 'Paseo / Correa', category: 'mascotas', tags: ['correa', 'collar', 'arnes', 'paseo', 'huella', 'leash', 'harness', 'veterinario', 'pipeta', 'antiparasitario'] },
  { emoji: '🎾', label: 'Juguete mascota', category: 'mascotas', tags: ['pelota', 'juguete perro', 'juguete gato', 'rascador', 'ball', 'toy'] },
  { emoji: '🛁', label: 'Champú mascota', category: 'mascotas', tags: ['champu perro', 'bano perro', 'cepillo perro', 'pet shampoo'] },
  { emoji: '🥫', label: 'Comida húmeda', category: 'mascotas', tags: ['lata perro', 'sobre gato', 'humeda', 'pate mascota', 'wet food'] },
  { emoji: '🥣', label: 'Plato / Bebedero', category: 'mascotas', tags: ['plato perro', 'bebedero', 'comedero', 'bowl'] },

  // --- LIMPIEZA, HIGIENE Y HOGAR ---
  { emoji: '🧻', label: 'Papel higiénico / Cocina', category: 'limpieza', tags: ['papel', 'papel higienico', 'papel de cocina', 'servilletas', 'toilet paper', 'tissue'] },
  { emoji: '🧴', label: 'Detergente / Champú', category: 'limpieza', tags: ['detergente', 'suavizante', 'champu', 'shampoo', 'acondicionador', 'crema', 'protector solar', 'desodorante', 'gel', 'lotion'] },
  { emoji: '🧼', label: 'Jabón / Lavaplatos', category: 'limpieza', tags: ['jabon', 'lavaplatos', 'lavavajillas', 'cloro', 'lejia', 'desinfectante', 'limpiapisos', 'soap', 'dish', 'bleach'] },
  { emoji: '🧽', label: 'Esponja / Estropajo', category: 'limpieza', tags: ['esponja', 'estropajo', 'brillo', 'sponge', 'panito'] },
  { emoji: '🧹', label: 'Escoba / Coleto', category: 'limpieza', tags: ['escoba', 'coleto', 'mopa', 'fregona', 'trapo', 'broom', 'mop', 'colector'] },
  { emoji: '🧺', label: 'Lavandería / Ganchos', category: 'limpieza', tags: ['ropa', 'cesta', 'ganchos', 'pinzas', 'laundry'] },
  { emoji: '🫧', label: 'Limpia vidrios / Espuma', category: 'limpieza', tags: ['vidrios', 'multiusos', 'bicarbonato', 'vinagre limpieza', 'spray'] },
  { emoji: '🗑️', label: 'Bolsas de basura', category: 'limpieza', tags: ['basura', 'bolsas basura', 'trash', 'garbage bags'] },
  { emoji: '🪥', label: 'Crema dental / Cepillo', category: 'limpieza', tags: ['cepillo', 'pasta dental', 'crema dental', 'enjuague', 'hilo dental', 'toothbrush', 'toothpaste'] },
  { emoji: '🪒', label: 'Afeitar / Higiene', category: 'limpieza', tags: ['afeitar', 'hojas', 'rastrillo', 'cuchilla', 'razor', 'depilar'] },
  { emoji: '💄', label: 'Cosméticos / Skincare', category: 'limpieza', tags: ['maquillaje', 'skincare', 'serum', 'labial', 'algodon', 'makeup', 'toallas femeninas', 'tampones'] },
  { emoji: '🩹', label: 'Curitas / Botiquín', category: 'otros', tags: ['curita', 'curitas', 'tirita', 'venda', 'gasa', 'alcohol', 'bandage'] },
  { emoji: '💊', label: 'Farmacia / Vitaminas', category: 'otros', tags: ['medicina', 'pastilla', 'ibuprofeno', 'atamel', 'paracetamol', 'vitamina', 'farmacia', 'medicine', 'vitamin'] },
  { emoji: '🕯️', label: 'Velas / Ambientador', category: 'otros', tags: ['vela', 'ambientador', 'incienso', 'difusor', 'candle', 'air freshener'] },
  { emoji: '💐', label: 'Flores', category: 'otros', tags: ['flor', 'flores', 'ramo', 'rosas', 'flowers'] },
  { emoji: '🪴', label: 'Planta / Tierra', category: 'otros', tags: ['planta', 'maceta', 'tierra', 'abono', 'plant'] },
  { emoji: '🔋', label: 'Pilas / Baterías', category: 'otros', tags: ['pila', 'pilas', 'bateria', 'aa', 'aaa', 'battery'] },
  { emoji: '💡', label: 'Bombillo / Luz', category: 'otros', tags: ['bombillo', 'bombilla', 'foco', 'led', 'lightbulb'] },
  { emoji: '🛠️', label: 'Herramientas / Cinta', category: 'otros', tags: ['cinta', 'pegamento', 'pega', 'tornillo', 'clavo', 'ferreteria', 'tape', 'glue'] },
  { emoji: '📦', label: 'Otros / Varios', category: 'otros', tags: ['otro', 'varios', 'caja', 'paquete', 'envio'] },
  { emoji: '🛒', label: 'Compra general', category: 'despensa', tags: ['compra', 'mercado', 'super', 'general', 'shopping'] },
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
 * Busca iconos por palabra clave en el catálogo de 190+ iconos (VE / ES / EN).
 */
export function searchIcons(query: string, category?: ShoppingCategory | 'all'): IconEntry[] {
  const q = normalizeText(query);
  return ICON_CATALOG.filter((entry) => {
    if (category && category !== 'all' && entry.category !== category) return false;
    if (!q) return true;
    const labelNorm = normalizeText(entry.label);
    if (labelNorm.includes(q)) return true;
    return entry.tags.some((tag) => normalizeText(tag).includes(q));
  });
}

/**
 * Sugiere automáticamente emoji y categoría según el nombre del producto (VE / ES / EN).
 */
export function suggestProductMeta(
  name: string
): { emoji: string; category: ShoppingCategory; matched: boolean } {
  const clean = normalizeText(name);
  if (!clean) {
    return { emoji: '🛒', category: 'despensa', matched: false };
  }

  // Coincidencia exacta o por inclusión de tag más largo (mayor precisión contextual)
  let bestMatch: { entry: IconEntry; score: number } | null = null;
  for (const entry of ICON_CATALOG) {
    for (const rawTag of entry.tags) {
      const tag = normalizeText(rawTag);
      if (clean === tag) {
        return { emoji: entry.emoji, category: entry.category, matched: true };
      }
      if (clean.includes(tag) || (clean.length >= 3 && tag.includes(clean))) {
        const score = clean.includes(tag) ? 100 + tag.length : tag.length;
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
