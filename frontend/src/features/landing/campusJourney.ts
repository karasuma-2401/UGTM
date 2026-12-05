import { campusPoint, places, promenades } from './campusLayout.ts';
import type { PlanPoint } from './campusLayout.ts';

type Position = [number, number, number];
function lookAt([u, v]: PlanPoint, height: number) {
  return campusPoint(u, height, v);
}

export const campusViews = [
  { name: 'Cổng A', position: [-214, 93, -6], target: [0, 2, 3] },
  {
    name: 'Tòa nhà E',
    position: campusPoint(8, 8.2, 29),
    target: lookAt(places.towerE, 7),
    detailFov: 38,
  },
  { name: 'Sân trường', position: [-35, 87, 164], target: lookAt(places.flagCourt, 1) },
  {
    name: 'Giảng đường C',
    position: campusPoint(53, 11, -34),
    target: lookAt(places.wingC, 2),
    detailFov: 38,
  },
  { name: 'Nhà phục vụ sinh viên', position: [157, 98, -37], target: lookAt(places.services, 2) },
  {
    name: 'Sân nhà B',
    position: campusPoint(15.3, 2.2, -22.9),
    target: campusPoint(2.1, 3.9, -14.5),
    detailFov: 54,
  },
  { name: 'Nhà D · Cổng B', position: [119, 101, 137], target: lookAt(places.hallD, 1) },
  { name: 'Cụm sân thể thao', position: [49, 98, -154], target: campusPoint(-27, 1, -29) },
  {
    name: 'Nhà A · Thư viện',
    position: campusPoint(16, 6.9, 44),
    target: campusPoint(8, 1.8, 15),
    detailFov: 38,
  },
  { name: 'Toàn cảnh từ trên cao', position: [-110, 164, -46], target: [0, 0, 3] },
] satisfies { name: string; position: Position; target: Position; detailFov?: number }[];

// A single lap around the parcel. Each beat specifies the part of campus in
// the foreground, the fraction of the frame to fill, and the travel time in seconds.
function wideShot(eye: Position, view: number, fill: number, seconds: number) {
  return { position: campusPoint(...eye), target: campusPoint(4, 1, 0), view, fill, seconds };
}
export const campusFlight = [
  wideShot([-5, 70, 164], 0, 0.9, 4.2),
  wideShot([84, 49, 140], 1, 0.92, 3.8),
  wideShot([145, 61, 73], 2, 0.91, 3.5),
  wideShot([154, 85, -25], 3, 0.88, 3.5),
  wideShot([100, 97, -125], 6, 0.87, 3.8),
  wideShot([6, 80, -162], 4, 0.89, 3.4),
  wideShot([-90, 58, -134], 5, 0.92, 3.5),
  wideShot([-150, 71, -58], 7, 0.9, 3.5),
  wideShot([-148, 125, 43], 9, 0.86, 3.6),
  wideShot([-91, 105, 128], 8, 0.88, 3.2),
];
export const TOUR_DURATION_MS = Math.round(
  campusFlight.reduce((sum, shot) => sum + shot.seconds, 0) * 1000,
);

// Walk back along each promenade, including the intermediate corners on the return.
export const walkingPaths = promenades.map((route) =>
  [...route, ...route.slice(1, -1).reverse()].map(([u, v]) => {
    const [x, , z] = campusPoint(u, 0, v);
    return [x, z] as const;
  }),
);

export function visitorSeed(id: string) {
  let value = 2166136261;
  for (const character of id) value = Math.imul(value ^ character.charCodeAt(0), 16777619);
  return value >>> 0;
}

export function walkingPose(seed: number, timeSeconds: number) {
  const path = walkingPaths[seed % walkingPaths.length];
  const lengths = path.map((point, index) => {
    const next = path[(index + 1) % path.length];
    return Math.hypot(next[0] - point[0], next[1] - point[1]);
  });
  const total = lengths.reduce((sum, length) => sum + length, 0);
  const speed = 0.6 + (seed % 7) * 0.04;
  let distance = (timeSeconds * speed + ((seed % 1000) / 1000) * total) % total;
  for (let index = 0; index < path.length; index++) {
    if (distance > lengths[index]) {
      distance -= lengths[index];
      continue;
    }
    const start = path[index],
      end = path[(index + 1) % path.length];
    const t = lengths[index] ? distance / lengths[index] : 0;
    return {
      x: start[0] + (end[0] - start[0]) * t,
      z: start[1] + (end[1] - start[1]) * t,
      heading: Math.atan2(end[0] - start[0], end[1] - start[1]),
      stride: Math.sin(timeSeconds * speed * 11 + seed) * 0.55,
    };
  }
  return { x: path[0][0], z: path[0][1], heading: 0, stride: 0 };
}
