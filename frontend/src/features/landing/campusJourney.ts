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

export const TOUR_DURATION_MS = 20000;

// Each interior shot uses the same gate-facing plan as the buildings and paving.
function shot(eye: Position, focus: Position, fov: number, view: number) {
  return { position: campusPoint(...eye), target: campusPoint(...focus), fov, view };
}
export const campusFlight = [
  { ...campusViews[0], fov: 34, view: 0 },
  shot([28, 21, 75], [26, 2, 40], 48, 0),
  shot([27.8, 7, 47], [30, 5, 16], 60, 0),
  shot([28.4, 6.5, 29], [33, 9, 6], 62, 1),
  shot([26.5, 6.2, 17], [17, 3, -5], 62, 2),
  shot([21, 5.3, 5], [9, 5, -13], 64, 2),
  shot([15.8, 6.1, -6.5], [5, 5, -18], 64, 5),
  shot([12, 6.8, -17], [1, 4, -35], 64, 5),
  shot([11, 8.4, -26.7], [20, 3, -40], 60, 3),
  shot([19, 6.5, -32.5], [31, 2, -19], 60, 3),
  shot([29, 7, -37.5], [42, 1, -40], 60, 6),
  shot([24, 11, -44], [-10, 3, -36], 56, 4),
  shot([-5, 13, -46], [-20, 2, -31], 55, 4),
  shot([-28, 15, -32], [-33, 1, -13], 52, 7),
  shot([-21, 31, -3], [5, 3, 13], 48, 8),
  shot([10, 46, 16], [33, 7, 6], 46, 1),
  shot([98, 76, 85], [12, 3, 8], 38, 1),
  shot([95, 78, -90], [18, 3, -14], 38, 6),
  shot([-19, 85, -130], [-7, 3, -18], 36, 7),
  shot([-110, 88, -75], [-6, 3, 5], 36, 8),
  { ...campusViews[9], fov: 34, view: 9 },
  shot([-22, 95, 142], [0, 1, 3], 34, 0),
];
export const campusFlightBeats = [
  0.7, 0.8, 1.15, 1.35, 1.1, 1.15, 1.3, 1.3, 1.25, 1.05, 1.15, 1, 1.1, 1, 0.9, 0.8, 0.8, 0.75, 0.75,
  0.65, 0.7, 0.65,
];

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
