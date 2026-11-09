import { escapeHtml } from '../../core/ui/escapeHtml.js';
import { ssoStatusCard } from '../../core/ui/authViews.js';
import { formatIso, groupHex } from '../../core/ui/format.js';

const HISTORY_HASH_PREVIEW = 16;

export function signDeskHomePage({ auth, receipts, keyId }) {
  const history = receipts.length
    ? receipts
        .map(({ receipt }) => `<tr><td>${escapeHtml(receipt.title)}</td><td class="mono">${escapeHtml(formatIso(receipt.signedAt))}</td><td class="mono">${escapeHtml(groupHex(receipt.documentHash.slice(0, HISTORY_HASH_PREVIEW)))} …</td></tr>`)
        .join('')
    : '<tr><td colspan="3" class="muted">아직 서명한 문서가 없습니다.</td></tr>';
  return `${ssoStatusCard(auth, 'SignDesk')}
<div class="cols">
  <section class="panel" aria-labelledby="sign-title">
    <p class="panel-label">02 / Sign</p>
    <h2 id="sign-title">문서 서명</h2>
    <p class="muted">서명자는 입력받지 않고, 검증된 ID 토큰의 사용자 이름을 그대로 씁니다.</p>
    <form method="post" action="/sign">
      <label for="title">문서 제목</label>
      <input id="title" name="title" type="text" maxlength="100" required>
      <label for="text">문서 본문</label>
      <textarea id="text" name="text" required></textarea>
      <div class="actions"><button class="btn" type="submit">서명하기</button><a class="btn secondary" href="/verify">서명 검증</a></div>
    </form>
  </section>
  <section class="panel" aria-labelledby="key-title">
    <p class="panel-label">Signing key</p>
    <h2 id="key-title">서버 서명 키</h2>
    <dl class="params">
      <div><dt>Curve</dt><dd>P-256</dd></div>
      <div><dt>Hash</dt><dd>SHA-256</dd></div>
      <div><dt>Encoding</dt><dd>P1363 64B</dd></div>
    </dl>
    <table class="kv">
      <tr><th>공개키 지문</th><td>${escapeHtml(groupHex(keyId))}</td></tr>
      <tr><th>공개키</th><td><a href="/public-key.pem">/public-key.pem</a></td></tr>
    </table>
    <h3>서명 기록</h3>
    <table class="list"><tr><th>제목</th><th>시각</th><th>SHA-256</th></tr>${history}</table>
  </section>
</div>`;
}

export function signResultPage({ receipt, text }) {
  return `<section class="panel" id="sign-result">
  <p class="panel-label">Receipt</p>
  <h2>${escapeHtml(receipt.title)}</h2>
  <p><span class="tag ok">Signed</span><span class="tag-note">${escapeHtml(receipt.signer)} · ${escapeHtml(formatIso(receipt.signedAt))}</span></p>
  <table class="kv">
    <tr><th>알고리즘</th><td>${escapeHtml(receipt.algorithm)}</td></tr>
    <tr><th>키 지문 (keyId)</th><td>${escapeHtml(groupHex(receipt.keyId))}</td></tr>
  </table>
  <h3>문서 해시 SHA-256</h3>
  <div class="hex">${escapeHtml(groupHex(receipt.documentHash))}</div>
  <h3>ECDSA 서명 (base64)</h3>
  <div class="hex">${escapeHtml(receipt.signature)}</div>
</section>
${verifyForm({ text, receiptJson: JSON.stringify(receipt, null, 2), label: 'Verify', heading: '바로 검증해 보기', hint: '본문을 한 글자라도 바꾸고 검증하면 실패합니다.' })}`;
}

export function verifyFormPage() {
  return verifyForm({ text: '', receiptJson: '', label: 'Verify', heading: '서명 검증', hint: '원문과 서명 영수증(JSON)을 붙여 넣으세요.' });
}

export function verifyResultPage({ receipt, result, text, receiptJson }) {
  const tag = (ok, okText, badText) => `<span class="tag ${ok ? 'ok' : 'bad'}">${ok ? okText : badText}</span>`;
  return `<section class="panel" id="verify-result" data-valid="${result.valid}">
  <p class="panel-label">Verification</p>
  <h2>검증 결과</h2>
  <p>${tag(result.valid, 'Valid signature', 'Invalid')}<span class="tag-note">${result.valid ? '문서와 서명이 모두 원본과 일치합니다.' : '문서가 바뀌었거나 영수증이 위조되었습니다.'}</span></p>
  <table class="kv">
    <tr><th>1. 문서 해시 비교</th><td>${tag(result.hashMatches, 'Match', 'Mismatch')}</td></tr>
    <tr><th>2. ECDSA 서명 검증</th><td>${tag(result.signatureValid, 'Valid', 'Invalid')}</td></tr>
    <tr><th>서명자 / 시각</th><td>${escapeHtml(receipt.signer)} / ${escapeHtml(receipt.signedAt)}</td></tr>
  </table>
  <h3>영수증에 기록된 해시</h3>
  <div class="hex">${escapeHtml(groupHex(receipt.documentHash))}</div>
  <h3>지금 계산한 해시</h3>
  <div class="hex">${escapeHtml(groupHex(result.computedHash))}</div>
</section>
${verifyForm({ text, receiptJson, label: 'Verify', heading: '다시 검증', hint: '' })}`;
}

function verifyForm({ text, receiptJson, label, heading, hint }) {
  return `<section class="panel">
  <p class="panel-label">${escapeHtml(label)}</p>
  <h2>${escapeHtml(heading)}</h2>
  ${hint ? `<p class="muted">${escapeHtml(hint)}</p>` : ''}
  <form method="post" action="/verify">
    <div class="cols">
      <div><label for="verify-text">문서 본문</label><textarea id="verify-text" name="text" required>${escapeHtml(text)}</textarea></div>
      <div><label for="verify-receipt">서명 영수증 (JSON)</label><textarea id="verify-receipt" class="mono" name="receipt" required>${escapeHtml(receiptJson)}</textarea></div>
    </div>
    <div class="actions"><button class="btn" type="submit">검증하기</button><a class="btn secondary" href="/">처음으로</a></div>
  </form>
</section>`;
}
