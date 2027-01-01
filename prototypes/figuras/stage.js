/** @file Everything in the scene but the figures: light, ground, track, scenery and die. */
import { FACE_NUMBERS, rollPose } from './die.js';
import {
  BoxGeometry, CanvasTexture, Color, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial,
  PlaneGeometry, Scene, SRGBColorSpace,
} from './vendor/three/three.module.js';

/** The same as in `src/game/board.js`, for the Board of 40 Spaces. */
const SPECIAL_SPACES = {
  '#4caf7a': [4, 13, 22, 31],
  '#e05a4e': [8, 18, 27, 37],
  '#f2b632': [6, 15, 24, 34],
};
const END_COLOR = '#7a5cc9';
const DIE_SIZE = 1.3;
const DIE_PLACE = { x: 0, z: 2.5 };
const ROLL_SECONDS = 2;
const REST_SECONDS = 1.5;
const PIPS = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};

export async function createStage({ ground, space, sky, pieces }, track, loadModel) {
  const scene = new Scene();
  scene.background = new Color(sky);
  scene.add(new HemisphereLight('#ffffff', '#8a8f7a', 1.8), createSun());

  const floor = new Mesh(new PlaneGeometry(160, 160), new MeshStandardMaterial({ color: ground }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor, ...createSpaces(track, space));

  const models = new Map();
  await Promise.all([...new Set(pieces.map(({ model }) => model))].map(async (model) => {
    models.set(model, (await loadModel(model)).scene);
  }));
  for (const { model, x, y, z, turn, scale } of pieces) {
    const object = models.get(model).clone();
    object.position.set(x, y, z);
    object.rotation.y = (turn * Math.PI) / 2;
    object.scale.setScalar(scale);
    object.traverse((node) => {
      if (node.isMesh) node.castShadow = node.receiveShadow = true;
    });
    scene.add(object);
  }
  return scene;
}

function createSun() {
  const sun = new DirectionalLight('#fff4e0', 2.4);
  sun.position.set(-9, 16, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 50 });
  return sun;
}

function createSpaces(track, color) {
  const geometry = new BoxGeometry(0.94, 0.15, 0.94);
  const colors = track.map(() => color);
  colors[0] = colors[track.length - 1] = END_COLOR;
  for (const [special, positions] of Object.entries(SPECIAL_SPACES)) {
    for (const position of positions) colors[position] = special;
  }
  const materials = new Map([...new Set(colors)].map((each) =>
    [each, new MeshStandardMaterial({ color: each })]));
  return track.map(({ x, z }, position) => {
    const space = new Mesh(geometry, materials.get(colors[position]));
    space.position.set(x, 0.075, z);
    space.receiveShadow = true;
    return space;
  });
}

/** A die that rolls again on its own, so that the measurement always has one rolling. */
export function createDie(onStop) {
  const die = new Mesh(new BoxGeometry(DIE_SIZE, DIE_SIZE, DIE_SIZE), FACE_NUMBERS.map(createFace));
  die.castShadow = true;
  let number = 1;
  let elapsed = Infinity;
  let hasStopped = true;
  return {
    object: die,
    update(delta) {
      elapsed += delta;
      if (elapsed > ROLL_SECONDS + REST_SECONDS) {
        number = 1 + Math.floor(Math.random() * 6);
        elapsed = 0;
        hasStopped = false;
      }
      const { rotation, height } = rollPose(number, Math.min(elapsed / ROLL_SECONDS, 1));
      die.rotation.set(...rotation);
      die.updateMatrix();
      // A tilted die needs more room under its center, or its corner would enter the ground.
      const [, a, , , , b, , , , c] = die.matrix.elements;
      const halfHeight = (DIE_SIZE / 2) * (Math.abs(a) + Math.abs(b) + Math.abs(c));
      die.position.set(DIE_PLACE.x, halfHeight + height, DIE_PLACE.z);
      if (elapsed >= ROLL_SECONDS && !hasStopped) {
        hasStopped = true;
        onStop(number);
      }
    },
  };
}

function createFace(number) {
  const size = 128;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const context = canvas.getContext('2d');
  context.fillStyle = '#fffaf0';
  context.fillRect(0, 0, size, size);
  context.fillStyle = '#3b1a5a';
  for (const pip of PIPS[number]) {
    context.beginPath();
    context.arc(32 + (pip % 3) * 32, 32 + Math.floor(pip / 3) * 32, 12, 0, Math.PI * 2);
    context.fill();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return new MeshStandardMaterial({ map });
}
