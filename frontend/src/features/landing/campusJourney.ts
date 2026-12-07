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

export interface CinemaWaypoint {
  position: Position;
  target: Position;
  view: number;
  fov: number;
  /** Relative pacing weight (<1 = fast rush / whip, >1 = dramatic hero beat) */
  pace: number;
  /** Triggers a snappy cinema whip-pan + steeper FPV bank + brief FOV kick on this segment */
  whip?: boolean;
  title: string;
  subtitle: string;
}

export const CINEMA_ONESHOT_DURATION_MS = 22_000;

// Smooth 22-second 3-axis gimbal FPV one-shot covering ALL 10/10 UIT campus areas
// with 4 silky whip-pans and level horizon (zero roll wobble / motion sickness).
export const campusOneShotTrack: CinemaWaypoint[] = [
  {
    position: [-64, 13.5, 22],
    target: [-20, 4.5, 16],
    view: 0,
    fov: 45,
    pace: 0.78,
    title: 'Bổ nhào qua Cổng A',
    subtitle: 'Lao thấp xuyên hàng cây đại lộ Cổng A vào trung tâm',
  },
  {
    position: [-34, 11.2, 16],
    target: [-4, 11.5, 45],
    view: 8,
    fov: 49,
    pace: 0.56,
    whip: true,
    title: 'Lia gấp qua hẻm A – E',
    subtitle: 'Vút qua mái Nhà A rồi quật gấp sang trái mở ra quảng trường',
  },
  {
    position: [-2, 10.5, 26],
    target: [21, 7.5, 3],
    view: 2,
    fov: 50,
    pace: 0.82,
    title: 'Quảng trường & Sân trường',
    subtitle: 'Xuyên thẳng giữa hẻm kiến trúc A – E khóa khung vào Nhà B',
  },
  {
    position: [22, 9.5, 14],
    target: [12, 7.5, -10],
    view: 5,
    fov: 50,
    pace: 1.08,
    title: 'Lòng Sân vòng cung Nhà B',
    subtitle: 'Đâm thẳng vào lòng sân B ôm sát các tầng hành lang vòng cung',
  },
  {
    position: [34, 19.0, 14],
    target: [60, 4, 34],
    view: 5,
    fov: 46,
    pace: 0.58,
    whip: true,
    title: 'Đảo cánh qua đỉnh mái Nhà B',
    subtitle: 'Vọt qua bậc mái trắng rồi lia gấp luồn khe sang khu Canteen & D',
  },
  {
    position: [48, 12.5, 34],
    target: [51, 3, 52],
    view: 6,
    fov: 48,
    pace: 0.8,
    title: 'Luồn khe B – C về Nhà D',
    subtitle: 'Bay thấp giữa hai khối nhà tiến thẳng ra Hội trường D & Cổng B',
  },
  {
    position: [46, 13.0, 62],
    target: [18, 3.5, 43],
    view: 6,
    fov: 48,
    pace: 0.82,
    title: 'Cổng B & Sân bóng đá',
    subtitle: 'Ôm vòng sau Cổng B lướt qua sân bóng hướng dọc Giảng đường C',
  },
  {
    position: [18, 12.5, 62],
    target: [-8, 12, 42],
    view: 3,
    fov: 49,
    pace: 0.78,
    title: 'Giảng đường C & Hồ nước',
    subtitle: 'Lướt sát dọc mái ngói khối C khóa góc vào tháp kính Tòa nhà E',
  },
  {
    position: [-14, 14.5, 60],
    target: [-8, 15, 42],
    view: 1,
    fov: 47,
    pace: 1.08,
    title: 'Vút dọc tháp kính Tòa nhà E',
    subtitle: 'Ôm sát góc kính Tòa nhà E và nâng trục dọc đầy kịch tính',
  },
  {
    position: [-24, 25.5, 42],
    target: [8, 10, 16],
    view: 1,
    fov: 45,
    pace: 0.58,
    whip: true,
    title: 'Quật xoay đỉnh tháp E',
    subtitle: 'Vượt dòng chữ trên đỉnh tháp rồi lia gấp lao chéo qua tim khuôn viên',
  },
  {
    position: [6, 20.0, 4],
    target: [38, 5, -14],
    view: 5,
    fov: 47,
    pace: 0.82,
    title: 'Lao ngang phía bắc Nhà B',
    subtitle: 'Bổ chéo qua mặt sau Nhà B tiến thẳng về Nhà phục vụ sinh viên',
  },
  {
    position: [38, 13.5, -14],
    target: [46, 4, -22],
    view: 4,
    fov: 48,
    pace: 0.86,
    title: 'Nhà phục vụ sinh viên',
    subtitle: 'Áp sát khu tiện ích sinh hoạt trước khi mở ra khu thể thao',
  },
  {
    position: [32, 12.0, -40],
    target: [12, 3, -34],
    view: 7,
    fov: 49,
    pace: 0.84,
    title: 'Cụm sân thể thao phía sau',
    subtitle: 'Lướt thấp dọc sân bóng rổ, pickleball và bóng chuyền',
  },
  {
    position: [-4, 13.5, -46],
    target: [-26, 4, -12],
    view: 7,
    fov: 48,
    pace: 0.8,
    title: 'Hàng cây & Bãi xe phía Tây',
    subtitle: 'Tăng tốc dọc rặng cây xanh phía Tây hướng về khu Thư viện',
  },
  {
    position: [-42, 14.5, -28],
    target: [-22, 5, 2],
    view: 8,
    fov: 46,
    pace: 0.62,
    whip: true,
    title: 'Bốc cao từ Thư viện',
    subtitle: 'Lướt qua mặt hông Thư viện rồi lia gấp kéo lên bầu trời',
  },
  {
    position: [-64, 44.0, -24],
    target: [4, 5, 14],
    view: 9,
    fov: 39,
    pace: 1.16,
    title: 'Toàn cảnh UIT trên cao',
    subtitle: 'Hãm nhịp thu trọn toàn bộ 10 khu vực khuôn viên trong nắng chiều',
  },
  {
    position: [-94, 34.0, 0],
    target: [-16, 5, 16],
    view: 9,
    fov: 41,
    pace: 0.82,
    title: 'Nghiêng cánh về Cổng A',
    subtitle: 'Ôm vòng rộng và bổ nhào khép vòng liền mạch không vết cắt',
  },
];

// A 36-second single-take cinema drone fly-through of the UIT campus:
// Push in from Gate A over Hall A & Library -> low-angle crane-up past Tower E ->
// diagonal flyby over Event Square & Wing C -> sweep around Hall D & curved Hall B ->
// grand aerial pull-out over the sports annex and full campus -> seamless return to Gate A.
function cinemaShot(
  position: Position,
  target: Position,
  view: number,
  fov: number,
  fill: number,
  seconds: number,
) {
  return { position, target, view, fov, fill, seconds };
}
export const campusFlight = [
  cinemaShot([-214, 93, -6], [0, 2, 3], 0, 34, 0.89, 3.4),
  cinemaShot([-82, 22, 16], [-18, 4, 14], 8, 40, 0.9, 3.6),
  cinemaShot([-46, 13, 52], [-8, 12, 42], 1, 44, 0.9, 3.8),
  cinemaShot([-10, 26, 70], [8, 7, 40], 2, 42, 0.89, 3.6),
  cinemaShot([34, 21, 74], [18, 3, 42], 3, 42, 0.89, 3.6),
  cinemaShot([70, 24, 34], [30, 5, 16], 6, 40, 0.88, 3.5),
  cinemaShot([58, 22, -24], [22, 8, 4], 5, 42, 0.9, 3.8),
  cinemaShot([10, 28, -56], [24, 5, -10], 4, 40, 0.89, 3.5),
  cinemaShot([-86, 118, -62], [4, 4, 10], 7, 35, 0.88, 3.8),
  cinemaShot([-174, 128, -28], [0, 3, 6], 9, 34, 0.87, 3.4),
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
