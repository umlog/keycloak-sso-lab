// node --test crypto/
const { test } = require("node:test");
const assert = require("node:assert/strict");
const nodeCrypto = require("crypto");
const ecdsa = require("./ecdsa");

const { E23, SECP256K1 } = ecdsa;

test("강의 17~18쪽: G=(5,4) 의 배수가 슬라이드 그림과 같고 7G = O", () => {
  const points = [1n, 2n, 3n, 4n, 5n, 6n].map((k) => ecdsa.multiply(k, E23.G, E23));
  assert.deepEqual(points, [
    { x: 5n, y: 4n },
    { x: 17n, y: 20n },
    { x: 13n, y: 16n },
    { x: 13n, y: 7n },
    { x: 17n, y: 3n },
    { x: 5n, y: 19n },
  ]);
  assert.equal(ecdsa.multiply(7n, E23.G, E23), null);
});

test("강의 19쪽: d = 4 이면 공개키 Q = (13, 7)", () => {
  const { Q } = ecdsa.generateKeyPair(E23, 4n);
  assert.deepEqual(Q, { x: 13n, y: 7n });
});

test("강의 20쪽: k = 3, e = 101 로 서명하면 P = (13,16), t = 5, (r, s) = (6, 2)", () => {
  const { r, s, steps } = ecdsa.sign(101n, 4n, E23, 3n);
  assert.deepEqual(steps.P, { x: 13n, y: 16n });
  assert.equal(steps.t, 5n);
  assert.equal(r, 6n);
  assert.equal(s, 2n);
});

// 강의 21쪽은 404·G 를 6·G 로 적어서 X = 4G = (13,7) 이 나왔지만, 404 mod 7 = 5 라서 실제로는
// X = 5G + 24·Q = 5G + 96G = 101G = 3G = (13,16). 검증의 X 는 서명할 때의 P = k·G = 3G 와 같아야 하므로 (13,16) 이 맞다.
// 3G 와 4G 는 x 좌표가 13 으로 같아서 (4G = -3G) v = 6 = r 이라는 결론은 그대로다.
test("강의 21쪽: 검증하면 w = 4, X = P = (13,16), v = 6 = r", () => {
  const result = ecdsa.verify(101n, { r: 6n, s: 2n }, { x: 13n, y: 7n }, E23);
  assert.equal(result.steps.w, 4n);
  assert.equal(result.steps.u1, 404n % 7n); // 강의의 404 를 mod 7 한 값 = 5
  assert.equal(result.steps.u2, 24n % 7n); // 강의의 24 를 mod 7 한 값 = 3
  assert.deepEqual(result.steps.X, { x: 13n, y: 16n });
  assert.equal(result.steps.v, 6n);
  assert.equal(result.valid, true);
});

test("secp256k1: 서명하고 검증하면 통과, 메시지를 바꾸면 실패", () => {
  const { d, Q } = ecdsa.generateKeyPair(SECP256K1);
  const message = '{"item":"오버핏 후드티","price":49000}';
  const signature = ecdsa.sign(ecdsa.hashMessage(message), d, SECP256K1);

  assert.equal(ecdsa.verify(ecdsa.hashMessage(message), signature, Q, SECP256K1).valid, true);
  const tampered = message.replace("49000", "4900");
  assert.equal(ecdsa.verify(ecdsa.hashMessage(tampered), signature, Q, SECP256K1).valid, false);
});

test("secp256k1: 다른 사람의 공개키로는 검증 실패", () => {
  const signer = ecdsa.generateKeyPair(SECP256K1);
  const other = ecdsa.generateKeyPair(SECP256K1);
  const e = ecdsa.hashMessage("영수증");
  const signature = ecdsa.sign(e, signer.d, SECP256K1);
  assert.equal(ecdsa.verify(e, signature, other.Q, SECP256K1).valid, false);
});

test("직접 만든 서명을 Node.js(OpenSSL) 의 공식 ECDSA 도 인정한다", () => {
  const { d, Q } = ecdsa.generateKeyPair(SECP256K1);
  const message = "직접 구현한 ECDSA 교차 확인";
  const { r, s } = ecdsa.sign(ecdsa.hashMessage(message), d, SECP256K1);

  const b64url = (n) => Buffer.from(n.toString(16).padStart(64, "0"), "hex").toString("base64url");
  const publicKey = nodeCrypto.createPublicKey({ key: { kty: "EC", crv: "secp256k1", x: b64url(Q.x), y: b64url(Q.y) }, format: "jwk" });
  const signatureBytes = Buffer.from(r.toString(16).padStart(64, "0") + s.toString(16).padStart(64, "0"), "hex");

  assert.equal(nodeCrypto.verify("sha256", Buffer.from(message), { key: publicKey, dsaEncoding: "ieee-p1363" }, signatureBytes), true);
});

test("범위를 벗어난 r, s 는 바로 실패", () => {
  assert.equal(ecdsa.verify(101n, { r: 0n, s: 2n }, { x: 13n, y: 7n }, E23).valid, false);
  assert.equal(ecdsa.verify(101n, { r: 6n, s: 7n }, { x: 13n, y: 7n }, E23).valid, false);
});
