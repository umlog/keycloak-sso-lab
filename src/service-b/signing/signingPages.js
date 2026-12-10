import { escapeHtml } from '../../core/ui/escapeHtml.js';
import { loginInfoBox, resultLine } from '../../core/ui/authViews.js';
import { formatIso, groupHex } from '../../core/ui/format.js';

const HISTORY_HASH_PREVIEW = 12;

function stampDate(iso) {
  return new Date(iso).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' }).replace(/\s/g, '').replace(/\.$/, '');
}

function stamp(receipt) {
  return `<div class="signed-by">서명: ${escapeHtml(receipt.signer)}</div>
  <div class="stamp" role="img" aria-label="${escapeHtml(receipt.signer)}의 전자서명"><b>${escapeHtml(receipt.signer)}</b><span>${stampDate(receipt.signedAt)}</span></div>`;
}

function keyBox(keyId) {
  return `<section class="box">
    <h2>서버 서명 키</h2>
    <dl class="info">
      <dt>방식</dt><dd>ECDSA P-256, SHA-256</dd>
      <dt>공개키 지문</dt><dd class="hash">${escapeHtml(groupHex(keyId))}</dd>
      <dt>공개키</dt><dd><a href="/public-key.pem">public-key.pem 받기</a></dd>
    </dl>
    <p class="hint">공개키만 있으면 누구나 서명을 확인할 수 있습니다.</p>
  </section>`;
}

export function signDeskHomePage({ auth, receipts, keyId }) {
  const history = receipts.length
    ? `<table class="plain"><tr><th>문서</th><th>해시 앞부분</th></tr>${receipts
        .map(({ receipt }) => `<tr><td>${escapeHtml(receipt.title)}<br><span class="muted">${escapeHtml(formatIso(receipt.signedAt))}</span></td><td class="hash">${escapeHtml(groupHex(receipt.documentHash.slice(0, HISTORY_HASH_PREVIEW)))}</td></tr>`)
        .join('')}</table>`
    : '<p class="muted">아직 서명한 문서가 없습니다.</p>';
  return `<div class="desk">
  <section>
    <div class="intro">
      <h1>문서 서명</h1>
      <p class="muted">문서를 쓰고 서명하면, 내용의 SHA-256 해시에 서버 키로 ECDSA 서명을 합니다. 서명한 사람 이름은 로그인 정보에서 가져옵니다.</p>
    </div>
    <form class="paper" method="post" action="/sign">
      <label class="sr-only" for="title">문서 제목</label>
      <input class="doc-title" id="title" name="title" type="text" maxlength="100" placeholder="문서 제목" required>
      <label class="sr-only" for="text">문서 내용</label>
      <textarea class="doc-body" id="text" name="text" placeholder="내용을 입력하세요" required></textarea>
      <div class="paper-foot">
        <span class="muted">서명자: ${escapeHtml(auth.claims.preferred_username)}</span>
        <button class="btn" type="submit">서명하기</button>
      </div>
    </form>
  </section>
  <aside class="rail">
    ${loginInfoBox(auth)}
    ${keyBox(keyId)}
    <section class="box"><h2>서명한 문서</h2>${history}</section>
  </aside>
</div>`;
}

export function signResultPage({ receipt, text, keyId }) {
  return `<div class="desk">
  <section>
    <div class="intro">
      <h1>서명했습니다</h1>
      <p class="muted">아래 서명 정보(JSON)를 문서와 같이 보관하면, 나중에 내용이 바뀌었는지 확인할 수 있습니다.</p>
    </div>
    <article class="paper" id="sign-result">
      <h2 class="doc-heading">${escapeHtml(receipt.title)}</h2>
      <div class="doc-text">${escapeHtml(text)}</div>
      ${stamp(receipt)}
    </article>
    <div style="margin-top:24px">${verifyForm({ text, receiptJson: JSON.stringify(receipt, null, 2), heading: '이 문서 확인해 보기', hint: '내용을 한 글자라도 바꾸고 확인하면 실패합니다.' })}</div>
  </section>
  <aside class="rail">
    <section class="box">
      <h2>서명 정보</h2>
      <dl class="info">
        <dt>서명자</dt><dd>${escapeHtml(receipt.signer)}</dd>
        <dt>시각</dt><dd>${escapeHtml(formatIso(receipt.signedAt))}</dd>
        <dt>방식</dt><dd>${escapeHtml(receipt.algorithm)}</dd>
      </dl>
      <p style="margin:14px 0 4px;font-weight:600">문서 해시 (SHA-256)</p>
      <p class="hash">${escapeHtml(groupHex(receipt.documentHash))}</p>
      <p style="margin:14px 0 4px;font-weight:600">서명값</p>
      <p class="hash">${escapeHtml(receipt.signature)}</p>
    </section>
    ${keyBox(keyId)}
  </aside>
</div>`;
}

export function verifyFormPage() {
  return `<div class="single">
  <div><h1>서명 확인</h1><p class="muted">문서 내용과 서명할 때 받은 서명 정보(JSON)를 붙여 넣으세요.</p></div>
  ${verifyForm({ text: '', receiptJson: '', heading: '', hint: '' })}
</div>`;
}

export function verifyResultPage({ receipt, result, text, receiptJson }) {
  const verdict = result.valid
    ? resultLine(true, '원본 그대로입니다', `${receipt.signer}이(가) 서명한 뒤로 내용이 바뀌지 않았습니다.`)
    : resultLine(false, result.hashMatches ? '서명 정보가 위조되었습니다' : '문서 내용이 바뀌었습니다', result.hashMatches ? '해시는 같지만 서명값이 공개키로 확인되지 않습니다.' : '지금 문서의 해시가 서명할 때의 해시와 다릅니다.');
  const mark = (ok, yes, no) => `<span class="${ok ? '' : 'mismatch'}">${ok ? yes : no}</span>`;
  return `<div class="single">
  <div><h1>서명 확인</h1></div>
  <div id="verify-result" data-valid="${result.valid}">${verdict}</div>
  <section class="box">
    <table class="plain">
      <tr><th>확인한 것</th><th>결과</th></tr>
      <tr><td>1. 문서 해시 비교</td><td>${mark(result.hashMatches, '같음', '다름')}</td></tr>
      <tr><td>2. 공개키로 서명 확인</td><td>${mark(result.signatureValid, '맞음', '틀림')}</td></tr>
      <tr><td>서명자, 시각</td><td>${escapeHtml(receipt.signer)}, ${escapeHtml(formatIso(receipt.signedAt))}</td></tr>
    </table>
    <p style="margin:16px 0 4px;font-weight:600">서명할 때의 해시</p>
    <p class="hash">${escapeHtml(groupHex(receipt.documentHash))}</p>
    <p style="margin:12px 0 4px;font-weight:600">지금 문서의 해시</p>
    <p class="hash ${result.hashMatches ? '' : 'mismatch'}">${escapeHtml(groupHex(result.computedHash))}</p>
  </section>
  ${verifyForm({ text, receiptJson, heading: '다시 확인', hint: '' })}
</div>`;
}

function verifyForm({ text, receiptJson, heading, hint }) {
  return `<form class="box" method="post" action="/verify">
  ${heading ? `<h2>${escapeHtml(heading)}</h2>` : ''}
  ${hint ? `<p class="muted">${escapeHtml(hint)}</p>` : ''}
  <div class="verify-grid">
    <div><label for="verify-text">문서 내용</label><textarea id="verify-text" name="text" required>${escapeHtml(text)}</textarea></div>
    <div><label for="verify-receipt">서명 정보 (JSON)</label><textarea class="hash" id="verify-receipt" name="receipt" required>${escapeHtml(receiptJson)}</textarea></div>
  </div>
  <div class="buttons"><button class="btn" type="submit">확인하기</button><a class="btn line" href="/">처음으로</a></div>
</form>`;
}
