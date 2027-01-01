/** @file The 16 figures: loading, animating and walking along the track. */
import { CAST } from './cast.js';
import { POSES } from './poses.js';
import { AnimationMixer, Group, MeshStandardMaterial } from './vendor/three/three.module.js';

const PACK_CLIPS = { parado: 'idle', andando: 'walk' };
export const ANIMATIONS = ['parado', 'andando', 'nervoso', 'triste', 'comemorando'];

const SCALE = 1.25;
const SPACES_PER_SECOND = 1.4;
const GALLERY_COLUMNS = 8;
/** The figures start spread along the track, each one on a Space of its own. */
const SPACES_APART = 2.5;
const GRAY = new MeshStandardMaterial({ color: '#b9b9b9' });

/** @param {(model: string) => Promise<import('./vendor/three/three.module.js').Object3D>} loadModel */
export async function loadFigures(loadModel) {
  return Promise.all(CAST.map(async ({ model, name, held }, index) => {
    const { scene, animations } = await loadModel(`mini-characters/${model}`);
    const bones = {};
    scene.traverse((node) => (bones[node.name] = node));
    if (held) {
      const object = (await loadModel(`mini-characters/${held}`)).scene;
      object.position.set(0.16, -0.2, 0.1);
      object.rotation.y = Math.PI / 2;
      bones['arm-left'].add(object);
    }
    const mixer = new AnimationMixer(scene);
    const actions = Object.fromEntries(Object.entries(PACK_CLIPS).map(([animation, clip]) =>
      [animation, mixer.clipAction(animations.find((candidate) => candidate.name === clip))]));

    const group = new Group();
    group.add(scene);
    group.scale.setScalar(SCALE);
    const figure = {
      name, index, group, bones, mixer, actions,
      animation: null,
      travelled: Math.floor(index * SPACES_APART),
    };
    scene.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = true;
      node.userData.painted = node.material;
    });
    return figure;
  }));
}

export function setAnimation(figure, animation) {
  if (figure.animation === animation) return;
  figure.animation = animation;
  // Gives the bones back as they were, so that nothing of the last animation stays.
  figure.mixer.stopAllAction();
  for (const bone of ['torso', 'head', 'arm-left', 'arm-right', 'leg-left', 'leg-right']) {
    figure.bones[bone].rotation.set(0, 0, 0);
  }
  figure.bones.root.position.set(0, 0, 0);
  figure.actions[animation]?.reset().play();
  if (animation !== 'andando') figure.travelled = Math.round(figure.travelled);
}

export function animate(figure, time, delta) {
  const pose = POSES[figure.animation];
  if (!pose) return figure.mixer.update(delta);
  // Out of step with each other, as they would be in the game.
  const { bones, body } = pose(time + figure.index * 0.37);
  for (const [bone, turn] of Object.entries(bones)) figure.bones[bone].rotation.set(...turn);
  figure.bones.root.position.set(...body);
}

export function placeOnTrack(figure, track, delta) {
  const isWalking = figure.animation === 'andando';
  if (isWalking) figure.travelled = (figure.travelled + delta * SPACES_PER_SECOND) % (track.length - 1);
  const position = Math.floor(figure.travelled) % track.length;
  const [from, to] = [track[position], track[Math.min(position + 1, track.length - 1)]];
  const advance = figure.travelled % 1;
  const { group } = figure;
  group.position.set(from.x + (to.x - from.x) * advance, 0.15, from.z + (to.z - from.z) * advance);
  group.rotation.y = isWalking ? Math.atan2(to.x - from.x, to.z - from.z) : 0;
}

export function placeInGallery({ group, index }, center) {
  const column = index % GALLERY_COLUMNS;
  const row = Math.floor(index / GALLERY_COLUMNS);
  group.position.set(center.x + (column - (GALLERY_COLUMNS - 1) / 2) * 1.35, 0, center.z + row * 2.6);
  group.rotation.y = 0;
}

export function setGray(figure, isGray) {
  figure.group.traverse((node) => {
    if (node.isMesh) node.material = isGray ? GRAY : node.userData.painted;
  });
}
