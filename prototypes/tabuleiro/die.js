/** @file The 3D die, on a canvas of its own, so that the page decides where it rolls. */
import { FACE_NUMBERS, rollPose } from '../figuras/die.js';
import {
  BoxGeometry, CanvasTexture, CylinderGeometry, DirectionalLight, HemisphereLight, Mesh, MeshStandardMaterial,
  PerspectiveCamera, Scene, SRGBColorSpace, WebGLRenderer,
} from '../figuras/vendor/three/three.module.js';

const SIZE = 1.3;
/** So that the icon on top is upright for whoever watches, whatever face it is. */
const UPRIGHT = { 1: 0, 2: 0, 3: Math.PI / 2, 4: -Math.PI / 2, 5: Math.PI, 6: Math.PI };

export function createDie(canvas, faces) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  const sun = new DirectionalLight('#fff4e0', 2.2);
  sun.position.set(-3, 8, 3);
  sun.castShadow = true;
  scene.add(new HemisphereLight('#ffffff', '#a9b4c8', 2), sun);
  const tray = new Mesh(new CylinderGeometry(1.75, 1.75, 0.2, 64), new MeshStandardMaterial({ color: '#2457d6' }));
  tray.position.y = -0.1;
  tray.receiveShadow = true;
  const camera = new PerspectiveCamera(33, 1, 0.1, 50);
  camera.position.set(0, 7, 4.2);
  camera.lookAt(0, 0.55, 0);

  const materials = Object.fromEntries(Object.entries(faces).map(([kind, canvases]) => [kind, FACE_NUMBERS.map((number) => {
    const map = new CanvasTexture(canvases[number - 1]);
    map.colorSpace = SRGBColorSpace;
    return new MeshStandardMaterial({ map });
  })]));
  const die = new Mesh(new BoxGeometry(SIZE, SIZE, SIZE), materials.movement);
  die.castShadow = true;
  die.rotation.order = 'YXZ';
  scene.add(tray, die);

  return {
    /** `progress`: from 0, thrown, to 1, stopped. */
    draw({ kind, number, progress }) {
      const size = canvas.clientWidth;
      renderer.setPixelRatio(devicePixelRatio);
      renderer.setSize(size, size, false);
      die.material = materials[kind];
      const { rotation: [x, y, z], height } = rollPose(number, progress);
      die.rotation.set(x, y + UPRIGHT[number], z);
      die.updateMatrix();
      // A tilted die needs more room under its center, or its corner would enter the tray.
      const [, a, , , , b, , , , c] = die.matrix.elements;
      die.position.set(0, (SIZE / 2) * (Math.abs(a) + Math.abs(b) + Math.abs(c)) + height * 0.6, 0);
      renderer.render(scene, camera);
    },
  };
}
