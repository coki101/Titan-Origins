import { stage } from './showcase.mjs';
import { system } from './system.mjs';
import { reveal } from './common.mjs';
const $ = (id) => document.getElementById(id);
stage($('heroPlanet'), true);
const titan = stage($('discoveryWorld'), false);
titan(system('SOL')[4]);
const preview = stage($('preview'), false);
const buttons = [...$('modes').children];
let rev = 0,
  world;
function choose(i) {
  if (!i) {
    world = system('TO-1028', rev++)[3];
    preview({ ...world, rings: false });
  }
  buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i));
  const rows = [
    ['Temperature', world.temperature + ' K'],
    ['Atmosphere', world.atmosphere + '% index'],
    ['Water', world.water + '%'],
    ['Life potential', world.habitability + '/100'],
  ];
  const extra = [
    null,
    ['Composition', world.air],
    ['Day length', world.day.toFixed(1) + ' h'],
    ['Radius', world.radius + ' km'],
    ['Gravity', world.gravity + ' g'],
  ][i];
  if (extra) rows.splice(i % 4, 1, extra);
  $('reading').innerHTML =
    '<b>SIMULATED / GEN ' +
    world.revision +
    '</b>' +
    rows.map(([k, v]) => '<div>' + k + '<span>' + v + '</span></div>').join('') +
    '<a class="source" href="/app?view=engine&revision=' +
    world.revision +
    '">Explore this world ↗</a>';
}
buttons.forEach((b, i) => (b.onclick = () => choose(i)));
choose(0);
$('learn').onclick = () => $('science').showModal();
document.querySelectorAll('.dismiss').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
let timer, render;
function play() {
  const reel = $('reel');
  $('film').showModal();
  render ??= stage($('cinema'), false);
  clearInterval(timer);
  let i = 0;
  function chapter() {
    const [img, title, id] = [
      ['expedition.jpg', 'A question beyond Earth', 0],
      ['sky.jpg', 'A moon of ice and methane', 9],
      ['lakes.webp', 'What chemistry hides below the haze?', 0],
      ['sky.jpg', 'Build a new world', 3],
      ['station.webp', 'TITAN ORIGINS', 0],
    ][i++];
    reel.style.backgroundImage = 'url(/' + img + ')';
    $('cinema').style.opacity = id ? 1 : 0;
    if (id) render(id === 9 ? system('SOL')[4] : system('TO-1028')[id]);
    reel.querySelector('h2').textContent = title;
    reel.animate(
      [
        { opacity: 0.3, transform: 'scale(1)' },
        { opacity: 1, offset: 0.24 },
        { opacity: 1, transform: 'scale(1.05)' },
      ],
      { duration: 3200 },
    );
    if (i === 5) clearInterval(timer);
  }
  chapter();
  timer = setInterval(chapter, 3200);
}
$('film').onclose = () => clearInterval(timer);
$('watch').onclick = $('replay').onclick = document.querySelector('.trailer').onclick = play;
reveal();
