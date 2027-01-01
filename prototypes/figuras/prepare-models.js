/**
 * @file Copies the models in use from the unzipped Kenney packs, without what the page does not
 * need: the other animations and the tangents, which only serve normal maps.
 *
 * Usage: node prepare-models.js <folder with the unzipped packs>
 */
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CAST } from './cast.js';
import { SCENERIES } from './scenery.js';

const PACK_FOLDERS = {
  'mini-characters': 'mini-characters',
  'fantasy-town': 'fantasy-town-kit_2.0',
  castle: 'castle-kit',
  'mini-forest': 'mini-forest_1.0',
  survival: 'survival-kit',
};
const KEPT_ANIMATIONS = new Set(['idle', 'walk']);
const MODELS = join(import.meta.dirname, 'models');
const HEADER_SIZE = 20;
const CHUNK_HEADER_SIZE = 8;

const source = process.argv[2];
if (!source) throw new Error('Informe a pasta com os pacotes da Kenney descompactados.');

const used = new Set([
  ...CAST.flatMap(({ model, held }) => [model, held])
    .filter(Boolean)
    .map((model) => `mini-characters/${model}`),
  ...Object.values(SCENERIES).flatMap(({ pieces }) => pieces.map(({ model }) => model)),
]);

await rm(MODELS, { recursive: true, force: true });
for (const [pack, folder] of Object.entries(PACK_FOLDERS)) {
  const from = join(source, folder);
  await mkdir(join(MODELS, pack, 'Textures'), { recursive: true });
  await copyFile(join(from, 'License.txt'), join(MODELS, pack, 'License.txt'));
  const texture = join('Textures', 'colormap.png');
  await copyFile(join(from, 'Models', 'GLB format', texture), join(MODELS, pack, texture));
}
for (const model of used) {
  const [pack, file] = model.split('/');
  const original = await readFile(join(source, PACK_FOLDERS[pack], 'Models', 'GLB format', `${file}.glb`));
  await writeFile(join(MODELS, pack, `${file}.glb`), slim(original));
}
console.log(`${used.size} modelos em ${MODELS}`);

function slim(glb) {
  const jsonSize = glb.readUInt32LE(12);
  const json = JSON.parse(glb.subarray(HEADER_SIZE, HEADER_SIZE + jsonSize));
  const binary = glb.subarray(HEADER_SIZE + jsonSize + CHUNK_HEADER_SIZE);

  json.animations = json.animations?.filter(({ name }) => KEPT_ANIMATIONS.has(name));
  if (!json.animations?.length) delete json.animations;
  const primitives = json.meshes.flatMap((mesh) => mesh.primitives);
  for (const { attributes } of primitives) delete attributes.TANGENT;

  const accessors = [];
  const bufferViews = [];
  const chunks = [];
  const moved = new Map();
  let size = 0;
  const keep = (index) => {
    if (moved.has(index)) return moved.get(index);
    const accessor = json.accessors[index];
    const view = json.bufferViews[accessor.bufferView];
    const start = view.byteOffset ?? 0;
    const data = padded(binary.subarray(start, start + view.byteLength), 0);
    bufferViews.push({ ...view, byteOffset: size });
    chunks.push(data);
    size += data.length;
    moved.set(index, accessors.length);
    accessors.push({ ...accessor, bufferView: bufferViews.length - 1 });
    return accessors.length - 1;
  };
  for (const primitive of primitives) {
    primitive.indices = keep(primitive.indices);
    for (const name of Object.keys(primitive.attributes)) {
      primitive.attributes[name] = keep(primitive.attributes[name]);
    }
  }
  for (const skin of json.skins ?? []) skin.inverseBindMatrices = keep(skin.inverseBindMatrices);
  for (const sampler of (json.animations ?? []).flatMap(({ samplers }) => samplers)) {
    sampler.input = keep(sampler.input);
    sampler.output = keep(sampler.output);
  }
  Object.assign(json, { accessors, bufferViews, buffers: [{ byteLength: size }] });

  const text = padded(Buffer.from(JSON.stringify(json)), 0x20);
  const body = [header(text.length, 'JSON'), text, header(size, 'BIN\0'), ...chunks];
  const start = Buffer.alloc(12);
  start.write('glTF');
  start.writeUInt32LE(2, 4);
  start.writeUInt32LE(12 + body.reduce((total, { length }) => total + length, 0), 8);
  return Buffer.concat([start, ...body]);
}

function header(size, type) {
  const bytes = Buffer.alloc(CHUNK_HEADER_SIZE);
  bytes.writeUInt32LE(size);
  bytes.write(type, 4, 'latin1');
  return bytes;
}

function padded(bytes, filler) {
  return Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4, filler)]);
}
