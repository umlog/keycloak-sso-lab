import { ssoStatusCard } from '../../core/ui/authViews.js';

export function notesPage(auth) {
  return `${ssoStatusCard(auth, 'SecureNote')}
<div class="cols">
  <section class="panel" aria-labelledby="encrypt-title">
    <p class="panel-label">02 / Encrypt</p>
    <h2 id="encrypt-title">새 메모 암호화</h2>
    <p class="muted">본문은 이 브라우저 안에서 암호화된 뒤 전송됩니다. 서버는 평문을 받지 않습니다.</p>
    <form id="note-form">
      <label for="note-title">제목 (평문으로 저장)</label>
      <input id="note-title" type="text" maxlength="100" required>
      <label for="note-body">본문 (암호화 대상)</label>
      <textarea id="note-body" required></textarea>
      <div class="actions"><button class="btn" type="submit">암호화하여 저장</button></div>
    </form>
  </section>
  <section class="panel" aria-labelledby="key-title">
    <p class="panel-label">Key derivation</p>
    <h2 id="key-title">패스프레이즈 → 256비트 키</h2>
    <dl class="params">
      <div><dt>KDF</dt><dd>PBKDF2-SHA256</dd></div>
      <div><dt>Iterations</dt><dd>600,000</dd></div>
      <div><dt>Salt</dt><dd>128 bit</dd></div>
    </dl>
    <dl class="params">
      <div><dt>Cipher</dt><dd>AES-256-GCM</dd></div>
      <div><dt>IV</dt><dd>96 bit</dd></div>
      <div><dt>Auth tag</dt><dd>128 bit</dd></div>
    </dl>
    <label for="passphrase">패스프레이즈 (전송·저장되지 않음)</label>
    <input id="passphrase" type="password" autocomplete="off">
    <p id="status" class="status" role="status" aria-live="polite"></p>
  </section>
</div>
<section class="panel" aria-labelledby="store-title">
  <p class="panel-label">03 / Ciphertext store</p>
  <h2 id="store-title">저장된 메모 <span class="muted">— 서버에는 아래 암호문만 있습니다</span></h2>
  <div id="notes"><p class="muted">불러오는 중…</p></div>
</section>`;
}
