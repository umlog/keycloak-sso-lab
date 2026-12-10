export const NOTES_LOGO = `<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="2" width="16" height="21" rx="2.5" fill="#2f5bd3"/><path d="M7 7.5h8M7 11h8M7 14.5h4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M16.6 16.4v-1.6a2.6 2.6 0 015.2 0v1.6" fill="none" stroke="#1d2025" stroke-width="1.6"/><rect x="14.8" y="16.2" width="8.8" height="7.3" rx="1.4" fill="#1d2025"/></svg>`;

export const NOTES_CSS = `
.notes-app { display: grid; grid-template-columns: 310px minmax(0, 1fr); gap: 24px; align-items: start; }
.note-list { display: flex; flex-direction: column; gap: 14px; }
.list-head { display: flex; justify-content: space-between; align-items: center; }
.list-head h2 { margin: 0; }
#notes { list-style: none; margin: 0; padding: 0; background: var(--surface); border: 1px solid var(--line); border-radius: 8px; overflow: hidden; }
#notes li + li { border-top: 1px solid var(--line); }
#notes .empty { padding: 14px 16px; color: var(--muted); }
.note-item { display: grid; grid-template-columns: 16px minmax(0, 1fr); gap: 2px 10px; width: 100%; padding: 12px 16px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.note-item:hover { background: var(--canvas); }
.note-item[aria-current="true"] { background: var(--accent-weak); }
.note-item svg { width: 16px; height: 16px; margin-top: 4px; color: var(--muted); }
.note-item strong { font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.note-item time { grid-column: 2; font-size: 13px; color: var(--muted); }
.note-pane { padding: 26px 30px 24px; }
.locked { margin: 18px 0 4px; padding: 16px 18px; border: 1px dashed #b9c0c8; border-radius: 8px; background: var(--canvas); }
.locked-head { display: flex; align-items: center; gap: 8px; font-weight: 600; margin-bottom: 10px; }
.locked-head svg { width: 18px; height: 18px; }
.locked .hash { margin: 0 0 10px; }
.opened { margin: 18px 0 0; padding: 16px 18px; border-radius: 8px; background: var(--ok-weak); white-space: pre-wrap; }
@media (max-width: 860px) { .notes-app { grid-template-columns: minmax(0, 1fr); } }
`;
