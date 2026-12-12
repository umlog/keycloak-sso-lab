// 몰 B (dweb-client-2) - 패션 쇼핑몰
// 교수님 Dweb-Incheon/SSO 의 dweb-client-2/app.js 를 바탕으로 만들었다.
// 더한 것: SSO 확인 정보, 백채널 로그아웃, 구매 영수증 ECDSA 서명
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const passport = require("passport");
const { Issuer, Strategy } = require("openid-client");
const { createRemoteJWKSet, jwtVerify } = require("jose");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const ecdsa = require("../crypto/ecdsa");

const {
  PORT,
  SESSION_SECRET,
  KEYCLOAK_ISSUER,
  KEYCLOAK_CLIENT_ID,
  KEYCLOAK_CLIENT_SECRET,
  KEYCLOAK_CALLBACK_URL,
  APP_URL,
  KC_IDP_HINT,
} = process.env;

const SESSION_COOKIE = "mallB.sid";
const BACKCHANNEL_LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";
const MALL_A_URL = "http://localhost:9000";
const DATA_DIR = path.join(__dirname, "data");
const KEY_FILE = path.join(DATA_DIR, "signing-key.json");
const RECEIPT_FILE = path.join(DATA_DIR, "receipts.json");

const PRODUCTS = [
  { id: "hoodie", name: "오버핏 후드티", price: 49000 },
  { id: "denim", name: "와이드 데님 팬츠", price: 59000 },
  { id: "sneakers", name: "스니커즈 한정판", price: 129000 },
];

// ── 서명 키 (개인키 d, 공개키 Q = d·G) ───────────────────────────
// 처음 실행할 때 한 번 만들고 파일에 저장한다. 개인키 d 는 이 몰 밖으로 나가지 않는다.
// 폴더와 파일은 내 계정만 읽고 쓸 수 있게 만든다 (0o700, 0o600). 'wx' 는 파일이 이미 있으면 덮어쓰지 않는다.
const OWNER_ONLY_DIR = 0o700;
const OWNER_ONLY_FILE = 0o600;
fs.mkdirSync(DATA_DIR, { recursive: true, mode: OWNER_ONLY_DIR });
if (!fs.existsSync(KEY_FILE)) {
  const { d, Q } = ecdsa.generateKeyPair(ecdsa.SECP256K1);
  fs.writeFileSync(KEY_FILE, JSON.stringify({ d: ecdsa.toHex(d), Q: ecdsa.pointToHex(Q) }, null, 2), { mode: OWNER_ONLY_FILE, flag: "wx" });
}
const signingKey = JSON.parse(fs.readFileSync(KEY_FILE, "utf8"));
const privateKey = ecdsa.fromHex(signingKey.d);

// 영수증 저장 (영수증 ID별로 { message, signature, buyerId } 저장)
// 영수증 ID 는 128비트 난수라서 짐작할 수 없다. 이 ID 를 아는 사람만 공개 API 로 영수증을 받을 수 있다.
const RECEIPT_ID_BYTES = 16;
const RECEIPT_ID_PATTERN = /^[0-9a-f]{32}$/;
const receipts = fs.existsSync(RECEIPT_FILE) ? JSON.parse(fs.readFileSync(RECEIPT_FILE, "utf8")) : {};
const saveReceipts = () => fs.writeFileSync(RECEIPT_FILE, JSON.stringify(receipts, null, 2), { mode: OWNER_ONLY_FILE });
const findReceipt = (id) => (RECEIPT_ID_PATTERN.test(id) ? receipts[id] : undefined);

// 영수증에는 이메일 전체 대신 가린 값을 넣는다 (alice@sso-lab.test 는 al***@sso-lab.test 로)
const maskEmail = (email) => {
  const [local, domain] = String(email).split("@");
  return domain ? `${local.slice(0, 2)}***@${domain}` : "***";
};

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.locals.won = (price) => `${price.toLocaleString("ko-KR")}원`;

// ① 세션: 몰 B 자신의 세션. 쿠키 이름이 mallB.sid 라서 몰 A(mallA.sid)와 섞이지 않는다.
const sessionStore = new session.MemoryStore();
app.use(
  session({
    name: SESSION_COOKIE,
    secret: SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: "lax" },
  })
);

// ② passport
app.use(passport.initialize());
app.use(passport.session());
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

const sessionsByKeycloakSid = new Map();

function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  req.session.returnTo = req.originalUrl;
  res.redirect("/login");
}

async function setupAuth() {
  // ③ Discovery
  const issuer = await Issuer.discover(KEYCLOAK_ISSUER);
  console.log("[Mall B] Issuer:", issuer.issuer);
  const keycloakKeys = createRemoteJWKSet(new URL(issuer.metadata.jwks_uri));

  // ④ Keycloak 에 등록한 dweb-client-2 정보로 OIDC 클라이언트
  const client = new issuer.Client({
    client_id: KEYCLOAK_CLIENT_ID,
    client_secret: KEYCLOAK_CLIENT_SECRET,
    redirect_uris: [KEYCLOAK_CALLBACK_URL],
    response_types: ["code"],
  });

  const params = { scope: "openid profile email" };
  if (KC_IDP_HINT) params.kc_idp_hint = KC_IDP_HINT;

  // ⑤ Strategy (몰 A와 같다)
  passport.use(
    "keycloak",
    new Strategy({ client, params, passReqToCallback: true }, (req, tokenset, userinfo, done) => {
      const claims = tokenset.claims();
      const user = {
        id: userinfo.sub,
        name: userinfo.name,
        email: userinfo.email,
        picture: userinfo.picture,
        sid: claims.sid,
        authTime: claims.auth_time,
        issuedAt: claims.iat,
        viaSso: claims.auth_time < req.session.loginStartedAt,
        tokens: { id_token: tokenset.id_token },
      };
      return done(null, user);
    })
  );

  app.get("/", (req, res) => {
    res.render("index", { user: req.user });
  });

  // ⑥ 로그인 시작
  app.get(
    "/login",
    (req, res, next) => {
      req.session.loginStartedAt = Math.floor(Date.now() / 1000);
      next();
    },
    passport.authenticate("keycloak")
  );

  // ⑦ 콜백
  app.get("/callback", passport.authenticate("keycloak", { failureRedirect: "/" }), (req, res) => {
    const ids = sessionsByKeycloakSid.get(req.user.sid) ?? new Set();
    ids.add(req.sessionID);
    sessionsByKeycloakSid.set(req.user.sid, ids);
    const returnTo = req.session.returnTo ?? "/products";
    delete req.session.returnTo;
    res.redirect(returnTo);
  });

  app.get("/products", ensureAuthenticated, (req, res) => {
    const mine = Object.entries(receipts)
      .filter(([, receipt]) => receipt.buyerId === req.user.id)
      .map(([id, receipt]) => ({ id, ...JSON.parse(receipt.message) }))
      .reverse();
    res.render("products", { user: req.user, products: PRODUCTS, receipts: mine });
  });

  app.get("/profile", ensureAuthenticated, (req, res) => {
    res.render("profile", { user: req.user });
  });

  // ⑧ 구매: 영수증을 만들고 ECDSA로 서명한다
  app.post("/buy", ensureAuthenticated, express.urlencoded({ extended: false }), (req, res) => {
    const product = PRODUCTS.find((candidate) => candidate.id === req.body.product);
    if (!product) return res.status(400).render("error", { user: req.user, message: "없는 상품입니다." });

    const receiptId = crypto.randomBytes(RECEIPT_ID_BYTES).toString("hex");
    const receipt = {
      orderId: receiptId.slice(0, 8), // 화면에 보여줄 짧은 주문번호
      shop: "Mall B",
      buyer: maskEmail(req.user.email),
      item: product.name,
      price: product.price,
      paidAt: new Date().toISOString(),
    };
    const message = JSON.stringify(receipt, null, 2); // m: 서명할 영수증 내용
    const e = ecdsa.hashMessage(message); // e = H(m)
    const { r, s } = ecdsa.sign(e, privateKey, ecdsa.SECP256K1); // (r, s)

    receipts[receiptId] = { message, signature: { r: ecdsa.toHex(r), s: ecdsa.toHex(s) }, buyerId: req.user.id };
    saveReceipts();
    res.redirect(`/receipts/${receiptId}`);
  });

  app.get("/receipts/:id", ensureAuthenticated, (req, res) => {
    const receipt = findReceipt(req.params.id);
    if (!receipt || receipt.buyerId !== req.user.id) return res.status(404).render("error", { user: req.user, message: "영수증을 찾을 수 없습니다." });
    res.render("receipt", {
      user: req.user,
      orderId: req.params.id,
      receipt,
      e: ecdsa.toHex(ecdsa.hashMessage(receipt.message)),
      publicKey: signingKey.Q,
      verifyUrl: `${MALL_A_URL}/receipts/verify?id=${encodeURIComponent(req.params.id)}`,
    });
  });

  // ⑨ 공개 API: 몰 A 가 영수증과 공개키를 받아 가서 서명을 확인한다
  // 몰 A 서버가 직접 부르기 때문에 로그인 세션이 없다. 대신 짐작할 수 없는 영수증 ID 를 아는 경우에만 준다.
  app.get("/api/receipts/:id", (req, res) => {
    const receipt = findReceipt(req.params.id);
    if (!receipt) return res.sendStatus(404);
    res.json({ message: receipt.message, signature: receipt.signature });
  });

  app.get("/api/public-key", (req, res) => {
    res.json({ curve: "secp256k1", Q: signingKey.Q });
  });

  // ⑩ 로그아웃 (몰 A와 같다)
  app.get("/logout", ensureAuthenticated, (req, res, next) => {
    const idToken = req.user?.tokens?.id_token;
    const endSessionUrl = issuer.metadata.end_session_endpoint;

    req.logout((logoutError) => {
      if (logoutError) return next(logoutError);
      req.session.destroy(() => {
        res.clearCookie(SESSION_COOKIE, { path: "/", httpOnly: true, sameSite: "lax" });
        const url = new URL(endSessionUrl);
        url.searchParams.set("post_logout_redirect_uri", `${APP_URL}/`);
        url.searchParams.set("client_id", KEYCLOAK_CLIENT_ID);
        if (idToken) url.searchParams.set("id_token_hint", idToken);
        res.redirect(url.toString());
      });
    });
  });

  // ⑪ 백채널 로그아웃 (몰 A와 같다)
  app.post("/backchannel-logout", express.urlencoded({ extended: false }), async (req, res) => {
    try {
      const { payload } = await jwtVerify(req.body.logout_token, keycloakKeys, {
        issuer: issuer.issuer,
        audience: KEYCLOAK_CLIENT_ID,
      });
      if (!payload.events || !(BACKCHANNEL_LOGOUT_EVENT in payload.events)) throw new Error("로그아웃 이벤트가 아닙니다");

      const ids = [...(sessionsByKeycloakSid.get(payload.sid) ?? [])];
      sessionsByKeycloakSid.delete(payload.sid);
      ids.forEach((id) => sessionStore.destroy(id, () => {}));
      console.log(`[Mall B] backchannel logout: sid=${payload.sid}, 지운 세션 ${ids.length}개`);
      res.sendStatus(200);
    } catch (error) {
      console.error("[Mall B] backchannel logout 거부:", error.message);
      res.sendStatus(400);
    }
  });

  app.use((error, req, res, next) => {
    console.error(`[Mall B] ${req.method} ${req.path}:`, error.message);
    res.status(500).render("error", { user: req.user, message: "요청을 처리하지 못했습니다. 잠시 후 다시 시도해 주세요." });
  });

  app.listen(PORT, () => console.log(`Mall B ${APP_URL}`));
}

setupAuth().catch((error) => {
  console.error("[Mall B] Keycloak 연결 실패. Keycloak 이 켜져 있는지 확인하세요:", error.message);
  process.exit(1);
});
