export const SIGNING_LOGO = `<svg viewBox="0 0 26 26" aria-hidden="true"><rect x="3" y="2" width="15" height="20" rx="2" fill="#fff" stroke="#1f7a4d" stroke-width="1.6"/><path d="M6.5 7h8M6.5 10.5h8M6.5 14h4.5" stroke="#1f7a4d" stroke-width="1.4" stroke-linecap="round"/><circle cx="18.6" cy="18.4" r="5.4" fill="#fff" stroke="#c8312b" stroke-width="2"/></svg>`;

export const SIGNING_CSS = `
:root { --seal: #c8312b; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.desk { display: grid; grid-template-columns: minmax(0, 1fr) 330px; gap: 28px; align-items: start; }
.rail { display: flex; flex-direction: column; gap: 16px; }
.intro { margin-bottom: 18px; }
.paper { position: relative; background: #fff; border: 1px solid var(--line); border-radius: 3px; box-shadow: 0 1px 2px rgba(20, 30, 40, .06), 0 10px 28px rgba(20, 30, 40, .07); padding: 40px 46px 34px; }
.paper .doc-title { border: 0; border-bottom: 1px solid var(--line); border-radius: 0; padding: 4px 0 10px; font-size: 22px; font-weight: 700; box-shadow: none; }
.paper .doc-body { border: 0; border-radius: 0; padding: 16px 0; min-height: 280px; line-height: 1.9; box-shadow: none; }
.paper .doc-title:focus, .paper .doc-body:focus { box-shadow: none; border-color: var(--accent); }
.paper-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; border-top: 1px solid var(--line); padding-top: 16px; }
.paper h2.doc-heading { font-size: 22px; margin: 0 0 18px; padding-bottom: 12px; border-bottom: 1px solid var(--line); }
.doc-text { white-space: pre-wrap; line-height: 1.9; min-height: 150px; padding-bottom: 96px; }
.stamp { position: absolute; right: 44px; bottom: 30px; width: 108px; height: 108px; display: grid; place-content: center; text-align: center; color: var(--seal); border: 3px solid var(--seal); border-radius: 50%; box-shadow: inset 0 0 0 4px #fff, inset 0 0 0 6px var(--seal); transform: rotate(-9deg); line-height: 1.15; opacity: .9; }
.stamp b { font-size: 21px; font-weight: 800; }
.stamp span { font-size: 11px; font-weight: 600; margin-top: 3px; }
.signed-by { position: absolute; right: 166px; bottom: 58px; color: var(--muted); font-size: 14px; }
.verify-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; }
.single { max-width: 820px; }
.single > * + * { margin-top: 18px; }
.mismatch { color: var(--bad); }
@media (max-width: 900px) { .desk { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 600px) { .paper { padding: 26px 20px 24px; } .verify-grid { grid-template-columns: minmax(0, 1fr); } .stamp { right: 20px; } .signed-by { position: static; margin-top: 8px; } }
`;
