import { escapeHtml } from './escapeHtml.js';
import { formatEpoch } from './format.js';

function loginMethodTag(reusedKeycloakSession) {
  return reusedKeycloakSession
    ? '<span class="tag info">SSO</span><span class="tag-note">기존 Keycloak 세션 재사용 — 비밀번호 입력 없음</span>'
    : '<span class="tag ok">Direct</span><span class="tag-note">Keycloak 로그인 화면에서 직접 인증</span>';
}

/** 각 서비스 홈 상단의 "현재 SSO 세션" 패널 */
export function ssoStatusCard({ claims, reusedKeycloakSession }, serviceName) {
  return `<section class="panel" id="sso-status" aria-labelledby="sso-status-title">
  <p class="panel-label">01 / SSO session</p>
  <h2 id="sso-status-title">${escapeHtml(serviceName)} 로그인 상태</h2>
  <table class="kv">
    <tr><th>사용자</th><td>${escapeHtml(claims.preferred_username)} &lt;${escapeHtml(claims.email)}&gt;</td></tr>
    <tr><th>Keycloak 세션 ID (sid)</th><td>${escapeHtml(claims.sid)}</td></tr>
    <tr><th>최초 인증 시각 (auth_time)</th><td>${formatEpoch(claims.auth_time)}</td></tr>
    <tr><th>이 서비스 토큰 발급 (iat)</th><td>${formatEpoch(claims.iat)}</td></tr>
    <tr><th>로그인 방식</th><td id="login-method">${loginMethodTag(reusedKeycloakSession)}</td></tr>
  </table>
</section>`;
}

export function tokenInspectionPage({ idToken, verification }) {
  const [header, payload, signature] = idToken.split('.');
  const status = verification.ok
    ? '<span class="tag ok" id="token-status">Signature verified</span><span class="tag-note">Keycloak JWKS 공개키로 RS256 서명 확인</span>'
    : `<span class="tag bad" id="token-status">Verification failed</span><span class="tag-note">${escapeHtml(verification.error)}</span>`;
  const claimRows = verification.ok
    ? ['iss', 'aud', 'azp', 'sub', 'preferred_username', 'sid', 'nonce', 'auth_time', 'iat', 'exp']
        .map((key) => `<tr><th>${key}</th><td>${escapeHtml(formatClaim(key, verification.claims[key]))}</td></tr>`)
        .join('')
    : '';
  return `<section class="panel">
  <p class="panel-label">02 / ID token · JWS compact serialization</p>
  <h2>서명 검증 결과</h2>
  <p>${status}</p>
  ${verification.ok ? `<table class="kv">
    <tr><th>알고리즘 (alg)</th><td>${escapeHtml(verification.header.alg)} — RSASSA-PKCS1-v1_5 + SHA-256</td></tr>
    <tr><th>키 ID (kid)</th><td>${escapeHtml(verification.header.kid)}</td></tr>
    <tr><th>검증 항목</th><td>signature · iss · aud · exp</td></tr>
  </table>` : ''}
  <h3>원본 토큰</h3>
  <div class="jwt"><span class="h">${escapeHtml(header)}</span>.<span class="p">${escapeHtml(payload)}</span>.<span class="s">${escapeHtml(signature)}</span></div>
  <div class="legend">
    <span><i style="background:#f4a3a3"></i>header</span>
    <span><i style="background:#c9b6f2"></i>payload (claims)</span>
    <span><i style="background:#8fd0f7"></i>signature = RS256(header.payload)</span>
  </div>
</section>
<section class="panel">
  <p class="panel-label">03 / Verified claims</p>
  <h2>검증된 클레임</h2>
  <table class="kv">${claimRows}</table>
</section>`;
}

function formatClaim(key, value) {
  if (['auth_time', 'iat', 'exp'].includes(key)) return `${value}  (${formatEpoch(value)})`;
  return Array.isArray(value) ? value.join(', ') : value;
}

export function loggedOutPage(service) {
  return `<p class="auth-title">SSO Lab</p>
<section class="auth-card" id="logged-out">
  <h1>로그아웃되었습니다</h1>
  <p class="muted">Keycloak SSO 세션이 종료되었고, 백채널 로그아웃으로 ${escapeHtml(service.partner.name)}의 세션도 함께 파기되었습니다.</p>
  <div class="actions">
    <a class="btn" href="/">${escapeHtml(service.name)} 다시 로그인</a>
    <a class="btn secondary" href="${escapeHtml(service.partner.url)}">${escapeHtml(service.partner.name)} 열기</a>
  </div>
</section>`;
}

export function errorPage(message) {
  return `<p class="auth-title">SSO Lab</p>
<section class="auth-card">
  <h1>요청을 처리하지 못했습니다</h1>
  <p class="muted">${escapeHtml(message)}</p>
  <div class="actions"><a class="btn" href="/">처음으로</a></div>
</section>`;
}
