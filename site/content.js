/* ============================================================
   CONTENIDO EDITABLE DE LA PÁGINA
   Todo lo que se ve escrito en la web sale de acá: textos, medidas,
   colores, tipografía, contacto y opciones del pedido.
   Editá los textos entre comillas y guardá. No hace falta tocar nada más.
   ============================================================ */
window.DEKA = {

  // ---------- Marca ----------
  marca: 'DEKA',
  slogan: 'Lo entiende quien lo usa.',
  bajada: 'Estación de trabajo para el postprocesado de impresiones 3D.',
  autor: 'Francisco Masajnik',
  creditos: 'UADE · FADI · 2026 · 2º cuatrimestre · TIF · Grupo 3',

  // ---------- Estilo ----------
  // Para cambiar la tipografía: elegí una en fonts.google.com, pegá su nombre en "fuente"
  // y el link que te da Google en "fuenteUrl". "fuenteTitulos" puede ser otra distinta.
  tema: {
    fuente: 'Manrope',
    fuenteTitulos: 'Manrope',
    fuenteUrl: 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;700;800&display=swap',
    fondo: '#f4f5f6',      // fondo general
    tinta: '#12161c',      // texto
    acento: '#1f6fd1',     // azul DEKA (botones, links, detalles)
    celeste: '#d7e8fa',    // bandas celestes
    oscuro: '#0c1118',     // secciones oscuras
  },

  // ---------- Contacto ----------
  contacto: {
    whatsapp: '5491154748209',          // número con código de país, sin + ni espacios
    whatsappVisible: '+54 9 11 5474 8209',  // cómo se muestra en la página
    instagram: 'franmasajnikk',               // sin @
    email: '',                          // opcional
  },

  // ---------- Portada con scroll (el escritorio gira mientras bajás) ----------
  // vista: perspectiva, superficie, bandeja, lampara, rack, pata, frente
  recorrido: [
    { vista: 'superficie', titulo: 'Superficie de corte', texto: 'Una tabla de corte integrada para el trabajo manual de cada pieza, con espacio libre alrededor para apoyar lo que sale de la impresora.' },
    { vista: 'bandeja', titulo: 'Todo a mano', texto: 'Bandejas y calados para las herramientas de uso diario: acceso rápido, sin ocupar la superficie de trabajo.' },
    { vista: 'lampara', titulo: 'Luz donde se trabaja', texto: 'Luminaria sobre la mesada y acceso protegido a enchufes para las herramientas eléctricas.' },
    { vista: 'rack', titulo: 'Rack modular', texto: 'Estantes para impresoras, filamentos y piezas en proceso. Tres alturas para cada taller.' },
  ],

  // ---------- El proyecto ----------
  proyecto: {
    titulo: 'El proyecto',
    concepto: 'Estación de trabajo diseñada para el postprocesado de impresiones 3D, destinada a usuarios que desarrollan esta actividad de manera diaria, constante y profesional. Su objetivo es acompañar y asistir al usuario durante las distintas etapas del proceso, favoreciendo un flujo de trabajo más ordenado, práctico y eficiente. Para ello integra sectores y superficies pensados para cada tarea, desde la manipulación y preparación de la pieza hasta su terminación.',
    frase: 'Hecho para quedarse.',
    bloques: [
      { titulo: 'Usuario', items: ['Trabaja con impresión 3D de forma diaria y constante.', 'Producción profesional y seriada: granjas de impresión, piezas en serie, impresoras de alto rendimiento.', 'Atento al detalle de cada impresión y de su terminación.'] },
      { titulo: 'Contexto', items: ['Taller', 'Hogar', 'Oficina', 'Home office'] },
      { titulo: 'Decisiones de diseño', items: ['Materialidad dual: estructura de chapa plegada y tapa de madera.', 'Dos matrices de plegado y patas iguales para simplificar la producción.', 'Rack desarmable y empaquetable.', 'Compartimentos para herramientas y acceso protegido a enchufes y cables.'] },
    ],
    // Medidas en milímetros (tomadas del modelo 3D)
    medidas: [
      ['Escritorio (largo × prof.)', '1470 × 697 mm'],
      ['Altura de trabajo', '800 mm (alto: 1100 mm)'],
      ['Altura con luminaria', '1014 mm'],
      ['Rack (ancho × prof.)', '535 × 650 mm'],
      ['Rack: alturas', '800 · 1100 · 1400 mm'],
    ],
    equipo: {
      titulo: 'Equipo',
      texto: 'Trabajo Integrador Final del Grupo 3 — Diseño Industrial, UADE (FADI), 2º cuatrimestre 2026.',
      integrantes: ['Francisco Masajnik', 'Valentín Jeremías Blanco', 'Camila Porto'],
    },
  },

  // ---------- Colores de la estructura ----------
  // foto: render de ese color (carpeta img/). hex: color que toma el modelo 3D.
  colores: [
    { id: 'azul',     nombre: 'Azul DEKA',   hex: '#2c63b9', foto: 'img/azul.webp' },
    { id: 'gris',     nombre: 'Grafito',     hex: '#4b4e52', foto: 'img/gris.webp' },
    { id: 'negro',    nombre: 'Negro',       hex: '#1d1e20', foto: 'img/negro.webp' },
    { id: 'blanco',   nombre: 'Blanco',      hex: '#dad8d1', foto: 'img/blanco.webp' },
    { id: 'rojo',     nombre: 'Rojo',        hex: '#b2242b', foto: 'img/rojo.webp' },
    { id: 'naranja',  nombre: 'Naranja',     hex: '#d27419', foto: 'img/naranja.webp' },
    { id: 'amarillo', nombre: 'Amarillo',    hex: '#ddb02a', foto: 'img/amarillo.webp' },
    { id: 'oliva',    nombre: 'Verde oliva', hex: '#86971f', foto: 'img/oliva.webp' },
    { id: 'verde',    nombre: 'Verde',       hex: '#51662a', foto: 'img/verde.webp' },
    { id: 'marron',   nombre: 'Marrón',      hex: '#6b4024', foto: 'img/marron.webp' },
  ],

  // ---------- Armá tu pedido ----------
  pedido: {
    titulo: 'Armá tu pedido',
    texto: 'Elegí el escritorio, el rack y el color. Te mandamos el pedido por WhatsApp para coordinar el resto.',
    escritorios: [
      { id: 'e1470', nombre: 'Escritorio 1470', detalle: '1470 × 697 mm · altura 800', modelo: 'desk-1470.glb' },
      { id: 'e1130', nombre: 'Escritorio 1130', detalle: '1127 × 697 mm · altura 800', modelo: 'desk-1130.glb' },
      { id: 'e930',  nombre: 'Escritorio 930',  detalle: '928 × 697 mm · altura 800',  modelo: 'desk-930.glb' },
      { id: 'e930a', nombre: 'Escritorio 930 alto', detalle: '928 × 697 mm · altura 1100, para trabajar de pie', modelo: 'desk-930-alto.glb' },
    ],
    racks: [
      { id: 'sin',  nombre: 'Sin rack',  detalle: 'Solo el escritorio', modelo: null },
      { id: 'r800', nombre: 'Rack 800',  detalle: '535 × 650 × 800 mm', modelo: 'rack-800.glb' },
      { id: 'r1100', nombre: 'Rack 1100', detalle: '535 × 650 × 1100 mm', modelo: 'rack-1100.glb' },
      { id: 'r1400', nombre: 'Rack 1400', detalle: '535 × 650 × 1400 mm', modelo: 'rack-1400.glb' },
    ],
    lados: [ { id: 'izq', nombre: 'Rack a la izquierda' }, { id: 'der', nombre: 'Rack a la derecha' } ],
    mensaje: 'Hola! Quiero hacer un pedido de DEKA:',
  },
};
