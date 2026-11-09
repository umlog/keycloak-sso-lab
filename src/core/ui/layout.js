import { escapeHtml } from './escapeHtml.js';

const FONT_URL = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans+KR:wght@400;500;600&display=swap';
const SID_PREVIEW_CHARS = 8;

/**
 * 두 서비스가 공유하는 HTML 레이아웃.
 * 디자인: 어두운 로우폴리 배경 + 각진 흰색 패널(상단 강조선) + 해시·키는 고정폭 글꼴.
 *
 * service = { name, badge, clientId, accent, accentDark, accentWash, background, extraLinks?, partner: { name, url } }
 * bare = true 이면 상단 제목 없이 가운데 카드 하나만 그린다 (로그아웃·오류 화면).
 */
export function renderLayout({ service, title, subtitle, user, sid, currentPath, body, scripts = [], bare = false }) {
  const scriptTags = scripts.map((src) => `<script type="module" src="${escapeHtml(src)}"></script>`).join('');
  const pageHead = bare
    ? ''
    : `<header class="page-head">
    <p class="eyebrow">${escapeHtml(service.badge)} / client_id=${escapeHtml(service.clientId)}</p>
    <h1>${escapeHtml(title)}</h1>
    ${subtitle ? `<p class="lede">${escapeHtml(subtitle)}</p>` : ''}
  </header>`;
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · ${escapeHtml(service.name)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONT_URL}">
<style>${styles(service)}</style>
</head>
<body>
<header class="topbar">
  <a class="brand" href="/" aria-label="${escapeHtml(service.name)} 홈">
    <span class="brand-mark" aria-hidden="true"></span>
    <span class="brand-name">${escapeHtml(service.name)}</span>
    <span class="brand-tag">${escapeHtml(service.badge)}</span>
  </a>
  ${user ? navigation(service, currentPath) : '<span class="spacer"></span>'}
  ${user ? userBlock(user, sid) : ''}
</header>
<main class="${bare ? 'bare' : ''}">
  ${pageHead}
  ${body}
</main>
<footer>
  <span>${escapeHtml(service.name)}</span><span>OIDC client ${escapeHtml(service.clientId)}</span><span>Keycloak realm sso-lab</span>
</footer>
${scriptTags}
</body>
</html>`;
}

function navigation(service, currentPath) {
  const link = (href, label) =>
    `<a href="${href}"${currentPath === href ? ' aria-current="page"' : ''}>${label}</a>`;
  return `<nav aria-label="주 메뉴">
    ${link('/', '홈')}
    ${link('/token', '토큰 검증')}
    ${(service.extraLinks ?? []).map(({ href, label }) => link(href, escapeHtml(label))).join('')}
    <a class="partner" href="${escapeHtml(service.partner.url)}">${escapeHtml(service.partner.name)} →</a>
  </nav>`;
}

function userBlock(user, sid) {
  return `<div class="user">
    <span class="who"><span class="who-name">${escapeHtml(user)}</span><span class="who-sid">sid ${escapeHtml(String(sid ?? '').slice(0, SID_PREVIEW_CHARS))}…</span></span>
    <a class="btn ghost" href="/logout">로그아웃</a>
  </div>`;
}

function styles(service) {
  return `
:root {
  --accent: ${service.accent};
  --accent-dark: ${service.accentDark};
  --ink: #151515; --ink-2: #3c3f42; --muted: #6a6e73; --faint: #8a8d90;
  --line: #d2d2d2; --line-soft: #ececec; --wash: #f5f5f5;
  --ok: #3e8635; --ok-wash: #f3faf2; --bad: #c9190b; --bad-wash: #faeae8; --info-wash: ${service.accentWash};
  --mono: "IBM Plex Mono", Consolas, monospace;
  --sans: "IBM Plex Sans KR", "Malgun Gothic", sans-serif;
}
* { box-sizing: border-box; }
html { background: #1b1d21; }
body {
  margin: 0; min-height: 100vh; display: flex; flex-direction: column;
  font-family: var(--sans); font-size: 15px; line-height: 1.6; color: var(--ink);
  background: #1b1d21 url("${service.background}") center top / cover no-repeat;
}
a { color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* 상단 바 */
.topbar { display: flex; align-items: stretch; gap: 28px; height: 60px; padding: 0 32px; background: rgba(8, 9, 11, .78); border-bottom: 1px solid rgba(255,255,255,.08); color: #fff; }
.brand { display: flex; align-items: center; gap: 12px; color: #fff; text-decoration: none; }
.brand-mark { width: 14px; height: 14px; border: 2px solid var(--accent); position: relative; }
.brand-mark::after { content: ""; position: absolute; inset: 3px; background: #fff; }
.brand-name { font-size: 15px; font-weight: 500; letter-spacing: .3em; text-transform: uppercase; }
.brand-tag { font-family: var(--mono); font-size: 11px; color: var(--faint); letter-spacing: .06em; }
nav { display: flex; flex: 1; gap: 2px; }
nav a { display: flex; align-items: center; padding: 0 14px; color: #c7c7c7; text-decoration: none; font-size: 14px; border-bottom: 2px solid transparent; }
nav a:hover { color: #fff; }
nav a[aria-current="page"] { color: #fff; border-bottom-color: var(--accent); }
nav a.partner { margin-left: auto; align-self: center; height: 34px; font-size: 13px; color: #fff; border: 1px solid rgba(255,255,255,.28); }
nav a.partner:hover { border-color: #fff; }
.spacer { flex: 1; }
.user { display: flex; align-items: center; gap: 16px; }
.who { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.25; }
.who-name { font-size: 14px; }
.who-sid { font-family: var(--mono); font-size: 11px; color: var(--faint); }

/* 본문 */
main { width: 100%; max-width: 1100px; margin: 0 auto; padding: 36px 24px 48px; display: grid; gap: 24px; flex: 1; align-content: start; }
.page-head { color: #fff; padding-bottom: 4px; }
.eyebrow { margin: 0 0 6px; font-family: var(--mono); font-size: 12px; color: var(--faint); letter-spacing: .08em; }
.page-head h1 { margin: 0; font-size: 28px; font-weight: 500; letter-spacing: -.01em; }
.lede { margin: 6px 0 0; color: #c7c7c7; font-size: 15px; max-width: 760px; }

.panel { background: #fff; border-top: 3px solid var(--accent); box-shadow: 0 10px 30px rgba(0,0,0,.35); padding: 26px 30px 28px; }
.panel-label { margin: 0 0 4px; font-family: var(--mono); font-size: 11px; color: var(--muted); letter-spacing: .14em; text-transform: uppercase; }
.panel h2 { margin: 0 0 16px; font-size: 19px; font-weight: 600; }
.panel h3 { margin: 22px 0 10px; font-size: 15px; font-weight: 600; }
.panel p { margin: 0 0 12px; }
.muted { color: var(--muted); font-size: 14px; }
.cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 24px; }

table.kv { width: 100%; border-collapse: collapse; font-size: 14px; }
table.kv th { width: 32%; text-align: left; vertical-align: top; padding: 9px 12px 9px 0; color: var(--muted); font-weight: 400; border-bottom: 1px solid var(--line-soft); }
table.kv td { padding: 9px 0; border-bottom: 1px solid var(--line-soft); font-family: var(--mono); font-size: 13px; word-break: break-all; }
table.list { width: 100%; border-collapse: collapse; font-size: 13px; }
table.list th { text-align: left; font-family: var(--mono); font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--muted); font-weight: 400; padding: 8px 10px 8px 0; border-bottom: 1px solid var(--line); }
table.list td { padding: 9px 10px 9px 0; border-bottom: 1px solid var(--line-soft); }
table.list td.mono { font-family: var(--mono); }

.hex { font-family: var(--mono); font-size: 13px; letter-spacing: .03em; background: var(--wash); border: 1px solid #e3e3e3; padding: 10px 12px; word-break: break-all; color: var(--ink-2); }

.tag { display: inline-flex; align-items: center; gap: 8px; font-family: var(--mono); font-size: 12px; letter-spacing: .06em; padding: 3px 10px; border: 1px solid currentColor; text-transform: uppercase; white-space: nowrap; }
.tag::before { content: ""; width: 7px; height: 7px; background: currentColor; }
.tag.ok { color: var(--ok); background: var(--ok-wash); }
.tag.bad { color: var(--bad); background: var(--bad-wash); }
.tag.info { color: var(--accent-dark); background: var(--info-wash); }
.tag-note { margin-left: 10px; font-size: 13px; color: var(--ink-2); font-family: var(--sans); }

.params { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); border: 1px solid var(--line); margin: 4px 0 16px; }
.params div { padding: 10px 12px; border-right: 1px solid var(--line-soft); }
.params div:last-child { border-right: 0; }
.params dt { font-family: var(--mono); font-size: 10.5px; letter-spacing: .12em; color: var(--muted); text-transform: uppercase; }
.params dd { margin: 2px 0 0; font-family: var(--mono); font-size: 13px; }

label { display: block; margin: 16px 0 6px; font-size: 14px; font-weight: 500; }
input[type=text], input[type=password], textarea {
  width: 100%; padding: 9px 10px; font: inherit; font-size: 14px; color: var(--ink);
  background: #fff; border: 1px solid var(--line); border-bottom-color: var(--faint); border-radius: 0;
}
input:focus, textarea:focus { outline: none; border-bottom: 2px solid var(--accent); padding-bottom: 8px; }
textarea { min-height: 128px; resize: vertical; }
textarea.mono { font-family: var(--mono); font-size: 12.5px; }

.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 20px; border: 1px solid var(--accent); border-radius: 0; background: var(--accent); color: #fff; font: 500 14px var(--sans); text-decoration: none; cursor: pointer; }
.btn:hover { background: var(--accent-dark); border-color: var(--accent-dark); }
.btn.secondary { background: #fff; color: var(--accent); }
.btn.secondary:hover { background: var(--info-wash); }
.btn.danger { background: #fff; color: var(--bad); border-color: var(--bad); }
.btn.danger:hover { background: var(--bad-wash); }
.btn.ghost { min-height: 34px; padding: 0 14px; background: transparent; color: #fff; border-color: rgba(255,255,255,.35); }
.btn.ghost:hover { border-color: #fff; background: rgba(255,255,255,.06); }
.actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; }

.jwt { font-family: var(--mono); font-size: 12px; line-height: 1.7; word-break: break-all; background: #121316; color: #d2d2d2; padding: 16px 18px; border-left: 3px solid var(--accent); }
.jwt .h { color: #f4a3a3; } .jwt .p { color: #c9b6f2; } .jwt .s { color: #8fd0f7; }
.legend { display: flex; gap: 18px; flex-wrap: wrap; margin-top: 10px; font-family: var(--mono); font-size: 12px; color: var(--muted); }
.legend i { display: inline-block; width: 10px; height: 10px; margin-right: 6px; vertical-align: -1px; }

.note { border: 1px solid var(--line); margin-top: 14px; }
.note-head { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; padding: 12px 16px; border-bottom: 1px solid var(--line-soft); }
.note-head strong { font-weight: 600; }
.note-head time { font-family: var(--mono); font-size: 12px; color: var(--muted); }
.note-body { padding: 4px 16px 16px; }
.note-body table.kv th { width: 18%; }
.plain { margin-top: 12px; padding: 12px 14px; background: var(--ok-wash); border-left: 3px solid var(--ok); white-space: pre-wrap; }
.status { min-height: 24px; margin: 14px 0 0; font-size: 14px; }
.status.ok { color: var(--ok); } .status.bad { color: var(--bad); }

/* 로그아웃·오류: Keycloak 로그인처럼 가운데 카드 */
main.bare { place-content: center; justify-items: center; }
.auth-title { color: #fff; font-size: 22px; font-weight: 400; letter-spacing: .32em; text-transform: uppercase; text-align: center; margin: 0 0 24px; }
.auth-card { width: min(520px, 100%); background: #fff; border-top: 4px solid var(--accent); box-shadow: 0 10px 30px rgba(0,0,0,.4); padding: 36px 40px 32px; }
.auth-card h1 { margin: 0 0 10px; font-size: 22px; font-weight: 500; }

footer { display: flex; justify-content: center; gap: 24px; flex-wrap: wrap; padding: 18px 24px; font-family: var(--mono); font-size: 11px; color: var(--faint); letter-spacing: .04em; background: rgba(8,9,11,.55); }
@media (max-width: 760px) {
  .topbar { height: auto; flex-wrap: wrap; padding: 10px 16px; gap: 10px; }
  nav { order: 3; width: 100%; overflow-x: auto; }
  nav a { padding: 8px 10px; }
  main { padding: 24px 16px 40px; }
  .panel { padding: 22px 18px; }
}
`;
}
