import { readFile } from 'node:fs/promises';

// The source crops are already encoded JPEGs/PNGs. Embed their original bytes
// in the GLB so the browser needs only the model request, even on a cold load.
export const campusSurfaces = {
  roofEmblem: 'uit-20-years.png',
  aLouvres: 'a-louvres.jpg',
  aLobby: 'a-lobby.jpg',
  crown: 'canopy-leaves.jpg',
  towerGlass: 'e-curtain-wall.jpg',
  entrance: 'e-lobby.jpg',
  galleryRear: 'b-gallery.jpg',
  innerCore: 'b-stair-core.jpg',
  clippedLeaf: 'clipped-foliage.jpg',
  leafSpray: 'foliage-spray.png',
  grass: 'lawn.jpg',
  bedrock: 'weathered-rock.jpg',
  road: 'asphalt.jpg',
  paving: 'courtyard-paving.jpg',
};

export function campusTextureWriter(writer) {
  return {
    async writeMaterialAsync(material, definition) {
      const file = campusSurfaces[material.name];
      if (!file) return;
      const bytes = await readFile(new URL('../assets/campus-materials/' + file, import.meta.url));
      const mimeType = file.endsWith('.png') ? 'image/png' : 'image/jpeg';
      const view = await writer.processBufferViewImage(new Blob([bytes], { type: mimeType }));
      const gltf = writer.json;
      gltf.images ??= [];
      gltf.textures ??= [];
      gltf.samplers ??= [];
      const wrapping = ['grass', 'road', 'paving', 'clippedLeaf'].includes(material.name)
        ? 33648
        : 10497;
      let sampler = gltf.samplers.findIndex((s) => s.wrapS === wrapping && s.wrapT === wrapping);
      if (sampler < 0)
        sampler =
          gltf.samplers.push({
            wrapS: wrapping,
            wrapT: wrapping,
            magFilter: 9729,
            minFilter: 9987,
          }) - 1;
      const source = gltf.images.push({ name: material.name, bufferView: view, mimeType }) - 1;
      const index = gltf.textures.push({ source, sampler }) - 1;
      definition.pbrMetallicRoughness.baseColorTexture = { index };
    },
  };
}
