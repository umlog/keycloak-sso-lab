import { escapeHtml } from './escapeHtml.js';

const FONT_URL = 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

/**
 * 두 서비스가 같이 쓰는 HTML 틀. 서비스마다 이름, 로고, 강조색만 다르다.
 * service = { name, clientId, accent, accentDark, accentWeak, logo, extraLinks?, partner: { name, url } }
 */
export function renderLayout({ service, title, user, currentPath, body, scripts = [] }) {
  const scriptTags = scripts.map((src) => `<script type="module" src="${escapeHtml(src)}"></script>`).join('');
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} - ${escapeHtml(service.name)}</title>
<link rel="stylesheet" href="${FONT_URL}">
<style>${styles(service)}</style>
</head>
<body>
<header class="top">
  <a class="logo" href="/">${service.logo}<span>${escapeHtml(service.name)}</span></a>
  ${user ? navigation(service, currentPath) : ''}
  ${user ? `<div class="me"><span>${escapeHtml(user)}</span><a class="btn small" href="/logout">로그아웃</a></div>` : ''}
</header>
<main>${body}</main>
<footer>${escapeHtml(service.name)}는 암호학 과제용으로 만든 실습 서비스입니다.</footer>
${scriptTags}
</body>
</html>`;
}

function navigation(service, currentPath) {
  const link = (href, label) => `<a href="${href}"${currentPath === href ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`;
  const links = [['/', '홈'], ['/token', '로그인 토큰'], ...(service.extraLinks ?? []).map(({ href, label }) => [href, label])];
  return `<nav aria-label="메뉴">
    ${links.map(([href, label]) => link(href, label)).join('')}
    <a class="other" href="${escapeHtml(service.partner.url)}">${escapeHtml(service.partner.name)} 열기</a>
  </nav>`;
}

function styles(service) {
  return `
:root {
  --accent: ${service.accent}; --accent-dark: ${service.accentDark}; --accent-weak: ${service.accentWeak};
  --canvas: #f5f6f8; --surface: #fff; --ink: #1d2025; --muted: #5d6470; --line: #dfe3e8;
  --ok: #1f7a4d; --ok-weak: #e8f4ed; --bad: #c8312b; --bad-weak: #fbeceb;
  --sans: "Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif;
  --mono: ui-monospace, Consolas, "D2Coding", monospace;
}
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; background: var(--canvas); color: var(--ink); font: 15px/1.6 var(--sans); word-break: keep-all; }
a { color: var(--accent); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
h1 { font-size: 24px; line-height: 1.3; margin: 0 0 6px; font-weight: 700; }
h2 { font-size: 17px; line-height: 1.35; margin: 0 0 12px; font-weight: 700; }
p { margin: 0 0 10px; }
.muted { color: var(--muted); }
.hash { font-family: var(--mono); font-size: 13px; word-break: break-all; color: #3a3f47; }

.top { display: flex; align-items: center; gap: 28px; height: 58px; padding: 0 24px; background: var(--surface); border-bottom: 1px solid var(--line); }
.logo { display: flex; align-items: center; gap: 9px; color: var(--ink); text-decoration: none; font-size: 18px; font-weight: 700; }
.logo svg { width: 26px; height: 26px; }
nav { display: flex; align-items: center; gap: 4px; flex: 1; }
nav a { padding: 6px 12px; border-radius: 6px; color: var(--muted); text-decoration: none; font-weight: 500; }
nav a:hover { color: var(--ink); background: var(--canvas); }
nav a[aria-current="page"] { color: var(--accent-dark); background: var(--accent-weak); }
nav a.other { margin-left: auto; color: var(--accent); }
.me { display: flex; align-items: center; gap: 12px; font-weight: 500; }

main { width: 100%; max-width: 1120px; margin: 0 auto; padding: 28px 24px 40px; flex: 1; }
footer { padding: 18px 24px; text-align: center; font-size: 13px; color: var(--muted); }

.btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 40px; padding: 0 16px; border: 1px solid var(--accent); border-radius: 6px; background: var(--accent); color: #fff; font: 600 15px var(--sans); text-decoration: none; cursor: pointer; }
.btn:hover { background: var(--accent-dark); border-color: var(--accent-dark); }
.btn.line { background: var(--surface); color: var(--ink); border-color: var(--line); }
.btn.line:hover { border-color: #b9c0c8; background: var(--surface); }
.btn.red { background: var(--surface); color: var(--bad); border-color: var(--line); }
.btn.small { min-height: 34px; padding: 0 12px; font-size: 14px; background: var(--surface); color: var(--ink); border-color: var(--line); }
.btn.small:hover { background: var(--canvas); }
.buttons { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }

label { display: block; margin: 14px 0 6px; font-weight: 600; }
input[type=text], input[type=password], textarea { width: 100%; padding: 9px 11px; border: 1px solid var(--line); border-radius: 6px; background: var(--surface); color: var(--ink); font: 15px/1.6 var(--sans); }
input:focus, textarea:focus { outline: none; border-color: var(--accent); box-shadow: 0 0 0 3px var(--accent-weak); }
textarea { min-height: 140px; resize: vertical; }
textarea.hash { font: 13px/1.5 var(--mono); }
.hint { margin-top: 6px; font-size: 13px; color: var(--muted); }

.box { background: var(--surface); border: 1px solid var(--line); border-radius: 8px; padding: 18px 20px; }
dl.info { display: grid; grid-template-columns: max-content 1fr; gap: 7px 14px; margin: 0; font-size: 14px; }
dl.info dt { color: var(--muted); }
dl.info dd { margin: 0; word-break: break-all; }

.result { display: flex; gap: 10px; align-items: flex-start; padding: 12px 14px; border-radius: 6px; font-weight: 600; }
.result svg { flex: none; width: 20px; height: 20px; margin-top: 2px; }
.result.ok { background: var(--ok-weak); color: var(--ok); }
.result.bad { background: var(--bad-weak); color: var(--bad); }
.result small { display: block; font-weight: 400; color: var(--ink); }
.status { min-height: 22px; margin: 12px 0 0; font-size: 14px; }
.status.ok { color: var(--ok); } .status.bad { color: var(--bad); }

table.plain { width: 100%; border-collapse: collapse; font-size: 14px; }
table.plain th { text-align: left; font-weight: 600; color: var(--muted); padding: 8px 12px 8px 0; border-bottom: 1px solid var(--line); }
table.plain td { padding: 9px 12px 9px 0; border-bottom: 1px solid var(--line); vertical-align: top; word-break: break-all; }

.notice { max-width: 460px; margin: 60px auto; text-align: center; }
.notice .box { padding: 32px 28px; }
.notice .buttons { justify-content: center; }

@media (max-width: 760px) {
  .top { height: auto; flex-wrap: wrap; padding: 10px 16px; gap: 8px 16px; }
  nav { order: 3; width: 100%; overflow-x: auto; }
  nav a.other { margin-left: 0; }
  main { padding: 20px 16px 32px; }
}
${service.extraCss ?? ''}`;
}
