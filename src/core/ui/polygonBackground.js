const WIDTH = 1600;
const HEIGHT = 1000;
const COLUMNS = 14;
const ROWS = 9;
const JITTER = 0.42;          // 격자 한 칸 대비 꼭짓점 흔들림 비율
const MIN_LIGHTNESS = 8;      // %
const LIGHTNESS_RANGE = 11;   // %
const NOISE = 3.5;            // %

/** 시드 고정 난수 (mulberry32) — 서버를 다시 켜도 같은 무늬가 나온다 */
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 어두운 로우폴리(삼각형) 배경 SVG 를 data URI 로 만든다.
 * hue 로 서비스마다 아주 약한 색조만 다르게 준다.
 */
export function polygonBackground({ seed, hue, saturation = 7 }) {
  const random = seededRandom(seed);
  const cellW = WIDTH / COLUMNS;
  const cellH = HEIGHT / ROWS;

  const points = [];
  for (let row = 0; row <= ROWS; row += 1) {
    const line = [];
    for (let col = 0; col <= COLUMNS; col += 1) {
      const edge = row === 0 || row === ROWS || col === 0 || col === COLUMNS;
      const jx = edge ? 0 : (random() - 0.5) * cellW * JITTER * 2;
      const jy = edge ? 0 : (random() - 0.5) * cellH * JITTER * 2;
      line.push([col * cellW + jx, row * cellH + jy]);
    }
    points.push(line);
  }

  const shade = (x, y) => {
    // 왼쪽 위가 밝고 오른쪽 아래로 갈수록 어두워지는 빛
    const light = 1 - (x / WIDTH) * 0.45 - (y / HEIGHT) * 0.55;
    const lightness = MIN_LIGHTNESS + LIGHTNESS_RANGE * light + (random() - 0.5) * NOISE;
    return `hsl(${hue} ${saturation}% ${lightness.toFixed(1)}%)`;
  };

  const polygons = [];
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLUMNS; col += 1) {
      const a = points[row][col];
      const b = points[row][col + 1];
      const c = points[row + 1][col + 1];
      const d = points[row + 1][col];
      const triangles = (row + col) % 2 === 0 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
      for (const triangle of triangles) {
        const cx = (triangle[0][0] + triangle[1][0] + triangle[2][0]) / 3;
        const cy = (triangle[0][1] + triangle[1][1] + triangle[2][1]) / 3;
        const fill = shade(cx, cy);
        const coords = triangle.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
        polygons.push(`<polygon points="${coords}" fill="${fill}" stroke="${fill}" stroke-width="0.6"/>`);
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice">${polygons.join('')}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
