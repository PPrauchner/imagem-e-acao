/** @file The Board in 3D: the place of each layout, the Spaces and the Personagens. */
import { CAST } from '../figuras/cast.js';
import { animate, loadFigures, setAnimation } from '../figuras/figures.js';
import { GLTFLoader } from '../figuras/vendor/three/GLTFLoader.js';
import {
  BoxGeometry, BufferGeometry, Cache, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Float32BufferAttribute,
  Fog, Group, HemisphereLight, Mesh, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, Scene,
  SRGBColorSpace, Vector3, WebGLRenderer,
} from '../figuras/vendor/three/three.module.js';
import { SPECIALS, specialsOf } from './data.js';
import { findStartSquare, SPACE_SIZES } from './placement.js';
import { createTrack, describeHill, PITCH } from './tracks.js';

export const SPACE_COLORS = { plain: '#fff3d0', 'advance-2': '#79cf7e', 'go-back-2': '#ff6b78', 'all-play': '#f4d95c', end: '#b99bff' };
const GRASS = '#6cc26a';
const SKY = '#9ddcf5';
const SPACE_HEIGHT = 0.18;
const VILLAGE = 'fantasy-town';

export async function createScene(canvas) {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const camera = new PerspectiveCamera(36, 16 / 9, 0.1, 160);
  Cache.enabled = true;
  const loader = new GLTFLoader();
  const loadModel = (model) => loader.loadAsync(`../figuras/models/${model}.glb`);
  const figures = await loadFigures(loadModel);
  const figureOf = (model) => figures[CAST.findIndex((each) => each.model === `character-${model}`)];
  const models = new Map();
  let scene;
  let sun;
  let frame;

  return {
    async build(layout, size, crowd) {
      const track = createTrack(layout, size);
      const pieces = PLACES[layout](track, size);
      await Promise.all([...new Set(pieces.map(({ model }) => model))].filter((model) => !models.has(model))
        .map(async (model) => models.set(model, (await loadModel(model)).scene)));
      scene = new Scene();
      scene.background = new Color(layout === 'mesa' ? '#d9a066' : SKY);
      if (layout === 'estrada') scene.fog = new Fog(SKY, 24, 62);
      sun = createSun();
      scene.add(new HemisphereLight('#ffffff', '#8a8f7a', 1.9), sun, sun.target, ...GROUNDS[layout](track, size));
      track.forEach((place, position) => scene.add(createSpace(place, position, size, SPACE_SIZES[layout])));
      for (let order = 0; order < crowd; order += 1) scene.add(createStartSquare(track[0], order, crowd, layout));
      frame = createFrame(SPACE_SIZES[layout]);
      for (const piece of pieces) scene.add(placePiece(models.get(piece.model).clone(), piece));
    },

    draw({ pawns, turnPlace, shot, shift, time, delta }) {
      const { clientWidth: width, clientHeight: height } = canvas;
      renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.setViewOffset(width, height, -shift.x * width, -shift.y * height, width, height);
      camera.position.set(...shot.from);
      camera.lookAt(...shot.to);
      camera.updateMatrixWorld();
      // The light follows the camera, so that the shadows are sharp where the action is.
      sun.target.position.set(...shot.to);
      sun.position.set(shot.to[0] - 9, 18, shot.to[2] + 9);

      for (const { group } of figures) group.removeFromParent();
      // Shows which Space has the turn.
      if (turnPlace) {
        frame.position.set(turnPlace.x, turnPlace.y + SPACE_HEIGHT, turnPlace.z);
        frame.rotation.y = turnPlace.turn;
        scene.add(frame);
      } else frame.removeFromParent();
      for (const pawn of pawns) {
        const facing = Math.atan2(camera.position.x - pawn.x, camera.position.z - pawn.z);
        for (const { model, x, z } of pawn.members) {
          const figure = figureOf(model);
          setAnimation(figure, pawn.animation);
          animate(figure, time, delta);
          figure.group.scale.setScalar(pawn.scale);
          figure.group.position.set(pawn.x + x, pawn.y + SPACE_HEIGHT, pawn.z + z);
          figure.group.rotation.y = pawn.heading ?? facing;
          scene.add(figure.group);
        }
      }
      renderer.render(scene, camera);
    },

    /** @returns {{x: number, y: number}} From 0 to 1, from the top left of the screen. */
    project({ x, y, z }, height) {
      const point = new Vector3(x, y + height, z).project(camera);
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
    },
  };
}

function createSun() {
  const sun = new DirectionalLight('#fff4e0', 2.3);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.04;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, far: 60 });
  return sun;
}

/** A white edge on top of the Space. */
function createFrame(side) {
  const material = new MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.6 });
  const bar = (width, depth, x, z) => {
    const mesh = new Mesh(new BoxGeometry(width, 0.08, depth), material);
    mesh.position.set(x, 0, z);
    return mesh;
  };
  const edge = side / 2;
  return new Group().add(bar(side + 0.08, 0.08, 0, edge), bar(side + 0.08, 0.08, 0, -edge), bar(0.08, side, edge, 0), bar(0.08, side, -edge, 0));
}

/** The start grows when several Teams wait in it. The first Space is not turned in any layout. */
function createStartSquare({ x, z }, order, crowd, layout) {
  const size = SPACE_SIZES[layout];
  const [side, front] = findStartSquare(order, crowd, layout);
  const square = new Mesh(new BoxGeometry(size, SPACE_HEIGHT, size), new MeshStandardMaterial({ color: SPACE_COLORS.end }));
  square.position.set(x + side, SPACE_HEIGHT / 2, z + front);
  square.castShadow = square.receiveShadow = true;
  return square;
}

/** The label is on the Space itself, so that the color is never alone. */
function createSpace({ x, y, z, turn }, position, size, side) {
  const special = specialsOf(size)[position];
  const isEnd = position === 0 || position === size;
  const color = SPACE_COLORS[isEnd ? 'end' : special ?? 'plain'];
  const text = position === 0 ? 'Largada' : isEnd ? 'Chegada' : special ? SPECIALS[special].mark : position;
  const canvas = Object.assign(document.createElement('canvas'), { width: 256, height: 256 });
  const context = canvas.getContext('2d');
  context.fillStyle = color;
  context.fillRect(0, 0, 256, 256);
  context.fillStyle = '#1b2a4e';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `700 ${{ Largada: 74, Chegada: 70, Todos: 92 }[text] ?? (special ? 170 : 130)}px "Barlow Condensed"`;
  context.fillText(text, 128, 138);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const edge = new MeshStandardMaterial({ color });
  const space = new Mesh(new BoxGeometry(side, SPACE_HEIGHT, side), [edge, edge, new MeshStandardMaterial({ map }), edge, edge, edge]);
  space.position.set(x, y + SPACE_HEIGHT / 2, z);
  space.rotation.y = turn;
  space.castShadow = space.receiveShadow = true;
  return space;
}

/* ---------- The ground of each layout ---------- */
function createFloor(color, y) {
  const floor = new Mesh(new PlaneGeometry(240, 240), new MeshStandardMaterial({ color }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = y;
  floor.receiveShadow = true;
  return floor;
}

const halfWidth = (track) => Math.max(...track.map(({ x }) => x)) + 7.4;
const halfDepth = (track) => Math.max(...track.map(({ z }) => z)) + 2;

const GROUNDS = {
  /** The Board is an object on a table, with an edge of its own. */
  mesa(track) {
    const block = (width, height, depth, color, y) => {
      const mesh = new Mesh(new BoxGeometry(width, height, depth), new MeshStandardMaterial({ color }));
      mesh.position.y = y;
      mesh.castShadow = mesh.receiveShadow = true;
      return mesh;
    };
    const [width, depth] = [halfWidth(track) * 2, halfDepth(track) * 2];
    return [createFloor('#d9a066', -0.9), block(width, 0.6, depth, GRASS, -0.3), block(width + 0.7, 0.7, depth + 0.7, '#ffffff', -0.45)];
  },
  montanha: (track, size) => [createFloor(GRASS, 0), createHillMesh(size)],
  estrada: () => [createFloor(GRASS, 0)],
};

/** A hill with a step for each turn of the spiral. */
function createHillMesh(size) {
  const { radius, height, lastAngle, radiusAt } = describeHill(size);
  const full = Math.PI * 2;
  const edge = radius + PITCH / 2;
  const heightAt = (distance, direction) => {
    const turns = Math.round(((radius - distance) * full / PITCH - direction) / full);
    const angle = Math.max(0, Math.min(direction + turns * full, lastAngle));
    return distance > radiusAt(angle) + PITCH / 2 ? 0 : (height * angle) / lastAngle;
  };
  const [rings, slices] = [90, 120];
  const positions = [];
  const colors = [];
  const grass = new Color('#5bb05c');
  const earth = new Color('#c98d55');
  const point = (ring, slice) => {
    const [distance, direction] = [(edge * ring) / rings, (full * slice) / slices];
    return [distance * Math.sin(direction), heightAt(distance, direction % full), distance * Math.cos(direction)];
  };
  for (let ring = 0; ring < rings; ring += 1) {
    for (let slice = 0; slice < slices; slice += 1) {
      const corners = [point(ring, slice), point(ring + 1, slice), point(ring + 1, slice + 1), point(ring, slice + 1)];
      const heights = corners.map(([, y]) => y);
      const color = Math.max(...heights) - Math.min(...heights) > 0.3 ? earth : grass;
      for (const corner of [0, 1, 2, 0, 2, 3]) {
        positions.push(...corners[corner]);
        colors.push(color.r, color.g, color.b);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const hill = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }));
  hill.position.y = 0.01;
  hill.castShadow = hill.receiveShadow = true;
  return hill;
}

/* ---------- Scenery ---------- */
/** Only what leaves room for the Spaces, the start and the Personagens. */
const clearOf = (track, room) => ({ x, z }) => track.every((place) => Math.hypot(place.x - x, place.z - z) > room);

function house(x, z, turn, scale = 1.5) {
  const walls = ['wall-wood-door', 'wall-wood-window-shutters', 'wall-wood', 'wall-wood-window-shutters'];
  return [
    ...walls.map((wall, side) => ({ model: `${VILLAGE}/${wall}`, x, z, scale, turn: turn + ((side - 1) * Math.PI) / 2 })),
    { model: `${VILLAGE}/roof-gable`, x, z, y: scale, scale, turn },
  ];
}
const TREES = ['tree-high-round', 'tree'];
const tree = (x, z, index, scale = 1) => ({ model: `${VILLAGE}/${TREES[index % 2]}`, x, z, turn: index, scale: scale * (1 + (index % 3) * 0.12) });

const PLACES = {
  mesa(track, size) {
    const side = halfWidth(track) - 7.4;
    const depth = halfDepth(track);
    // Between the rows: two gaps, or only one on the Board of 20 Spaces.
    const middle = size === 20 ? 0 : (2 - depth) / 2;
    const corners = [[-side - 2.4, depth - 3.4], [-side - 4.6, depth - 1.6], [-side - 6, depth - 4], [side + 2.4, -1], [side + 3, 2.4], [side + 5.6, 0.6], [side + 5, -3.4], [side + 2.6, -depth + 1.4]];
    return [
      ...corners.map(([x, z], index) => tree(x, z, index)),
      ...house(side + 4.2, -depth + 2.2, -0.3), ...house(side + 4, depth - 1.8, -0.2), ...house(-side - 2.6, depth - 1.5, 0.2),
      { model: `${VILLAGE}/fountain-round-detail`, x: 0, z: middle, scale: 0.75 },
      // With only two Spaces between the rows, they would cover the numbers.
      ...(size === 30 ? [] : [
        { model: `${VILLAGE}/stall-red`, x: -2.6, z: middle, scale: 0.9 },
        { model: `${VILLAGE}/stall-green`, x: 2.6, z: middle, scale: 0.9 },
      ]),
      { model: `${VILLAGE}/cart`, x: 1.6, z: -middle || 9, turn: 0.6, scale: 0.8 },
      { model: `${VILLAGE}/hedge`, x: -1.6, z: -middle || 9, scale: 0.9 },
    ].filter(clearOf(track, 1.35)).filter(({ x, z }) => z < depth && (x > -side || z > 6 - depth));
  },

  montanha(track, size) {
    const { radius, height } = describeHill(size);
    const around = Array.from({ length: 26 }, (_, index) => {
      const angle = (index * Math.PI * 2) / 26;
      const distance = radius + 3.6 + (index % 3) * 1.7;
      return { x: Math.sin(angle) * distance, z: Math.cos(angle) * distance, angle, index };
      // The Teams wait for the start at the front left.
    }).filter(({ x, z }) => !(x < 1 && x > -10 && z > radius - 3));
    return [
      ...around.flatMap(({ x, z, angle, index }) => (index % 6 === 3 ? house(x, z, angle, 1.3) : [tree(x, z, index, 0.85)])),
      { model: 'castle/tower-square-base', x: 0, y: height, z: 0, scale: 0.9 },
      { model: 'castle/tower-square-mid-windows', x: 0, y: height + 0.9, z: 0, scale: 0.9 },
      { model: 'castle/tower-square-roof', x: 0, y: height + 1.8, z: 0, scale: 0.9 },
    ];
  },

  estrada(track) {
    const finish = track.at(-1);
    const gate = [-2.2, 2.2].flatMap((side) => ['base', 'mid-windows', 'roof'].map((part, level) =>
      ({ model: `castle/tower-square-${part}`, x: finish.x + side, y: level * 1.2, z: finish.z - 2, scale: 1.2 })));
    return gate.concat(track.flatMap(({ x, z }, position) => [-1, 1].flatMap((side) => {
      const index = position * 2 + (side + 1) / 2;
      const away = x + side * (3.8 + ((index * 7) % 5) * 1.1);
      const place = { x: away, z: z + ((index * 3) % 4) * 0.3 };
      if (!clearOf(track, 3.1)(place)) return [];
      if (position % 7 === 3) return house(x + side * 5.6, z, -side * 1.2, 1.8);
      if (position % 5 === 0) return [{ model: `${VILLAGE}/lantern`, x: x + side * 3.3, z, scale: 1.1 }];
      return [tree(place.x, place.z, index, 1.15)];
    })));
  },
};

function placePiece(object, { x, y = 0, z, turn = 0, scale }) {
  object.position.set(x, y, z);
  object.rotation.y = turn;
  object.scale.setScalar(scale);
  object.traverse((node) => {
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  return object;
}
