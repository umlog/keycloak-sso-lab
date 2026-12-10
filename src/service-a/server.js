import { requireEnv } from '../core/config.js';
import { createServiceApp } from '../core/server/createServiceApp.js';
import { createJsonFileStore } from '../core/storage/jsonFileStore.js';
import { createNotesRouter } from './notes/notesRouter.js';
import { NOTES_CSS, NOTES_LOGO } from './notes/notesStyles.js';

const service = {
  name: 'SecureNote',
  accent: '#2f5bd3',
  accentDark: '#2347a8',
  accentWeak: '#e9effc',
  logo: NOTES_LOGO,
  extraCss: NOTES_CSS,
  partner: { name: 'SignDesk', url: requireEnv('SERVICE_B_BASE_URL') },
};

const { app, render, requireAuth, requireApiAuth, listen } = createServiceApp({
  service,
  clientId: 'service-a',
  clientSecret: requireEnv('SERVICE_A_CLIENT_SECRET'),
  issuer: requireEnv('KEYCLOAK_ISSUER'),
  baseUrl: requireEnv('SERVICE_A_BASE_URL'),
  sessionSecret: requireEnv('SERVICE_A_SESSION_SECRET'),
  publicDir: 'public/service-a',
});

const notesStore = createJsonFileStore('data/service-a-notes.json');
app.use(createNotesRouter({ notesStore, requireAuth, requireApiAuth, render }));

listen(Number(requireEnv('SERVICE_A_PORT')));
