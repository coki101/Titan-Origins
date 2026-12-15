import { decorate } from './common.mjs';
const $ = (s) => document.querySelector(s);
const phases = [
  [
    'ship',
    5,
    [
      'Genesis',
      'Project website',
      'WebGL engine',
      'Solar System',
      'Seeded worlds',
      'Phantom sign-in',
      'Reproduce a world',
      'Open the same seed and generation twice. Check that the radius, gravity and atmosphere match.',
    ],
    [
      'Génesis',
      'Web del proyecto',
      'Motor WebGL',
      'Sistema Solar',
      'Mundos por semilla',
      'Acceso con Phantom',
      'Reproducir un mundo',
      'Abre dos veces la misma semilla y generación. Comprueba que coincidan el radio, la gravedad y la atmósfera.',
    ],
  ],
  [
    'orbit',
    5,
    [
      'Explorer',
      'Six catalog views',
      'Titan and its lakes',
      'Orbit and free flight',
      'Discovery log',
      '4K image export',
      'Explore Titan',
      'Select Titan, inspect the atmosphere and the simulated surface, then export a 3840 × 2160 image.',
    ],
    [
      'Exploración',
      'Seis vistas del catálogo',
      'Titán y sus lagos',
      'Órbita y vuelo libre',
      'Diario de exploración',
      'Exportación en 4K',
      'Explorar Titán',
      'Selecciona Titán, inspecciona la atmósfera y la superficie simulada y exporta una imagen de 3840 × 2160 píxeles.',
    ],
  ],
  [
    'lab',
    3,
    [
      'Science Lab',
      'NASA catalog data',
      'Titan chemistry',
      'Energy balance',
      'Pump.fun token launch (pending verified CA)',
      'Compare scenarios',
      'Export data as CSV',
      'Compare two climates',
      'Keep stellar flux and greenhouse warming fixed. Change the albedo, compare temperatures and export both sets of inputs and results.',
    ],
    [
      'Laboratorio',
      'Catálogo de la NASA',
      'Química de Titán',
      'Balance energético',
      'Lanzamiento en Pump.fun (CA pendiente de verificar)',
      'Comparar escenarios',
      'Exportar datos a CSV',
      'Comparar dos climas',
      'Fija el flujo estelar y el efecto invernadero. Cambia el albedo, compara temperaturas y exporta los parámetros y resultados de ambos escenarios.',
    ],
  ],
  [
    'box',
    0,
    [
      'World Builder',
      'Custom planets',
      'Stars and moons',
      'Shared gallery',
      'Edit each orbit',
      'World version history',
      'Edit a system without losing the original',
      'Change one planet’s orbital distance, recalculate its period and save a new version. Restore the original and check that all orbits match.',
    ],
    [
      'Constructor',
      'Planetas a medida',
      'Estrellas y lunas',
      'Galería pública',
      'Editar cada órbita',
      'Historial de versiones',
      'Editar sin perder el sistema original',
      'Cambia la distancia orbital de un planeta, recalcula su período y guarda una nueva versión. Restaura la anterior y comprueba todas las órbitas.',
    ],
  ],
  [
    'galactic',
    0,
    [
      'Expansion',
      'Exploration missions',
      'More star systems',
      'Guided expeditions',
      'Shared itineraries',
      'Group exploration',
      'Follow a shared expedition',
      'Publish a route across two systems. A second explorer should be able to follow the same stops and record independent observations.',
    ],
    [
      'Expansión',
      'Misiones de exploración',
      'Más sistemas estelares',
      'Expediciones guiadas',
      'Rutas compartidas',
      'Exploración en grupo',
      'Seguir una expedición compartida',
      'Publica una ruta por dos sistemas. Otro explorador debería poder visitar los mismos destinos y registrar sus propias observaciones.',
    ],
  ],
];
let es = new URLSearchParams(location.search).get('lang') === 'es';
const t = (a, b) => (es ? b : a);
const phase = (i) => t('Phase ', 'Fase ') + (i + 1);
const label = (i, n) =>
  i < 2 && n === 5
    ? t('Complete', 'Completada')
    : i === 2
      ? t('In progress', 'En curso')
      : t('Planned', 'Prevista');
const items = (a, n) =>
  a
    .slice(1, -2)
    .map(
      (text, j) =>
        '<li class="' +
        (j < n ? 'done' : 'todo') +
        '"><i aria-hidden="true">' +
        (j < n ? '✓' : '') +
        '</i><span class="sr">' +
        (j < n ? t('Available', 'Disponible') : t('Proposed', 'Propuesta')) +
        ' · </span>' +
        text +
        '</li>',
    )
    .join('');
function details(i) {
  const [, n, en, sp] = phases[i],
    a = es ? sp : en;
  $('dialog article').innerHTML =
    '<small>' +
    phase(i) +
    ' · ' +
    label(i, n) +
    '</small><h2 id="title">' +
    a[0] +
    '</h2><ul>' +
    items(a, n) +
    '</ul><small>' +
    (i < 2 && n === 5
      ? t('Try it', 'Cómo comprobarlo')
      : t('Proposed acceptance test', 'Criterio de aceptación propuesto')) +
    '</small><h3>' +
    a[6] +
    '</h3><p>' +
    a[7] +
    '</p><p class="note">' +
    t(
      'Checked milestones indicate existing features. Open circles are planned work without a committed date. Pump.fun is not announced until a verified CA and official link are configured.',
      'Las marcas indican funciones existentes. Los círculos vacíos son mejoras previstas sin fecha. Pump.fun no está anunciado hasta configurar un CA y enlace oficial verificados.',
    ) +
    '</p>';
  $('dialog').setAttribute('aria-labelledby', 'title');
  $('dialog').showModal();
}
function render() {
  document.documentElement.lang = t('en', 'es');
  $('.legend').innerHTML =
    '<span>✓ ' + t('Available', 'Disponible') + '</span><span>○ ' + t('Proposed', 'Propuesto') + '</span>';
  $('#lang').textContent = t('ES', 'EN');
  $('#lang').setAttribute('aria-label', t('Ver en español', 'View in English'));
  $('#close').setAttribute('aria-label', t('Close', 'Cerrar'));
  $('h1 span').textContent = t('ROADMAP', 'HOJA DE RUTA');
  $('#cards').innerHTML = '';
  $('#nodes').innerHTML = '';
  phases.forEach(([icon, n, en, sp], i) => {
    const a = es ? sp : en;
    const card = document.createElement('article');
    card.className = 'card ' + (i === 2 ? 'focus' : i < 2 && n === 5 ? 'complete' : '');
    card.innerHTML =
      '<div class="frame"><div class="heading"><span data-glyph="' +
      icon +
      '"></span><div><small>' +
      phase(i) +
      '</small><h2>' +
      a[0] +
      '</h2></div></div><div class="status"><b>' +
      label(i, n) +
      '</b></div><ul>' +
      items(a, n) +
      '</ul><div class="count"><progress max="' + (a.length - 3) + '" value="' +
      n +
      '" aria-label="' +
      t('Available milestones', 'Hitos disponibles') +
      '"></progress>' +
      n +
      '/' + (a.length - 3) + '</div></div><button aria-label="' +
      t('View details', 'Ver detalles') +
      ' · ' +
      a[0] +
      '"></button>';
    card.querySelector('button').onclick = () => details(i);
    $('#cards').append(card);
    const node = document.createElement('span');
    node.textContent = i < 2 && n === 5 ? '✓' : i === 2 ? '●' : '';
    $('#nodes').append(node);
  });
  decorate();
  $('.objective small').textContent =
    t('Current phase', 'Fase actual') + '  ·  ' + phase(2);
  $('.objective h2').textContent = phases[2][es ? 3 : 2][6];
  $('.objective p').textContent = t(
    'Building out planetary science tools and preparing the Pump.fun launch. Official contract and link will appear when verified.',
    'Desarrollamos herramientas científicas y preparamos el lanzamiento en Pump.fun. El contrato y el enlace aparecerán tras su verificación.',
  );
  $('#app').textContent = t('Open simulator', 'Abrir simulador') + '  ↗';
}
$('#lang').onclick = () => {
  es = !es;
  render();
};
$('#close').onclick = () => $('dialog').close();
$('dialog').onclick = (e) => {
  if (e.target === $('dialog')) $('dialog').close();
};
render();
