const PHI = (1 + Math.sqrt(5)) / 2;

export const subtract = (a, b) => a.map((value, i) => value - b[i]);
export const scale = (vector, factor) => vector.map(value => value * factor);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = vector => scale(vector, 1 / Math.hypot(...vector));

function centerOf(points) {
  const sum = [0, 0, 0];
  for (const point of points) {
    for (let axis = 0; axis < 3; axis++) sum[axis] += point[axis];
  }
  return scale(sum, 1 / points.length);
}

const tetrahedron = {
  vertices: [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]],
  faces: [[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 3, 2]],
};

const cube = {
  vertices: [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1],
  ],
  faces: [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]],
};

const octahedron = {
  vertices: [[1, 0, 0], [0, 1, 0], [-1, 0, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
  faces: [[4, 0, 1], [4, 1, 2], [4, 2, 3], [4, 3, 0], [5, 0, 1], [5, 1, 2], [5, 2, 3], [5, 3, 0]],
};

const icosahedron = {
  vertices: [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
  ],
  faces: [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ],
};

function makeDodecahedron() {
  // The face centers of the icosahedron are the vertices of its dual.
  const vertices = icosahedron.faces.map(face => centerOf(face.map(index => icosahedron.vertices[index])));
  const faces = icosahedron.vertices.map((vertex, index) => {
    const adjacent = icosahedron.faces.map((face, i) => face.includes(index) ? i : -1).filter(i => i !== -1);
    const center = centerOf(adjacent.map(i => vertices[i]));
    const x = unit(subtract(vertices[adjacent[0]], center));
    const y = cross(unit(vertex), x);
    const angle = i => Math.atan2(dot(vertices[i], y), dot(vertices[i], x));
    return adjacent.sort((a, b) => angle(a) - angle(b));
  });
  return { vertices, faces };
}

function makeTrapezohedron() {
  const step = Math.PI / 5;
  const height = 1.18;
  const ringHeight = height * (1 - Math.cos(step)) / (1 + Math.cos(step));
  const vertices = Array.from({ length: 10 }, (_, i) => [
    Math.cos(i * step), Math.sin(i * step), i % 2 === 0 ? ringHeight : -ringHeight,
  ]);
  vertices.push([0, 0, height], [0, 0, -height]);
  const faces = vertices.slice(0, 10).map((_, i) => [i % 2 === 0 ? 10 : 11, i, (i + 1) % 10, (i + 2) % 10]);
  return { vertices, faces };
}

function prepareMesh({ vertices, faces }) {
  const radius = Math.max(...vertices.map(vertex => Math.hypot(...vertex)));
  const points = vertices.map(vertex => scale(vertex, 1 / radius));
  return {
    vertices: points,
    faces: faces.map(indices => {
      const corners = indices.map(index => points[index]);
      const center = centerOf(corners);
      const normal = unit(cross(subtract(corners[1], corners[0]), subtract(corners[2], corners[0])));
      const outward = dot(normal, center) > 0 ? normal : scale(normal, -1);
      const top = indices.length === 4 && faces.length === 6 ? centerOf(corners.slice(0, 2)) : corners[0];
      const up = unit(subtract(top, center));
      const inradius = Math.min(...corners.map((corner, i) => {
        const edge = unit(subtract(corners[(i + 1) % corners.length], corner));
        return Math.hypot(...cross(subtract(center, corner), edge));
      }));
      return { indices, center, normal: outward, up, right: cross(up, outward), inradius };
    }),
  };
}

const percentile = prepareMesh(makeTrapezohedron());

export const DICE_MESHES = {
  4: prepareMesh(tetrahedron),
  6: prepareMesh(cube),
  8: prepareMesh(octahedron),
  10: percentile,
  12: prepareMesh(makeDodecahedron()),
  20: prepareMesh(icosahedron),
  100: percentile,
};
