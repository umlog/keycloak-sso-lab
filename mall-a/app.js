// 몰 A (dweb-client-1) - 전자제품 쇼핑몰
// 교수님 Dweb-Incheon/SSO 의 dweb-client-1/app.js 를 바탕으로 만들었다.
// 더한 것: SSO 확인 정보, 백채널 로그아웃, 몰 B 영수증의 ECDSA 서명 확인, 강의 ECDSA 예제
require("dotenv").config();

const express = require("express");
const session = require("express-session");
const passport = require("passport");
const { Issuer, Strategy } = require("openid-client");
const { createRemoteJWKSet, jwtVerify } = require("jose");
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
  MALL_B_URL,
} = process.env;

const SESSION_COOKIE = "mallA.sid";
const BACKCHANNEL_LOGOUT_EVENT = "http://schemas.openid.net/event/backchannel-logout";

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));
app.locals.ecdsa_hex = (value) => ecdsa.toHex(value); // 화면에서 큰 수를 16진수로 보여줄 때 쓴다

// ① 세션: 로그인한 사용자를 기억하는 몰 A 자신의 세션.
// 몰 A(9000)와 몰 B(9001)는 둘 다 localhost 라서 브라우저가 쿠키를 같이 보낸다.
// 그래서 쿠키 이름을 mallA.sid / mallB.sid 로 다르게 해서 서로 섞이지 않게 한다.
// 백채널 로그아웃 때 세션을 직접 지워야 해서 세션 저장소(store)를 변수로 갖고 있는다.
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

// ② passport: 로그인 과정을 맡아 주는 라이브러리. 로그인한 사용자 정보를 세션에 넣고 꺼낸다.
app.use(passport.initialize());
app.use(passport.session());
passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((user, done) => done(null, user));

// Keycloak 세션 ID(sid) → 이 몰의 세션 ID 목록. 백채널 로그아웃 때 어떤 세션을 지울지 찾는 데 쓴다.
const sessionsByKeycloakSid = new Map();

// 로그인해야 볼 수 있는 페이지 앞에 붙이는 검사
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) return next();
  req.session.returnTo = req.originalUrl;
  res.redirect("/login");
}

async function setupAuth() {
  // ③ Discovery: Keycloak 의 .well-known/openid-configuration 을 읽어서
  // 로그인 주소, 토큰 주소, 로그아웃 주소, 공개키(JWKS) 위치를 알아낸다.
  const issuer = await Issuer.discover(KEYCLOAK_ISSUER);
  console.log("[Mall A] Issuer:", issuer.issuer);
  const keycloakKeys = createRemoteJWKSet(new URL(issuer.metadata.jwks_uri));

  // ④ Keycloak 에 등록한 dweb-client-1 정보로 OIDC 클라이언트를 만든다.
  const client = new issuer.Client({
    client_id: KEYCLOAK_CLIENT_ID,
    client_secret: KEYCLOAK_CLIENT_SECRET,
    redirect_uris: [KEYCLOAK_CALLBACK_URL],
    response_types: ["code"],
  });

  // kc_idp_hint=google 이면 Keycloak 로그인 화면을 건너뛰고 바로 Google 로 간다 (강의 코드).
  // 비워 두면 Keycloak 로그인 화면에서 Google 버튼과 아이디/비밀번호를 둘 다 쓸 수 있다.
  const params = { scope: "openid profile email" };
  if (KC_IDP_HINT) params.kc_idp_hint = KC_IDP_HINT;

  // ⑤ Strategy: Authorization Code 흐름을 맡는다.
  // 로그인이 끝나면 code 를 토큰으로 바꾸고, ID 토큰 서명을 확인한 뒤 아래 함수를 부른다.
  passport.use(
    "keycloak",
    new Strategy({ client, params, passReqToCallback: true }, (req, tokenset, userinfo, done) => {
      const claims = tokenset.claims(); // 서명을 확인한 ID 토큰 안의 정보
      const user = {
        id: userinfo.sub,
        name: userinfo.name,
        email: userinfo.email,
        picture: userinfo.picture,
        sid: claims.sid, // Keycloak 로그인 세션 ID. 몰 A 와 몰 B 에서 같으면 같은 SSO 세션
        authTime: claims.auth_time, // Keycloak 에서 실제로 로그인한 시각
        issuedAt: claims.iat, // 이 몰이 토큰을 받은 시각
        // 몰이 로그인을 시작하기 전에 이미 Keycloak 에 로그인돼 있었으면 SSO 로 들어온 것
        viaSso: claims.auth_time < req.session.loginStartedAt,
        tokens: { id_token: tokenset.id_token },
      };
      return done(null, user);
    })
  );

  // 홈
  app.get("/", (req, res) => {
    res.render("index", { user: req.user });
  });

  // ⑥ 로그인 시작: 시작 시각을 적어 두고 Keycloak 로그인 주소로 보낸다 (302)
  app.get(
    "/login",
    (req, res, next) => {
      req.session.loginStartedAt = Math.floor(Date.now() / 1000);
      next();
    },
    passport.authenticate("keycloak")
  );

  // ⑦ Keycloak 이 code 를 들고 돌려보내는 곳. 로그인되면 sid 와 이 몰 세션을 짝지어 둔다.
  app.get("/callback", passport.authenticate("keycloak", { failureRedirect: "/" }), (req, res) => {
    const ids = sessionsByKeycloakSid.get(req.user.sid) ?? new Set();
    ids.add(req.sessionID);
    sessionsByKeycloakSid.set(req.user.sid, ids);
    const returnTo = req.session.returnTo ?? "/products";
    delete req.session.returnTo;
    res.redirect(returnTo);
  });

  app.get("/products", ensureAuthenticated, (req, res) => {
    res.render("products", { user: req.user });
  });

  app.get("/profile", ensureAuthenticated, (req, res) => {
    res.render("profile", { user: req.user });
  });

  // ⑧ 로그아웃: 몰 A 세션을 지우고, Keycloak 로그아웃 주소로 보내서 SSO 세션도 끝낸다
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

  // ⑨ 백채널 로그아웃: 다른 몰에서 로그아웃하면 Keycloak 이 이 주소로 logout_token 을 직접 보낸다.
  // 브라우저를 거치지 않는 서버끼리의 요청이다. 토큰 서명을 확인한 다음에만 세션을 지운다.
  app.post("/backchannel-logout", express.urlencoded({ extended: false }), async (req, res) => {
    try {
      const { payload } = await jwtVerify(req.body.logout_token, keycloakKeys, {
        issuer: issuer.issuer,
        audience: KEYCLOAK_CLIENT_ID,
      });
      if (!payload.events || !(BACKCHANNEL_LOGOUT_EVENT in payload.events)) throw new Error("로그아웃 이벤트가 아님");

      const ids = [...(sessionsByKeycloakSid.get(payload.sid) ?? [])];
      sessionsByKeycloakSid.delete(payload.sid);
      ids.forEach((id) => sessionStore.destroy(id, () => {}));
      console.log(`[Mall A] backchannel logout: sid=${payload.sid}, 지운 세션 ${ids.length}개`);
      res.sendStatus(200);
    } catch (error) {
      console.error("[Mall A] backchannel logout 거부:", error.message);
      res.sendStatus(400);
    }
  });

  // ⑩ 몰 B 영수증 확인: 몰 B 에서 영수증과 공개키를 받아 와서 ECDSA 서명을 확인한다 (6강 21쪽)
  app.get("/receipts/verify", ensureAuthenticated, async (req, res, next) => {
    try {
      let message = "";
      let signature = { r: "", s: "" };
      if (req.query.id) {
        const response = await fetch(`${MALL_B_URL}/api/receipts/${encodeURIComponent(req.query.id)}`);
        if (response.ok) ({ message, signature } = await response.json());
      }
      res.render("verify", { user: req.user, message, signature, result: null, publicKey: await fetchMallBPublicKey() });
    } catch (error) {
      next(error);
    }
  });

  app.post("/receipts/verify", ensureAuthenticated, express.urlencoded({ extended: false }), async (req, res, next) => {
    try {
      const publicKey = await fetchMallBPublicKey();
      const message = String(req.body.message ?? "").replace(/\r\n/g, "\n");
      const signature = { r: String(req.body.r ?? "").trim(), s: String(req.body.s ?? "").trim() };
      const e = ecdsa.hashMessage(message); // 2. e = H(m)
      const result = ecdsa.verify(e, { r: ecdsa.fromHex(signature.r || "0"), s: ecdsa.fromHex(signature.s || "0") }, ecdsa.pointFromHex(publicKey.Q), ecdsa.SECP256K1);
      res.render("verify", { user: req.user, message, signature, result, publicKey });
    } catch (error) {
      next(error);
    }
  });

  // ⑪ 강의 6강 17~21쪽 예제를 코드로 계산해서 보여준다
  app.get("/ecdsa-example", ensureAuthenticated, (req, res) => {
    const curve = ecdsa.E23;
    const multiples = [1n, 2n, 3n, 4n, 5n, 6n, 7n].map((k) => ({ k, point: ecdsa.multiply(k, curve.G, curve) }));
    const { Q } = ecdsa.generateKeyPair(curve, 4n);
    const signed = ecdsa.sign(101n, 4n, curve, 3n);
    const verified = ecdsa.verify(101n, signed, Q, curve);
    res.render("ecdsa-example", { user: req.user, curve, multiples, Q, signed, verified });
  });

  async function fetchMallBPublicKey() {
    const response = await fetch(`${MALL_B_URL}/api/public-key`);
    if (!response.ok) throw new Error("몰 B 공개키를 받지 못했습니다. 몰 B 가 켜져 있는지 확인하세요.");
    return response.json();
  }

  app.use((error, req, res, next) => {
    console.error(`[Mall A] ${req.method} ${req.path}:`, error.message);
    res.status(500).render("error", { user: req.user, message: error.message });
  });

  app.listen(PORT, () => console.log(`Mall A ${APP_URL}`));
}

setupAuth().catch((error) => {
  console.error("[Mall A] Keycloak 연결 실패. Keycloak 이 켜져 있는지 확인하세요:", error.message);
  process.exit(1);
});
