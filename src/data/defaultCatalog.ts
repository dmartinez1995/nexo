import type { ShoppingCategory } from '../types/nexo';

export interface DefaultCatalogItem {
  clientId: string;
  name: string;
  emoji: string;
  category: ShoppingCategory;
  note: string;
}

/**
 * Catálogo base de 45 artículos habituales (básicos + despensa venezolana)
 * para que cada hogar nuevo empiece con un tablero visual estilo Bring!
 * listo para tocar y añadir al mercado en 1 toque.
 */
export const DEFAULT_SHOPPING_CATALOG: DefaultCatalogItem[] = [
  // Frutas y verduras (10)
  { clientId: 'cat-aguacate', name: 'Aguacate', emoji: '🥑', category: 'fruta_verdura', note: '2 maduros' },
  { clientId: 'cat-cambur', name: 'Cambur', emoji: '🍌', category: 'fruta_verdura', note: 'Racimo' },
  { clientId: 'cat-patilla', name: 'Patilla', emoji: '🍉', category: 'fruta_verdura', note: 'Media o entera' },
  { clientId: 'cat-aji-dulce', name: 'Ají dulce', emoji: '🫑', category: 'fruta_verdura', note: 'Para el sofrito' },
  { clientId: 'cat-cebolla', name: 'Cebolla y cebollín', emoji: '🧅', category: 'fruta_verdura', note: '1 ramo' },
  { clientId: 'cat-tomate', name: 'Tomates', emoji: '🍅', category: 'fruta_verdura', note: '1 kilo' },
  { clientId: 'cat-papa', name: 'Papas', emoji: '🥔', category: 'fruta_verdura', note: '1 kilo' },
  { clientId: 'cat-limon', name: 'Limones', emoji: '🍋', category: 'fruta_verdura', note: 'Para jugo o aderezo' },
  { clientId: 'cat-lechuga', name: 'Lechuga / Ensalada', emoji: '🥬', category: 'fruta_verdura', note: 'Fresca' },
  { clientId: 'cat-manzana', name: 'Manzanas', emoji: '🍎', category: 'fruta_verdura', note: 'Bolsa' },

  // Lácteos y quesos (6)
  { clientId: 'cat-queso-blanco', name: 'Queso blanco duro', emoji: 'svg:queso-blanco', category: 'lacteos', note: '500 g' },
  { clientId: 'cat-tequenos', name: 'Tequeños', emoji: 'svg:tequenos', category: 'lacteos', note: 'Caja de 12' },
  { clientId: 'cat-yogur', name: 'Yogur', emoji: 'svg:yogur', category: 'lacteos', note: 'Natural o griego' },
  { clientId: 'cat-huevos', name: 'Huevos', emoji: '🥚', category: 'lacteos', note: 'Docena' },
  { clientId: 'cat-leche', name: 'Leche', emoji: '🥛', category: 'lacteos', note: '2 litros' },
  { clientId: 'cat-mantequilla', name: 'Mantequilla', emoji: '🧈', category: 'lacteos', note: 'Con o sin sal' },

  // Despensa (15)
  { clientId: 'cat-harina-pan', name: 'Harina PAN', emoji: 'svg:harina-pan', category: 'despensa', note: '2 paquetes' },
  { clientId: 'cat-caraotas', name: 'Caraotas negras', emoji: 'svg:caraotas', category: 'despensa', note: '1 kilo' },
  { clientId: 'cat-maltin', name: 'Maltín Polar', emoji: 'svg:maltin', category: 'despensa', note: 'Pack de 6' },
  { clientId: 'cat-papelon', name: 'Papelón', emoji: 'svg:papelon', category: 'despensa', note: 'Con limón' },
  { clientId: 'cat-cafe', name: 'Café molido', emoji: 'svg:cafe-molido', category: 'despensa', note: 'Tueste natural' },
  { clientId: 'cat-aceite', name: 'Aceite de oliva', emoji: 'svg:aceite-oliva', category: 'despensa', note: 'Extra virgen' },
  { clientId: 'cat-atun', name: 'Atún en lata', emoji: 'svg:atun-lata', category: 'despensa', note: 'Pack de 3' },
  { clientId: 'cat-mayonesa', name: 'Mayonesa', emoji: 'svg:mayonesa', category: 'despensa', note: 'Frasco' },
  { clientId: 'cat-ketchup', name: 'Salsa de tomate', emoji: 'svg:ketchup', category: 'despensa', note: 'Kétchup' },
  { clientId: 'cat-avena', name: 'Avena', emoji: 'svg:avena', category: 'despensa', note: 'En hojuelas' },
  { clientId: 'cat-azucar', name: 'Azúcar', emoji: 'svg:azucar', category: 'despensa', note: '1 kilo' },
  { clientId: 'cat-agua', name: 'Agua mineral', emoji: 'svg:agua-garrafon', category: 'despensa', note: 'Garrafón / Pack' },
  { clientId: 'cat-diablitos', name: 'Diablitos / Jamón', emoji: 'svg:diablitos', category: 'despensa', note: 'Para arepas' },
  { clientId: 'cat-pan', name: 'Pan canilla', emoji: '🥖', category: 'despensa', note: '2 barras' },
  { clientId: 'cat-arroz', name: 'Arroz', emoji: '🍚', category: 'despensa', note: '1 kilo' },
  { clientId: 'cat-pasta', name: 'Pasta', emoji: '🍝', category: 'despensa', note: 'Espagueti o corta' },
  { clientId: 'cat-chocolate', name: 'Chocolate oscuro', emoji: '🍫', category: 'despensa', note: 'Antojo' },

  // Carnicería (2)
  { clientId: 'cat-carne', name: 'Carne para mechar', emoji: '🥩', category: 'carniceria', note: '500 g' },
  { clientId: 'cat-pollo', name: 'Pechuga de pollo', emoji: '🍗', category: 'carniceria', note: '500 g' },

  // Limpieza y cuidado personal (7)
  { clientId: 'cat-papel-hig', name: 'Papel higiénico', emoji: '🧻', category: 'limpieza', note: 'Pack grande' },
  { clientId: 'cat-detergente', name: 'Detergente de ropa', emoji: 'svg:detergente', category: 'limpieza', note: 'Líquido o polvo' },
  { clientId: 'cat-suavizante', name: 'Suavizante', emoji: 'svg:suavizante', category: 'limpieza', note: 'Aroma suave' },
  { clientId: 'cat-cloro', name: 'Cloro / Desinfectante', emoji: 'svg:cloro', category: 'limpieza', note: 'Limpieza hogar' },
  { clientId: 'cat-lavaplatos', name: 'Lavaplatos', emoji: '🧼', category: 'limpieza', note: 'Líquido o pastillas' },
  { clientId: 'cat-fregona', name: 'Coleto / Mopa', emoji: 'svg:fregona', category: 'limpieza', note: 'Repuesto' },
  { clientId: 'cat-bolsas-basura', name: 'Bolsas de basura', emoji: '🗑️', category: 'limpieza', note: 'Rollo' },

  // Otros (3)
  { clientId: 'cat-toallas-fem', name: 'Toallas sanitarias', emoji: 'svg:toallas-fem', category: 'otros', note: 'Paquete' },
  { clientId: 'cat-desodorante', name: 'Desodorante', emoji: 'svg:desodorante', category: 'otros', note: 'Uso diario' },
  { clientId: 'cat-flores', name: 'Flores frescas', emoji: '💐', category: 'otros', note: 'Detalle para casa' },
];
