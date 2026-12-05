// Procedural reconstruction from the MyUIT site plan and UIT building photographs.
import { mkdir, writeFile } from 'node:fs/promises';
import {
  boundary,
  campusScale,
  coveredWalk,
  places,
  promenades,
} from '../src/features/landing/campusLayout.ts';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ConvexHull } from 'three/addons/math/ConvexHull.js';
import { campusSurfaces, campusTextureWriter } from './campus-textures.mjs';
import { campusCutaway } from './campus-cutaway.mjs';

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((value) => {
      this.result = value;
      this.onloadend?.();
    });
  }
};
const root = new THREE.Group();
root.name = 'UIT_reference_campus';
root.rotation.y = -Math.PI / 2;
root.scale.setScalar(campusScale);
const materials = Object.fromEntries(
  Object.entries({
    stone: '#e4dfce',
    white: '#f8f7ee',
    blue: '#366b94',
    glass: '#5a8987',
    glassDark: '#365e66',
    aLouvres: '#ebe9da',
    aLobby: '#e6e4db',
    roofEmblem: '#ffffff',
    aBlue: '#4483a3',
    crown: '#ffffff',
    towerGlass: '#eff8ff',
    entrance: '#f7f4ed',
    galleryRear: '#b3c0c3',
    innerCore: '#eff7ff',
    clippedLeaf: '#ecf0d7',
    leafSpray: '#f5ffd5',
    palmFrond: '#4e7445',
    mullion: '#36576a',
    facadeBlue: '#9acde4',
    plinthGreen: '#83bc93',
    graphite: '#526068',
    ochre: '#daa744',
    frame: '#dbe5dd',
    roof: '#afc1c2',
    paving: '#c1c9bf',
    grass: '#aab297',
    bedrock: '#ffffff',
    road: '#a0a3a4',
    trunk: '#877663',
    leaf: '#527b61',
    leafLight: '#799571',
    mintRoof: '#809f91',
    terracotta: '#bd8975',
    shelterBlue: '#507ba4',
    water: '#94b9bb',
    uitBlue: '#2996ac',
    roofLattice: '#21adc6',
    skyBlue: '#9abbbb',
    silver: '#b5c1c2',
    sandstone: '#c9b28e',
    gold: '#d1bb7b',
    courtBlue: '#507fa9',
    courtGreen: '#73a58e',
    railRed: '#b96259',
  }).map(([name, color]) => [
    name,
    new THREE.MeshStandardMaterial({
      name,
      color,
      roughness: name.startsWith('glass') ? 0.24 : 0.85,
      metalness: name.startsWith('glass') ? 0.25 : 0,
    }),
  ]),
);
let active;
materials.towerGlass.roughness = 0.19;
materials.towerGlass.metalness = 0.22;
materials.leafSpray.side = THREE.DoubleSide;
materials.leafSpray.alphaTest = 0.38;
materials.roofEmblem.transparent = true;
materials.roofEmblem.depthWrite = false;
materials.palmFrond.side = THREE.DoubleSide;
materials.crown.vertexColors = true;
materials.bedrock.vertexColors = true;
materials.bedrock.roughness = 1;
materials.innerCore.side = materials.galleryRear.side = THREE.DoubleSide;
function mesh(geometry, material, x, y, z, rotation = 0) {
  const object = new THREE.Mesh(geometry, materials[material]);
  object.position.set(x, y, z);
  object.rotation.y = rotation;
  active.add(object);
  return object;
}
function box(x, y, z, w, h, d, material, rotation = 0) {
  return mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, rotation);
}
function cylinder(x, y, z, r, h, material, sides = 32) {
  return mesh(new THREE.CylinderGeometry(r, r, h, sides), material, x, y, z);
}
function beam(a, b, width, material, depth = width) {
  const start = new THREE.Vector3(...a),
    end = new THREE.Vector3(...b);
  const object = box(
    ...start.clone().add(end).multiplyScalar(0.5).toArray(),
    width,
    start.distanceTo(end),
    depth,
    material,
  );
  object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
  return object;
}
function steps(x, z, width, count = 5, rise = 0.18, rotation = 0, material = 'stone') {
  for (let i = 0; i < count; i++) {
    const offset = new THREE.Vector3(0, 0, -i * 0.32).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotation,
    );
    box(
      x + offset.x,
      ((i + 1) * rise) / 2,
      z + offset.z,
      width,
      (i + 1) * rise,
      0.8,
      material,
      rotation,
    );
  }
}
function bench(x, z, rotation = 0) {
  const local = (xx, yy, zz, w, h, d, mat) => {
    const offset = new THREE.Vector3(xx, yy, zz).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotation,
    );
    box(x + offset.x, offset.y, z + offset.z, w, h, d, mat, rotation);
  };
  local(0, 0.55, 0, 2.6, 0.18, 0.7, 'white');
  local(0, 0.95, -0.3, 2.6, 0.65, 0.15, 'white');
  for (const xx of [-0.85, 0.85]) local(xx, 0.23, 0, 0.22, 0.46, 0.6, 'stone');
}

// Splayed pairs of leaflets follow the drooping midrib of each entrance palm.
function palm(x, z, height, twist) {
  cylinder(x, height / 2, z, 0.14, height, 'trunk', 10);
  const vertices = [];
  for (let j = 0; j < 9; j++) {
    const a = twist + j * 2.4,
      dx = Math.cos(a),
      dz = Math.sin(a);
    const point = (t) => [
      x + dx * t * 2.4,
      height + 1.5 * Math.sin(t * 2.3) - 1.55 * t * t,
      z + dz * t * 2.4,
    ];
    for (let i = 1; i <= 13; i++) {
      const t = i / 14,
        base = point(t),
        next = point(t + 0.035);
      for (const side of [-1, 1]) {
        const span = side * (0.16 + 0.55 * Math.sin(Math.PI * t));
        vertices.push(
          ...base,
          ...next,
          base[0] + dx * 0.32 - dz * span,
          base[1] - Math.abs(span) * 0.62,
          base[2] + dz * 0.32 + dx * span,
        );
      }
    }
  }
  const blades = new THREE.BufferGeometry();
  blades.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  blades.computeVertexNormals();
  mesh(blades, 'palmFrond', 0, 0, 0);
}
function planter(x, z, w = 3, d = 2, rotation = 0) {
  box(x, 0.22, z, w, 0.44, d, 'white', rotation);
  box(x, 0.49, z, w - 0.2, 0.16, d - 0.2, 'leaf', rotation);
  for (let i = -1; i <= 1; i++) {
    const offset = new THREE.Vector3((i * w) / 4, 0, 0).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotation,
    );
    mesh(new THREE.IcosahedronGeometry(0.6, 0), 'leafLight', x + offset.x, 0.85, z + offset.z);
  }
}
function canopy(a, b, width = 2.2, height = 3.6) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    length = Math.hypot(dx, dz),
    rotation = -Math.atan2(dz, dx);
  box(
    (a[0] + b[0]) / 2,
    height,
    (a[1] + b[1]) / 2,
    length + 0.6,
    0.17,
    width + 0.4,
    'shelterBlue',
    rotation,
  );
  for (let i = 0; i <= Math.ceil(length / 5); i++) {
    const t = i / Math.ceil(length / 5),
      x = a[0] + dx * t,
      z = a[1] + dz * t;
    for (const side of [-1, 1]) {
      const xx = x + (((side * dz) / length) * width) / 2,
        zz = z - (((side * dx) / length) * width) / 2;
      cylinder(xx, height / 2, zz, 0.065, height, 'uitBlue', 6);
    }
    box(x, height - 0.15, z, 0.1, 0.12, width + 0.4, 'uitBlue', rotation);
  }
}
function railing(a, b, height = 1.1, material = 'silver') {
  for (const y of [0.4, height]) beam([a[0], y, a[1]], [b[0], y, b[1]], 0.055, material);
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i <= Math.ceil(length / 2); i++) {
    const t = i / Math.ceil(length / 2);
    cylinder(
      a[0] + (b[0] - a[0]) * t,
      height / 2,
      a[1] + (b[1] - a[1]) * t,
      0.045,
      height,
      material,
      6,
    );
  }
}
function pitchedRoof(x, z, w, d, y, material = 'roof', rotation = 0) {
  for (const side of [-1, 1]) {
    const offset = new THREE.Vector3(0, 0, (side * d) / 4).applyAxisAngle(
      new THREE.Vector3(0, 1, 0),
      rotation,
    );
    const roof = box(x + offset.x, y, z + offset.z, w, 0.16, d / 2 + 0.2, material, rotation);
    roof.rotateX(side * 0.18);
  }
}
// Simple architectural stroke lettering, exported as geometry with no font/texture dependency.
const glyphs = {
  U: [
    [
      [0, 1],
      [0, 0.2],
      [0.2, 0],
      [0.8, 0],
      [1, 0.2],
      [1, 1],
    ],
  ],
  I: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
    [
      [0, 0],
      [1, 0],
    ],
  ],
  T: [
    [
      [0, 1],
      [1, 1],
    ],
    [
      [0.5, 1],
      [0.5, 0],
    ],
  ],
  A: [
    [
      [0, 0],
      [0.5, 1],
      [1, 0],
    ],
    [
      [0.2, 0.4],
      [0.8, 0.4],
    ],
  ],
  B: [
    [
      [0, 0],
      [0, 1],
      [0.7, 1],
      [1, 0.8],
      [0.7, 0.55],
      [0, 0.55],
    ],
    [
      [0.7, 0.55],
      [1, 0.25],
      [0.7, 0],
      [0, 0],
    ],
  ],
  C: [
    [
      [1, 0.9],
      [0.7, 1],
      [0.15, 1],
      [0, 0.8],
      [0, 0.2],
      [0.15, 0],
      [0.7, 0],
      [1, 0.1],
    ],
  ],
  E: [
    [
      [1, 1],
      [0, 1],
      [0, 0],
      [1, 0],
    ],
    [
      [0, 0.5],
      [0.8, 0.5],
    ],
  ],
  F: [
    [
      [1, 1],
      [0, 1],
      [0, 0],
    ],
    [
      [0, 0.5],
      [0.8, 0.5],
    ],
  ],
  G: [
    [
      [1, 0.85],
      [0.75, 1],
      [0.2, 1],
      [0, 0.8],
      [0, 0.2],
      [0.2, 0],
      [1, 0],
      [1, 0.45],
      [0.6, 0.45],
    ],
  ],
  H: [
    [
      [0, 0],
      [0, 1],
    ],
    [
      [1, 0],
      [1, 1],
    ],
    [
      [0, 0.5],
      [1, 0.5],
    ],
  ],
  N: [
    [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
  ],
  O: [
    [
      [0.2, 0],
      [0, 0.2],
      [0, 0.8],
      [0.2, 1],
      [0.8, 1],
      [1, 0.8],
      [1, 0.2],
      [0.8, 0],
      [0.2, 0],
    ],
  ],
  R: [
    [
      [0, 0],
      [0, 1],
      [0.8, 1],
      [1, 0.8],
      [1, 0.6],
      [0.8, 0.5],
      [0, 0.5],
    ],
    [
      [0.5, 0.5],
      [1, 0],
    ],
  ],
  S: [
    [
      [1, 0.9],
      [0.8, 1],
      [0.2, 1],
      [0, 0.8],
      [0, 0.6],
      [1, 0.4],
      [1, 0.2],
      [0.8, 0],
      [0.2, 0],
      [0, 0.1],
    ],
  ],
  V: [
    [
      [0, 1],
      [0.5, 0],
      [1, 1],
    ],
  ],
  D: [
    [
      [0, 0],
      [0, 1],
      [0.7, 1],
      [1, 0.75],
      [1, 0.25],
      [0.7, 0],
      [0, 0],
    ],
  ],
  M: [
    [
      [0, 0],
      [0, 1],
      [0.5, 0.4],
      [1, 1],
      [1, 0],
    ],
  ],
  L: [
    [
      [0, 1],
      [0, 0],
      [1, 0],
    ],
  ],
  Y: [
    [
      [0, 1],
      [0.5, 0.5],
      [1, 1],
    ],
    [
      [0.5, 0.5],
      [0.5, 0],
    ],
  ],
  P: [
    [
      [0, 0],
      [0, 1],
      [0.8, 1],
      [1, 0.8],
      [1, 0.6],
      [0.8, 0.5],
      [0, 0.5],
    ],
  ],
};
function lettering(text, x, y, z, height, material = 'blue', rotation = 0) {
  const width = text.length * height * 0.8;
  for (let i = 0; i < text.length; i++)
    for (const path of glyphs[text[i]] ?? []) {
      const points = path.map(([xx, yy]) =>
        new THREE.Vector3((i * 0.8 + xx * 0.58) * height - width / 2, yy * height, 0)
          .applyAxisAngle(new THREE.Vector3(0, 1, 0), rotation)
          .add(new THREE.Vector3(x, y, z))
          .toArray(),
      );
      for (let j = 1; j < points.length; j++)
        beam(points[j - 1], points[j], height * 0.055, material, height * 0.07);
    }
}
function building(name, fn, [u, v] = [0, 0], rotation = 0, scale = 1) {
  active = new THREE.Group();
  active.name = name;
  active.position.set(u, 0, v);
  active.rotation.y = rotation;
  active.scale.setScalar(scale);
  root.add(active);
  fn();
  // Merge per material so thousands of façade elements remain a handful of draw calls.
  const buckets = new Map();
  for (const object of active.children) {
    object.updateMatrix();
    const geometry = object.geometry.clone().applyMatrix4(object.matrix);
    const surface = object.material.name;
    if (Object.hasOwn(campusSurfaces, surface)) {
      const uv = geometry.attributes.uv,
        positions = geometry.attributes.position;
      const tileSize = { paving: 1.1, road: 3.5 }[surface];
      for (let i = 0; i < uv.count; i++) {
        if (surface === 'grass') {
          // One continuous lawn across the entire parcel, including variations
          // in cover visible from gate A. Keep UVs inside its photographed detail.
          uv.setXY(i, (positions.getX(i) + 53) / 120, (positions.getZ(i) + 62) / 120);
        } else if (tileSize) {
          const normal = geometry.attributes.normal;
          const vertical = Math.abs(normal.getY(i)) < 0.5;
          const along =
            vertical && Math.abs(normal.getX(i)) > Math.abs(normal.getZ(i))
              ? positions.getZ(i)
              : positions.getX(i);
          uv.setXY(
            i,
            along / tileSize,
            (vertical ? positions.getY(i) : positions.getZ(i)) / tileSize,
          );
        } else if (surface === 'clippedLeaf') {
          uv.setXY(i, uv.getX(i) * 15, (1 - uv.getY(i)) * 4);
        } else uv.setY(i, 1 - uv.getY(i));
      }
    }
    if (!geometry.index) {
      geometry.setIndex(Array.from({ length: geometry.attributes.position.count }, (_, i) => i));
    }
    const bucket = buckets.get(object.material) ?? [];
    bucket.push(geometry);
    buckets.set(object.material, bucket);
    object.geometry.dispose();
  }
  active.clear();
  for (const [material, geometries] of buckets) {
    const geometry = mergeGeometries(geometries);
    geometry.computeBoundingSphere();
    active.add(new THREE.Mesh(geometry, material));
    geometries.forEach((g) => g.dispose());
  }
}

// A closed horizontal outline, extruded upward from its specified elevation.
function slab(outline, bottom, height, material) {
  const shape = new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, -v)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
  geometry.rotateX(-Math.PI / 2);
  return mesh(geometry, material, 0, bottom, 0);
}

function arc(center, radius, start, end, segments = 24) {
  return Array.from({ length: segments + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / segments;
    return [center[0] + radius * Math.cos(a), center[1] + radius * Math.sin(a)];
  });
}

function sector(center, inner, outer, start, end, y, h, material) {
  const segments = Math.max(2, Math.ceil(Math.abs(end - start) * 9));
  return slab(
    [...arc(center, outer, start, end, segments), ...arc(center, inner, end, start, segments)],
    y,
    h,
    material,
  );
}

function innerFacade(radius, from, to, y, height, surface, bays = 1) {
  const geometry = new THREE.CylinderGeometry(
    radius,
    radius,
    height,
    Math.ceil((to - from) * 18),
    1,
    true,
    Math.PI / 2 - to,
    to - from,
  );
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (1 - uv.getX(i)) * bays);
  mesh(geometry, surface, 0, y + height / 2, 0);
}

// Mitred turns keep each road and its pavement continuous through bends.
function strip(points, width, y, material) {
  const normals = points.slice(1).map(([u, v], i) => {
    const [a, b] = points[i];
    return new THREE.Vector2(b - v, u - a).normalize();
  });
  const edges = [-1, 1].map((side) =>
    points.map(([u, v], i) => {
      const before = normals[Math.max(0, i - 1)],
        after = normals[Math.min(i, normals.length - 1)];
      const miter = before.clone().add(after).normalize();
      const offset = (side * width) / (2 * miter.dot(after));
      return [u + miter.x * offset, v + miter.y * offset];
    }),
  );
  slab([...edges[0], ...edges[1].reverse()], y - 0.06, 0.06, material);
}

building('Landscape', () => {
  mesh(campusCutaway(boundary), 'bedrock', 0, 0, 0);
  slab(boundary, -0.08, 0.02, 'stone');
  slab(boundary, -0.06, 0.06, 'grass');
  const ring = arc(places.courtB, 16, 4.87, 1.92, 32);
  const roads = [
    { width: 4.6, path: [places.gateA, [27.5, 45], [29.7, 22.5], [40.5, 13]] },
    {
      width: 3.4,
      path: [
        [29.7, 22.5],
        [53.3, 2],
        [55, -0.5],
        [55.2, -2.5],
        [52.4, -3.8],
        [26.55, -33.85],
      ],
    },
    {
      width: 2.6,
      path: [
        [-45.6, 36.7],
        [-39.7, 37.1],
        [26.8, 44.2],
      ],
    },
    {
      width: 2.3,
      path: [
        [-47.7, 51.3],
        [-41.4, -16.6],
        [-40.8, -18.3],
        [-39, -19.2],
        [-8.7, -19.1],
      ],
    },
    {
      width: 2.6,
      path: [
        [-38, -34.5],
        [-26.6, -20.1],
        [-24.7, -19.3],
      ],
    },
    {
      width: 2.9,
      path: [
        places.gateB,
        [28.9, -39.6],
        [22, -33.5],
        [15.3, -28],
        ...ring,
        [1.6, -0.2],
        [-9.5, 9.6],
        [-12.1, 14],
        [-39.7, 37.1],
      ],
    },
  ];
  for (const { path, width } of roads) strip(path, width + 1.35, 0.045, 'paving');
  for (const { path, width } of roads) strip(path, width, 0.08, 'road');

  const walks = [
    ...promenades,
    [
      [6.3, 22.5],
      [3.8, 32.2],
      [10.6, 40.6],
    ],
    [
      [18.3, 19.1],
      [24, 20],
      [28.7, 20],
    ],
    [places.courtB, [17.4, -27.6], [24, -34.5]],
    [places.courtB, [12.1, -11.4], [18.1, -1.1], coveredWalk.fromA],
    [coveredWalk.fromA, coveredWalk.junction, coveredWalk.toC],
    [coveredWalk.junction, coveredWalk.toE],
    [
      [31.1, 15.1],
      [28, 8.9],
      [25, 6.1],
    ],
  ];
  for (const path of walks) strip(path, 1.5, 0.115, 'paving');
  for (const [x, z] of [coveredWalk.fromA, coveredWalk.toC, coveredWalk.toE])
    box(x, 0.085, z, 2.2, 0.08, 2.2, 'paving', -0.86);
  slab(
    [
      [22.2, 17],
      [28.8, 11.8],
      [35.6, 16],
      [30.7, 21.5],
      [23, 20.3],
    ],
    0,
    0.135,
    'paving',
  );
  slab(
    [
      [11.7, -11.7],
      [21.7, -12.8],
      [27.0, -6.9],
      [18.2, -0.8],
    ],
    0,
    0.12,
    'paving',
  );
  slab(
    [
      [-45.8, 39],
      [26.6, 46.5],
      [13, 50.8],
      [-47.1, 45.2],
    ],
    0,
    0.07,
    'road',
  );
  slab(
    [
      [-42.4, -30.2],
      [-37.7, -34.1],
      [-28.6, -21],
      [-41.5, -20.1],
    ],
    0,
    0.07,
    'paving',
  );
});

// Ring windows and recessed slab edges follow the actual footprint on every side.
function scaledOutline(outline, scale) {
  return outline.map(([u, v]) => [u * scale, v * scale]);
}
function bandedBlock(outline, floors, pitch, roofMaterial, wallMaterial = 'stone') {
  slab(scaledOutline(outline, 1.04), 0.07, 0.18, 'paving');
  slab(scaledOutline(outline, 0.97), 0.25, floors * pitch, 'glass');
  for (let level = 0; level < floors; level++) {
    const y = 0.25 + level * pitch;
    slab(outline, y, pitch * 0.4, wallMaterial);
    slab(outline, y + pitch * 0.4, 0.07, 'uitBlue');
    for (let i = 0; i < outline.length; i++) {
      const [u, v] = outline[i];
      const [a, b] = outline[(i + 1) % outline.length];
      const bays = Math.ceil(Math.hypot(a - u, b - v) / 1.45);
      for (let j = 0; j < bays; j++) {
        const t = j / bays;
        box(
          (u + (a - u) * t) * 0.972,
          y + pitch * 0.72,
          (v + (b - v) * t) * 0.972,
          0.075,
          pitch * 0.56,
          0.075,
          'frame',
        );
      }
    }
  }
  const top = 0.25 + floors * pitch;
  slab(scaledOutline(outline, 1.025), top, 0.22, 'white');
  slab(scaledOutline(outline, 1.018), top + 0.22, 0.11, roofMaterial);
}

const aOutline = [
  [-2.6, -11.2],
  [2.7, -11.2],
  [4.4, -9.6],
  [4.5, -7.8],
  [8.1, -3.9],
  [10.4, -3.8],
  [11.4, -2.6],
  [11.4, 2.9],
  [10.1, 4],
  [8.1, 4],
  [4, 8],
  [3.9, 10.1],
  [2.6, 11.2],
  [-2.5, 11.2],
  [-4.1, 9.6],
  [-4.1, 8.1],
  [-8.2, 4.1],
  [-11.3, 4],
  [-11.4, -3.5],
  [-8.1, -4],
  [-4.1, -8],
  [-4.1, -9.6],
];
function aWing(name, center, radius, height) {
  building(
    name,
    () => {
      const outline = scaledOutline(aOutline, radius);
      bandedBlock(outline, 3, height, 'mintRoof', 'facadeBlue');
      // The photographed frontage has recessed louvre panels separated by blue
      // concrete piers, with a thin projecting ledge casting shade above each bay.
      for (let i = 0; i < outline.length; i++) {
        const [u, v] = outline[i],
          [a, b] = outline[(i + 1) % outline.length];
        const length = Math.hypot(a - u, b - v),
          rotation = -Math.atan2(b - v, a - u);
        box(
          (u + a) * 0.508,
          0.71 + 3 * height,
          (v + b) * 0.508,
          length * 1.018,
          0.24,
          0.14,
          'stone',
          rotation,
        );
        if (length < 2.4) continue;
        const bays = Math.max(1, Math.round(length / 1.5));
        for (let level = 0; level < 3; level++) {
          const y = 0.25 + level * height;
          box(
            (u + a) * 0.505,
            y + 0.96 * height,
            (v + b) * 0.505,
            length,
            0.105,
            0.26,
            'aBlue',
            rotation,
          );
          for (let bay = 0; bay < bays; bay++) {
            const t = (bay + 0.5) / bays;
            if (level === 0 && i === 12 && bay === Math.floor(bays / 2)) continue;
            box(
              (u + (a - u) * t) * 0.987,
              y + 0.67 * height,
              (v + (b - v) * t) * 0.987,
              (length / bays) * 0.86,
              0.51 * height,
              0.12,
              'aLouvres',
              rotation,
            );
          }
        }
      }
      if (name === 'A_teaching_block') {
        // Projecting entrance canopy, blue piers and raised threshold in photo 19.
        const front = 11.2;
        mesh(new THREE.PlaneGeometry(4.0, 1.18), 'aLobby', 0, 0.84, front + 0.07);
        for (const side of [-1, 1]) {
          box(side * 2.12, 0.9, front + 0.4, 0.3, 1.34, 0.96, 'facadeBlue');
          box(side * 2.66, 0.21, front + 1.15, 0.73, 0.33, 2.4, 'stone');
          box(side * 2.66, 0.42, front + 1.15, 0.62, 0.19, 2.24, 'clippedLeaf');
        }
        box(0, 1.6, front + 0.89, 4.88, 0.22, 1.96, 'silver');
        box(0, 0.2, front + 0.66, 4.42, 0.2, 1.45, 'graphite');
        steps(0, front + 2.04, 4.45, 3, 0.09, 0, 'graphite');
        box(0, 0.055, front + 3.26, 4.6, 0.085, 2.45, 'paving');
      }
      const top = 0.59 + 3 * height;
      cylinder(0, top, 0, 3.65 * radius, 0.065, 'white', 40);
      // UIT20-02 includes the anniversary dates and wordmark. Face both
      // copies toward the entrance and preserve the proportions of the PNG.
      const width = 6.35 * radius;
      const emblem = new THREE.PlaneGeometry(width, (width * 500) / 700);
      emblem.rotateX(-Math.PI / 2);
      mesh(emblem, 'roofEmblem', 0, top + 0.047, 0);
    },
    center,
  );
}
aWing('A_teaching_block', places.hallA, 1, 1.19);
aWing('A_library', places.library, 0.68, 0.92);
building(
  'A_connecting_wing',
  () => {
    for (let i = 0; i < 3; i++) {
      box(0, 0.69 + i * 0.93, 0, 8.5, 0.86, 3.1, 'glass');
      box(0, 1.05 + i * 0.93, 0, 8.6, 0.31, 3.35, 'stone');
    }
    box(0, 3.13, 0, 8.8, 0.25, 3.5, 'mintRoof');
  },
  [2.7, 18.8],
  0.51,
);

building(
  'B_curved_courtyard',
  () => {
    const center = [0, 0],
      start = 1.09,
      end = start + Math.PI;
    const inner = 6.15,
      gallery = 8.85,
      outer = 13.7,
      pitch = 1.04;
    const bayAngle = (end - start) / 6;
    // From the A end towards the service hall: six 30-degree bays, stepping
    // down by one storey each. These fractions trace the courtyard cut-outs.
    const recesses = [null, [0, 0.68], null, [0, 0.62], [0.68, 1], [0, 0.37]];
    const polar = (radius, a) => [radius * Math.cos(a), radius * Math.sin(a)];
    sector(center, inner - 0.3, outer + 0.48, start, end, 0.08, 0.17, 'paving');

    for (const [index, recess] of recesses.entries()) {
      const a = start + index * bayAngle,
        b = a + bayAngle;
      const floors = 10 - index,
        roofY = 0.25 + floors * pitch;
      const spans = [];
      if (recess) {
        const left = a + recess[0] * bayAngle,
          right = a + recess[1] * bayAngle;
        if (left > a) spans.push({ from: a, to: left, radius: inner });
        spans.push({ from: left, to: right, radius: gallery });
        if (right < b) spans.push({ from: right, to: b, radius: inner });
      } else spans.push({ from: a, to: b, radius: inner });

      // The slab, exterior wall and gallery stop at the same height as this bay.
      sector(center, gallery + 0.65, outer - 0.26, a, b, 0.25, floors * pitch, 'glassDark');
      for (let level = 0; level < floors; level++) {
        const y = 0.25 + level * pitch;
        sector(center, gallery, outer, a, b, y, 0.19, 'stone');
        sector(center, outer - 0.34, outer - 0.12, a, b, y + 0.18, 0.23, 'facadeBlue');
        sector(center, outer - 0.13, outer + 0.02, a, b, y + 0.4, 0.085, 'uitBlue');
      }
      for (const [u, v] of arc(center, outer - 0.24, a + 0.024, b - 0.024, 5))
        box(u, (roofY + 0.25) / 2, v, 0.17, roofY - 0.25, 0.17, 'facadeBlue');

      // Stop the side panels below the upper neighbour to avoid coincident faces.
      for (const [angle, low] of [
        [a, index === 0 ? 0.25 : roofY],
        [b, index === 5 ? 0.25 : roofY - pitch],
      ]) {
        const h = roofY - low;
        if (h < 0.001) continue;
        const r = angle === a ? spans[0].radius : spans.at(-1).radius;
        const [u, v] = polar((r + outer) / 2, angle);
        box(u, low + h / 2, v, outer - r, h, 0.12, 'facadeBlue', -angle);
        const outward = angle === a ? -1 : 1;
        for (let y = low + 0.58; y < roofY; y += pitch) {
          const [x, z] = polar(outer - 2.65, angle);
          box(
            x - outward * 0.075 * Math.sin(angle),
            y,
            z + outward * 0.075 * Math.cos(angle),
            0.55,
            0.36,
            0.06,
            'glass',
            -angle,
          );
        }
      }
      for (const { from, to, radius } of spans) {
        if (radius === gallery) {
          for (let level = 0; level < floors; level++) {
            const y = 0.25 + level * pitch;
            innerFacade(
              gallery + 0.62,
              from,
              to,
              y + 0.19,
              pitch - 0.19,
              'galleryRear',
              Math.max(1, Math.round((to - from) * 6)),
            );
            sector(center, gallery, gallery + 0.075, from, to, y + 0.49, 0.06, 'mullion');
            for (const [x, z] of arc(center, gallery + 0.05, from, to, 5))
              box(x, y + 0.34, z, 0.032, 0.29, 0.032, 'mullion');
          }
        } else {
          sector(center, radius, gallery + 0.7, from, to, 0.25, roofY - 0.25, 'facadeBlue');
          sector(center, radius - 0.04, radius + 0.06, from, to, 0.25, 0.42, 'plinthGreen');
          if (index === 2) innerFacade(radius - 0.045, from, to, 0.67, roofY - 0.67, 'innerCore');
          else {
            const mid = from + 0.33 * (to - from),
              half = Math.min(0.043, (to - from) * 0.22);
            sector(
              center,
              radius - 0.08,
              radius - 0.02,
              mid - half,
              mid + half,
              0.67,
              roofY - 0.65,
              'glassDark',
            );
            for (let level = 0; level < floors; level++) {
              const y = 0.8 + level * pitch;
              sector(
                center,
                radius - 0.1,
                radius - 0.06,
                mid - half,
                mid + half,
                y,
                0.058,
                'frame',
              );
              const wa = from + 0.77 * (to - from),
                w = Math.min(0.038, (to - from) * 0.12);
              sector(center, radius - 0.045, radius, wa - w, wa + w, y, 0.32, 'glass');
            }
          }
        }
      }

      // Walk the inner contour in reverse. At each radius change, preserve both
      // vertices to leave a real opening above the gallery facing the courtyard.
      const outline = arc(center, outer + 0.06, a, b, 12);
      for (const { from, to, radius } of [...spans].reverse())
        outline.push(
          ...arc(center, radius - 0.045, to, from, Math.max(2, Math.ceil((to - from) * 18))),
        );
      slab(outline, roofY, 0.13, 'white');
      for (let j = 0; j < outline.length; j++) {
        const [x, z] = outline[j],
          [u, v] = outline[(j + 1) % outline.length];
        const length = Math.hypot(u - x, v - z);
        box(
          (x + u) / 2,
          roofY + 0.24,
          (z + v) / 2,
          length + 0.015,
          0.23,
          0.09,
          'facadeBlue',
          -Math.atan2(v - z, u - x),
        );
      }

      if (index === 0) continue;
      // Blue lattice on raised supports: three concentric rails crossed by
      // transverse bars. The highest terrace is clear in the reference.
      const left = a + bayAngle * 0.19,
        right = b - bayAngle * 0.19;
      const inside = outer - 2.32,
        outside = outer - 0.63;
      const rails = [inside, (inside + outside) / 2, outside];
      for (const radius of rails) {
        const points = arc(center, radius, left - 0.017, right + 0.017, 8);
        for (let k = 1; k < points.length; k++) {
          const [x, z] = points[k - 1],
            [u, v] = points[k];
          box(
            (x + u) / 2,
            roofY + 1.2,
            (z + v) / 2,
            Math.hypot(u - x, v - z) + 0.01,
            0.075,
            0.1,
            'roofLattice',
            -Math.atan2(v - z, u - x),
          );
        }
      }
      for (let k = 0; k <= 8; k++) {
        const angle = left + ((right - left) * k) / 8;
        const [x, z] = polar((inside + outside) / 2, angle);
        box(x, roofY + 1.24, z, outside - inside + 0.46, 0.065, 0.082, 'roofLattice', -angle);
        if (k % 4 === 0) {
          for (const radius of [inside, outside]) {
            const [u, v] = polar(radius, angle);
            box(u, roofY + 0.66, v, 0.094, 1.06, 0.094, 'silver');
          }
        }
      }
    }
    for (let i = 0; i < 5; i++)
      sector(
        center,
        3.15 + i * 0.61,
        3.81 + i * 0.61,
        start - 0.08,
        end + 0.13,
        0,
        0.15 + i * 0.13,
        'paving',
      );
    cylinder(0, 0.07, 0, 4.38, 0.13, 'road', 72);
    cylinder(0, 0.2, 0, 2.15, 0.15, 'paving', 64);
    // Low planted bed at the foot of the courtyard terraces.
    const hedge = new THREE.SphereGeometry(1, 64, 16);
    const hedgePoints = hedge.attributes.position;
    for (let i = 0; i < hedgePoints.count; i++) {
      const t = hedgePoints.getX(i);
      const angle = -0.55 + 1.45 * t;
      const radius = 1.85 - 0.44 * hedgePoints.getZ(i);
      const crest = 0.23 + 0.055 * Math.cos(14 * t) + 0.025 * Math.sin(31 * t);
      hedgePoints.setXYZ(
        i,
        radius * Math.cos(angle),
        0.34 + crest * hedgePoints.getY(i),
        radius * Math.sin(angle),
      );
    }
    hedge.computeVertexNormals();
    mesh(hedge, 'clippedLeaf', 0, 0, 0);
  },
  places.courtB,
);

building(
  'E_glass_tower',
  () => {
    const x = 0,
      z = 0,
      w = 24,
      d = 12,
      h = 42;
    const glazing = box(x, h / 2, z, w, h, d, 'towerGlass');
    const glassUV = glazing.geometry.attributes.uv;
    for (let i = 0; i < glassUV.count; i++)
      glassUV.setXY(i, glassUV.getX(i) * 4, glassUV.getY(i) * 5.5);
    box(x, 0.86, z + 0.2, w + 1, 1.72, d + 0.6, 'graphite');
    for (let bay = 0; bay <= 14; bay++)
      box(-w / 2 + (w * bay) / 14, h / 2, d / 2 + 0.075, 0.072, h, 0.085, 'mullion');
    for (let level = 1; level <= 11; level++) {
      const y = level * 3.6;
      box(x, y - 1.5, d / 2 + 0.08, w, 0.06, 0.1, 'mullion');
      box(x, y, z + d / 2 + 0.05, w + 0.3, 0.24, 0.25, 'frame');
      box(x, y, z - d / 2 - 0.05, w + 0.3, 0.24, 0.25, 'frame');
      box(x + w / 2 + 0.05, y, z, 0.24, 0.24, d, 'frame');
    }
    for (const end of [-1, 1]) {
      box(x + end * (w / 2 - 0.18), h / 2, z + d / 2 + 0.08, 0.38, h, 0.21, 'white');
    }
    // Rounded white circulation core visible in UIT's front façade.
    cylinder(x - 15, 21.5, z, 3.5, 43, 'white', 24);
    for (let i = 0; i < 11; i++) {
      box(x - 15, 3 + i * 3.6, z + 3.46, 1.8, 1.2, 0.18, 'blue');
      box(x + 14, 2.5 + i * 3.6, z, 3.5, 0.35, d + 0.5, 'white');
      box(x + 15.2, 3.8 + i * 3.6, z, 0.3, 2.4, d + 0.5, 'frame');
      box(x + 14, 3.5 + i * 3.6, z + (i % 2 ? 1.7 : -1.7), 2.7, 0.35, 7, 'stone').rotation.x =
        i % 2 ? -0.37 : 0.37;
    }
    box(x, 42.2, z, w + 1, 0.5, d + 1, 'white');
    box(x, 43, z, w - 2, 1, d - 2, 'roof');
    box(x, 6.6, z + 7.2, 22, 0.42, 2.8, 'silver');
    for (const xx of [-9, -3, 3, 9]) cylinder(xx, 3.3, z + 8.1, 0.31, 6.6, 'silver', 16);
    steps(x, z + 11.5, 5.4, 10, 0.17, 0, 'graphite');
    for (const side of [-1, 1]) {
      beam([side * 2.82, 0.85, 11.6], [side * 2.82, 2.48, 8.45], 0.1, 'silver');
      palm(side * 4.6, 9.65, 4.2, side * 0.7);
      cylinder(side * 4.7, 0.65, 11.2, 0.14, 1.3, 'trunk', 8);
      const clippedShrub = new THREE.LatheGeometry(
        [
          [0, 0],
          [0.96, 0.12],
          [1.22, 0.38],
          [1.26, 0.7],
          [1.04, 1.51],
          [0.68, 2.23],
          [0.24, 2.58],
          [0, 2.61],
        ].map(([radius, y]) => new THREE.Vector2(radius, y)),
        16,
      );
      mesh(clippedShrub, 'clippedLeaf', side * 4.7, 0.65, 11.2);
    }
    for (const side of [-1, 1]) {
      lettering(
        'TRUONG DAI HOC CONG NGHE THONG TIN',
        x,
        43.6,
        z + side * 6.6,
        0.85,
        'blue',
        side === 1 ? 0 : Math.PI,
      );
      for (const xx of [-7, 7]) box(xx, 43.3, z + side * 6.4, 0.1, 1.5, 0.1, 'silver');
    }
    mesh(new THREE.PlaneGeometry(5.5, 2.85), 'entrance', x, 3.1, z + 6.2);
    box(x, 1.58, z + 7.35, 5.6, 0.24, 2.4, 'graphite');
    for (const side of [-1, 1]) box(side * 2.81, 2.98, z + 6.85, 0.12, 2.56, 1.3, 'silver');
    box(x, 4.56, z + 6.85, 5.7, 0.16, 1.3, 'silver');
  },
  places.towerE,
  -0.86,
  0.36,
);

building(
  'C_long_teaching_wing',
  () => {
    const pitch = 1.14;
    // The two classroom bars face a long court. Their galleries and the short
    // cross wings enclose it, while the central roof opening exposes the pool.
    const length = 36.4,
      axis = 3.25,
      classroomDepth = 2.5;
    const frontWalls = [
      [-length / 2, -10.9],
      [-7.3, 5.7],
      [8.9, length / 2],
    ];
    for (const side of [-1, 1]) {
      const z = side * axis;
      if (side === 1) {
        // Leave entrances at the cross wing and where the E canopy reaches C.
        for (const [from, to] of frontWalls) {
          box((from + to) / 2, 0.66, z, to - from, 1.2, classroomDepth, 'stone');
        }
        box(0, 2.43, z, length, 2.34, classroomDepth, 'stone');
      } else {
        box(0, 1.83, z, length, 3.54, classroomDepth, 'stone');
      }
      for (let floor = 0; floor < 3; floor++) {
        const y = 0.26 + floor * pitch;
        for (const face of [-1, 1]) {
          const wall = z + face * (classroomDepth / 2 + 0.04);
          for (let bay = 0; bay < 23; bay++) {
            const x = (bay - 11) * 1.54;
            if (
              side === 1 &&
              floor === 0 &&
              !frontWalls.some(([from, to]) => x - 0.53 >= from && x + 0.53 <= to)
            )
              continue;
            box(x, y + 0.55, wall, 1.06, 0.66, 0.075, 'glassDark');
            box(x, y + 0.55, wall + face * 0.045, 0.045, 0.66, 0.04, 'frame');
          }
        }
        const gallery = side * 1.67;
        box(0, y, gallery, length, 0.14, 0.78, 'stone');
        if (floor > 0) box(0, y + 0.29, side * 1.34, length, 0.23, 0.1, 'facadeBlue');
        if (side === 1 && floor === 0) {
          for (const [from, to] of frontWalls)
            box((from + to) / 2, y + 0.13, side * 4.55, to - from, 0.13, 0.2, 'uitBlue');
        } else {
          box(0, y + 0.13, side * 4.55, length, 0.13, 0.2, 'uitBlue');
        }
      }
      for (let bay = -8; bay <= 8; bay++)
        box(bay * 2.12, 1.86, side * 1.4, 0.13, 3.57, 0.13, 'uitBlue');
      box(0, 3.71, side * 3.04, length + 0.32, 0.22, 3.35, 'mintRoof');
      box(0, 3.83, side * 4.68, length + 0.32, 0.13, 0.09, 'white');
    }
    // Broad cross wing towards gate B; a shorter end block closes the E end.
    for (const [x, width] of [
      [-9.1, 5.4],
      [16.5, 3.7],
    ]) {
      for (let floor = 0; floor < 3; floor++) {
        const y = 0.26 + floor * pitch;
        box(x, y, 0, width, 0.18, 9.24, 'stone');
        for (const end of [-1, 1]) {
          const z = end * 4.63;
          if (floor === 0 && x < 0 && end === 1) {
            for (const side of [-1, 1])
              box(x + side * (width / 2 - 0.2), y + 0.54, z, 0.34, 1.08, 0.48, 'facadeBlue');
            box(x, y + 1.02, z + 0.32, width + 0.32, 0.17, 1.05, 'roof');
          } else {
            box(x, y + 0.58, z, width, 0.93, 0.12, 'facadeBlue');
            box(x, y + 0.59, z + end * 0.09, width - 0.62, 0.58, 0.11, 'glass');
          }
        }
      }
      for (const dx of [-1, 1])
        box(x + dx * (width / 2 - 0.12), 1.9, 0, 0.19, 3.7, 2.7, 'facadeBlue');
      box(x, 3.93, 0, width + 0.32, 0.27, 9.65, 'terracotta');
    }
    const pool = cylinder(-5.15, 0.18, 0, 1.62, 0.28, 'graphite', 32);
    pool.scale.z = 0.64;
    const water = cylinder(-5.15, 0.33, 0, 1.44, 0.04, 'water', 32);
    water.scale.z = 0.61;
    for (const [du, dv, size] of [
      [-0.4, 0, 0.58],
      [0.25, -0.15, 0.72],
      [0.5, 0.24, 0.32],
    ]) {
      mesh(new THREE.DodecahedronGeometry(size), 'graphite', -5.15 + du, 0.56, dv);
      mesh(new THREE.IcosahedronGeometry(size * 0.75, 0), 'leaf', -5.15 + du, 0.86, dv);
    }
    steps(-9.1, 5.15, 4.4, 3, 0.11);
  },
  places.wingC,
  -0.86,
);

function lowHall(name, center, width, depth, angle, roof) {
  building(
    name,
    () => {
      box(0, 0.75, 0, width, 1.5, depth, 'stone');
      for (const side of [-1, 1]) {
        for (let u = -width / 2 + 0.8; u < width / 2 - 0.3; u += 1.25)
          box(u, 0.86, side * (depth / 2 + 0.02), 0.87, 0.75, 0.08, 'glassDark');
        box(0, 1.34, side * (depth / 2 + 0.08), width, 0.1, 0.18, 'uitBlue');
      }
      box(0, 1.58, 0, width + 0.3, 0.15, depth + 0.3, roof);
    },
    center,
    angle,
  );
}
lowHall('D_student_union', places.hallD, 8.6, 4.75, -0.44, 'roof');
lowHall('Canteen_and_student_dining', [17.7, -34.8], 8.2, 3.3, 0.7, 'shelterBlue');

building(
  'Student_services',
  () => {
    // The low salmon-roofed building by the courts has a rounded end and rear wing.
    const outline = [
      [-6, -2],
      [-2, -6],
      [-1.5, -9.7],
      [4.2, -9.7],
      [4.2, -4.6],
      [5.7, -2.5],
      ...arc([3.1, 1.7], 4.3, -0.65, 2.18, 16),
      [-2.8, 5.7],
      [-6.5, 1.7],
    ];
    bandedBlock(outline, 3, 0.98, 'terracotta');
  },
  places.services,
  -0.09,
);

building('Gate_A_and_UIT_landmark', () => {
  const [u, v] = places.gateA;
  for (const side of [-1, 1]) {
    const post = u + side * 4.5;
    box(post, 0.76, v - 0.65, 0.42, 1.52, 0.48, 'sandstone');
    box(post, 1.55, v - 0.65, 0.52, 0.1, 0.56, 'white');
    railing([post, v - 0.65], [post + side * 3, v - 1.9], 0.74);
    for (let i = 0; i < 4; i++) {
      const start = post - side * i * 0.31;
      beam([start, 0.12, v - 0.65], [start - side * 0.31, 0.73, v - 0.65], 0.04, 'silver');
      beam([start, 0.73, v - 0.65], [start - side * 0.31, 0.12, v - 0.65], 0.04, 'silver');
    }
  }
  railing([-49, 51.6], [18.8, 52.6], 0.65);
  railing([35.2, 52.8], [53.1, 53.6], 0.65);
  box(u + 4.5, 0.75, v - 3.2, 1.45, 1.5, 1.5, 'stone');
  pitchedRoof(u + 4.5, v - 3.2, 1.8, 1.9, 1.55, 'shelterBlue');
  const [f, g] = places.flagCourt;
  box(f, 0.23, g - 1.2, 6, 0.31, 0.85, 'stone');
  // Freestanding, open-outline letters in the flag court photograph.
  const letters = [
    [
      [-1.8, 2.82],
      [-1.8, 1.75],
      [-1.65, 1.41],
      [-1.34, 1.28],
      [-0.99, 1.41],
      [-0.84, 1.75],
      [-0.84, 2.82],
      [-1.07, 2.82],
      [-1.07, 1.78],
      [-1.17, 1.56],
      [-1.38, 1.5],
      [-1.57, 1.61],
      [-1.57, 2.82],
      [-1.8, 2.82],
    ],
    [
      [-0.42, 1.28],
      [-0.42, 2.82],
      [-0.15, 2.82],
      [-0.15, 1.28],
      [-0.42, 1.28],
    ],
    [
      [0.27, 2.82],
      [1.75, 2.82],
      [1.75, 2.56],
      [1.16, 2.56],
      [1.16, 1.28],
      [0.88, 1.28],
      [0.88, 2.56],
      [0.27, 2.56],
      [0.27, 2.82],
    ],
  ];
  for (const outline of letters) {
    for (let i = 1; i < outline.length; i++) {
      const [a, b] = outline[i - 1],
        [c, d] = outline[i];
      beam([f + a, b, g - 1], [f + c, d, g - 1], 0.055, 'gold');
    }
  }
  for (const offset of [-1.34, -0.28, 1.02])
    cylinder(f + offset, 0.83, g - 1.02, 0.045, 0.9, 'silver', 8);
  lettering('UNIVERSITY OF INFORMATION TECHNOLOGY', f, 0.46, g - 0.94, 0.21, 'gold');
  for (let i = 0; i < 4; i++) {
    cylinder(f - 1.7 + i * 1.1, 1.85, g - 2.15, 0.035, 3.7, 'silver', 8);
    box(f - 1.46 + i * 1.1, 3.31, g - 2.15, 0.49, 0.33, 0.03, i === 1 ? 'railRed' : 'white');
  }
  for (let i = 0; i < 6; i++) {
    const x = f - 2.4 + i * 0.72;
    strip(
      [
        [x, g + 2.5],
        [x, g + 1],
        [x + 0.32, g + 0.65],
        [x + 0.32, g - 0.2],
      ],
      0.045,
      0.15,
      'silver',
    );
  }
});

building(
  'Gate_B',
  () => {
    for (const u of [-2.6, 2.6]) {
      box(u, 0.78, 0, 0.42, 1.56, 0.45, 'sandstone');
      railing([u, 0], [u * 1.75, 0], 0.82);
    }
    box(3.25, 0.61, 0.9, 1, 1.22, 1.22, 'white');
    box(3.25, 1.3, 0.9, 1.25, 0.19, 1.45, 'shelterBlue');
  },
  places.gateB,
  -0.45,
);

building('Parking_shelters', () => {
  function shelter(u, v, width, depth, angle) {
    const roof = box(u, 1.2, v, width, 0.12, depth, 'shelterBlue', angle);
    roof.rotateX(0.07);
    for (let i = 0; i <= Math.ceil(width / 3.5); i++) {
      const x = width * (i / Math.ceil(width / 3.5) - 0.5);
      for (const z of [-depth * 0.44, depth * 0.44]) {
        const p = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
        box(u + p.x, 0.6, v + p.z, 0.1, 1.2, 0.1, 'silver');
      }
    }
  }
  shelter(-26.4, 43.7, 36.4, 4.3, -0.103);
  shelter(-43.5, 41.6, 4.3, 5.5, -0.103);
  for (const [u, v] of [
    [-38.4, -29.5],
    [-35.8, -26.1],
    [-37.1, -23.5],
  ])
    shelter(u, v, 3.7, 2.1, -0.89);
  slab(
    [
      [-45.3, 26],
      [-38.5, 13.7],
      [-42.8, 0.1],
    ],
    1.08,
    0.12,
    'shelterBlue',
  );
});

building('Covered_walkways_and_event_square', () => {
  canopy(coveredWalk.fromA, coveredWalk.toC, 1.55, 1.76);
  canopy(coveredWalk.junction, coveredWalk.toE, 1.45, 1.76);
  for (const [u, v, color] of [
    [17.2, -10.4, 'ochre'],
    [20.8, -11.0, 'ochre'],
    [20.4, -5.1, 'railRed'],
  ]) {
    const rim = mesh(new THREE.TorusGeometry(1.23, 0.045, 5, 32), color, u, 1.65, v);
    rim.rotation.x = Math.PI / 2;
    for (let i = -5; i <= 5; i++) {
      const offset = i * 0.215;
      box(u, 1.65, v + offset, 2 * Math.sqrt(1.23 ** 2 - offset ** 2), 0.05, 0.075, color);
    }
    for (const [du, dv] of [
      [-1, 0.54],
      [1, 0.54],
      [0, -1.16],
    ])
      cylinder(u + du, 0.86, v + dv, 0.045, 1.62, color, 8);
  }
  for (const [u, v] of [
    [15.2, -9.7],
    [18.1, -10.2],
    [21, -11],
  ]) {
    bench(u, v, 0.17);
  }
  for (const [u, v] of [
    [27.4, 13.4],
    [33.4, 12],
    [22.7, -15.6],
    [26.5, -10.9],
  ])
    planter(u, v, 1.8, 0.8, -0.85);
});

function sportsCourt(name, center, w, d, turn, kind) {
  building(
    name,
    () => {
      box(0, 0.05, 0, w + 1.35, 0.14, d + 1.4, 'courtGreen');
      box(0, 0.14, 0, w, 0.08, d, kind === 'pickleball' ? 'terracotta' : 'courtBlue');
      for (const side of [-1, 1]) {
        box((side * w) / 2, 0.19, 0, 0.07, 0.025, d, 'white');
        box(0, 0.19, (side * d) / 2, w, 0.025, 0.07, 'white');
      }
      box(0, 0.19, 0, w, 0.025, 0.065, 'white');
      if (kind === 'basketball') {
        const circle = arc([0, 0], w * 0.16, 0, Math.PI * 2, 24);
        for (let i = 1; i < circle.length; i++)
          beam(
            [circle[i - 1][0], 0.2, circle[i - 1][1]],
            [circle[i][0], 0.2, circle[i][1]],
            0.055,
            'white',
          );
        for (const side of [-1, 1]) {
          const end = side * (d / 2 - 0.65);
          box(0, 0.19, side * (d / 2 - 0.83), w * 0.38, 0.025, 1.6, 'terracotta');
          cylinder(0, 0.88, end + side * 0.72, 0.05, 1.75, 'silver', 7);
          box(0, 1.65, end, w * 0.24, 0.48, 0.12, 'white');
          const hoop = mesh(
            new THREE.TorusGeometry(0.2, 0.027, 5, 14),
            'railRed',
            0,
            1.5,
            end - side * 0.19,
          );
          hoop.rotation.x = Math.PI / 2;
        }
      } else {
        for (const side of [-1, 1]) box(0, 0.2, side * d * 0.24, w, 0.025, 0.05, 'white');
        if (kind === 'pickleball') box(0, 0.2, 0, 0.06, 0.025, d, 'white');
        for (const side of [-1, 1]) cylinder((side * w) / 2, 0.58, 0, 0.035, 1.16, 'silver', 6);
        box(0, 1, 0, w, 0.06, 0.05, 'white');
      }
    },
    center,
    turn,
  );
}
sportsCourt('Sports_basketball', [-25.6, -28.2], 4.15, 11.7, 0.69, 'basketball');
sportsCourt('Sports_pickleball', [-21.6, -31.7], 3.6, 9.1, 0.69, 'pickleball');
sportsCourt('Sports_rear_pair_1', [-32.6, -37.6], 3.15, 7.2, 0.69, 'volleyball');
sportsCourt('Sports_rear_pair_2', [-29.2, -40.4], 3.15, 7.2, 0.69, 'volleyball');
sportsCourt('Sports_volleyball', [-33.6, -10], 4.2, 9.8, -0.02, 'volleyball');
// The onsite map places the football pitch between gate B and the volleyball court.
building(
  'Sports_football',
  () => {
    const width = 7.4,
      length = 13.2;
    box(0, 0.07, 0, width + 0.9, 0.14, length + 0.9, 'courtGreen');
    for (const side of [-1, 1]) {
      box((side * width) / 2, 0.16, 0, 0.08, 0.025, length, 'white');
      box(0, 0.16, (side * length) / 2, width, 0.025, 0.08, 'white');
      for (const x of [-1.1, 1.1]) cylinder(x, 0.65, (side * length) / 2, 0.055, 1.14, 'white', 8);
      box(0, 1.23, (side * length) / 2, 2.3, 0.1, 0.1, 'white');
    }
    box(0, 0.16, 0, width, 0.025, 0.08, 'white');
    const circle = mesh(new THREE.TorusGeometry(1.1, 0.035, 4, 24), 'white', 0, 0.17, 0);
    circle.rotation.x = Math.PI / 2;
  },
  [40.2, -30.0],
  Math.PI / 2 - 0.86,
);
sportsCourt('Sports_behind_C_1', [47.4, -21.2], 3.9, 7.4, -0.85, 'volleyball');
sportsCourt('Sports_behind_C_2', [52.6, -15.5], 3.9, 7.4, -0.85, 'basketball');

// Each species variant shares its exported meshes across the grounds. The crown
// has shaded interior foliage and pierced leaf sprays around its outer branches.
const treeForms = [];
for (let form = 0; form < 5; form++) {
  building('Tree_form_' + form, () => {
    cylinder(0, 1.04, 0, 0.12, 2.08, 'trunk', 9);
    const shade = new THREE.Color(['#344f3a', '#405b38', '#415c41', '#4a6039', '#40573a'][form]);
    const tips = new THREE.Color(['#809460', '#92a15b', '#799467', '#93a267', '#77915a'][form]);
    for (let limb = 0; limb < 8; limb++) {
      const angle = limb * 2.4 + form * 1.7;
      const reach = 0.58 + 0.59 * Math.cos(limb * 0.87 + form) ** 2;
      const x = reach * Math.cos(angle),
        z = reach * Math.sin(angle);
      const y = 2.9 + 0.52 * Math.sin(limb + form);
      beam([0, 1.52, 0], [x, y, z], 0.1, 'trunk');
      const crown = new THREE.SphereGeometry(1, 16, 10);
      const pos = crown.attributes.position;
      const colors = [];
      for (let i = 0; i < pos.count; i++) {
        const xx = pos.getX(i),
          yy = pos.getY(i),
          zz = pos.getZ(i);
        const variation = Math.sin(xx * 6 + yy * 9 + zz * 5 + limb) * 0.12;
        pos.setXYZ(i, xx * (0.91 + variation), yy * (0.66 + variation), zz * (0.88 + variation));
        shade
          .clone()
          .lerp(tips, THREE.MathUtils.clamp(0.5 + yy * 0.4 + variation, 0, 1))
          .toArray(colors, 3 * i);
      }
      crown.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      // Retain smooth radial normals across the UV seam as the silhouette varies.
      mesh(crown, 'crown', x, y + 0.36, z, angle);
      for (let twig = 0; twig < 4; twig++) {
        const turn = angle + twig * 1.91;
        const spray = mesh(
          new THREE.PlaneGeometry(1.45, 1.68),
          'leafSpray',
          x + 0.57 * Math.cos(turn),
          y + 0.55,
          z + 0.57 * Math.sin(turn),
          turn,
        );
        spray.rotateX(0.48 + 0.22 * twig);
      }
    }
  });
  treeForms.push(active);
  active.removeFromParent();
}

const trees = new THREE.Group();
trees.name = 'Trees_and_paths';
root.add(trees);
function plant(u, v, size) {
  const index = Math.abs(Math.round(u * 7 + v * 3)) % treeForms.length;
  const tree = treeForms[index].clone();
  tree.position.set(u, 0, v);
  tree.rotation.y = u * 1.7 + v;
  tree.scale.set(size * (1 + 0.1 * Math.sin(v)), size, size * (1 + 0.08 * Math.cos(u)));
  trees.add(tree);
}
// Rows follow the campus sign plan. Keep the central lawn and the sight lines
// to the sports courts open. Individual trunk locations are approximate.
function treeRow(from, to, count, size) {
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    plant(
      from[0] + (to[0] - from[0]) * t + 0.36 * Math.sin(i * 3.7),
      from[1] + (to[1] - from[1]) * t + 0.44 * Math.sin(i * 4.3),
      size * (0.9 + 0.16 * Math.sin(i * 1.8 + from[0])),
    );
  }
}
treeRow([-43, 49], [15, 51], 10, 1.43);
treeRow([36, 50], [49, 51], 4, 1.55);
treeRow([-45, 32], [-41, -13], 8, 1.22);
treeRow([-35.8, 29], [-15, 12], 6, 1.45);
treeRow([-35, 36], [-8, 39], 6, 1.27);
treeRow([-32, -43], [-4, -52], 6, 1.31);
treeRow([4, -48], [22, -48], 4, 1.25);
treeRow([51, 36], [57, 6], 6, 1.5);
treeRow([49, -35], [56, -21], 4, 1.18);
treeRow([22.1, 40], [24, 25.5], 4, 1.65);
treeRow([33.4, 38], [34.2, 24], 4, 1.64);
for (const [u, v, size] of [
  [-29.4, -23.9, 1.3],
  [-34.8, -29.9, 1.15],
  [-16.6, -26.1, 1.25],
  [16.9, -25.3, 1.2],
  [20.9, -21.3, 1.26],
  [24.8, -16.6, 1.36],
  [27.4, -13.2, 1.22],
  [29.6, -10.4, 1.26],
  [22, -13.3, 1.18],
  [23.5, -11.1, 1.28],
  [25.1, -9.1, 1.18],
  [26.8, 8.1, 1.22],
  [28.1, 9.9, 1.32],
  [33.5, 11.1, 1.2],
  [35.2, 13.1, 1.32],
  [36.6, 14.4, 1.28],
  [13.1, -30.5, 1.25],
  [16.6, -27.9, 1.22],
  [19.9, -24.8, 1.18],
  [-0.7, -2.7, 1.38],
  [3.4, -4.2, 1.39],
  [-9.4, 2.4, 1.45],
  [-15.3, 23.6, 1.2],
])
  plant(u, v, size);

// A rectangular bound includes empty corners outside the angled parcel. Store
// its actual silhouette once so orbit and responsive framing only project the hull.
const hull = new ConvexHull().setFromObject(root);
const extremes = new Set();
for (const face of hull.faces) {
  let edge = face.edge;
  do {
    extremes.add(edge.head().point);
    edge = edge.next;
  } while (edge !== face.edge);
}
root.userData.framingHull = [...extremes].map((point) =>
  root.worldToLocal(point.clone()).toArray(),
);
// Bake the outline above with each tree in place, then submit repeated crowns,
// trunks and leaf sprays to the GPU once per geometry instead of once per tree.
const treeBatches = new Map();
for (const tree of trees.children) {
  for (const part of tree.children) {
    const batch = treeBatches.get(part.geometry) ?? { material: part.material, transforms: [] };
    batch.transforms.push(new THREE.Matrix4().multiplyMatrices(tree.matrix, part.matrix));
    treeBatches.set(part.geometry, batch);
  }
}
trees.clear();
for (const [geometry, { material, transforms }] of treeBatches) {
  const instances = new THREE.InstancedMesh(geometry, material, transforms.length);
  transforms.forEach((matrix, index) => instances.setMatrixAt(index, matrix));
  trees.add(instances);
}
const buffer = await new GLTFExporter()
  .register(campusTextureWriter)
  .parseAsync(root, { binary: true, onlyVisible: true });
const out = new URL('../public/models/', import.meta.url);
await mkdir(out, { recursive: true });
await writeFile(new URL('uit-campus.glb', out), Buffer.from(buffer));
console.log(`UIT reference GLB: ${(buffer.byteLength / 1024).toFixed(0)} KB`);
