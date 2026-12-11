(() => {
  'use strict';

  const sources = {
    ley: ['Ley Municipal 057/2018', 'https://gamo.gob.bo/wp-content/uploads/2022/02/LEY_MUNICIPAL_057.pdf'],
    turismo: ['Turismo de Bolivia', 'https://www.turismo.produccion.gob.bo/?page_id=9031'],
    razon: ['La Razón', 'https://hemeroteca.larazon.bo/especiales/2013/02/09/la-gastronomia-orurena-reune-delicias-con-recetas-coloniales/'],
    brazuelo: ['Recetas de Bolivia', 'https://www.recetas.com.bo/receta/brazuelo'],
    opinion: ['Opinión', 'https://www.opinion.com.bo/tendencias/gastronomia-oruro-capital-folclore-boliviano/20110209185600659285.html'],
    pejerrey: ['Recetas de Bolivia', 'https://www.recetas.com.bo/content/pejerrey-rebosado'],
    patria: ['La Patria, Biblioteca Digital del BCB', 'https://bibliotecadigital.bcb.gob.bo/xmlui/bitstream/handle/123456789/21624/La%20Patria%2010-02-2026.pdf?isAllowed=y&sequence=1#page=15'],
  };

  function dishPhoto(dishId, width, height, alt) {
    const path = 'assets/platillos/' + dishId;
    const src = path + '.webp';
    return { dishId, width, height, alt, src, srcset: path + '-560.webp 560w, ' + src + ' ' + width + 'w' };
  }

  // Galería en el orden en que se adjuntaron las imágenes.
  globalThis.brasaContent = {
    gallery: [
      dishPhoto('chorizos-rancheria', 1448, 1086, 'Chorizos sobre pan, con mote y ensalada de tomate, cebolla, zanahoria y lechuga'),
      dishPhoto('pejerrey', 1448, 1086, 'Filetes de pescado rebozados y dorados con cebolla morada, lechuga y rodajas de limón'),
      dishPhoto('carne-guisada', 1122, 1402, 'Carne con salsa espesa y papas en un plato de barro'),
      dishPhoto('thimpu', 1122, 1402, 'Láminas de carne cocida con arroz, papa, guarnición oscura y cebolla en salsa amarilla'),
      dishPhoto('charquekan', 1122, 1402, 'Charque dorado con queso blanco y huevos enteros en una fuente metálica'),
      dishPhoto('intendente', 1448, 1086, 'Plato de carnes doradas y chorizo con choclo y arroz'),
      dishPhoto('brazuelo', 1122, 1402, 'Presa dorada con hueso, papas y ensalada de tomate y cebolla en plato blanco'),
    ],
    whatsapp: '',
    socials: [
      { name: 'TikTok', icon: 'tiktok', url: '', example: 'https://www.tiktok.com/' },
      { name: 'Instagram', icon: 'instagram', url: '', example: 'https://www.instagram.com/' },
      { name: 'Facebook', icon: 'facebook', url: '', example: 'https://www.facebook.com/' },
      { name: 'WhatsApp', icon: 'whatsapp', url: '', example: 'https://wa.me/' },
    ],
    dishes: [
      {
        id: 'brazuelo', name: 'Brazuelo de cordero', heritage: true,
        price: {
          amount: 60,
          note: 'Brazuelo de cordero en la carta de El Gustito Boliviano, Villa Adela, El Alto. La carta no indica la fecha del precio.',
          source: ['Carta de El Gustito Boliviano', 'https://elgustitoboliviano.wixsite.com/website/menus?menu=men%25C3%25BA'],
        },
        description: 'Paleta de cordero al horno, servida con guarniciones del altiplano.',
        ingredients: 'Paleta de cordero, papa y arroz.',
        sides: 'Papa cocida y arroz. Algunas versiones incluyen ensalada de lechuga, cebolla y tomate, o chuño.',
        context: 'El brazuelo está entre las preparaciones de cordero reconocidas como patrimonio gastronómico del municipio de Oruro.',
        preparation: 'La paleta delantera se sazona y se asa al horno. Las guarniciones se preparan por separado.',
        specialty: { word: 'Cordero', heading: 'El cordero del altiplano', text: 'El brazuelo aprovecha la paleta, uno de los cortes que dieron nombre a las preparaciones orureñas de cordero.' },
        sources: [sources.ley, sources.brazuelo, sources.razon],
      },
      {
        id: 'intendente', name: 'Plato intendente', heritage: true,
        price: {
          amount: 100,
          label: 'Referencia histórica',
          note: 'Precio publicado en 2012 para el plato intendente del restaurante Nayjama, Oruro. Pendiente de verificar con una carta actual.',
          source: ['Publicación sobre el restaurante Nayjama', 'https://discotecasypubs.blogspot.com/2012/03/restaurantes-de-alta-categoria-de-cinco.html'],
        },
        description: 'Un plato abundante que reúne varias carnes y chorizo.',
        ingredients: 'Cordero, res, pollo y chorizo, según la versión.',
        sides: 'Se puede servir con papa, arroz y verduras frescas. La selección de carnes y menudencias varía.',
        context: 'Una versión recogida por La Razón relaciona su nombre con un antiguo intendente municipal que recorría los puestos de comida de Oruro.',
        preparation: 'Se cocinan carnes de distintos cortes y se reúnen al servir. Hay versiones con fritura y otras con preparación a la parrilla.',
        sources: [sources.ley, sources.razon, sources.opinion],
      },
      {
        id: 'charquekan', name: 'Charquekán orureño', heritage: true,
        price: {
          amount: 40,
          note: 'Porción personal de Urus Marka, Cochabamba. Precio recogido por ReDigital en agosto de 2026.',
          source: ['ReDigital, charquekán en Urus Marka', 'https://www.youtube.com/watch?v=3T66NhX1zjg'],
        },
        description: 'Charque de llama servido con mote, papa, huevo y queso.',
        ingredients: 'Charque de llama, mote, papa, huevo y queso.',
        sides: 'El mote de maíz, el huevo duro, la papa cocida y el queso acompañan al charque. Se suele añadir llajua.',
        context: 'El charquekán está reconocido en la ley municipal de patrimonio gastronómico de Oruro. El charque, carne conservada por secado, es la base del plato.',
        preparation: 'En una preparación documentada, se desmenuza el charque y se fríe antes de servirlo con las guarniciones.',
        specialty: { word: 'Charque', heading: 'Una tradición de conservación', text: 'En el charquekán, la carne seca y frita se sirve junto al mote cocido, la papa y el queso. Cada componente conserva su propia textura.' },
        sources: [sources.ley, sources.turismo, sources.razon],
      },
      {
        id: 'thimpu', name: 'Thimpu', heritage: false,
        price: {
          amount: 60,
          note: 'Thimpu de cordero en la carta de Manq’a Sopocachi, La Paz.',
          source: ['Carta de Manq’a Sopocachi', 'https://www.gastronomiadealtura.com/docs/menu/menu_manqa_sopocachi.pdf#page=15'],
        },
        description: 'Carne cocida y su caldo, con papa, arroz, chuño y ají.',
        ingredients: 'Carne, papa, arroz, chuño y ají.',
        sides: 'Se documentan versiones con res o cordero. El ají y el acompañamiento pueden variar.',
        context: 'Las fuentes registran el thimpu en la cocina orureña y describen versiones con carne de res y con cordero. El nombre puchero puede referirse a otras preparaciones.',
        preparation: 'La carne se cuece para obtener un caldo. Se sirve con papas, arroz, chuño y un ahogado de ají.',
        sources: [sources.turismo, sources.razon],
      },
      {
        id: 'carne-guisada', name: 'Carne guisada con papas', label: 'Identificación pendiente',
        price: {
          amount: 30,
          label: 'Plato comparable',
          note: 'Se tomó como referencia el picante de lengua con papa de La Casa de Doña Pastorita, Tarija. El plato de esta ficha sigue pendiente de identificar.',
          source: ['Carta de La Casa de Doña Pastorita', 'https://saicepastorita.ola.click/products'],
        },
        description: 'Presa de carne con salsa espesa y papas.',
        ingredients: 'Carne, papas y salsa visibles en la imagen.',
        sides: 'Papas. Los ingredientes de la salsa están pendientes de confirmación.',
        context: 'Nombre descriptivo para la vista previa. El nombre regional del plato y el corte de carne quedan pendientes de confirmación.',
        preparation: 'La imagen muestra la carne servida en salsa. La técnica y el condimento están por confirmar.',
        sources: [],
      },
      {
        id: 'pejerrey', name: 'Pejerrey rebozado', heritage: false,
        price: {
          amount: 85,
          note: 'Pejerrey en tempura en la carta de La Rufina Calacoto, La Paz.',
          source: ['Carta de La Rufina Calacoto', 'https://larufinabolivia.com/wp-content/uploads/2024/09/MENU-LA-RUFINA-CALACOTO.pdf#page=1'],
        },
        description: 'Pescado rebozado y dorado, con cebolla y limón en la imagen.',
        ingredients: 'Pejerrey; harina y huevo en variantes rebozadas.',
        sides: 'En la imagen se ven cebolla morada, lechuga y limón. Algunas recetas regionales lo acompañan con papa y arroz.',
        context: 'Las preparaciones rebozadas se vinculan con los lagos del departamento. La imagen es compatible con pescado rebozado; la especie y la presencia de relleno requieren confirmación.',
        preparation: 'En la receta tradicional, el pescado se cubre con rebozado y se fríe hasta dorar.',
        sources: [sources.opinion, sources.pejerrey, sources.turismo],
      },
      {
        id: 'chorizos-rancheria', name: 'Chorizos de la Ranchería', heritage: true,
        price: {
          amount: 8, maximum: 12,
          note: 'Rango por plato indicado por Doña Rosita, de la plazuela La Ranchería en Oruro, en febrero de 2025.',
          source: ['Urgente.bo, chorizos de La Ranchería', 'https://www.urgente.bo/noticia/por-tres-generaciones-rosita-y-su-familia-ofrecen-sandwich-de-chorizo-en-la-rancheria'],
        },
        description: 'Chorizos servidos sobre pan con mote y ensalada.',
        ingredients: 'Chorizos, pan, mote y ensalada fresca.',
        sides: 'La imagen muestra mote, tomate, cebolla, zanahoria y lechuga.',
        context: 'La plazuela de la Ranchería da nombre a esta preparación reconocida como patrimonio gastronómico municipal de Oruro.',
        preparation: 'Los chorizos se sirven con pan y ensalada. La presentación en plato puede llevar maíz cocido.',
        sources: [sources.ley, sources.patria],
      },
    ],
  };
})();
