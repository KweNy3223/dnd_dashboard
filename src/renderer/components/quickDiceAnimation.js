import { cross, DICE_MESHES, dot, scale, subtract, unit } from '../workspace/diceMesh.mjs';

const FLIGHT_DURATION = 1020;
const LAST_BOUNCE_START = 0.69;
const SETTLED_PHASE = 0.84;
const LANDING_AT = FLIGHT_DURATION * SETTLED_PHASE;
const RESULT_HOLD = 750;
const DOCK_START = LANDING_AT + RESULT_HOLD;
const DURATION = DOCK_START + 185;
const CAMERA = 6;
const TAU = 2 * Math.PI;
const LIGHT = [-0.38, 0.54, 0.75];
const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];
const VIEW_PITCH = 28 * Math.PI / 180;
const TABLE_UP = [0, Math.cos(VIEW_PITCH), Math.sin(VIEW_PITCH)];
const TABLE_NEAR = [0, -TABLE_UP[2], TABLE_UP[1]];
const IMPACTS = [[0.50, 1], [LAST_BOUNCE_START, 0.56], [SETTLED_PHASE, 0.30]];

const clamp = value => Math.max(0, Math.min(1, value));
const lerp = (a, b, amount) => a + (b - a) * amount;
const ease = t => t * t * (3 - 2 * t);
const segment = (time, start, end) => clamp((time - start) / (end - start));
const add = (a, b) => a.map((value, i) => value + b[i]);

function axisAngle(axis, angle) {
  return [...scale(axis, Math.sin(angle / 2)), Math.cos(angle / 2)];
}

function multiply(a, b) {
  const vector = add(add(scale(a.slice(0, 3), b[3]), scale(b.slice(0, 3), a[3])), cross(a, b));
  return [...vector, a[3] * b[3] - dot(a, b)];
}

function turn(vector, rotation) {
  const tangent = scale(cross(rotation, vector), 2);
  return add(vector, add(scale(tangent, rotation[3]), cross(rotation, tangent)));
}

function blendRotation(a, b, amount) {
  const direction = a.reduce((sum, value, i) => sum + value * b[i], 0) < 0 ? -1 : 1;
  const blended = a.map((value, i) => lerp(value, direction * b[i], amount));
  return scale(blended, 1 / Math.hypot(...blended));
}

function supportScore(support, result) {
  const up = scale(support.normal, -1);
  const height = dot(result.normal, up);
  const depth = Math.hypot(...cross(result.normal, up));
  const facing = height * TABLE_UP[2] + depth * TABLE_NEAR[2];
  return height < -1e-8 ? -Infinity : facing + 0.002 * dot(result.up, up);
}

function frontLettering(face, rotation) {
  const center = turn(face.center, rotation);
  const normal = turn(face.normal, rotation);
  const ray = subtract(center, [0, 0, CAMERA]);
  const inverse = [...scale(rotation.slice(0, 3), -1), rotation[3]];
  // Shifting a screen axis along the view ray keeps its projection straight on the face.
  const tangent = axis => turn(unit(subtract(axis, scale(ray, dot(axis, normal) / dot(ray, normal)))), inverse);
  return { ...face, right: tangent(X), up: tangent(Y) };
}

function landingPose(mesh, faceIndex) {
  const result = mesh.faces[faceIndex];
  const tetrahedron = mesh.faces.length === 4;
  // Support the d20 in the symmetry plane of the result triangle to keep its edge level.
  const supportFaces = mesh === DICE_MESHES[20]
    ? mesh.faces.filter(face => Math.abs(dot(face.normal, result.right)) < 1e-8)
    : mesh.faces;
  const support = tetrahedron
    ? mesh.faces.find(face => !face.indices.includes(result.indices[0]))
    : supportFaces.reduce((bottom, face) => supportScore(face, result) > supportScore(bottom, result) ? face : bottom);

  const up = scale(support.normal, -1);
  const alignment = cross(up, TABLE_UP);
  const sine = Math.hypot(...alignment);
  const level = axisAngle(sine > 1e-8 ? scale(alignment, 1 / sine) : X, Math.atan2(sine, dot(up, TABLE_UP)));
  const direction = turn(result.normal, level);
  const yaw = Math.atan2(dot(cross(direction, TABLE_NEAR), TABLE_UP), dot(direction, TABLE_NEAR));
  const sideAngle = tetrahedron ? Math.PI / 6 : 0;
  const rotation = multiply(axisAngle(TABLE_UP, yaw + sideAngle), level);
  return { rotation, support, lettering: frontLettering(result, rotation) };
}

function poseAt(time, direction, spinRate, landing) {
  if (time >= SETTLED_PHASE) return landing;

  const spinTime = segment(Math.min(time, LAST_BOUNCE_START), 0.08, 0.85);
  const spin = spinRate * TAU * (1.93 * spinTime - 0.68 * spinTime ** 2);
  const rotation = multiply(
    axisAngle(Y, direction * (0.50 + spin * 0.83)),
    multiply(axisAngle(X, 0.42 + spin * 1.12), axisAngle(Z, direction * (0.25 - spin * 0.48))),
  );
  const descent = segment(time, LAST_BOUNCE_START, SETTLED_PHASE);
  return blendRotation(rotation, landing, 1 - (1 - descent) ** 2);
}

function flightAt(time, launchDistance, airHeight) {
  if (time < 0.13) {
    const lift = ease(time / 0.13);
    return { offset: launchDistance * lift, height: 23 * lift };
  }
  if (time < IMPACTS[0][0]) {
    const throwTime = segment(time, 0.13, IMPACTS[0][0]);
    return { offset: lerp(launchDistance, launchDistance * 0.47, throwTime), height: (1 - throwTime) * (23 + 4 * airHeight * throwTime) };
  }
  if (time < IMPACTS[1][0]) {
    const bounce = segment(time, IMPACTS[0][0], IMPACTS[1][0]);
    return { offset: launchDistance * lerp(0.47, 0.24, bounce), height: 89 * bounce * (1 - bounce) };
  }
  if (time < IMPACTS[2][0]) {
    const bounce = segment(time, IMPACTS[1][0], IMPACTS[2][0]);
    return { offset: launchDistance * 0.24 * (1 - bounce) ** 1.25, height: 56 * bounce * (1 - bounce) };
  }
  return { offset: 0, height: 0 };
}

function project(point) {
  const magnification = CAMERA / (CAMERA - point[2]);
  return [point[0] * magnification, -point[1] * magnification];
}

const rgba = (channels, alpha) => `rgb(${channels.join(' ')} / ${alpha})`;
const shade = (dark, bright, light) => dark.map((channel, i) => Math.round(lerp(channel, bright[i], clamp(light))));

function ellipseGlow(ctx, x, y, width, height, color, opacity) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width, height);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, rgba(color, opacity));
  glow.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawImpact(ctx, x, y, age, strength, color) {
  if (age < 0 || age > 1) return;
  const spread = 1 - (1 - age) ** 2;
  ctx.strokeStyle = rgba(color, strength * 0.52 * (1 - age) ** 1.6);
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.ellipse(x, y, 12 + spread * 34, 3 + spread * 7, 0, 0, TAU);
  ctx.stroke();

  ctx.fillStyle = rgba(color, strength * 0.75 * (1 - age));
  for (let i = 0; i < 7; i++) {
    const angle = i * TAU / 7 + strength;
    const distance = (12 + i % 3 * 5) * spread;
    const height = 37 * strength * age * (1 - age);
    ctx.beginPath();
    ctx.arc(x + Math.cos(angle) * distance * 1.8, y + Math.sin(angle) * distance * 0.33 - height, 1.3 - age * 0.7, 0, TAU);
    ctx.fill();
  }
}

function polygon(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
}

function engrave(ctx, face, rotation, center, text, opacity, inkColor) {
  const right = subtract(project(add(center, turn(face.right, rotation))), project(center));
  const down = subtract(project(subtract(center, turn(face.up, rotation))), project(center));
  const size = face.inradius * (text.length === 3 ? 0.92 : 1.26) / 100;
  ctx.save();
  ctx.translate(...project(center));
  ctx.transform(right[0] * size, right[1] * size, down[0] * size, down[1] * size, 0, 0);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 100px "Segoe UI", sans-serif';
  ctx.lineWidth = 5;
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = 'rgb(14 14 14 / 72%)';
  ctx.fillStyle = inkColor;
  ctx.strokeText(text, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawDie(ctx, mesh, rotation, vertices, x, y, radius, labels, palette, result) {
  const corners = vertices.map(project);
  const visible = mesh.faces.flatMap((face, index) => {
    const center = turn(face.center, rotation);
    const normal = turn(face.normal, rotation);
    const facing = dot(normal, subtract([0, 0, CAMERA], center));
    return facing > 0 ? [{ face, index, center, normal, facing }] : [];
  });
  visible.sort((a, b) => a.center[2] - b.center[2]);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  for (const { face, index, center, normal, facing } of visible) {
    const light = clamp(0.24 + 0.72 * dot(normal, LIGHT));
    const projectedCenter = project(center);
    const points = face.indices.map(i => corners[i]);
    const gradient = ctx.createLinearGradient(-0.75, -0.9, 0.70, 0.95);
    gradient.addColorStop(0, rgba(shade(palette.dark, palette.bright, light + 0.20), 1));
    gradient.addColorStop(1, rgba(shade(palette.dark, palette.bright, light - 0.14), 1));

    polygon(ctx, points);
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.05 / radius;
    ctx.strokeStyle = rgba(palette.dark, 0.95);
    ctx.stroke();

    const inset = points.map(point => point.map((coordinate, i) => lerp(coordinate, projectedCenter[i], 0.075)));
    polygon(ctx, inset);
    ctx.lineWidth = 0.66 / radius;
    ctx.strokeStyle = rgba(palette.bright, 0.28 + light * 0.50);
    ctx.stroke();

    const ink = lerp(0.42, 1, clamp(facing / CAMERA));
    const isResult = index === result.index;
    const opacity = lerp(ink, isResult ? 1 : ink * 0.78, result.emphasis);

    ctx.save();
    polygon(ctx, points);
    ctx.clip();
    engrave(ctx, isResult ? result.lettering : face, rotation, center, labels[index], opacity, palette.ink);
    ctx.restore();
  }
  ctx.restore();
}

function resizeCanvas(canvas, context, bounds) {
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.round(bounds.width * pixelRatio);
  const height = Math.round(bounds.height * pixelRatio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  context.clearRect(0, 0, bounds.width, bounds.height);
}

export function animateQuickDie(canvas, { origin, sides, value, outcome, settings, sound }, onFinish) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    sound?.();
    const timer = window.setTimeout(onFinish, 0);
    return () => window.clearTimeout(timer);
  }

  const mesh = DICE_MESHES[sides];
  const faceIndex = (value - 1) % mesh.faces.length;
  const labels = mesh.faces.map((_, index) => {
    if (sides !== 100) return String(index + 1);
    // The percentile die uses the ten-sided solid with the rolled units digit on every face.
    const distance = (index - faceIndex + mesh.faces.length) % mesh.faces.length;
    return String((value - 1 + distance * 10) % 100 + 1);
  });
  const landing = landingPose(mesh, faceIndex);
  const style = getComputedStyle(canvas);
  const rgb = color => color.slice(1).match(/../g).map(pair=>parseInt(pair,16));
  const palette = {
    dark: rgb(settings.body),
    bright: rgb(settings.edge),
    ink: settings.ink,
    spark: rgb(settings.edge),
    result: outcome ? style.getPropertyValue(`--quick-dice-roll-${outcome}`).trim().split(' ').map(Number) : null,
  };
  const start = performance.now();
  const spinRate = 0.92 + 0.20 * (start % 127) / 127;
  const throwLength = 0.90 + 0.10 * (start % 173) / 173;
  let frame;
  const fallback = window.setTimeout(onFinish, settings.duration + 180);

  let impactIndex=0;
  function draw(now) {
    const elapsed = Math.max(0, now - start)*DURATION/settings.duration;
    if (elapsed >= DURATION) {
      onFinish();
      return;
    }
    const flightTime = elapsed / FLIGHT_DURATION;
    while (impactIndex<IMPACTS.length && flightTime>=IMPACTS[impactIndex][0]) {
      if (impactIndex === 0) sound?.();
      impactIndex++;
    }
    const time = Math.min(flightTime, SETTLED_PHASE);

    const bounds = canvas.getBoundingClientRect();
    const slot = origin.getBoundingClientRect();
    if (bounds.width > 0 && bounds.height > 0) {
      resizeCanvas(canvas, ctx, bounds);
      const targetX = slot.left - bounds.left + slot.width / 2;
      const targetY = slot.top - bounds.top + slot.height / 2;
      const floor = targetY + slot.height * 0.52;
      const direction = targetX < bounds.width / 2 ? 1 : -1;
      const launchDistance = Math.min(106, bounds.width * 0.26) * direction * throwLength;
      const airHeight = Math.max(18, Math.min(70, (targetY - 57) * 0.75));
      const flight = flightAt(time, launchDistance, airHeight);
      const grow = ease(segment(time, 0, 0.19));
      const dock = ease(segment(elapsed, DOCK_START, DURATION));
      const restRadius = slot.width * 0.51;
      const flightRadius = Math.max(restRadius, Math.min(45, (floor - 16) * 0.39));
      const radius = lerp(restRadius, flightRadius, grow * (1 - dock));
      const rotation = poseAt(time, direction, spinRate, landing.rotation);
      const vertices = mesh.vertices.map(vertex => turn(vertex, rotation));
      const projectedY = vertices.map(vertex => project(vertex)[1] * radius);
      const contactY = floor - Math.max(...projectedY);
      const lift = Math.min(flight.height, Math.max(0, contactY + Math.min(...projectedY) - 5));
      const x = targetX + flight.offset;
      const y = lerp(contactY - lift, targetY, Math.max(1 - grow, dock));
      const weight = 1 - clamp(lift / 105);
      const settled = ease(segment(time, LAST_BOUNCE_START, SETTLED_PHASE));
      const support = project(turn(landing.support.center, rotation));
      const shadowX = x + support[0] * radius * settled;
      const shadowY = lerp(floor, y + support[1] * radius, settled);

      ellipseGlow(ctx, x, y, radius * 2.0, radius * 1.55, palette.spark, 0.16 * grow * (1 - dock));
      ellipseGlow(ctx, shadowX, shadowY, radius * (0.95 + (1 - weight) * 0.27), 6 + (1 - weight) * 9,
        [7, 9, 18], (0.15 + weight * 0.60) * grow * (1 - dock));
      if (palette.result && elapsed >= LANDING_AT) {
        const glow = ease(segment(elapsed, LANDING_AT, LANDING_AT + 120)) * (1 - dock);
        ellipseGlow(ctx, x, y, radius * 1.72, radius * 1.64, palette.result, 0.84 * glow);
      }

      for (const [impact, strength] of IMPACTS) {
        const contact = flightAt(impact, launchDistance, airHeight);
        drawImpact(ctx, targetX + contact.offset, floor, (flightTime - impact) / 0.23, strength, palette.spark);
      }

      drawDie(ctx, mesh, rotation, vertices, x, y, radius, labels, palette, {
        index: faceIndex, lettering: landing.lettering, emphasis: settled,
      });
    }
    frame = window.requestAnimationFrame(draw);
  }

  frame = window.requestAnimationFrame(draw);
  return () => {
    window.cancelAnimationFrame(frame);
    window.clearTimeout(fallback);
  };
}
