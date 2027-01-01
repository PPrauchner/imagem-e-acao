/** @file Throwaway test of the 16 figures (issue #49): puts the scene together and measures it. */
import { ANIMATIONS, animate, loadFigures, placeInGallery, placeOnTrack, setAnimation, setGray } from './figures.js';
import { FrameMeter, readDownloads } from './meter.js';
import { SCENERIES } from './scenery.js';
import { createDie, createStage } from './stage.js';
import { createTrack } from './track.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';
import { Cache, PCFShadowMap, PerspectiveCamera, Vector3, WebGLRenderer } from './vendor/three/three.module.js';

const GALLERY = { x: 0, z: 40 };
const CAMERAS = {
  tabuleiro: { from: [-1, 15.5, 15], to: [-1, 0, -1.3] },
  figuras: { from: [-1.3, 6, 52.4], to: [-1.3, 0.2, 41.2] },
};
const MEASURE_SECONDS = 20;
/** A longer pause is a hidden tab, not a slow frame. */
const LONGEST_STEP = 0.1;

const find = (selector) => document.querySelector(selector);
// The choices are in the address: changing the scenery reloads the page, so each one is weighed alone.
const choices = new URLSearchParams(location.search);
const choose = (name, options) => (options.includes(choices.get(name)) ? choices.get(name) : options[0]);
const sceneryName = choose('cenario', Object.keys(SCENERIES));
let animation = choose('animacao', ['misturado', ...ANIMATIONS]);
let view = choose('camera', Object.keys(CAMERAS));
let isGray = choices.get('cinza') === 'sim';

// The same texture is asked for by every model of a pack.
Cache.enabled = true;
const loader = new GLTFLoader();
const loadModel = (model) => loader.loadAsync(`models/${model}.glb`);

const renderer = new WebGLRenderer({ canvas: find('#scene'), antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
const camera = new PerspectiveCamera(40, 1, 0.1, 120);
const track = createTrack();
const meter = new FrameMeter();
const die = createDie((number) => (find('#die').textContent = number));

const [scene, figures] = await Promise.all([
  createStage(SCENERIES[sceneryName], track, loadModel),
  loadFigures(loadModel),
]);
scene.add(die.object, ...figures.map(({ group }) => group));
const labels = figures.map(({ name }) => {
  const label = document.createElement('span');
  label.textContent = name;
  find('#names').append(label);
  return label;
});

createButtons('#sceneries', Object.entries(SCENERIES).map(([name, { label }]) => [name, label]), sceneryName,
  (name) => { remember('cenario', name); location.reload(); });
createButtons('#animations', ['misturado', ...ANIMATIONS].map((name) => [name, name]), animation,
  (name) => { animation = name; remember('animacao', name); applyAnimation(); });
createButtons('#cameras', Object.keys(CAMERAS).map((name) => [name, name]), view,
  (name) => { view = name; remember('camera', name); resize(); });
find('#gray').checked = isGray;
find('#gray').addEventListener('change', ({ target }) => {
  isGray = target.checked;
  remember('cinza', isGray ? 'sim' : 'nao');
  applyGray();
});
find('#measure').addEventListener('click', measure);
addEventListener('resize', resize);

applyAnimation();
applyGray();
resize();
find('#loading').hidden = true;

let last = performance.now();
let isFirstAfterPause = true;
document.addEventListener('visibilitychange', () => (isFirstAfterPause = true));
renderer.setAnimationLoop((now) => {
  // The time of the first frame can be before `last`, and a pause is not time that passed.
  const delta = isFirstAfterPause ? 0 : Math.min((now - last) / 1000, LONGEST_STEP);
  if (!isFirstAfterPause) meter.add(now, now - last);
  isFirstAfterPause = false;
  last = now;

  for (const figure of figures) {
    animate(figure, now / 1000, delta);
    if (view === 'tabuleiro') placeOnTrack(figure, track, delta);
    else placeInGallery(figure, GALLERY);
  }
  die.update(delta);
  renderer.render(scene, camera);
});
setInterval(showNumbers, 500);

function applyAnimation() {
  for (const figure of figures) {
    setAnimation(figure, animation === 'misturado' ? ANIMATIONS[figure.index % ANIMATIONS.length] : animation);
  }
}

function applyGray() {
  for (const figure of figures) setGray(figure, isGray);
}

function resize() {
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.position.set(...CAMERAS[view].from);
  camera.lookAt(...CAMERAS[view].to);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  find('#names').hidden = view !== 'figuras';
  for (const figure of figures) {
    if (view !== 'figuras') break;
    placeInGallery(figure, GALLERY);
    const { x, z } = figure.group.position;
    const place = new Vector3(x, 0, z + 0.5).project(camera);
    labels[figure.index].style.left = `${((place.x + 1) / 2) * 100}%`;
    labels[figure.index].style.top = `${((1 - place.y) / 2) * 100}%`;
  }
}

function readNumbers() {
  const { width, height } = renderer.domElement;
  const gl = renderer.getContext();
  const debug = gl.getExtension('WEBGL_debug_renderer_info');
  const { compressed, full, external } = readDownloads();
  return {
    resolution: `${width}×${height}`,
    graphics: gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
    weight: `${compressed.toFixed(2)} MB (${full.toFixed(2)} MB sem compressão)`,
    external,
  };
}

function showNumbers() {
  const { resolution, graphics, weight, external } = readNumbers();
  find('#fps').textContent = meter.framesPerSecond;
  find('#resolution').textContent = resolution;
  find('#graphics').textContent = graphics;
  find('#weight').textContent = weight;
  find('#external').textContent = external;
}

async function measure() {
  find('#measure').disabled = true;
  find('#report').value = `Medindo por ${MEASURE_SECONDS} segundos. Não troque de aba.`;
  const { average, slowest } = await meter.measure(MEASURE_SECONDS);
  const { resolution, graphics, weight } = readNumbers();
  find('#report').value = [
    `Cenário: ${SCENERIES[sceneryName].label}, animação: ${animation}, câmera: ${view}`,
    `Média: ${average.toFixed(1)} quadros por segundo`,
    `1% mais lento: ${slowest.toFixed(1)} quadros por segundo`,
    `Resolução: ${resolution}`,
    `Placa de vídeo: ${graphics}`,
    `Peso: ${weight}`,
  ].join('\n');
  find('#measure').disabled = false;
}

function remember(name, value) {
  choices.set(name, value);
  history.replaceState(null, '', `?${choices}`);
}

function createButtons(selector, options, chosen, onChoose) {
  const buttons = options.map(([value, label]) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.setAttribute('aria-pressed', value === chosen);
    button.addEventListener('click', () => {
      for (const each of buttons) each.setAttribute('aria-pressed', each === button);
      onChoose(value);
    });
    return button;
  });
  find(selector).append(...buttons);
}
