/** @file Runs in the browser opened by `render.js`, from the folder of `prototypes/figuras/`. */
import { CAST } from './cast.js';
import { animate, loadFigures, setAnimation } from './figures.js';
import { SCENERIES } from './scenery.js';
import { createStage } from './stage.js';
import { createTrack } from './track.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';
import {
  AdditiveBlending, BasicShadowMap, CanvasTexture, Color, ConeGeometry, CylinderGeometry, DirectionalLight,
  DoubleSide, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, MeshToonMaterial, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, Scene, ShadowMaterial, SpotLight, SRGBColorSpace, Vector3, WebGLRenderer,
} from './vendor/three/three.module.js';

// A moment of each animation that reads well while still.
const MOMENTS = { parado: 0, nervoso: 0.5, comemorando: 0.3 };
const WIDE = [1600, 900];
const PERFORMER = 'character-female-b';
const LAST_SPACE = 40;
const SPECIAL = { '+2': [4, 13, 22, 31], '−2': [8, 18, 27, 37], 'T': [6, 15, 24, 34] };
/** The same Teams and Spaces as in `main.js`. */
const PAWNS = {
  orange: { space: 20, models: ['character-female-b', 'character-worker'], pose: 'comemorando' },
  blue: { space: 33, models: ['character-robot', 'character-male-a'], pose: 'parado' },
  green: { space: 7, models: ['character-alien', 'character-male-g'], pose: 'parado' },
  pink: { space: 16, models: ['character-knight', 'character-female-c'], pose: 'parado' },
};

const LOOKS = {
  a: {
    scenery: { ...SCENERIES.vila, ground: '#6cc26a', sky: '#9ddcf5' },
    spaces: { plain: '#fff3d0', '+2': '#7fe08a', '−2': '#ff8f86', 'T': '#ffd02e', end: '#b99bff' },
    teams: { orange: '#ff9a3c', blue: '#6db3ff', green: '#5fd068', pink: '#ff94d0' },
    podium: '#ffc629',
    board: { from: [0, 13.6, 14.6], to: [0, 0, 0.3] },
    stage: { from: [0, 2.9, 17], to: [0, 1.7, 4] },
  },
  b: {
    scenery: { pieces: [], ground: '#3a2a3a', sky: '#16121d' },
    spaces: { plain: '#d8cfc4', '+2': '#79cf7e', '−2': '#e0324a', 'T': '#f4d95c', end: '#ffffff' },
    teams: { orange: '#f59a4a', blue: '#78aef5', green: '#79cf7e', pink: '#f19aca' },
    podium: '#f7f2ea',
    board: { from: [0, 11.6, 15.6], to: [0, 0.6, 0.3] },
    stage: { from: [0, 2.1, 16.2], to: [0, 1.5, 4] },
    dress: dressTheatre,
  },
  c: {
    scenery: { ...SCENERIES.acampamento, ground: '#ffde1f', sky: '#ffde1f' },
    spaces: { plain: '#ffffff', '+2': '#2fd07a', '−2': '#ff6a5e', 'T': '#ff7ab8', end: '#58a8ff' },
    teams: { orange: '#ff8f2b', blue: '#58a8ff', green: '#2cc873', pink: '#ff7dbb' },
    podium: '#ff7ab8',
    board: { from: [-3.2, 14.5, 14], to: [-3.2, 0, -0.5] },
    stage: { from: [2.2, 2.3, 15.4], to: [2.2, 1.5, 4] },
    dress: dressPoster,
  },
};

// The Temas: same cameras, and the same colors for Teams and special Spaces, as in the theatre.
const shared = ({ spaces }) => ({
  spaces: { ...LOOKS.b.spaces, plain: spaces.plain, end: spaces.end },
  teams: LOOKS.b.teams, board: LOOKS.b.board, stage: LOOKS.b.stage,
});
LOOKS.brinquedo = { ...LOOKS.a, ...shared(LOOKS.a) };
LOOKS.cartaz = { ...LOOKS.c, ...shared(LOOKS.c), scenery: { ...LOOKS.c.scenery, ground: '#f4ecdd', sky: '#f4ecdd' } };

const loader = new GLTFLoader();
const loadModel = (model) => loader.loadAsync(`models/${model}.glb`);
const renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
const figures = await loadFigures(loadModel);
const figureOf = (model) => figures[CAST.findIndex((each) => each.model === model)];

await drawFigures();
const places = {};
for (const [variant, look] of Object.entries(LOOKS)) places[variant] = await drawScenes(variant, look);
// A script, not JSON: browsers do not read JSON straight from the disk.
await send('scenes.js', `/* Made by render.js: where each Pawn is, in % of the image. */\nconst PAWN_PLACES = ${JSON.stringify(places, null, 2)};\n`);
await fetch('/done', { method: 'POST' });

async function drawFigures() {
  renderer.setSize(400, 480);
  const scene = new Scene();
  const sun = new DirectionalLight('#fff4e0', 2.4);
  sun.position.set(-3, 5, 6);
  scene.add(new HemisphereLight('#ffffff', '#a9a9b8', 1.9), sun);
  const camera = new PerspectiveCamera(20.5, 400 / 480, 0.1, 50);
  camera.position.set(0.9, 1.5, 4.2);
  camera.lookAt(0, 0.6, 0);
  for (const figure of figures) {
    scene.add(figure.group);
    for (const animation of Object.keys(MOMENTS)) {
      pose(figure, animation);
      renderer.render(scene, camera);
      await sendImage(`${CAST[figure.index].model.replace('character-', '')}-${animation}`);
    }
    scene.remove(figure.group);
  }
}

/** The two moments of the camera: the whole Board and the stage of the Atuante. */
async function drawScenes(variant, look) {
  renderer.setSize(...WIDE);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = look.dress === dressPoster ? BasicShadowMap : PCFShadowMap;
  const track = createTrack();
  const scene = await createStage(look.scenery, track, loadModel);
  const sun = scene.children[1];
  // Right after the two lights and the floor come the Spaces.
  scene.children.slice(3, 3 + track.length).forEach((space, position) => paintSpace(space, position, look.spaces));
  look.dress?.(scene, sun, look.scenery);

  const camera = new PerspectiveCamera(36, WIDE[0] / WIDE[1], 0.1, 120);
  aim(camera, look.board);
  const pawns = {};
  for (const [team, { space, models, pose: animation }] of Object.entries(PAWNS)) {
    const { x, z } = track[space];
    const base = disc(1.15, 0.16, look.teams[team]);
    base.position.set(x, 0.22, z);
    scene.add(base);
    models.forEach((model, index) => {
      const figure = figureOf(model);
      pose(figure, animation);
      figure.group.scale.setScalar(1.45);
      figure.group.position.set(x + (index ? 0.58 : -0.58), 0.3, z);
      scene.add(figure.group);
    });
    const place = new Vector3(x, 0.2, z + 1.15).project(camera);
    pawns[team] = [((place.x + 1) * 50).toFixed(1), ((1 - place.y) * 50).toFixed(1)].map(Number);
  }
  renderer.render(scene, camera);
  await sendImage(`scene-${variant}-board`);

  const performer = figureOf(PERFORMER);
  pose(performer, 'nervoso');
  performer.group.scale.setScalar(2.6);
  performer.group.position.set(0, 0.4, 9);
  const podium = disc(1.9, 0.4, look.podium);
  podium.position.set(0, 0.2, 9);
  scene.add(podium);
  scene.userData.showStage?.();
  aim(camera, look.stage);
  renderer.render(scene, camera);
  await sendImage(`scene-${variant}-stage`);
  for (const { group } of figures) group.removeFromParent();
  return pawns;
}

function pose(figure, animation) {
  setAnimation(figure, animation);
  animate(figure, MOMENTS[animation] - figure.index * 0.37, 0);
}

function aim(camera, { from, to }) {
  camera.position.set(...from);
  camera.lookAt(...to);
  camera.updateMatrixWorld();
}

function disc(radius, height, color) {
  const mesh = new Mesh(new CylinderGeometry(radius, radius, height, 48), new MeshStandardMaterial({ color }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

/** The label goes on top of the Space, so that the color is never alone. */
function paintSpace(space, position, colors) {
  const special = Object.keys(SPECIAL).find((label) => SPECIAL[label].includes(position));
  const isEnd = position === 0 || position === LAST_SPACE;
  const color = isEnd ? colors.end : colors[special ?? 'plain'];
  const side = new MeshStandardMaterial({ color });
  const canvas = Object.assign(document.createElement('canvas'), { width: 128, height: 128 });
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.fillRect(0, 0, 128, 128);
  context.fillStyle = '#141414';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `800 ${special ? 76 : isEnd ? 34 : 50}px system-ui`;
  context.fillText(position === 0 ? 'Início' : isEnd ? 'Fim' : special ?? position, 64, 70);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  space.material = [side, side, new MeshStandardMaterial({ map }), side, side, side];
}

/** A dark stage: curtain at the back, and the light falls only where the game is. */
function dressTheatre(scene, sun) {
  scene.children[0].intensity = 0.35;
  sun.intensity = 0.25;
  const curtain = (z) => {
    const geometry = new PlaneGeometry(60, 16, 480, 1);
    const points = geometry.attributes.position;
    for (let index = 0; index < points.count; index += 1) points.setZ(index, Math.sin(points.getX(index) * 3.4) * 0.35);
    geometry.computeVertexNormals();
    const mesh = new Mesh(geometry, new MeshStandardMaterial({ color: '#b3152f', side: DoubleSide }));
    mesh.position.set(0, 8, z);
    mesh.receiveShadow = true;
    return mesh;
  };
  const back = curtain(-9);
  const light = spot([0, 20, 9], [0, 0, 0], 0.62, 3.6);
  scene.add(back, light, light.target);
  scene.userData.showStage = () => {
    light.intensity = 0.5;
    back.position.z = 6.7;
    const follow = spot([0, 9, 24], [0, 2, 9], 0.2, 2.8);
    const beam = new Mesh(new ConeGeometry(1.9, 14, 64, 1, true),
      new MeshBasicMaterial({ color: '#f7e9c4', transparent: true, opacity: 0.09, blending: AdditiveBlending, side: DoubleSide, depthWrite: false }));
    beam.position.set(0, 7, 9);
    scene.add(follow, follow.target, beam);
  };
}

function spot(from, to, angle, intensity) {
  const light = new SpotLight('#fff0cf', intensity, 0, angle, 0.25, 0);
  light.position.set(...from);
  light.target.position.set(...to);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.03;
  return light;
}

/** Print on paper: the scenery in flat inks and the shadow in solid black. */
function dressPoster(scene, sun, { ground }) {
  const inks = ['#ff7ab8', '#2fd07a', '#58a8ff', '#ff8f2b'].map((color) => new MeshToonMaterial({ color }));
  const floor = scene.children[2];
  floor.material = new MeshBasicMaterial({ color: new Color(ground) });
  floor.receiveShadow = false;
  const shadow = new Mesh(floor.geometry, new ShadowMaterial({ color: '#141414', opacity: 0.9 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.01;
  shadow.receiveShadow = true;
  scene.children.slice(3 + LAST_SPACE + 1).forEach((object, index) => object.traverse((node) => {
    if (node.isMesh) node.material = inks[index % inks.length];
  }));
  sun.position.set(-7, 13, 5);
  scene.add(shadow);
}

async function sendImage(name) {
  const image = await new Promise((done) => renderer.domElement.toBlob(done, 'image/webp', 0.86));
  await send(`${name}.webp`, image);
}

async function send(name, body) {
  await fetch(`/${name}`, { method: 'POST', body });
}
