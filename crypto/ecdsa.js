// ECDSA 직접 구현 (6강 Applied Elliptic Curve, 14~21쪽 순서 그대로)
// 큰 수 계산을 위해 JavaScript BigInt(숫자 뒤에 n)를 쓴다.
const crypto = require("crypto");

// ── 곡선 (Global Domain Parameters) ─────────────────────────────
// y^2 = x^3 + a·x + b (mod p), 기준점 G, G 의 위수 n (n·G = O 가 되는 가장 작은 양의 정수)

// 강의 예제 곡선 E23(1, 1) (17쪽)
const E23 = {
  name: "E23(1,1)",
  p: 23n,
  a: 1n,
  b: 1n,
  G: { x: 5n, y: 4n },
  n: 7n,
};

// 실제 서비스에 쓰는 곡선 secp256k1 (22쪽, 블록체인에서 쓰는 곡선)
const SECP256K1 = {
  name: "secp256k1",
  p: 0xfffffffffffffffffffffffffffffffffffffffffffffffffffffffefffffc2fn,
  a: 0n,
  b: 7n,
  G: {
    x: 0x79be667ef9dcbbac55a06295ce870b07029bfcdb2dce28d959f2815b16f81798n,
    y: 0x483ada7726a3c4655da4fbfc0e1108a8fd17b448a68554199c47d08ffb10d4b8n,
  },
  n: 0xfffffffffffffffffffffffffffffffebaaedce6af48a03bbfd25e8cd0364141n,
};

// ── 유한체 계산 (4강 Finite Field) ──────────────────────────────
// 음수도 0 ~ m-1 범위로 맞춘다
function mod(a, m) {
  const r = a % m;
  return r >= 0n ? r : r + m;
}

// 곱셈 역원: a·x ≡ 1 (mod m) 인 x. 확장 유클리드 알고리즘
function inverse(a, m) {
  let [oldR, r] = [mod(a, m), m];
  let [oldS, s] = [1n, 0n];
  while (r !== 0n) {
    const q = oldR / r;
    [oldR, r] = [r, oldR - q * r];
    [oldS, s] = [s, oldS - q * s];
  }
  if (oldR !== 1n) throw new Error("역원이 없습니다");
  return mod(oldS, m);
}

// ── 타원곡선 점 계산 (5강 Elliptic Curve Arithmetic) ────────────
// 무한원점 O 는 null 로 나타낸다
function addPoints(P, Q, curve) {
  const { p, a } = curve;
  if (P === null) return Q; // O + Q = Q
  if (Q === null) return P;
  if (P.x === Q.x && mod(P.y + Q.y, p) === 0n) return null; // P + (-P) = O

  let slope; // 강의의 Δ (기울기)
  if (P.x === Q.x && P.y === Q.y) {
    // 같은 점 두 배: Δ = (3x² + a) / 2y
    slope = mod((3n * P.x * P.x + a) * inverse(2n * P.y, p), p);
  } else {
    // 서로 다른 두 점: Δ = (yQ - yP) / (xQ - xP)
    slope = mod((Q.y - P.y) * inverse(Q.x - P.x, p), p);
  }
  const x = mod(slope * slope - P.x - Q.x, p); // xR = Δ² - xP - xQ
  const y = mod(slope * (P.x - x) - P.y, p); // yR = Δ(xP - xR) - yP
  return { x, y };
}

// k·P = P 를 k 번 더하기. 두 배 하기와 더하기를 반복해서 빠르게 계산 (double-and-add)
function multiply(k, P, curve) {
  let result = null;
  let addend = P;
  let remaining = k;
  while (remaining > 0n) {
    if (remaining & 1n) result = addPoints(result, addend, curve);
    addend = addPoints(addend, addend, curve);
    remaining >>= 1n;
  }
  return result;
}

// ── 도우미 ──────────────────────────────────────────────────────
// 1 ~ n-1 범위의 난수
function randomScalar(n) {
  const bytes = (n.toString(16).length + 1) >> 1;
  while (true) {
    const value = BigInt("0x" + crypto.randomBytes(bytes).toString("hex"));
    if (value >= 1n && value < n) return value;
  }
}

// e = H(m): 메시지의 SHA-256 해시를 큰 정수로
function hashMessage(message) {
  return BigInt("0x" + crypto.createHash("sha256").update(message, "utf8").digest("hex"));
}

// ── ECDSA (6강 14~21쪽) ─────────────────────────────────────────
// 키 만들기 (19쪽): 개인키 d ∈ [1, n-1], 공개키 Q = d·G
function generateKeyPair(curve, d = randomScalar(curve.n)) {
  return { d, Q: multiply(d, curve.G, curve) };
}

// 서명 (20쪽). 계산 과정을 같이 돌려준다 (발표용)
function sign(e, d, curve, fixedK) {
  const { n, G } = curve;
  while (true) {
    const k = fixedK ?? randomScalar(n); // 1. k ∈ [1, n-1], 매번 새로 뽑는 비밀값
    const P = multiply(k, G, curve); // 2. P = k·G
    const r = mod(P.x, n); //    r = x mod n
    if (r === 0n) continue; //    r = 0 이면 k 를 다시 뽑는다
    const t = inverse(k, n); // 3. t = k⁻¹ mod n
    const s = mod(t * (e + d * r), n); // 5. s = k⁻¹(e + d·r) mod n
    if (s === 0n) continue;
    return { r, s, steps: { k, P, t, e } }; // 6. 서명 (r, s)
  }
}

// 검증 (21쪽). 계산 과정을 같이 돌려준다 (발표용)
function verify(e, signature, Q, curve) {
  const { n, G } = curve;
  const { r, s } = signature;
  // 1. r, s 가 [1, n-1] 안의 정수인지
  if (r < 1n || r >= n || s < 1n || s >= n) return { valid: false, reason: "r 또는 s 가 범위를 벗어남" };
  const w = inverse(s, n); // 3. w = s⁻¹ mod n
  const u1 = mod(e * w, n); // 4. u1 = e·w mod n
  const u2 = mod(r * w, n); //    u2 = r·w mod n
  const X = addPoints(multiply(u1, G, curve), multiply(u2, Q, curve), curve); // 5. X = u1·G + u2·Q
  if (X === null) return { valid: false, reason: "X 가 무한원점", steps: { e, w, u1, u2, X } };
  const v = mod(X.x, n); // 6. v = x1 mod n
  return { valid: v === r, steps: { e, w, u1, u2, X, v } }; // v == r 이면 검증 성공
}

// 화면과 JSON 에 쓰기 위해 16진수 문자열로 바꾸기
const toHex = (value) => value.toString(16);
const fromHex = (hex) => BigInt("0x" + hex);
const pointToHex = (P) => ({ x: toHex(P.x), y: toHex(P.y) });
const pointFromHex = (P) => ({ x: fromHex(P.x), y: fromHex(P.y) });

module.exports = {
  E23,
  SECP256K1,
  mod,
  inverse,
  addPoints,
  multiply,
  randomScalar,
  hashMessage,
  generateKeyPair,
  sign,
  verify,
  toHex,
  fromHex,
  pointToHex,
  pointFromHex,
};
