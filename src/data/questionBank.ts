import type { Locale, QuestionCategory } from '../types/nexo';

export type QuestionInputType = 'single_choice' | 'text';

export interface BankQuestion {
  id: string;
  type: QuestionInputType;
  category: QuestionCategory;
  emoji: string;
  text: Record<Locale, string>;
  options?: Record<Locale, string[]>;
  placeholder?: Record<Locale, string>;
}

export const QUESTION_CATEGORY_LABELS: Record<QuestionCategory, Record<Locale, string>> = {
  comida: { 'es-VE': 'Comida y antojos', 'es-ES': 'Comida y antojos', en: 'Food & cravings' },
  gustos: { 'es-VE': 'Gustos y detalles', 'es-ES': 'Gustos y detalles', en: 'Tastes & gifts' },
  romance: { 'es-VE': 'Cariño y pareja', 'es-ES': 'Cariño y pareja', en: 'Love & connection' },
  suenos: { 'es-VE': 'Planes y sueños', 'es-ES': 'Planes y sueños', en: 'Plans & dreams' },
  trivia: { 'es-VE': 'Trivia divertida', 'es-ES': 'Trivia divertida', en: 'Fun trivia' },
  rutina: { 'es-VE': 'Día a día', 'es-ES': 'Día a día', en: 'Daily vibe' },
};

/**
 * Pool amplio de preguntas de selección simple (respuesta en 1 toque) y abiertas.
 * Nunca se muestra el total en la interfaz: los usuarios pueden responder todas las que quieran.
 */
export const QUESTION_BANK: BankQuestion[] = [
  // --- HOGAR (adapta planes, compras y recordatorios) ---
  {
    id: 'sc-household-pets',
    type: 'single_choice',
    category: 'rutina',
    emoji: '🐾',
    text: {
      'es-VE': '¿Tienen mascotas en casa actualmente?',
      'es-ES': '¿Tenéis mascotas en casa actualmente?',
      en: 'Do you currently have pets at home?',
    },
    options: {
      'es-VE': ['Sí, perro', 'Sí, gato', 'Varios / Otros', 'No por ahora'],
      'es-ES': ['Sí, perro', 'Sí, gato', 'Varios / Otros', 'No por ahora'],
      en: ['Yes, a dog', 'Yes, a cat', 'Multiple / Other', 'Not right now'],
    },
  },
  {
    id: 'sc-household-kids',
    type: 'single_choice',
    category: 'rutina',
    emoji: '👶',
    text: {
      'es-VE': '¿Tienen bebés o hijos en casa?',
      'es-ES': '¿Tenéis bebés o hijos en casa?',
      en: 'Do you have babies or kids at home?',
    },
    options: {
      'es-VE': ['Sí, bebé', 'Sí, niños', 'En camino', 'No por ahora'],
      'es-ES': ['Sí, bebé', 'Sí, niños', 'En camino', 'No por ahora'],
      en: ['Yes, a baby', 'Yes, kids', 'Expecting', 'Not right now'],
    },
  },
  // --- SELECCIÓN SIMPLE (rápidas) ---
  {
    id: 'sc-love-lang',
    type: 'single_choice',
    category: 'romance',
    emoji: '💛',
    text: {
      'es-VE': '¿Cómo sientes más el cariño de tu pareja?',
      'es-ES': '¿Cómo sientes más el cariño de tu pareja?',
      en: 'How do you feel most loved by your partner?',
    },
    options: {
      'es-VE': ['Tiempo de calidad', 'Abrazos y contacto', 'Palabras bonitas', 'Detalles o regalos', 'Ayuda en casa'],
      'es-ES': ['Tiempo de calidad', 'Abrazos y contacto', 'Palabras bonitas', 'Detalles o regalos', 'Ayuda en casa'],
      en: ['Quality time', 'Hugs & touch', 'Sweet words', 'Thoughtful gifts', 'Help around home'],
    },
  },
  {
    id: 'sc-ideal-plan',
    type: 'single_choice',
    category: 'suenos',
    emoji: '🌆',
    text: {
      'es-VE': '¿Qué plan prefieres para un viernes en la noche?',
      'es-ES': '¿Qué plan prefieres para un viernes por la noche?',
      en: 'What is your ideal Friday night plan?',
    },
    options: {
      'es-VE': ['Salir a cenar', 'Peli y manta en casa', 'Cocinar juntos', 'Salir con amigos'],
      'es-ES': ['Salir a cenar', 'Peli y manta en casa', 'Cocinar juntos', 'Salir con amigos'],
      en: ['Dinner out', 'Movie night in', 'Cook together', 'Hang with friends'],
    },
  },
  {
    id: 'sc-sweet-vs-salty',
    type: 'single_choice',
    category: 'comida',
    emoji: '🍿',
    text: {
      'es-VE': 'Cuando tienes un antojo, ¿qué gana siempre?',
      'es-ES': 'Cuando tienes un antojo, ¿qué gana siempre?',
      en: 'When a craving hits, what wins?',
    },
    options: {
      'es-VE': ['Algo dulce', 'Algo salado', 'Café o bebida fría', 'Fruta fresca'],
      'es-ES': ['Algo dulce', 'Algo salado', 'Café o bebida fría', 'Fruta fresca'],
      en: ['Something sweet', 'Something salty', 'Coffee or iced drink', 'Fresh fruit'],
    },
  },
  {
    id: 'sc-coffee-tea',
    type: 'single_choice',
    category: 'comida',
    emoji: '☕',
    text: {
      'es-VE': 'En la mañana, ¿qué bebida no puede faltar?',
      'es-ES': 'Por la mañana, ¿qué bebida no puede faltar?',
      en: 'In the morning, which drink is a must?',
    },
    options: {
      'es-VE': ['Café negro', 'Café con leche', 'Té / Matcha', 'Jugo natural', 'Solo agua'],
      'es-ES': ['Café solo', 'Café con leche', 'Té / Matcha', 'Zumo natural', 'Solo agua'],
      en: ['Black coffee', 'Latte / coffee & milk', 'Tea / Matcha', 'Fresh juice', 'Just water'],
    },
  },
  {
    id: 'sc-trip-vibe',
    type: 'single_choice',
    category: 'suenos',
    emoji: '✈️',
    text: {
      'es-VE': '¿Qué tipo de viaje te ilusiona más?',
      'es-ES': '¿Qué tipo de viaje te ilusiona más?',
      en: 'What kind of trip excites you most?',
    },
    options: {
      'es-VE': ['Playa y descanso', 'Montaña y frío', 'Ciudad y museos', 'Ruta en carro'],
      'es-ES': ['Playa y relax', 'Montaña y naturaleza', 'Ciudad y cultura', 'Ruta en coche'],
      en: ['Beach & relax', 'Mountains & cozy', 'City & food', 'Road trip'],
    },
  },
  {
    id: 'sc-bad-day',
    type: 'single_choice',
    category: 'romance',
    emoji: '🫂',
    text: {
      'es-VE': 'Si tuviste un día pesado, ¿qué prefieres?',
      'es-ES': 'Si has tenido un día duro, ¿qué prefieres?',
      en: 'After a hard day, what helps most?',
    },
    options: {
      'es-VE': ['Que me escuchen', 'Un abrazo y silencio', 'Que resuelvan la cena', 'Distraerme y reír'],
      'es-ES': ['Que me escuchen', 'Un abrazo y silencio', 'Que hagan la cena', 'Distraerme y reír'],
      en: ['Just vent & be heard', 'Hug and quiet', 'Handle dinner', 'Distraction & laughs'],
    },
  },
  {
    id: 'sc-movie-genre',
    type: 'single_choice',
    category: 'trivia',
    emoji: '🎬',
    text: {
      'es-VE': '¿Qué género de película eliges casi siempre?',
      'es-ES': '¿Qué género de película eliges casi siempre?',
      en: 'What movie genre do you usually pick?',
    },
    options: {
      'es-VE': ['Comedia', 'Acción / Sci-Fi', 'Drama / Romance', 'Suspenso / Terror', 'Documental'],
      'es-ES': ['Comedia', 'Acción / Sci-Fi', 'Drama / Romance', 'Suspense / Terror', 'Documental'],
      en: ['Comedy', 'Action / Sci-Fi', 'Drama / Romance', 'Thriller / Horror', 'Documentary'],
    },
  },
  {
    id: 'sc-sleep-type',
    type: 'single_choice',
    category: 'rutina',
    emoji: '🌙',
    text: {
      'es-VE': '¿Cuál es tu horario natural de energía?',
      'es-ES': '¿Cuál es tu horario natural de energía?',
      en: 'When is your natural energy peak?',
    },
    options: {
      'es-VE': ['De mañana temprano', 'Mediodía / Tarde', 'Nocturno total'],
      'es-ES': ['Muy de mañana', 'Mediodía / Tarde', 'Nocturno total'],
      en: ['Early morning', 'Midday / Afternoon', 'Night owl'],
    },
  },
  {
    id: 'sc-temp-pref',
    type: 'single_choice',
    category: 'rutina',
    emoji: '🌡️',
    text: {
      'es-VE': 'Para dormir, ¿cómo prefieres el cuarto?',
      'es-ES': 'Para dormir, ¿cómo prefieres la habitación?',
      en: 'How do you like the bedroom when sleeping?',
    },
    options: {
      'es-VE': ['Con frío y cobija', 'Clima templado', 'Calientico'],
      'es-ES': ['Con frío y nórdico', 'Templada', 'Calentita'],
      en: ['Cold & cozy blanket', 'Mild temperature', 'Warm'],
    },
  },
  {
    id: 'sc-surprise-type',
    type: 'single_choice',
    category: 'gustos',
    emoji: '🎁',
    text: {
      'es-VE': '¿Qué tipo de regalo disfrutas más recibir?',
      'es-ES': '¿Qué tipo de regalo disfrutas más recibir?',
      en: 'Which kind of gift do you enjoy most?',
    },
    options: {
      'es-VE': ['Una experiencia juntos', 'Algo útil que pedí', 'Ropa o accesorios', 'Comida o dulces', 'Carta o detalle hecho'],
      'es-ES': ['Una experiencia juntos', 'Algo práctico', 'Ropa o accesorios', 'Comida o dulces', 'Algo hecho a mano'],
      en: ['Shared experience', 'Practical item', 'Clothing / accessory', 'Food / treats', 'Handmade / letter'],
    },
  },
  {
    id: 'sc-gift-color',
    type: 'single_choice',
    category: 'gustos',
    emoji: '🎨',
    text: {
      'es-VE': '¿Qué paleta de colores va más contigo?',
      'es-ES': '¿Qué paleta de colores va más contigo?',
      en: 'Which color vibe fits you best?',
    },
    options: {
      'es-VE': ['Negro y neutros', 'Tierra (beige / oliva)', 'Azules y fríos', 'Tonos cálidos / pastel'],
      'es-ES': ['Negro y neutros', 'Tierra (beige / oliva)', 'Azules y fríos', 'Tonos cálidos / pastel'],
      en: ['Black & neutrals', 'Earthy (beige / olive)', 'Blues & cool tones', 'Warm / pastel'],
    },
  },
  {
    id: 'sc-flowers',
    type: 'single_choice',
    category: 'gustos',
    emoji: '💐',
    text: {
      'es-VE': '¿Qué prefieres para decorar o recibir de sorpresa?',
      'es-ES': '¿Qué prefieres para casa o recibir de sorpresa?',
      en: 'What do you prefer as a little home surprise?',
    },
    options: {
      'es-VE': ['Flores frescas', 'Una planta', 'Vela aromática', 'Prefiero comida/dulce'],
      'es-ES': ['Flores frescas', 'Una planta', 'Vela aromática', 'Prefiero comida/dulce'],
      en: ['Fresh flowers', 'A houseplant', 'Scented candle', 'Snacks over flowers'],
    },
  },
  {
    id: 'sc-chocolate',
    type: 'single_choice',
    category: 'comida',
    emoji: '🍫',
    text: {
      'es-VE': 'Si te compran chocolate, ¿cuál eliges?',
      'es-ES': 'Si te compran chocolate, ¿cuál eliges?',
      en: 'If someone brings you chocolate, which kind?',
    },
    options: {
      'es-VE': ['Oscuro (70%+)', 'Con leche', 'Blanco', 'Con avellanas / maní', 'Prefiero otro dulce'],
      'es-ES': ['Negro (70%+)', 'Con leche', 'Blanco', 'Con frutos secos', 'Prefiero otro dulce'],
      en: ['Dark (70%+)', 'Milk chocolate', 'White chocolate', 'With nuts', 'Another sweet'],
    },
  },
  {
    id: 'sc-breakfast',
    type: 'single_choice',
    category: 'comida',
    emoji: '🫓',
    text: {
      'es-VE': 'Desayuno ideal de domingo:',
      'es-ES': 'Desayuno ideal de domingo:',
      en: 'Dream Sunday breakfast:',
    },
    options: {
      'es-VE': ['Arepa con queso y perico', 'Panquecas con miel', 'Tostadas de aguacate', 'Cachapa o empanadas'],
      'es-ES': ['Tostadas de aguacate', 'Tortitas con miel', 'Cruasán y café', 'Huevos revueltos'],
      en: ['Pancakes & syrup', 'Avocado toast', 'Eggs & bacon', 'Pastries & latte'],
    },
  },
  {
    id: 'sc-fast-food',
    type: 'single_choice',
    category: 'comida',
    emoji: '🍕',
    text: {
      'es-VE': 'Noche de pedir comida, ¿cuál gana?',
      'es-ES': 'Noche de pedir a domicilio, ¿cuál gana?',
      en: 'Takeout night — which one wins?',
    },
    options: {
      'es-VE': ['Sushi', 'Pizza', 'Hamburguesa', 'Comida china / Thai', 'Arepas / Tequeños'],
      'es-ES': ['Sushi', 'Pizza', 'Hamburguesa', 'China / Thai', 'Tacos'],
      en: ['Sushi', 'Pizza', 'Burgers', 'Thai / Chinese', 'Tacos'],
    },
  },
  {
    id: 'sc-beach-pool',
    type: 'single_choice',
    category: 'trivia',
    emoji: '🏖️',
    text: {
      'es-VE': '¿Eres más de playa o de piscina?',
      'es-ES': '¿Eres más de playa o de piscina?',
      en: 'Beach or pool?',
    },
    options: {
      'es-VE': ['Playa siempre', 'Piscina', 'Depende del día', 'Prefiero sombra y aire'],
      'es-ES': ['Playa siempre', 'Piscina', 'Depende del día', 'Prefiero sombra y aire'],
      en: ['Always beach', 'Pool', 'Depends on the day', 'Shade & AC'],
    },
  },
  {
    id: 'sc-season',
    type: 'single_choice',
    category: 'trivia',
    emoji: '🌤️',
    text: {
      'es-VE': '¿Cuál es tu clima favorito?',
      'es-ES': '¿Cuál es tu estación favorita?',
      en: 'What is your favorite weather / season?',
    },
    options: {
      'es-VE': ['Sol y calor', 'Fresco de montaña', 'Días de lluvia'],
      'es-ES': ['Verano', 'Primavera', 'Otoño', 'Invierno'],
      en: ['Summer / Sunny', 'Spring', 'Fall / Cozy', 'Winter / Rainy'],
    },
  },
  {
    id: 'sc-pets',
    type: 'single_choice',
    category: 'trivia',
    emoji: '🐾',
    text: {
      'es-VE': 'En una casa futura, ¿mascotas?',
      'es-ES': 'En una casa futura, ¿mascotas?',
      en: 'Future home pets?',
    },
    options: {
      'es-VE': ['Perro', 'Gato', 'Ambos', 'Sin mascotas por ahora'],
      'es-ES': ['Perro', 'Gato', 'Ambos', 'Sin mascotas por ahora'],
      en: ['Dog', 'Cat', 'Both', 'No pets for now'],
    },
  },
  {
    id: 'sc-chore-hate',
    type: 'single_choice',
    category: 'rutina',
    emoji: '🧹',
    text: {
      'es-VE': '¿Qué tarea de casa te cuesta más hacer?',
      'es-ES': '¿Qué tarea de casa te da más pereza?',
      en: 'Which house chore do you dislike most?',
    },
    options: {
      'es-VE': ['Lavar platos', 'Doblar ropa', 'Limpiar baños', 'Barrer / Pasar coleto', 'Hacer mercado'],
      'es-ES': ['Fregar platos', 'Doblar ropa', 'Limpiar baños', 'Barrer / Fregar', 'Hacer la compra'],
      en: ['Dishes', 'Folding laundry', 'Bathrooms', 'Sweeping / mopping', 'Grocery run'],
    },
  },
  {
    id: 'sc-music-car',
    type: 'single_choice',
    category: 'trivia',
    emoji: '🎶',
    text: {
      'es-VE': 'En un viaje largo en carro, ¿qué ponemos?',
      'es-ES': 'En un viaje largo en coche, ¿qué ponemos?',
      en: 'On a long road trip, what plays?',
    },
    options: {
      'es-VE': ['Salsa / Música latina', 'Pop / Indie', 'Rock en español', 'Podcast / Charla', 'Reggaetón / Urbana'],
      'es-ES': ['Pop / Indie', 'Rumba / Latina', 'Rock español', 'Podcast / Charla', 'Urbana / Clásicos'],
      en: ['Pop / Indie', 'Latin / Salsa', 'Rock', 'Podcasts / Chat', 'Hip-hop / Throwbacks'],
    },
  },
  {
    id: 'sc-jewelry',
    type: 'single_choice',
    category: 'gustos',
    emoji: '✨',
    text: {
      'es-VE': 'En accesorios, ¿qué prefieres?',
      'es-ES': 'En accesorios, ¿qué prefieres?',
      en: 'For accessories, which do you prefer?',
    },
    options: {
      'es-VE': ['Dorado', 'Plateado', 'Cuero / Madera', 'Casi no uso accesorios'],
      'es-ES': ['Dorado', 'Plateado', 'Cuero / Madera', 'Casi no uso accesorios'],
      en: ['Gold', 'Silver', 'Leather / Minimal', 'Rarely wear any'],
    },
  },
  {
    id: 'sc-morning-talk',
    type: 'single_choice',
    category: 'rutina',
    emoji: '⏰',
    text: {
      'es-VE': 'Al despertarte, ¿cómo eres los primeros 20 min?',
      'es-ES': 'Al despertarte, ¿cómo eres los primeros 20 min?',
      en: 'The first 20 minutes after waking up:',
    },
    options: {
      'es-VE': ['Conversa y energía', 'Silencio hasta el café', 'Abrazos en la cama', 'Móvil y noticias'],
      'es-ES': ['Charla y energía', 'Silencio hasta el café', 'Abrazos en la cama', 'Móvil y calma'],
      en: ['Chatty & awake', 'Quiet until coffee', 'Cuddles in bed', 'Scroll slowly'],
    },
  },
  {
    id: 'sc-date-budget',
    type: 'single_choice',
    category: 'romance',
    emoji: '🕯️',
    text: {
      'es-VE': 'Para una cita especial, ¿qué prefieres?',
      'es-ES': 'Para una cita especial, ¿qué prefieres?',
      en: 'For a special date, what sounds best?',
    },
    options: {
      'es-VE': ['Restaurante elegante', 'Plan al aire libre', 'Noche romántica en casa', 'Aventura nueva'],
      'es-ES': ['Restaurante especial', 'Plan al aire libre', 'Noche romántica en casa', 'Aventura nueva'],
      en: ['Fancy dinner', 'Outdoor sunset plan', 'Romantic night in', 'Try something new'],
    },
  },
  {
    id: 'sc-weekend-pace',
    type: 'single_choice',
    category: 'rutina',
    emoji: '🗓️',
    text: {
      'es-VE': '¿Cómo prefieres tus fines de semana?',
      'es-ES': '¿Cómo prefieres tus fines de semana?',
      en: 'Ideal weekend pace:',
    },
    options: {
      'es-VE': ['Bien planificados', 'Mitad plan, mitad calma', 'Improvisar todo'],
      'es-ES': ['Bien planificados', 'Mitad plan, mitad calma', 'Improvisar todo'],
      en: ['Well planned', 'Half plans, half chill', 'Go with the flow'],
    },
  },
  {
    id: 'sc-ice-cream',
    type: 'single_choice',
    category: 'comida',
    emoji: '🍦',
    text: {
      'es-VE': 'Sabor de helado infalible:',
      'es-ES': 'Sabor de helado infalible:',
      en: 'Go-to ice cream flavor:',
    },
    options: {
      'es-VE': ['Chocolate', 'Mantecado / Vainilla', 'Fresa / Frutas', 'Cookies & Cream', 'Dulce de leche / Ron pasa'],
      'es-ES': ['Chocolate', 'Vainilla', 'Fresa / Fruta', 'Cookies & Cream', 'Pistacho / Turrón'],
      en: ['Chocolate', 'Vanilla', 'Strawberry / Fruit', 'Cookies & Cream', 'Pistachio / Caramel'],
    },
  },
  {
    id: 'sc-drink-night',
    type: 'single_choice',
    category: 'comida',
    emoji: '🍷',
    text: {
      'es-VE': 'Bebida favorita para brindar:',
      'es-ES': 'Bebida favorita para brindar:',
      en: 'Favorite drink to toast with:',
    },
    options: {
      'es-VE': ['Vino', 'Cerveza fría', 'Cóctel dulce', 'Algo sin alcohol'],
      'es-ES': ['Vino', 'Cerveza fría', 'Cóctel', 'Sin alcohol'],
      en: ['Wine', 'Cold beer', 'Cocktail', 'Mocktail / non-alcoholic'],
    },
  },
  {
    id: 'sc-massage',
    type: 'single_choice',
    category: 'romance',
    emoji: '💆',
    text: {
      'es-VE': 'Si te ofrecen un masaje de 10 minutos, ¿dónde?',
      'es-ES': 'Si te ofrecen un masaje de 10 minutos, ¿dónde?',
      en: 'A free 10-minute massage — where?',
    },
    options: {
      'es-VE': ['Cuello y hombros', 'Espalda completa', 'Pies', 'Cabeza / Cabello'],
      'es-ES': ['Cuello y hombros', 'Espalda completa', 'Pies', 'Cabeza / Pelo'],
      en: ['Neck & shoulders', 'Full back', 'Feet', 'Scalp / head'],
    },
  },
  {
    id: 'sc-spicy',
    type: 'single_choice',
    category: 'comida',
    emoji: '🌶️',
    text: {
      'es-VE': '¿Qué tanto picante soportas en la comida?',
      'es-ES': '¿Cuánto picante toleras en la comida?',
      en: 'How spicy do you like your food?',
    },
    options: {
      'es-VE': ['Cero picante', 'Un toque suave', 'Medio', 'Bien picante'],
      'es-ES': ['Nada', 'Suave', 'Medio', 'Muy picante'],
      en: ['Zero spice', 'Mild', 'Medium', 'Very spicy'],
    },
  },
  {
    id: 'sc-social-battery',
    type: 'single_choice',
    category: 'rutina',
    emoji: '🔋',
    text: {
      'es-VE': '¿Cómo recargas tu batería social?',
      'es-ES': '¿Cómo recargas tu batería social?',
      en: 'How do you recharge your social battery?',
    },
    options: {
      'es-VE': ['Solo/a un rato', 'Con mi pareja', 'Viendo a amigos'],
      'es-ES': ['A solas un rato', 'Con mi pareja', 'Quedando con amigos'],
      en: ['Alone time', 'Just us two', 'Seeing friends'],
    },
  },
  {
    id: 'sc-dream-home',
    type: 'single_choice',
    category: 'suenos',
    emoji: '🏡',
    text: {
      'es-VE': 'En nuestra casa soñada, ¿qué no puede faltar?',
      'es-ES': 'En nuestra casa soñada, ¿qué no puede faltar?',
      en: 'Must-have in our dream home:',
    },
    options: {
      'es-VE': ['Cocina amplia', 'Terraza / Balcón', 'Sofá gigante', 'Vista bonita'],
      'es-ES': ['Cocina amplia', 'Terraza / Balcón', 'Sofá enorme', 'Buena luz y vistas'],
      en: ['Big kitchen', 'Balcony / Terrace', 'Huge cozy couch', 'Great view'],
    },
  },
  {
    id: 'sc-clothing-style',
    type: 'single_choice',
    category: 'gustos',
    emoji: '👕',
    text: {
      'es-VE': '¿Qué estilo de ropa usas más?',
      'es-ES': '¿Qué estilo de ropa usas más?',
      en: 'Your everyday clothing style:',
    },
    options: {
      'es-VE': ['Casual / Cómodo', 'Deportivo', 'Minimalista / Clásico', 'Arreglado / Trendy'],
      'es-ES': ['Casual / Cómodo', 'Deportivo', 'Minimalista / Clásico', 'Arreglado / Trendy'],
      en: ['Casual / Cozy', 'Sporty', 'Minimal / Classic', 'Dressed up / Trendy'],
    },
  },
  {
    id: 'sc-anniversary-style',
    type: 'single_choice',
    category: 'romance',
    emoji: '🎉',
    text: {
      'es-VE': 'Para celebrar fechas especiales prefieres:',
      'es-ES': 'Para celebrar fechas especiales prefieres:',
      en: 'For celebrating milestones, you prefer:',
    },
    options: {
      'es-VE': ['Escapada de finde', 'Cena íntima', 'Fiesta con gente querida', 'Algo sorpresa'],
      'es-ES': ['Escapada de finde', 'Cena íntima', 'Celebrar con familia/amigos', 'Sorpresa total'],
      en: ['Weekend getaway', 'Intimate dinner', 'Party with loved ones', 'Total surprise'],
    },
  },

  // --- ABIERTAS (detalles personales y regalos) ---
  {
    id: 'q-sweet-craving',
    type: 'text',
    category: 'comida',
    emoji: '🍪',
    text: {
      'es-VE': '¿Qué dulce específico te alegra el día al instante?',
      'es-ES': '¿Qué dulce específico te alegra el día al instante?',
      en: 'Which specific sweet treat always brightens your day?',
    },
    placeholder: {
      'es-VE': 'Ej: Samba de fresa, chocolate oscuro, torta tres leches...',
      'es-ES': 'Ej: Chocolate negro, cruasán de pistacho...',
      en: 'E.g. Dark chocolate, strawberry cake, cookies...',
    },
  },
  {
    id: 'q-comfort-meal',
    type: 'text',
    category: 'comida',
    emoji: '🍲',
    text: {
      'es-VE': '¿Cuál es tu comida casera favorita?',
      'es-ES': '¿Cuál es tu comida casera favorita?',
      en: 'What is your ultimate homemade comfort meal?',
    },
    placeholder: {
      'es-VE': 'Ej: Arepa de reina pepiada, pasta, pabellón...',
      'es-ES': 'Ej: Tortilla de patatas, pasta al pesto...',
      en: 'E.g. Homemade ramen, tacos, creamy pasta...',
    },
  },
  {
    id: 'q-coffee-order',
    type: 'text',
    category: 'comida',
    emoji: '☕',
    text: {
      'es-VE': '¿Cómo pides exactamente tu café o bebida favorita?',
      'es-ES': '¿Cómo pides exactamente tu café o bebida favorita?',
      en: 'What is your exact favorite coffee or cafe order?',
    },
    placeholder: {
      'es-VE': 'Ej: Marrón clarito sin azúcar o iced latte...',
      'es-ES': 'Ej: Cortado con leche de avena sin azúcar...',
      en: 'E.g. Iced oat latte, half sweet...',
    },
  },
  {
    id: 'q-small-detail',
    type: 'text',
    category: 'gustos',
    emoji: '💌',
    text: {
      'es-VE': '¿Qué detalle pequeño (sin ser caro) te encanta?',
      'es-ES': '¿Qué detalle pequeño (sin ser caro) te encanta?',
      en: 'What small, simple gesture always makes you smile?',
    },
    placeholder: {
      'es-VE': 'Ej: Una nota escrita, flores amarillas, el café listo...',
      'es-ES': 'Ej: Una nota en la nevera, flores frescas...',
      en: 'E.g. Handwritten note, fresh flowers, surprise coffee...',
    },
  },
  {
    id: 'q-scent',
    type: 'text',
    category: 'gustos',
    emoji: '🕯️',
    text: {
      'es-VE': '¿Qué aroma te da calma? (vela, perfume, lluvia...)',
      'es-ES': '¿Qué aroma te transmite calma? (vela, perfume...)',
      en: 'What scent makes you feel instantly calm?',
    },
    placeholder: {
      'es-VE': 'Ej: Vainilla suave, madera, café recién colado...',
      'es-ES': 'Ej: Higo, lavanda, madera, ropa limpia...',
      en: 'E.g. Vanilla, cedarwood, fresh rain...',
    },
  },
  {
    id: 'q-dream-trip',
    type: 'text',
    category: 'suenos',
    emoji: '🗺️',
    text: {
      'es-VE': '¿A qué destino sueñas viajar juntos?',
      'es-ES': '¿A qué destino sueñas viajar juntos?',
      en: 'What destination do you dream of visiting together?',
    },
    placeholder: {
      'es-VE': 'Ej: Los Roques, Japón, Italia, Mérida...',
      'es-ES': 'Ej: Japón, Italia, Islandia, Bali...',
      en: 'E.g. Japan, Amalfi Coast, Iceland...',
    },
  },
  {
    id: 'q-movie-rewatch',
    type: 'text',
    category: 'trivia',
    emoji: '📺',
    text: {
      'es-VE': '¿Qué película o serie podrías ver mil veces?',
      'es-ES': '¿Qué película o serie podrías ver mil veces?',
      en: 'Which movie or show could you rewatch forever?',
    },
    placeholder: {
      'es-VE': 'Ej: Interstellar, Friends, Coco, The Office...',
      'es-ES': 'Ej: El Señor de los Anillos, Friends, Coco...',
      en: 'E.g. Friends, Interstellar, Spirited Away...',
    },
  },
  {
    id: 'q-dislikes-food',
    type: 'text',
    category: 'comida',
    emoji: '🚫',
    text: {
      'es-VE': '¿Qué ingrediente o comida prefieres evitar siempre?',
      'es-ES': '¿Qué ingrediente o comida prefieres evitar siempre?',
      en: 'What food or ingredient do you always avoid?',
    },
    placeholder: {
      'es-VE': 'Ej: Cilantro, pasas, aceitunas...',
      'es-ES': 'Ej: Cilantro, aceitunas negras, picante...',
      en: 'E.g. Cilantro, olives, seafood...',
    },
  },
  {
    id: 'q-hobby-together',
    type: 'text',
    category: 'suenos',
    emoji: '🌟',
    text: {
      'es-VE': '¿Qué actividad o clase te gustaría probar juntos?',
      'es-ES': '¿Qué actividad o clase te gustaría probar juntos?',
      en: 'What new hobby or class would you love to try together?',
    },
    placeholder: {
      'es-VE': 'Ej: Clases de salsa, cerámica, cocina...',
      'es-ES': 'Ej: Taller de cocina, baile, cerámica...',
      en: 'E.g. Salsa dancing, pottery, cooking class...',
    },
  },
  {
    id: 'q-perfect-sunday',
    type: 'text',
    category: 'rutina',
    emoji: '☀️',
    text: {
      'es-VE': 'Describe tu domingo perfecto en una frase.',
      'es-ES': 'Describe tu domingo perfecto en una frase.',
      en: 'Describe your perfect Sunday in one sentence.',
    },
    placeholder: {
      'es-VE': 'Ej: Desayuno lento, paseo y peli en la tarde...',
      'es-ES': 'Ej: Desayuno lento, paseo al sol y peli...',
      en: 'E.g. Slow brunch, sunny walk, afternoon movie...',
    },
  },
  {
    id: 'q-song-mood',
    type: 'text',
    category: 'trivia',
    emoji: '🎧',
    text: {
      'es-VE': '¿Qué canción o artista nunca falla para animarte?',
      'es-ES': '¿Qué canción o artista nunca falla para animarte?',
      en: 'What song or artist always lifts your mood?',
    },
    placeholder: {
      'es-VE': 'Ej: Guaco, Juan Luis Guerra, Coldplay...',
      'es-ES': 'Ej: Indie pop, clásicos de los 90...',
      en: 'E.g. Coldplay, Juan Luis Guerra, 90s hits...',
    },
  },
  {
    id: 'q-wishlist-hint',
    type: 'text',
    category: 'gustos',
    emoji: '🛍️',
    text: {
      'es-VE': 'Algo que llevas tiempo queriendo comprar pero no te has decidido:',
      'es-ES': 'Algo que llevas tiempo queriendo comprar pero aún no lo haces:',
      en: 'Something you have been eyeing to buy for a while:',
    },
    placeholder: {
      'es-VE': 'Ej: Un perfume, unos audífonos, una chaqueta...',
      'es-ES': 'Ej: Un perfume, unos auriculares, una lámpara...',
      en: 'E.g. A perfume, headphones, cozy sweater...',
    },
  },
];

export function pickRandomUnanswered(
  answeredIds: Set<string>,
  count = 1
): BankQuestion[] {
  const pool = QUESTION_BANK.filter((q) => !answeredIds.has(q.id));
  const source = pool.length > 0 ? pool : QUESTION_BANK;
  const copy = [...source];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function pickNextUnanswered(
  answeredIds: Set<string>,
  excludeId?: string
): BankQuestion | null {
  const pool = QUESTION_BANK.filter((q) => !answeredIds.has(q.id) && q.id !== excludeId);
  const source =
    pool.length > 0 ? pool : QUESTION_BANK.filter((q) => q.id !== excludeId);
  if (source.length === 0) return QUESTION_BANK[0] ?? null;
  const idx = Math.floor(Math.random() * source.length);
  return source[idx];
}
