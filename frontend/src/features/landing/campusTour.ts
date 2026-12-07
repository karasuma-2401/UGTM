import { CatmullRomCurve3, Vector3 } from 'three';
import {
  campusFlight,
  campusOneShotTrack,
  campusViews,
  CINEMA_ONESHOT_DURATION_MS,
  TOUR_DURATION_MS,
} from './campusJourney';

export interface CinemaSample {
  shotIndex: number;
  shotCount: number;
  view: number;
  title: string;
  subtitle: string;
  fov: number;
  bank: number;
  whip: number;
  immersive: number;
  nextPhase: number;
  remainingMs: number;
}

/**
 * Infinitely smooth (C∞) cinema whip-pan warp: never stalls to zero velocity at
 * segment joins (w'(0)=w'(1)=0.42) while surging ~3.8x through the center of the pan.
 */
function whipWarp(t: number) {
  return t - 0.58 * (Math.sin(2 * Math.PI * t) / (2 * Math.PI));
}

export function createCampusCinemaTour() {
  const count = campusOneShotTrack.length;
  const posCurve = new CatmullRomCurve3(
    campusOneShotTrack.map((wp) => new Vector3(...wp.position)),
    true,
    'centripetal',
  );
  const targetCurve = new CatmullRomCurve3(
    campusOneShotTrack.map((wp) => new Vector3(...wp.target)),
    true,
    'centripetal',
  );
  posCurve.arcLengthDivisions = count * 120;
  const lengths = posCurve.getLengths();
  const totalLength = lengths[lengths.length - 1];
  const arcStops = campusOneShotTrack.map((_, index) => lengths[index * 120] / totalLength);
  const segArcs = campusOneShotTrack.map((_, index) => {
    const end = index + 1 < count ? arcStops[index + 1] : 1;
    return end - arcStops[index];
  });
  const segRouteStarts = arcStops.map((arc) => posCurve.getUtoTmapping(arc, 0));
  // Speed-ramping durations: segment arc length weighted by authored cinema pace.
  const rawDurations = segArcs.map((arc, index) => arc * campusOneShotTrack[index].pace);
  const totalWeight = rawDurations.reduce((sum, w) => sum + w, 0);
  const durations = rawDurations.map((w) => w / totalWeight);
  const timeStops = [0];
  for (const duration of durations) timeStops.push(timeStops[timeStops.length - 1] + duration);
  const speeds = segArcs.map((arc, index) => arc / durations[index]);
  const velocities = durations.map((_, index) => {
    const prev = speeds[(index + count - 1) % count];
    return (2 * prev * speeds[index]) / (prev + speeds[index]);
  });

  return {
    totalMs: CINEMA_ONESHOT_DURATION_MS,
    shotCount: count,
    phaseForView(viewIndex: number) {
      const match = campusOneShotTrack.findIndex((wp) => wp.view === viewIndex);
      return match >= 0 ? timeStops[match] : 0;
    },
    sample(phase: number, position: Vector3, target: Vector3): CinemaSample {
      const progress = ((phase % 1) + 1) % 1;
      let index = 0;
      while (index < count - 1 && progress >= timeStops[index + 1] - 1e-10) index++;
      const local = Math.max(0, Math.min(1, (progress - timeStops[index]) / durations[index]));
      const sq = local * local;
      const cb = sq * local;
      const startSpeed = (velocities[index] * durations[index]) / segArcs[index];
      const endSpeed = (velocities[(index + 1) % count] * durations[index]) / segArcs[index];
      const travel =
        (cb - 2 * sq + local) * startSpeed + (-2 * cb + 3 * sq) + (cb - sq) * endSpeed;
      const u = Math.max(0, Math.min(1, arcStops[index] + travel * segArcs[index]));
      const routeT = posCurve.getUtoTmapping(u, 0);
      posCurve.getPoint(routeT, position);

      const current = campusOneShotTrack[index];
      const nextIndex = (index + 1) % count;
      const next = campusOneShotTrack[nextIndex];

      // Keep target 100% on the C² closed targetCurve at all times (never breaking onto
      // a straight chord), smoothly accelerating along the curve during whip-pan segments.
      let whip = 0;
      if (current.whip) {
        const segStartT = segRouteStarts[index];
        const segEndT = index + 1 < count ? segRouteStarts[index + 1] : 1;
        const targetT = segStartT + whipWarp(local) * (segEndT - segStartT);
        targetCurve.getPoint(targetT % 1, target);
        const pulse = Math.sin(local * Math.PI);
        whip = pulse * pulse;
      } else {
        targetCurve.getPoint(routeT, target);
      }

      // Keep a rock-steady 3-axis cinema gimbal horizon (bank = 0) so vertical
      // architecture stays crisp and comfortable to watch without roll wobble.
      const bank = 0;

      const smooth = local * local * (3 - 2 * local);
      const fov = current.fov + (next.fov - current.fov) * smooth;
      return {
        shotIndex: index,
        shotCount: count,
        view: current.view,
        title: current.title,
        subtitle: current.subtitle,
        fov,
        bank,
        whip,
        immersive: 1,
        nextPhase: timeStops[(index + 1) % count],
        remainingMs: (timeStops[index + 1] - progress) * CINEMA_ONESHOT_DURATION_MS,
      };
    },
  };
}

export function createCampusTour() {
  const camera = new CatmullRomCurve3(
    campusFlight.map((view) => new Vector3(...view.position)),
    true,
    'centripetal',
  );
  const gaze = new CatmullRomCurve3(
    campusFlight.map((view) => new Vector3(...view.target)),
    true,
    'centripetal',
  );
  const durations = campusFlight.map((shot) => (shot.seconds * 1000) / TOUR_DURATION_MS);
  const stops = [0];
  for (const duration of durations) stops.push(stops[stops.length - 1] + duration);
  camera.arcLengthDivisions = campusFlight.length * 600;
  const lengths = camera.getLengths();
  const routeLength = lengths[lengths.length - 1];
  const arcStops = stops.map((_, index) => lengths[index * 600] / routeLength);
  const distances = durations.map((_, index) => arcStops[index + 1] - arcStops[index]);
  const speeds = distances.map((distance, index) => distance / durations[index]);
  const velocities = durations.map((_, index) => {
    const previous = speeds[(index + durations.length - 1) % durations.length];
    // Harmonic mean gives a monotone cubic with matching speed on both sides.
    return (2 * previous * speeds[index]) / (previous + speeds[index]);
  });
  const phases = campusViews.map(
    (_, index) =>
      stops[
        Math.max(
          0,
          campusFlight.findIndex((point) => point.view === index),
        )
      ],
  );
  return {
    phaseForView(index: number) {
      return phases[index] ?? 0;
    },
    sample(phase: number, position: Vector3, target: Vector3) {
      const progress = ((phase % 1) + 1) % 1;
      let index = 0;
      while (index < campusFlight.length - 1 && progress >= stops[index + 1] - 1e-10) index++;
      const local = Math.max(0, Math.min(1, (progress - stops[index]) / durations[index]));
      const square = local * local,
        cube = square * local;
      const startSpeed = (velocities[index] * durations[index]) / distances[index];
      const endSpeed =
        (velocities[(index + 1) % velocities.length] * durations[index]) / distances[index];
      const travel =
        (cube - 2 * square + local) * startSpeed +
        (-2 * cube + 3 * square) +
        (cube - square) * endSpeed;
      const arcPhase = arcStops[index] + travel * distances[index];
      const routePhase = camera.getUtoTmapping(Math.max(0, Math.min(1, arcPhase)), 0);
      camera.getPoint(routePhase, position);
      gaze.getPoint(routePhase, target);
      const current = campusFlight[index],
        next = campusFlight[(index + 1) % campusFlight.length];
      const blend = (1 - Math.cos(travel * Math.PI)) / 2;
      return {
        view: current.view,
        fov: current.fov + (next.fov - current.fov) * blend,
        fill: current.fill + (next.fill - current.fill) * blend,
        nextPhase: stops[(index + 1) % campusFlight.length],
        remainingMs: (stops[index + 1] - progress) * TOUR_DURATION_MS,
      };
    },
  };
}
