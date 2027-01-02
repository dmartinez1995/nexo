import fs from 'node:fs';
import path from 'node:path';

const JSON_PATH =
  process.argv[2] ??
  '/home/antigravity/upload/49e1313f-17de-41af-8004-3d8e72c130a8/catalogo_productos_bring-v3.json';
const OUT_PATH = path.resolve('src/data/defaultCatalog.ts');

const CATEGORY_MAP = {
  'Frutas & vegetales': 'frutas_vegetales',
  'Pan & Pasteles': 'pan_pasteles',
  'Leche & Queso': 'leche_queso',
  'Carne & pescado': 'carne_pescado',
  'Ingredientes & Especias': 'ingredientes_especias',
  'Congelados & Conveniencia': 'congelados_conveniencia',
  'Cereales & Pasta': 'cereales_pasta',
  'Aperitivos & Dulces': 'aperitivos_dulces',
  Bebidas: 'bebidas',
  Hogar: 'hogar',
  'Aseo & Salud': 'aseo_salud',
  'Productos para mascotas': 'mascotas',
  'Jardín & Hogar': 'jardin_hogar',
  'Productos propios': 'propios',
};

// Duplicados exactos/redundantes detectados en auditoría del JSON fuente
const EXCLUDE_KEYS = new Set([
  'ingredientes_especias::salsa worcestershire (otra marca)',
  'ingredientes_especias::salsa tahini',
  'ingredientes_especias::pimienta cayena',
  'hogar::quita pelusas',
  'leche_queso::queso parmesano en cuna',
  'leche_queso::requeson fresco',
  'aperitivos_dulces::sobaos',
  'hogar::superglue',
]);

function norm(s) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function slugify(s) {
  return norm(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

// Leer todas las claves SVG definidas en ProductGlyph + glyphs/*.tsx
const svgFiles = [
  'src/components/ui/ProductGlyph.tsx',
  'src/components/ui/glyphs/dairyAndMeatGlyphs.tsx',
  'src/components/ui/glyphs/pantryAndProduceGlyphs.tsx',
  'src/components/ui/glyphs/homeAndCareGlyphs.tsx',
];
const validSvgs = new Set();
for (const file of svgFiles) {
  const src = fs.readFileSync(file, 'utf8');
  for (const m of src.matchAll(/^\s*'([a-z0-9-]+)':\s*\{/gm)) {
    validSvgs.add(`svg:${m[1]}`);
  }
}

/**
 * Asigna icono con coherencia visual estricta (tipo, corte, formato y color real).
 */
function pickIcon(cat, rawName) {
  const n = norm(rawName);
  const has = (re) => re.test(n);

  // === 1. FRUTAS & VEGETALES ===
  if (cat === 'frutas_vegetales') {
    if (has(/manzana roja/)) return '🍎';
    if (has(/manzana verde/)) return '🍏';
    if (has(/platano macho \(verde\)/)) return 'svg:platano-verde';
    if (has(/platano macho \(maduro\)/)) return 'svg:platano-maduro';
    if (has(/platano|banana|cambur/)) return '🍌';
    if (has(/mandarina/)) return '🍊';
    if (has(/naranja/)) return '🍊';
    if (has(/pomelo/)) return '🍊';
    if (has(/\blima\b/)) return 'svg:lima';
    if (has(/limon/)) return '🍋';
    if (has(/aguacate/)) return '🥑';
    if (has(/fresa/)) return '🍓';
    if (has(/uva blanca/)) return 'svg:uva-blanca';
    if (has(/uva morada/)) return '🍇';
    if (has(/pina/)) return '🍍';
    if (has(/mango/)) return '🥭';
    if (has(/sandia|patilla/)) return '🍉';
    if (has(/melon/)) return '🍈';
    if (has(/pera/)) return '🍐';
    if (has(/melocoton|durazno|nectarina|paraguayo/)) return '🍑';
    if (has(/cereza/)) return '🍒';
    if (has(/arandano/)) return '🫐';
    if (has(/frambuesa/)) return 'svg:frambuesa';
    if (has(/\bmora\b/)) return 'svg:mora';
    if (has(/kiwi/)) return '🥝';
    if (has(/coco/)) return '🥥';
    if (has(/papaya|lechosa/)) return 'svg:lechosa';
    if (has(/maracuya|parchita|uchuva|lulo/)) return 'svg:parchita';
    if (has(/guayaba|feijoa|pomarrosa/)) return 'svg:guayaba';
    if (has(/granada/)) return 'svg:granada';
    if (has(/ciruela|higo|caimito|mamey/)) return '🍑';
    if (has(/chirimoya|guanabana/)) return 'svg:guayaba';
    if (has(/nispero|kaki|tamarindo|mamoncillo|merey/)) return '🥭';
    if (has(/tomate cherry/)) return 'svg:tomate-cherry';
    if (has(/tomate verde/)) return 'svg:tomate-verde';
    if (has(/tomate/)) return '🍅';
    if (has(/patata|papa\b/)) return '🥔';
    if (has(/boniato|batata/)) return '🍠';
    if (has(/yuca/)) return 'svg:yuca';
    if (has(/name|ocumo|malanga|nabo|chirivia|salsifi/)) return 'svg:yuca';
    if (has(/cebolla morada/)) return 'svg:cebolla-morada';
    if (has(/cebolleta|cebollin|puerro|cebolla tierna/)) return 'svg:cebollin';
    if (has(/cebolla|chalota/)) return 'svg:cebolla-blanca';
    if (has(/\bajo\b/)) return '🧄';
    if (has(/pimiento rojo|piquillo/)) return 'svg:pimiento-rojo';
    if (has(/pimiento verde|padron|aji dulce/)) return 'svg:pimiento-verde';
    if (has(/pimiento amarillo/)) return 'svg:pimiento-amarillo';
    if (has(/aji picante|chile|jalapeno|guindilla/)) return '🌶️';
    if (has(/zanahoria/)) return '🥕';
    if (has(/calabacin|okra|quimbombo/)) return 'svg:calabacin';
    if (has(/pepino|chayote/)) return '🥒';
    if (has(/berenjena/)) return '🍆';
    if (has(/calabaza|auyama/)) return '🎃';
    if (has(/lombarda/)) return 'svg:lombarda';
    if (has(/brocoli|bimi/)) return '🥦';
    if (has(/coliflor/)) return 'svg:coliflor';
    if (has(/judias verdes|guisantes/)) return 'svg:guisantes-judias';
    if (has(/maiz|mazorca/)) return '🌽';
    if (has(/champinon|seta|portobello/)) return '🍄';
    if (has(/esparrago blanco/)) return 'svg:esparrago-blanco';
    if (has(/esparrago/)) return 'svg:esparrago-verde';
    if (has(/alcachofa/)) return 'svg:alcachofa';
    if (has(/remolacha/)) return 'svg:remolacha';
    if (has(/rabano/)) return 'svg:rabano';
    if (has(/jengibre|curcuma/)) return 'svg:jengibre';
    if (has(/hojas de platano/)) return 'svg:hojas-platano';
    if (has(/cilantro|perejil|albahaca|hierbabuena|menta|romero|tomillo|oregano|eneldo/)) return 'svg:cilantro';
    if (has(/lechuga|cogollo|canonigo|rucula|espinaca|acelga|repollo|col\b|coles|pak choi|hinojo|endibia|berro|grelo|apio/)) return '🥬';
    return '🥗';
  }

  // === 2. PAN & PASTELES ===
  if (cat === 'pan_pasteles') {
    if (has(/pan de molde integral|centeno|semillas/)) return 'svg:pan-molde-integral';
    if (has(/pan de molde|sin corteza|sandwich/)) return 'svg:pan-molde';
    if (has(/pan de hamburguesa|brioche|mollete/)) return 'svg:pan-hamburguesa';
    if (has(/pan de perrito/)) return 'svg:pan-barra';
    if (has(/baguette|barra de pan|canilla|pan de jamon|pan gallego|ciabatta|chapata|pan de ajo|pan campesino|pan sobado|pan andino|pan siciliano|pan cristal/)) return 'svg:pan-barra';
    if (has(/pan de pueblo|hogaza|focaccia|pan sin gluten|pan de coco/)) return '🍞';
    if (has(/pan rallado|panko/)) return 'svg:pan-rallado';
    if (has(/biscote|pan tostado|pico|colin|regana/)) return 'svg:pan-tostado';
    if (has(/tortilla|pan pita|pan arabe|lavash/)) return 'svg:tortilla-wrap';
    if (has(/tequeno/)) return 'svg:tequenos';
    if (has(/croissant|cachito|golfeado|ensaimada|napolitana|bollo prenao/)) return '🥐';
    if (has(/palmera|palmerita/)) return '🥨';
    if (has(/donut|rosquilla/)) return '🍩';
    if (has(/magdalena|muffin|sobao|besito|polvorosa|catalina/)) return '🧁';
    if (has(/bizcocho|tarta|pastel|tres leches|torta negra|roscon|base de tarta/)) return '🍰';
    if (has(/masa|oblea|empanada gallega/)) return 'svg:masa-fresca';
    if (has(/churro|porra/)) return 'svg:churros';
    if (has(/gofre/)) return '🧇';
    if (has(/crepe|panqueca/)) return '🥞';
    return 'svg:pan-barra';
  }

  // === 3. LECHE & QUESO (REGLA ESTRICTA DE COLOR Y FORMATO) ===
  if (cat === 'leche_queso') {
    // Primero: QUESOS (orden crítico: rallados > lonchas > blancos > curados/amarillos)
    if (has(/queso.*parmesano.*rallad|queso.*pecorino.*rallad|queso rallado para pasta/)) return 'svg:queso-parmesano-rallado';
    if (has(/queso.*cheddar.*rallad/)) return 'svg:queso-cheddar-rallado';
    if (has(/queso.*rallad/)) return 'svg:queso-rallado';
    if (has(/queso.*cheddar.*loncha/)) return 'svg:queso-lonchas-cheddar';
    if (has(/queso.*loncha/)) return 'svg:queso-lonchas-amarillo';
    if (has(/queso.*(mano|telita|guayanes)/)) return 'svg:queso-mano';
    if (has(/queso.*(blanco|llanero|palmita|costeno|paisa|de ano|santa barbara)/)) return 'svg:queso-blanco';
    if (has(/queso.*(mozzarella|burrata)/)) return 'svg:queso-mozzarella';
    if (has(/queso.*(fresco|burgos|ricotta|requeson|latino|quark|halloumi|paneer)/)) return 'svg:queso-fresco';
    if (has(/queso.*(crema|untar|mascarpone)/)) return 'svg:queso-crema';
    if (has(/queso.*feta/)) return 'svg:queso-feta';
    if (has(/queso.*cabra/)) return 'svg:queso-cabra';
    if (has(/queso.*(brie|camembert)/)) return 'svg:queso-brie';
    if (has(/queso.*azul|roquefort/)) return 'svg:queso-azul';
    if (has(/queso.*(parmesano|pecorino|grana padano)/)) return 'svg:queso-parmesano';
    if (has(/queso.*(edam|gouda|mimolette)/)) return 'svg:queso-bola-roja';
    if (has(/queso.*cheddar/)) return 'svg:queso-lonchas-cheddar';
    if (has(/queso.*havarti/)) return 'svg:queso-lonchas-amarillo';
    if (has(/queso.*(emmental|maasdam|raclette|fondue)/)) return 'svg:queso-agujeros';
    if (has(/queso.*provolone/)) return 'svg:queso-provolone';
    if (has(/quesitos|porciones/)) return 'svg:quesitos-porciones';
    if (has(/queso.*(manchego|curado|semicurado|tierno)/)) return 'svg:queso-manchego';

    // Leches, bebidas vegetales, huevos, yogures y postres
    if (has(/leche condensada/)) return 'svg:leche-condensada';
    if (has(/leche evaporada/)) return 'svg:leche-evaporada';
    if (has(/leche en polvo/)) return 'svg:leche-polvo';
    if (has(/leche fresca/)) return 'svg:leche-fresca';
    if (has(/leche sin lactosa/)) return 'svg:leche-sin-lactosa';
    if (has(/leche entera/)) return 'svg:leche-entera';
    if (has(/leche semidesnatada/)) return 'svg:leche-semi';
    if (has(/leche desnatada/)) return 'svg:leche-desnatada';
    if (has(/bebida de (avena|almendra|soja|coco)/)) return 'svg:bebida-vegetal';
    if (has(/batido de chocolate/)) return 'svg:batido-choco';
    if (has(/batido de fresa|vainilla/)) return 'svg:batido-fresa';
    if (has(/claras de huevo/)) return 'svg:claras-huevo';
    if (has(/huevos/)) return 'svg:huevos-carton';
    if (has(/mantequilla/)) return 'svg:mantequilla-bloque';
    if (has(/margarina/)) return 'svg:margarina-tarrina';
    if (has(/nata agria|creme fraiche|crema agria|suero|natilla venezolana/)) return 'svg:crema-agria';
    if (has(/nata para/)) return 'svg:nata';
    if (has(/kefir/)) return 'svg:kefir';
    if (has(/yogur griego/)) return 'svg:yogur-griego';
    if (has(/yogur liquido/)) return 'svg:yogur-bebible';
    if (has(/yogur/)) return 'svg:yogur';
    if (has(/flan|quesillo|natillas/)) return 'svg:flan-quesillo';
    if (has(/arroz con leche/)) return 'svg:arroz-con-leche';
    if (has(/mousse/)) return 'svg:mousse-choco';
    if (has(/cuajada/)) return 'svg:queso-fresco';
    return 'svg:leche-entera';
  }

  // === 4. CARNE & PESCADO (REGLA ESTRICTA DE CORTE Y ESPECIE) ===
  if (cat === 'carne_pescado') {
    if (has(/carne (picada|molida).*(pollo|pavo)/)) return 'svg:carne-picada-ave';
    if (has(/carne (picada|molida)/)) return 'svg:carne-picada';
    if (has(/hamburguesa/)) return 'svg:hamburguesa-cruda';
    if (has(/diablito|jamon endiablado/)) return 'svg:diablitos';
    if (has(/pate|foie/)) return 'svg:pate-tarro';
    if (has(/jamon serrano|iberico|cecina|lacon/)) return 'svg:jamon-serrano';
    if (has(/jamon cocido|york|pavo en lonchas|jamon de pavo|mortadela|cabeza de jabali/)) return 'svg:jamon-york';
    if (has(/bacon|tocineta|panceta/)) return 'svg:bacon-tiras';
    if (has(/morcilla/)) return 'svg:morcilla';
    if (has(/chorizo|chistorra|butifarra|sobrasada/)) return 'svg:chorizo';
    if (has(/salchichas frescas/)) return 'svg:salchicha-fresca';
    if (has(/salchichas.*(frankfurt|viena)|botillo/)) return 'svg:salchicha-frankfurt';
    if (has(/salchichon|fuet|longaniza|lomo embuchado|salami|pepperoni/)) return 'svg:fuet-salchichon';

    // Pescados y mariscos (solo especies de pescado/marisco)
    if (has(/caviar|huevas/)) return 'svg:caviar-tarro';
    if (has(/surimi|palitos de cangrejo|gulas/)) return 'svg:surimi-gulas';
    if (has(/gamba|langostino|camaron|carabinero|cigala/)) return 'svg:gamba-langostino';
    if (has(/pulpo/)) return 'svg:pulpo';
    if (has(/calamar|sepia|choco/)) return 'svg:calamar-sepia';
    if (has(/mejillon|almeja|berberecho|navaja|zamburina|vieira|bigaro|centollo|necora/)) return 'svg:mejillon-almeja';
    if (has(/salmon/)) return 'svg:salmon-lomo';
    if (has(/sardina|boqueron|caballa|jurel|chicharro/)) return 'svg:pescado-pequeno';
    if (has(/merluza.*(filete|rodaja)|bacalao|atun|bonito|emperador|pez espada|rape|cazon|panga|tilapia/)) return 'svg:pescado-filete';
    if (has(/merluza|dorada|lubina|trucha|rodaballo|gallo|lenguado|corvina|pargo/)) return 'svg:pescado-entero';

    // Aves
    if (has(/alitas/)) return 'svg:pollo-alitas';
    if (has(/muslo|contramuslo|jamoncito/)) return 'svg:pollo-muslo';
    if (has(/pechuga|pavo \(pechuga|desmechar/)) return 'svg:pollo-pechuga';
    if (has(/pollo entero|gallina|codorniz|pato|conejo/)) return 'svg:pollo-entero';
    if (has(/pollo troceado|higado de pollo|molleja|carcasa/)) return 'svg:pollo-troceado';

    // Cortes vacunos y cerdo
    if (has(/ossobuco|morcillo|tuetano|huesos de cana/)) return 'svg:ossobuco';
    if (has(/costilla|asado de tira/)) return 'svg:costillas';
    if (has(/chuleton|entrecot|chuleta/)) return 'svg:chuleton-hueso';
    if (has(/pincho/)) return 'svg:pincho-moruno';
    if (has(/pernil|paleta|cordero|muchacho redondo/)) return 'svg:pernil-asado';
    if (has(/guisar|estofado|carrillera|rabo|callo|mondongo|tripa|chinchulin|oreja|morro|manita|higado|lengua/)) return 'svg:carne-guisar';
    return 'svg:filete-carne';
  }

  // === 5. INGREDIENTES & ESPECIAS ===
  if (cat === 'ingredientes_especias') {
    if (has(/aceite en spray/)) return 'svg:aceite-spray';
    if (has(/aceite de oliva/)) return 'svg:aceite-oliva';
    if (has(/aceite/)) return 'svg:aceite-girasol';
    if (has(/vinagre/)) return 'svg:vinagre';
    if (has(/\bsal\b/)) return 'svg:sal-bote';
    if (has(/azucar glas/)) return 'svg:azucar-glas';
    if (has(/azucar moreno|azucar de coco|papelon|panela|melaza/)) return 'svg:azucar-moreno';
    if (has(/azucar|edulcorante|estevia|glucosa/)) return 'svg:azucar';
    if (has(/miel|sirope de agave|sirope de arce/)) return '🍯';
    if (has(/mayonesa|alioli|salsa ajo|tartara|cesar|ranch|bechamel|holandesa/)) return 'svg:mayonesa';
    if (has(/ketchup|tomate frito|tomate triturado|tomate concentrado|pasta de tomate|sofrito|bolonesa|arrabbiata|napolitana|brava|rikiti/)) return 'svg:tomate-frito';
    if (has(/mostaza/)) return 'svg:mostaza';
    if (has(/barbacoa|bbq|hoisin|ostras|pescado/)) return 'svg:salsa-bbq';
    if (has(/soja|inglesa|worcestershire|teriyaki/)) return 'svg:salsa-soja';
    if (has(/picante|tabasco|sriracha|mojo picon/)) return 'svg:salsa-picante';
    if (has(/pesto|guasacaca|chimichurri|romesco/)) return 'svg:guasacaca-chimichurri';
    if (has(/salsa carbonara|salsa tahini/)) return 'svg:salsa-blanca';
    if (has(/mermelada|cabello de angel/)) return 'svg:mermelada';
    if (has(/crema de cacahuete|tahini/)) return 'svg:crema-mani';
    if (has(/pastillas de caldo|avecrem|maggi|caldo en polvo/)) return 'svg:caldo-cubito';
    if (has(/caldo/)) return 'svg:caldo-brick';
    if (has(/atun|sardina|bonito|caballa|melva|ventresca|anchoa/)) return 'svg:atun-lata';
    if (has(/aceituna|alcaparra|pepinillo|encurtido|alcaparras|alubias cocidas|garbanzos cocidos|lentejas cocidas|esparrago|alcachofa|piquillo/)) return 'svg:conserva-tarro';
    if (has(/en lata|mejillones|berberechos|almejas|chipirones|maiz dulce|guisantes|champinones|palmitos|leche de coco|caraotas negras en lata/)) return 'svg:conserva-lata';
    if (has(/pimienta/)) return 'svg:pimienta';
    if (has(/oregano|tomillo|romero|laurel|perejil|cilantro|albahaca|hierbas|eneldo|estragon|salvia|hierba luisa/)) return 'svg:especia-hierba';
    if (has(/ajo|cebolla|pimenton|onoto|achiote|comino|curry|curcuma|jengibre|canela|nuez moscada|clavo|cayena|sazonador|colorante|azafran|cardamomo|garam|ras el hanout|za'atar|sumac|anís|adobo/)) return 'svg:especia-frasco';
    if (has(/harina/)) return 'svg:harina-trigo';
    if (has(/maicena|levadura|bicarbonato|gelatina/)) return 'svg:levadura-sobre';
    if (has(/cacao|chocolate para fundir|fideos de chocolate|sprinkles/)) return 'svg:cacao-polvo';
    if (has(/vainilla|almendra|azahar/)) return 'svg:especia-frasco';
    if (has(/pasas|ciruelas|fruta escarchada/)) return 'svg:frutos-secos';
    if (has(/base de pizza/)) return 'svg:masa-fresca';
    return 'svg:especia-frasco';
  }

  // === 6. CONGELADOS & CONVENIENCIA ===
  if (cat === 'congelados_conveniencia') {
    if (has(/hielo/)) return 'svg:hielo-bolsa';
    if (has(/patatas|yuca|tostones/)) return 'svg:patatas-congeladas';
    if (has(/tequeno/)) return 'svg:tequenos';
    if (has(/cachapa/)) return 'svg:cachapa';
    if (has(/empanada|empanadilla|pastelito|arepa|hallaca|hallaquita|croqueta|nugget|alitas|san jacobo|finger|aros de cebolla|gyoza|rollito|flamenquin|lomo empanado|calamares|choco frito|pechugas|berenjena|pimiento/)) return 'svg:croquetas-fritos';
    if (has(/pizza/)) return 'svg:pizza-congelada';
    if (has(/helado \(tarrina\)/)) return 'svg:helado-tarrina';
    if (has(/helados individuales|polo/)) return 'svg:helado-polo';
    if (has(/pescado|salmon|merluza|boquerones|gamba|langostino|calamar|paella/)) return 'svg:pescado-congelado';
    if (has(/verduras|espinacas|brocoli|judias|guisantes|ensaladilla|ajo picado|edamame|maiz|cebolla|perejil|frutos rojos|pulpa de fruta/)) return 'svg:verduras-congeladas';
    if (has(/hummus|guacamole/)) return 'svg:hummus-guacamole';
    if (has(/gazpacho|salmorejo/)) return 'svg:gazpacho-botella';
    if (has(/ensalada/)) return 'svg:ensalada-bolsa';
    if (has(/sushi/)) return '🍣';
    if (has(/sandwich|wrap/)) return '🥪';
    return 'svg:plato-preparado';
  }

  // === 7. CEREALES & PASTA ===
  if (cat === 'cereales_pasta') {
    if (has(/harina pan \(maiz amarillo\)|dulce|cachapa|fororo|maiz pilado/)) return 'svg:harina-pan-amarilla';
    if (has(/harina pan|harina juana|harina de maiz/)) return 'svg:harina-pan';
    if (has(/avena/)) return 'svg:avena';
    if (has(/arroz integral|arroz salvaje|quinoa|bulgur|cuscus/)) return 'svg:arroz-integral';
    if (has(/arroz/)) return 'svg:arroz-bolsa';
    if (has(/caraotas negras/)) return 'svg:caraotas';
    if (has(/alubia|lenteja|garbanzo|arveja|guisante|haba|soja texturizada/)) return 'svg:legumbres-secas';
    if (has(/espagueti|tallarin|tagliatelle|fideos \(finos|laminas/)) return 'svg:pasta-larga';
    if (has(/fideos chinos|ramen|arroz|udon|soba|cristal|instantaneo|sopa de sobre/)) return 'svg:fideos-orientales';
    if (has(/ravioli|tortellini|noqui|gnocchi/)) return 'svg:pasta-fresca';
    if (has(/macarron|penne|espiral|fusilli|fideua|tiburon|codito|pasta integral|rigatoni|farfalle|orecchiette|conchita|estrellita|maravilla|letra/)) return 'svg:pasta-corta';
    if (has(/cereales|muesli|granola|pure de patatas/)) return 'svg:cereales-caja';
    if (has(/semilla|salvado|germen/)) return 'svg:semillas-bolsa';
    return 'svg:arroz-bolsa';
  }

  // === 8. APERITIVOS & DULCES ===
  if (cat === 'aperitivos_dulces') {
    if (has(/patatas|platanito|toston|boniato|yuca frita|ruffles/)) return 'svg:patatas-bolsa';
    if (has(/dorito|nacho|totopo|cheeto|gusanito|boliqueso|frito|kiko|pepito|cheese tris|torcido|palomita|cotufa/)) return 'svg:nachos-bolsa';
    if (has(/almendra|nuez|nueces|anacardo|cacahuete|mani|pistacho|avellana|pipa|mix de frutos|datil|castana|ciruela|orejon|higo|mango deshidr|arandano deshidr|coco rallado|maiz gigante|altramuz/)) return 'svg:frutos-secos';
    if (has(/aceituna/)) return 'svg:conserva-tarro';
    if (has(/crema de cacao|nutella|nocilla/)) return 'svg:crema-cacao';
    if (has(/cacao soluble|colacao|nesquik|toddy/)) return 'svg:cacao-polvo';
    if (has(/dulce de leche|arequipe/)) return 'svg:dulce-leche';
    if (has(/leche condensada/)) return 'svg:leche-condensada';
    if (has(/chocolate blanco/)) return 'svg:tableta-choco-blanco';
    if (has(/chocolate negro/)) return 'svg:tableta-choco-negro';
    if (has(/chocolate con leche|chocolatina|bombon|lacasito|dandy|barrita/)) return 'svg:tableta-choco-leche';
    if (has(/oreo|principe|galletas.*choco|susy|flips|filipinos|choco crispies|gofres de chocolate/)) return 'svg:galletas-choco';
    if (has(/galleta|oblea|barquillo|pirulin|samba|cocosette|cracker|tortita|pretzel|rosquilleta|riesquita/)) return 'svg:galletas-paquete';
    if (has(/chicle|caramelo|gominola|chuche|nube|regaliz|piruleta|turron|polvoron|mantecado|mazapan|bocadillo|pestino|torrija|gofre/)) return 'svg:chuches-gominolas';
    return 'svg:galletas-paquete';
  }

  // === 9. BEBIDAS ===
  if (cat === 'bebidas') {
    if (has(/agua con gas|agua tonica|tonica|ginger ale/)) return 'svg:agua-con-gas';
    if (has(/agua mineral|agua con sabor|agua de coco/)) return 'svg:agua-garrafon';
    if (has(/malta|maltin/)) return 'svg:maltin';
    if (has(/papelon/)) return 'svg:papelon';
    if (has(/coca-cola|cola|frescolita|kolita/)) return 'svg:refresco-cola';
    if (has(/fanta|naranja|trina|bitter kas/)) return 'svg:refresco-naranja';
    if (has(/limon|sprite|7up|chinotto|refresco de manzana/)) return 'svg:refresco-limon';
    if (has(/isotonica|aquarius|gatorade|energetica|red bull|monster|batido de proteina/)) return 'svg:bebida-isotonica';
    if (has(/zumo|hit|rica|yukery|mosto|chicha|horchata|sirope|nestea|te helado/)) return 'svg:zumo-brick';
    if (has(/capsula/)) return 'svg:cafe-capsulas';
    if (has(/cafe/)) return 'svg:cafe-molido';
    if (has(/te |manzanilla|infusion|rooibos|mate|achicoria/)) return 'svg:te-infusion';
    if (has(/cerveza|radler/)) return 'svg:cerveza-lata';
    if (has(/vino tinto|tinto de verano|sangria|vermut|pedro ximenez|vino dulce/)) return 'svg:vino-tinto';
    if (has(/vino blanco|rosado|cava|champan|prosecco|sidra|manzanilla \/ fino/)) return 'svg:vino-blanco';
    if (has(/ron|whisky|ginebra|vodka|tequila|licor|anis|aperol|campari|pacharan|limoncello|baileys|aguardiente|pisco|mezcal|cocuy|ponche/)) return 'svg:licor-botella';
    return 'svg:agua-garrafon';
  }

  // === 10. HOGAR ===
  if (cat === 'hogar') {
    if (has(/papel higienico|panuelos/)) return 'svg:papel-higienico';
    if (has(/papel de cocina/)) return 'svg:papel-cocina';
    if (has(/servilleta/)) return 'svg:servilletas';
    if (has(/papel de horno|vegetal/)) return 'svg:papel-horno';
    if (has(/papel de aluminio/)) return 'svg:aluminio-film';
    if (has(/papel film/)) return 'svg:papel-film';
    if (has(/bolsas de basura/)) return 'svg:bolsas-basura';
    if (has(/bolsas de congelacion|zip|lavadora/)) return 'svg:bolsas-zip';
    if (has(/pastillas de lavavajillas|abrillantador|sal para lavavajillas/)) return 'svg:pastillas-lavavajillas';
    if (has(/lavavajillas a mano|fairy/)) return 'svg:lavavajillas-mano';
    if (has(/detergente.*capsula|perlas/)) return 'svg:detergente-capsulas';
    if (has(/detergente/)) return 'svg:detergente';
    if (has(/suavizante|desinfectante textil|sanytol/)) return 'svg:suavizante';
    if (has(/lejia|blanqueador|amoniaco|desatascador/)) return 'svg:cloro';
    if (has(/limpiacristales|pantallas|aire comprimido/)) return 'svg:limpiavidrios';
    if (has(/fregasuelos|parquet|tarima|marmol|piedra|muebles/)) return 'svg:fregasuelos';
    if (has(/gel wc|bano|antical|ambientador wc/)) return 'svg:gel-wc';
    if (has(/desengrasante|kh-7|vitroceramica|horno|multiusos|quitamanchas|acero|alfombra|colchon|vinagre de limpieza|alcohol de limpieza/)) return 'svg:spray-limpiador';
    if (has(/estropajo|esponja|cepillo para platos/)) return 'svg:estropajo';
    if (has(/bayeta|gamuza|plumero/)) return 'svg:bayeta';
    if (has(/fregona|mopa|escoba|cubo|cepillo de barrer|cepillo de wc/)) return 'svg:fregona';
    if (has(/guantes/)) return 'svg:guantes-goma';
    if (has(/ambientador|velas|incienso|insecticida|antihumedad/)) return 'svg:ambientador-hogar';
    if (has(/pilas|bombillas/)) return 'svg:pilas-bombilla';
    if (has(/tupper|botella|filtro|platos|pajita|palillo|brocheta/)) return 'svg:tupper-botella';
    return 'svg:papeleria-cinta';
  }

  // === 11. ASEO & SALUD ===
  if (cat === 'aseo_salud') {
    if (has(/champu|tinte|secador/)) return 'svg:champu';
    if (has(/acondicionador|mascarilla para el pelo|aceite para el pelo|protector termico|fijador|cera \/ gomina|laca/)) return 'svg:acondicionador-pelo';
    if (has(/gel de ducha|espuma de manos/)) return 'svg:gel-ducha';
    if (has(/jabon de manos/)) return 'svg:jabon-manos';
    if (has(/desodorante/)) return 'svg:desodorante';
    if (has(/protector solar|aftersun|autobronceador/)) return 'svg:protector-solar';
    if (has(/serum|contorno|tonico|agua termal|exfoliante/)) return 'svg:serum-facial';
    if (has(/balsamo labial/)) return 'svg:balsamo-labial';
    if (has(/perfume|colonia/)) return 'svg:perfume-frasco';
    if (has(/afeitar|cuchilla|aftershave|maquinilla|depilar|depilatoria/)) return 'svg:afeitado-cuchilla';
    if (has(/pasta de dientes|blanqueador dental/)) return 'svg:pasta-dental';
    if (has(/cepillo de dientes|interdental|hilo dental|seda dental|enjuague|irrigador|spray bucal/)) return 'svg:cepillo-dientes';
    if (has(/compresa|salvaslip|tampon|copa menstrual|gel intimo/)) return 'svg:toallas-fem';
    if (has(/toallitas/)) return 'svg:toallitas';
    if (has(/disco|algodon|bastoncillo/)) return 'svg:algodon-discos';
    if (has(/gel hidroalcoholico/)) return 'svg:gel-hidro';
    if (has(/termometro/)) return 'svg:termometro';
    if (has(/betadine|clorhexidina|alcohol sanitario|antiseptico/)) return 'svg:antiseptico';
    if (has(/colirio|lentillas|gotas para los oidos/)) return 'svg:colirio';
    if (has(/spray marino|gotas nasales|suero fisiologico/)) return 'svg:spray-nasal';
    if (has(/jarabe/)) return 'svg:jarabe';
    if (has(/vitamina|suplemento|melatonina|infusion relajante/)) return 'svg:vitaminas';
    if (has(/ibuprofeno|paracetamol|omeprazol|antihistaminico|caramelos para la garganta|pastillero|prueba/)) return 'svg:analgesico';
    if (has(/tirita|aposito|gasa|venda|esparadrapo|mascarilla|tapon/)) return 'svg:tiritas-botiquin';
    if (has(/pomada|crema cicatrizante/)) return 'svg:pomada-tubo';
    return 'svg:crema-piel';
  }

  // === 12. PRODUCTOS PARA MASCOTAS ===
  if (cat === 'mascotas') {
    if (has(/comida humeda para gato/)) return 'svg:comida-humeda-gato';
    if (has(/comida humeda|liofilizada|aceite de salmon/)) return 'svg:comida-humeda-perro';
    if (has(/pienso para gato|malte|hierba gatera|rascador/)) return 'svg:gatarina';
    if (has(/pienso para perro|comida para peces|comida para pajaros|heno/)) return 'svg:perrarina';
    if (has(/arena|pala para arena/)) return 'svg:arena-gato';
    if (has(/bolsas para excrementos|empapadores/)) return 'svg:bolsas-caca';
    if (has(/snack|premio|hueso|mordedor/)) return 'svg:snacks-mascota';
    if (has(/antiparasitario|condroprotector/)) return 'svg:antiparasitario';
    if (has(/champu|toallitas|pasta dental|cepillo|limpiador|balsamo|spray educador/)) return 'svg:champu-mascota';
    return 'svg:accesorio-mascota';
  }

  // === 13. JARDÍN & HOGAR ===
  if (cat === 'jardin_hogar') {
    if (has(/sustrato|abono|fertilizante|humus|perlita|arcilla|piedra|semilla|insecticida|fungicida|cemento|aguaplast/)) return 'svg:sustrato-abono';
    if (has(/maceta|planta|flores|tutor|malla|cesped/)) return 'svg:maceta-planta';
    if (has(/regadera|manguera|pistola|aspersor/)) return 'svg:regadera-riego';
    if (has(/carbon|lena|pastillas de encendido/)) return 'svg:carbon-barbacoa';
    if (has(/pintura|brocha|rodillo|silicona|masilla|lija/)) return 'svg:pintura-rodillo';
    if (has(/coche|limpiaparabrisas|anticongelante|limpiallantas/)) return 'svg:coche-cuidado';
    if (has(/alargador|regleta|enchufe|adaptador/)) return 'svg:regleta-enchufe';
    return 'svg:herramientas-bricolaje';
  }

  return '🛒';
}

function buildTags(rawName, cat) {
  const n = norm(rawName);
  const parts = n
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !['con', 'sin', 'para', 'del', 'las', 'los', 'una', 'uno', 'tipo'].includes(w));
  const unique = [...new Set(parts)].slice(0, 6);
  if (cat === 'mascotas' && n.includes('perro')) {
    unique.push('beni', 'benito');
  }
  return unique;
}

const raw = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));
const seenIds = new Set();
const seenNames = new Set();
const rows = [];
const perCat = {};

for (const [jsonCat, items] of Object.entries(raw)) {
  const catId = CATEGORY_MAP[jsonCat];
  if (!catId) {
    throw new Error(`Categoría desconocida en JSON: ${jsonCat}`);
  }
  perCat[catId] = 0;

  for (const name of items) {
    const cleanName = name.trim();
    const normKey = `${catId}::${norm(cleanName)}`;
    if (EXCLUDE_KEYS.has(normKey)) continue;

    const globalNameKey = norm(cleanName);
    if (seenNames.has(globalNameKey)) {
      console.warn(`SKIP_DUP_NAME: ${catId} -> ${cleanName}`);
      continue;
    }
    seenNames.add(globalNameKey);

    let id = `cat-${catId.slice(0, 4)}-${slugify(cleanName)}`;
    let suffix = 2;
    while (seenIds.has(id)) {
      id = `cat-${catId.slice(0, 4)}-${slugify(cleanName)}-${suffix++}`;
    }
    seenIds.add(id);

    const emoji = pickIcon(catId, cleanName);
    if (emoji.startsWith('svg:') && !validSvgs.has(emoji)) {
      throw new Error(`SVG faltante: ${emoji} para "${cleanName}" (${catId})`);
    }

    const tags = buildTags(cleanName, catId);
    rows.push([id, cleanName, emoji, catId, tags]);
    perCat[catId]++;
  }
}

const lines = [
  "import type { ShoppingCategory } from '../types/nexo';",
  '',
  'export interface DefaultCatalogItem {',
  '  clientId: string;',
  '  name: string;',
  '  emoji: string;',
  '  category: ShoppingCategory;',
  '  note: string;',
  '  tags?: string[];',
  '}',
  '',
  'type CatalogTuple = readonly [string, string, string, ShoppingCategory, readonly string[]];',
  '',
  '/**',
  ' * Catálogo Bring v3 (generado desde catalogo_productos_bring-v3.json).',
  ` * ${rows.length} productos únicos en 13 categorías + "propios" reservada vacía.`,
  ' * Se almacena en tuplas compactas para mantener el bundle ligero y rápido.',
  ' */',
  'const RAW_CATALOG: readonly CatalogTuple[] = [',
  ...rows.map((r) => `  ${JSON.stringify(r)},`),
  '];',
  '',
  'export const DEFAULT_SHOPPING_CATALOG: DefaultCatalogItem[] = RAW_CATALOG.map(',
  '  ([clientId, name, emoji, category, tags]) => ({',
  '    clientId,',
  '    name,',
  '    emoji,',
  '    category,',
  "    note: '',",
  '    tags: [...tags],',
  '  })',
  ');',
  '',
];

fs.writeFileSync(OUT_PATH, lines.join('\n'), 'utf8');
console.log('CATALOG_GENERATED', {
  totalItems: rows.length,
  validSvgCount: validSvgs.size,
  perCat,
});
