import { escapeHtml } from './escapeHtml.js';
import { formatEpoch } from './format.js';

const CHECK_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M5.5 10.2l3 3 6-6.4" fill="none" stroke="#fff" stroke-width="2"/></svg>';
const CROSS_ICON = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#fff" stroke-width="2"/></svg>';

export function resultLine(ok, text, detail = '') {
  return `<div class="result ${ok ? 'ok' : 'bad'}">${ok ? CHECK_ICON : CROSS_ICON}<div>${escapeHtml(text)}${detail ? `<small>${escapeHtml(detail)}</small>` : ''}</div></div>`;
}

/** 각 서비스 화면 옆에 들어가는 로그인 정보. SSO 검증 때 이 값을 비교한다. */
export function loginInfoBox({ claims, reusedKeycloakSession }) {
  const method = reusedKeycloakSession
    ? '<strong id="login-method" data-method="sso" style="color:var(--accent-dark)">SSO로 자동 로그인</strong><br><span class="muted">다른 서비스에서 한 로그인을 그대로 씀</span>'
    : '<strong id="login-method" data-method="direct">Keycloak에서 직접 로그인</strong><br><span class="muted">아이디와 비밀번호를 입력함</span>';
  return `<section class="box" id="sso-status">
  <h2>로그인 정보</h2>
  <dl class="info">
    <dt>사용자</dt><dd>${escapeHtml(claims.preferred_username)} (${escapeHtml(claims.email)})</dd>
    <dt>로그인 방법</dt><dd>${method}</dd>
    <dt>세션 ID</dt><dd class="hash" id="sid">${escapeHtml(claims.sid)}</dd>
    <dt>처음 로그인</dt><dd>${formatEpoch(claims.auth_time)}</dd>
    <dt>이 서비스 입장</dt><dd>${formatEpoch(claims.iat)}</dd>
  </dl>
</section>`;
}

const CLAIM_MEANING = {
  iss: '토큰을 발급한 곳 (Keycloak realm)',
  aud: '토큰을 받을 서비스',
  azp: '로그인을 요청한 서비스',
  sub: 'Keycloak의 사용자 고유 번호',
  preferred_username: '사용자 이름',
  sid: 'Keycloak 로그인 세션 ID',
  nonce: '로그인 요청 때 만든 난수',
  auth_time: '실제로 비밀번호를 입력한 시각',
  iat: '이 토큰을 발급한 시각',
  exp: '토큰 만료 시각',
};

export function tokenInspectionPage({ idToken, verification, clientId }) {
  const [header, payload, signature] = idToken.split('.');
  const status = verification.ok
    ? resultLine(true, '서명이 맞습니다', `Keycloak 공개키로 ${verification.header.alg} 서명을 확인했고, 발급자와 받는 곳(${clientId}), 만료 시간도 맞습니다.`)
    : resultLine(false, '서명 확인에 실패했습니다', verification.error);
  const rows = verification.ok
    ? Object.entries(CLAIM_MEANING)
        .map(([key, meaning]) => `<tr><td class="hash">${key}</td><td>${escapeHtml(formatClaim(key, verification.claims[key]))}</td><td class="muted">${meaning}</td></tr>`)
        .join('')
    : '';
  return `<h1>로그인 토큰 확인</h1>
<p class="muted">Keycloak이 이 서비스에 준 ID 토큰입니다. 페이지를 열 때마다 서명을 다시 확인합니다.</p>
<div id="token-status" data-ok="${verification.ok}">${status}</div>
<section class="box" style="margin-top:20px">
  <h2>토큰 원문</h2>
  <p class="muted">점(.)으로 나뉜 세 부분입니다. 앞의 두 부분은 Base64로 적혀 있을 뿐이라 누구나 읽을 수 있고, 마지막 부분이 서명입니다.</p>
  <p class="hash" style="line-height:1.7"><span style="color:#b3372f">${escapeHtml(header)}</span>.<span style="color:#6b3fa0">${escapeHtml(payload)}</span>.<span style="color:#1f63a8">${escapeHtml(signature)}</span></p>
  <p class="muted" style="font-size:13px;margin:0">빨강: 헤더 (서명 방식 ${verification.ok ? escapeHtml(verification.header.alg) : ''}, 키 ID) / 보라: 내용 / 파랑: 서명</p>
</section>
<section class="box" style="margin-top:16px">
  <h2>토큰 내용</h2>
  <table class="plain"><tr><th>항목</th><th>값</th><th>뜻</th></tr>${rows}</table>
</section>`;
}

function formatClaim(key, value) {
  if (['auth_time', 'iat', 'exp'].includes(key)) return `${formatEpoch(value)} (${value})`;
  return Array.isArray(value) ? value.join(', ') : value;
}

export function loggedOutPage(service) {
  return `<div class="notice" id="logged-out">
  <div class="box">
    <h1>로그아웃했습니다</h1>
    <p class="muted">${escapeHtml(service.name)}와 ${escapeHtml(service.partner.name)} 모두에서 로그아웃되었습니다.</p>
    <div class="buttons">
      <a class="btn" href="/">다시 로그인</a>
      <a class="btn line" href="${escapeHtml(service.partner.url)}">${escapeHtml(service.partner.name)} 열기</a>
    </div>
  </div>
</div>`;
}

export function errorPage(message) {
  return `<div class="notice">
  <div class="box">
    <h1>요청을 처리하지 못했습니다</h1>
    <p class="muted">${escapeHtml(message)}</p>
    <div class="buttons"><a class="btn" href="/">처음 화면으로</a></div>
  </div>
</div>`;
}
