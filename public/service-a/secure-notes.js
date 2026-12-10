// SecureNote 브라우저 쪽 코드: 메모 암호화와 복호화 (Web Crypto API)
// 평문과 비밀번호는 브라우저 밖으로 나가지 않는다. 서버에는 { ciphertext, iv, salt }만 저장된다.

const PBKDF2_ITERATIONS = 600_000;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const GCM_TAG_BYTES = 16;
const CIPHER_PREVIEW_CHARS = 160;
const LOCK_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 7V5a3 3 0 016 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="7" width="10" height="8" rx="1.5" fill="currentColor"/></svg>';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const listElement = document.getElementById('notes');
const form = document.getElementById('note-form');
const view = document.getElementById('note-view');
const statusLine = document.getElementById('status');
const titleInput = document.getElementById('note-title');
const bodyInput = document.getElementById('note-body');
const passphraseInput = document.getElementById('passphrase');

let notes = [];
let selectedId = null;

async function deriveKey(passphrase, salt) {
  const baseKey = await crypto.subtle.importKey('raw', textEncoder.encode(passphrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptNote(plaintext, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await deriveKey(passphrase, salt);
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, textEncoder.encode(plaintext));
  return { ciphertext: toBase64(new Uint8Array(ciphertext)), iv: toBase64(iv), salt: toBase64(salt) };
}

async function decryptNote(note, passphrase) {
  const key = await deriveKey(passphrase, fromBase64(note.salt));
  const plaintext = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromBase64(note.iv) }, key, fromBase64(note.ciphertext));
  return textDecoder.decode(plaintext);
}

function toBase64(bytes) {
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function fromBase64(base64) {
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function setStatus(message, isError = false) {
  statusLine.textContent = message;
  statusLine.className = `status ${isError ? 'bad' : 'ok'}`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function requestJson(url, options) {
  const response = await fetch(url, options);
  if (response.status === 401) {
    window.location.href = '/login?returnTo=/';
    throw new Error('로그인이 만료되었습니다.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error ?? `요청이 실패했습니다 (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
}

function renderList() {
  listElement.replaceChildren();
  if (notes.length === 0) {
    listElement.append(element('li', 'empty', '아직 메모가 없습니다. 오른쪽에서 첫 메모를 써 보세요.'));
    return;
  }
  for (const note of notes) {
    const item = element('li');
    const button = element('button', 'note-item');
    button.type = 'button';
    button.setAttribute('aria-current', String(note.id === selectedId));
    button.innerHTML = LOCK_ICON;
    const time = element('time', '', new Date(note.createdAt).toLocaleString('ko-KR'));
    time.dateTime = note.createdAt;
    button.append(element('strong', '', note.title), time);
    button.addEventListener('click', () => openNote(note.id));
    item.append(button);
    listElement.append(item);
  }
}

function showForm() {
  selectedId = null;
  view.hidden = true;
  form.hidden = false;
  setStatus('');
  renderList();
}

function openNote(noteId) {
  const note = notes.find((candidate) => candidate.id === noteId);
  if (!note) return;
  selectedId = noteId;
  form.hidden = true;
  view.hidden = false;
  setStatus('');
  renderList();

  const locked = element('div', 'locked');
  const lockedHead = element('div', 'locked-head');
  lockedHead.innerHTML = LOCK_ICON;
  lockedHead.append('잠긴 메모: 서버에 저장된 내용은 이것뿐입니다');
  const preview = note.ciphertext.length > CIPHER_PREVIEW_CHARS ? `${note.ciphertext.slice(0, CIPHER_PREVIEW_CHARS)}…` : note.ciphertext;
  const info = element('dl', 'info');
  const bytes = fromBase64(note.ciphertext).length;
  [['암호문', preview], ['IV', note.iv], ['salt', note.salt], ['길이', `${bytes}바이트 (내용 ${bytes - GCM_TAG_BYTES} + 인증 태그 ${GCM_TAG_BYTES})`]].forEach(([label, value]) => {
    info.append(element('dt', '', label), element('dd', 'hash', value));
  });
  locked.append(lockedHead, info);

  const label = element('label', '', '메모 비밀번호');
  label.htmlFor = 'unlock-passphrase';
  const input = element('input');
  input.id = 'unlock-passphrase';
  input.type = 'password';
  input.autocomplete = 'off';
  const opened = element('div');
  const buttons = element('div', 'buttons');
  const openButton = element('button', 'btn', '열기');
  openButton.type = 'button';
  openButton.id = 'unlock';
  const deleteButton = element('button', 'btn red', '삭제');
  deleteButton.type = 'button';
  buttons.append(openButton, deleteButton);

  openButton.addEventListener('click', async () => {
    if (!input.value) {
      setStatus('메모 비밀번호를 입력하세요.', true);
      input.focus();
      return;
    }
    setStatus('여는 중…');
    try {
      const plaintext = await decryptNote(note, input.value);
      opened.className = 'opened';
      opened.textContent = plaintext;
      setStatus('메모를 열었습니다.');
    } catch {
      opened.className = '';
      opened.textContent = '';
      setStatus('비밀번호가 맞지 않아 열 수 없습니다. 암호문 끝의 인증 태그가 일치하지 않았습니다.', true);
    }
  });
  input.addEventListener('keydown', (event) => { if (event.key === 'Enter') openButton.click(); });

  deleteButton.addEventListener('click', async () => {
    try {
      await requestJson(`/api/notes/${encodeURIComponent(note.id)}`, { method: 'DELETE' });
      notes = notes.filter((candidate) => candidate.id !== note.id);
      showForm();
      setStatus('메모를 삭제했습니다.');
    } catch (error) {
      setStatus(error.message, true);
    }
  });

  const heading = element('h1', '', note.title);
  const meta = element('p', 'muted', `${new Date(note.createdAt).toLocaleString('ko-KR')}에 저장`);
  view.replaceChildren(heading, meta, locked, label, input, buttons, opened);
  input.focus();
}

async function loadNotes() {
  try {
    notes = await requestJson('/api/notes');
    renderList();
  } catch (error) {
    listElement.replaceChildren(element('li', 'empty', '메모 목록을 불러오지 못했습니다.'));
    setStatus(error.message, true);
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (passphraseInput.value.length < 8) {
    setStatus('메모 비밀번호는 8자 이상이어야 합니다.', true);
    passphraseInput.focus();
    return;
  }
  try {
    setStatus('암호화하는 중…');
    const encrypted = await encryptNote(bodyInput.value, passphraseInput.value);
    const saved = await requestJson('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: titleInput.value, ...encrypted }),
    });
    form.reset();
    notes = [saved, ...notes];
    openNote(saved.id);
    setStatus('암호화해서 저장했습니다.');
  } catch (error) {
    setStatus(`저장하지 못했습니다. ${error.message}`, true);
  }
});

document.getElementById('new-note').addEventListener('click', showForm);

loadNotes();
