import { loginInfoBox } from '../../core/ui/authViews.js';

export function notesPage(auth) {
  return `<div class="notes-app">
  <aside class="note-list">
    <div class="list-head">
      <h2>내 메모</h2>
      <button class="btn small" id="new-note" type="button">새 메모</button>
    </div>
    <ul id="notes"><li class="empty">불러오는 중…</li></ul>
    ${loginInfoBox(auth)}
  </aside>

  <section class="box note-pane">
    <form id="note-form">
      <h1>새 메모</h1>
      <p class="muted">내용은 이 브라우저에서 암호화된 다음 저장됩니다. 서버에는 암호문만 남습니다.</p>
      <label for="note-title">제목</label>
      <input id="note-title" type="text" maxlength="100" required>
      <p class="hint">제목은 목록에 보여야 해서 암호화하지 않습니다.</p>
      <label for="note-body">내용</label>
      <textarea id="note-body" required></textarea>
      <label for="passphrase">메모 비밀번호</label>
      <input id="passphrase" type="password" autocomplete="new-password" required>
      <p class="hint">이 비밀번호로 키를 만들어 암호화합니다. 서버로 보내지 않기 때문에 잊어버리면 메모를 열 수 없습니다.</p>
      <div class="buttons"><button class="btn" type="submit">암호화해서 저장</button></div>
      <p class="hint">암호화: AES-256-GCM / 키: PBKDF2(SHA-256, 60만 번 반복) / 메모마다 새 salt와 IV 사용</p>
    </form>
    <div id="note-view" hidden></div>
    <p id="status" class="status" role="status" aria-live="polite"></p>
  </section>
</div>`;
}
