'use strict';

const $ = (id) => document.getElementById(id);

const els = {
  screens: [...document.querySelectorAll('.screen')],
  startScreen: $('startScreen'),
  cameraScreen: $('cameraScreen'),
  resultScreen: $('resultScreen'),
  startButton: $('startButton'),
  settingsButton: $('settingsButton'),
  startStatus: $('startStatus'),
  activeSessionLabel: $('activeSessionLabel'),
  startHintText: $('startHintText'),
  attractLayer: $('attractLayer'),
  attractBubble: $('attractBubble'),
  attractText: $('attractText'),
  cameraFrame: $('cameraFrame'),
  cameraVideo: $('cameraVideo'),
  cameraOverlay: $('cameraOverlay'),
  posePrompt: $('posePrompt'),
  posePromptText: $('posePromptText'),
  countdown: $('countdown'),
  cameraHint: $('cameraHint'),
  flash: $('flash'),
  resultPhoto: $('resultPhoto'),
  uploadState: $('uploadState'),
  qrBlock: $('qrBlock'),
  qrImage: $('qrImage'),
  photoLink: $('photoLink'),
  emailBlock: $('emailBlock'),
  emailInput: $('emailInput'),
  emailButton: $('emailButton'),
  printButton: $('printButton'),
  shareButton: $('shareButton'),
  nextButton: $('nextButton'),
  returnTimer: $('returnTimer'),
  settingsDialog: $('settingsDialog'),
  settingsForm: $('settingsForm'),
  settingsMessage: $('settingsMessage'),
  sessionSelect: $('sessionSelect'),
  newSessionName: $('newSessionName'),
  addSessionButton: $('addSessionButton'),
  sessionNameInput: $('sessionNameInput'),
  renameSessionButton: $('renameSessionButton'),
  deleteSessionButton: $('deleteSessionButton'),
  backgroundMode: $('backgroundMode'),
  backgroundFit: $('backgroundFit'),
  customBackgroundFields: $('customBackgroundFields'),
  backgroundPortraitFile: $('backgroundPortraitFile'),
  backgroundLandscapeFile: $('backgroundLandscapeFile'),
  backgroundPortraitName: $('backgroundPortraitName'),
  backgroundLandscapeName: $('backgroundLandscapeName'),
  clearBackgroundButton: $('clearBackgroundButton'),
  startButtonTextInput: $('startButtonTextInput'),
  startHintInput: $('startHintInput'),
  attractEnabled: $('attractEnabled'),
  attractPhrases: $('attractPhrases'),
  promptEnabled: $('promptEnabled'),
  promptSeconds: $('promptSeconds'),
  promptPhrases: $('promptPhrases'),
  speechEnabled: $('speechEnabled'),
  speechVolume: $('speechVolume'),
  speechVolumeValue: $('speechVolumeValue'),
  countdownSeconds: $('countdownSeconds'),
  resultSeconds: $('resultSeconds'),
  beepEnabled: $('beepEnabled'),
  overlayMode: $('overlayMode'),
  customOverlayFields: $('customOverlayFields'),
  overlayPortraitFile: $('overlayPortraitFile'),
  overlayLandscapeFile: $('overlayLandscapeFile'),
  overlayPortraitName: $('overlayPortraitName'),
  overlayLandscapeName: $('overlayLandscapeName'),
  clearOverlayButton: $('clearOverlayButton'),
  qrEnabled: $('qrEnabled'),
  emailEnabled: $('emailEnabled'),
  printEnabled: $('printEnabled'),
  shareEnabled: $('shareEnabled'),
  uploadEnabled: $('uploadEnabled'),
  supabaseUrl: $('supabaseUrl'),
  supabaseAnonKey: $('supabaseAnonKey'),
  supabaseBucket: $('supabaseBucket'),
  queueInfo: $('queueInfo'),
  retryUploadsButton: $('retryUploadsButton'),
  emailWebhookUrl: $('emailWebhookUrl'),
  emailWebhookToken: $('emailWebhookToken'),
  backupEnabled: $('backupEnabled'),
  backupWebhookUrl: $('backupWebhookUrl'),
  backupWebhookToken: $('backupWebhookToken'),
  saveSettingsButton: $('saveSettingsButton'),
  kioskPinInput: $('kioskPinInput'),
  startKioskButton: $('startKioskButton'),
  keepAwakeEnabled: $('keepAwakeEnabled'),
  unlockDialog: $('unlockDialog'),
  unlockForm: $('unlockForm'),
  unlockPinInput: $('unlockPinInput'),
  unlockMessage: $('unlockMessage'),
  unlockButton: $('unlockButton'),
  unlockHotspot: $('unlockHotspot'),
  unlockHoldFeedback: $('unlockHoldFeedback'),
  fullscreenRecovery: $('fullscreenRecovery'),
  resumeFullscreenButton: $('resumeFullscreenButton'),
  printArea: $('printArea'),
  printImage: $('printImage')
};

const DEFAULT_PROMPT_PHRASES = [
  'Bitte lächeln!',
  'Cheese!',
  'Alle zusammen!',
  'Und jetzt lächeln!',
  'Nicht bewegen!'
];

const DEFAULT_ATTRACT_PHRASES = [
  'Mach ein Foto!',
  'Tippe auf START',
  'Bereit für dein Foto?',
  'Lächeln nicht vergessen!'
];

const DEFAULT_SESSION = Object.freeze({
  id: 'general',
  name: 'Allgemein',
  slug: 'allgemein',
  createdAt: 0,
  backgroundMode: 'default',
  backgroundFit: 'cover',
  startButtonText: 'START',
  startHintText: 'Einmal tippen – der Countdown beginnt sofort.',
  attractEnabled: true,
  attractPhrases: DEFAULT_ATTRACT_PHRASES.join('\n'),
  promptEnabled: true,
  promptSeconds: 2,
  promptPhrases: DEFAULT_PROMPT_PHRASES.join('\n'),
  speechEnabled: false,
  speechVolume: 0.9,
  countdownSeconds: 5,
  resultSeconds: 10,
  beepEnabled: true,
  overlayMode: 'builtin',
  qrEnabled: true,
  emailEnabled: false,
  printEnabled: false,
  shareEnabled: true
});

const DEFAULT_SETTINGS = {
  sessions: [{ ...DEFAULT_SESSION }],
  activeSessionId: 'general',
  keepAwakeEnabled: true,
  uploadEnabled: false,
  supabaseUrl: '',
  supabaseAnonKey: '',
  supabaseBucket: 'photobooth',
  emailWebhookUrl: '',
  emailWebhookToken: '',
  backupEnabled: false,
  backupWebhookUrl: '',
  backupWebhookToken: '',
  kioskPinHash: ''
};

let settings = loadSettings();
let dbPromise;
let mediaStream = null;
let currentPhoto = null;
let currentPhotoUrl = '';
let currentUploadedUrl = '';
let resultTimerId = null;
let cameraOverlayObjectUrl = '';
let startBackgroundObjectUrl = '';
let startBackgroundApplyToken = 0;
let wakeLock = null;
let audioContext = null;
let uploadInProgress = false;
let kioskActive = localStorage.getItem('chaosCrewKioskActive') === 'true';
let unlockHoldTimer = null;
let unlockHoldStartedAt = 0;
let unlockTapCount = 0;
let unlockTapResetTimer = null;
let kioskWasFullscreen = false;
let kioskHistoryGuardArmed = false;
let editingSessionId = settings.activeSessionId;
let currentRunSession = null;
let attractTimerId = null;
let lastAttractPhrase = '';
let lastAttractAnimation = '';
let lastPromptPhrase = '';
let lastPromptAnimation = '';
let lastPromptPosition = '';

function slugifySessionName(value) {
  const base = String(value || '')
    .trim()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
  return base || 'album';
}

function clampNumber(value, minimum, maximum, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(maximum, Math.max(minimum, number));
}

function normalizePhraseText(value, fallbackLines, maxLength = 800) {
  const lines = String(value || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20);
  return (lines.length ? lines : fallbackLines).join('\n').slice(0, maxLength);
}

function normalizeSession(raw = {}, legacy = {}) {
  const base = { ...DEFAULT_SESSION, ...legacy, ...raw };
  const name = String(base.name || '').trim().replace(/\s+/g, ' ').slice(0, 80) || 'Album';
  return {
    id: String(base.id || makeId()),
    name,
    slug: slugifySessionName(base.slug || name),
    createdAt: Number(base.createdAt) || Date.now(),
    backgroundMode: ['default', 'custom'].includes(base.backgroundMode) ? base.backgroundMode : 'default',
    backgroundFit: ['cover', 'contain'].includes(base.backgroundFit) ? base.backgroundFit : 'cover',
    startButtonText: String(base.startButtonText || 'START').trim().slice(0, 24) || 'START',
    startHintText: String(base.startHintText || DEFAULT_SESSION.startHintText).trim().slice(0, 120),
    attractEnabled: base.attractEnabled !== false,
    attractPhrases: normalizePhraseText(base.attractPhrases, DEFAULT_ATTRACT_PHRASES, 600),
    promptEnabled: base.promptEnabled !== false,
    promptSeconds: clampNumber(base.promptSeconds, 1, 8, 2),
    promptPhrases: normalizePhraseText(base.promptPhrases, DEFAULT_PROMPT_PHRASES, 800),
    speechEnabled: Boolean(base.speechEnabled),
    speechVolume: clampNumber(base.speechVolume, 0, 1, 0.9),
    countdownSeconds: [3, 5, 10].includes(Number(base.countdownSeconds)) ? Number(base.countdownSeconds) : 5,
    resultSeconds: [0, 5, 10, 20].includes(Number(base.resultSeconds)) ? Number(base.resultSeconds) : 10,
    beepEnabled: base.beepEnabled !== false,
    overlayMode: ['none', 'builtin', 'custom'].includes(base.overlayMode) ? base.overlayMode : 'builtin',
    qrEnabled: base.qrEnabled !== false,
    emailEnabled: Boolean(base.emailEnabled),
    printEnabled: Boolean(base.printEnabled),
    shareEnabled: base.shareEnabled !== false
  };
}

function normalizeSessions(rawSessions, legacy = {}) {
  const source = Array.isArray(rawSessions) ? rawSessions : [];
  const sessions = [];
  const usedIds = new Set();
  const usedSlugs = new Set();

  for (const raw of source) {
    const session = normalizeSession(raw, legacy);
    if (!session.name) continue;
    if (usedIds.has(session.id)) session.id = makeId();
    const baseSlug = session.slug;
    let slug = baseSlug;
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${baseSlug}-${suffix++}`;
    session.slug = slug;
    usedIds.add(session.id);
    usedSlugs.add(session.slug);
    sessions.push(session);
  }

  if (!sessions.length) sessions.push(normalizeSession(DEFAULT_SESSION, legacy));
  return sessions;
}

function normalizeSettings(raw = {}) {
  const merged = { ...DEFAULT_SETTINGS, ...raw };
  const legacy = {
    countdownSeconds: raw.countdownSeconds,
    resultSeconds: raw.resultSeconds,
    beepEnabled: raw.beepEnabled,
    overlayMode: raw.overlayMode,
    qrEnabled: raw.qrEnabled,
    emailEnabled: raw.emailEnabled,
    printEnabled: raw.printEnabled,
    shareEnabled: raw.shareEnabled
  };
  merged.sessions = normalizeSessions(raw.sessions || DEFAULT_SETTINGS.sessions, legacy);
  if (!merged.sessions.some((session) => session.id === merged.activeSessionId)) {
    merged.activeSessionId = merged.sessions[0].id;
  }
  merged.keepAwakeEnabled = raw.keepAwakeEnabled !== false;
  return merged;
}

function loadSettings() {
  try {
    return normalizeSettings(JSON.parse(localStorage.getItem('chaosCrewSettings') || '{}'));
  } catch {
    return normalizeSettings();
  }
}

function getActiveSession(sourceSettings = settings) {
  const sessions = normalizeSessions(sourceSettings.sessions);
  return sessions.find((session) => session.id === sourceSettings.activeSessionId) || sessions[0];
}

function makeUniqueSessionSlug(name, sessions = settings.sessions) {
  const used = new Set(normalizeSessions(sessions).map((session) => session.slug));
  const base = slugifySessionName(name);
  let slug = base;
  let suffix = 2;
  while (used.has(slug)) slug = `${base}-${suffix++}`;
  return slug;
}

function updateActiveSessionLabel() {
  const session = getActiveSession();
  els.activeSessionLabel.textContent = `Album: ${session.name}`;
  els.activeSessionLabel.title = session.name;
  els.startButton.textContent = session.startButtonText || 'START';
  els.startHintText.textContent = session.startHintText || '';
}

function renderSessionSelect(selectedId = settings.activeSessionId) {
  const sessions = normalizeSessions(settings.sessions);
  els.sessionSelect.replaceChildren();
  for (const session of sessions) {
    const option = document.createElement('option');
    option.value = session.id;
    option.textContent = session.name;
    els.sessionSelect.append(option);
  }
  els.sessionSelect.value = sessions.some((session) => session.id === selectedId) ? selectedId : sessions[0].id;
}

function replaceSessionInSettings(session, sourceSettings = settings) {
  return normalizeSettings({
    ...sourceSettings,
    sessions: sourceSettings.sessions.map((item) => item.id === session.id ? normalizeSession(session) : item)
  });
}

function addSessionFromSettings() {
  const name = els.newSessionName.value.trim().replace(/\s+/g, ' ');
  if (name.length < 2) {
    els.settingsMessage.textContent = 'Bitte einen Albumnamen mit mindestens 2 Zeichen eingeben.';
    return;
  }
  if (settings.sessions.some((session) => session.name.toLocaleLowerCase('de') === name.toLocaleLowerCase('de'))) {
    els.settingsMessage.textContent = 'Dieses Album gibt es bereits.';
    return;
  }

  syncEditingSessionToSettings();
  const template = getActiveSession();
  const session = normalizeSession({
    ...template,
    id: makeId(),
    name: name.slice(0, 80),
    slug: makeUniqueSessionSlug(name),
    createdAt: Date.now(),
    backgroundMode: 'default',
    overlayMode: template.overlayMode === 'custom' ? 'none' : template.overlayMode
  });
  settings = normalizeSettings({ ...settings, sessions: [...settings.sessions, session], activeSessionId: session.id });
  editingSessionId = session.id;
  saveSettingsLocal();
  renderSessionSelect(session.id);
  applySessionToForm(session);
  els.newSessionName.value = '';
  els.settingsMessage.textContent = `Album „${session.name}“ wurde angelegt und ausgewählt.`;
  updateActiveSessionLabel();
  applySessionDesign();
}

function renameActiveSession() {
  syncEditingSessionToSettings();
  const session = getActiveSession();
  const name = els.sessionNameInput.value.trim().replace(/\s+/g, ' ').slice(0, 80);
  if (name.length < 2) {
    els.settingsMessage.textContent = 'Bitte einen Albumnamen mit mindestens 2 Zeichen eingeben.';
    return;
  }
  if (settings.sessions.some((item) => item.id !== session.id && item.name.toLocaleLowerCase('de') === name.toLocaleLowerCase('de'))) {
    els.settingsMessage.textContent = 'Dieses Album gibt es bereits.';
    return;
  }
  const renamed = normalizeSession({ ...session, name, slug: session.slug });
  settings = replaceSessionInSettings(renamed);
  saveSettingsLocal();
  renderSessionSelect(renamed.id);
  els.sessionNameInput.value = renamed.name;
  updateActiveSessionLabel();
  els.settingsMessage.textContent = `Album heißt jetzt „${renamed.name}“. Der bisherige Supabase-Ordner bleibt erhalten.`;
}

async function removeSessionAssets(sessionId) {
  const assets = await dbGetAll('assets');
  const prefix = `session:${sessionId}:`;
  await Promise.all(assets.filter((asset) => String(asset.key).startsWith(prefix)).map((asset) => dbDelete('assets', asset.key)));
}

async function deleteActiveSession() {
  syncEditingSessionToSettings();
  if (settings.sessions.length <= 1) {
    els.settingsMessage.textContent = 'Mindestens ein Album muss bestehen bleiben.';
    return;
  }
  const session = getActiveSession();
  if (!window.confirm(`Album „${session.name}“ wirklich aus der Fotobox entfernen? Bereits gespeicherte Fotos werden nicht gelöscht.`)) return;
  await removeSessionAssets(session.id);
  const remaining = settings.sessions.filter((item) => item.id !== session.id);
  settings = normalizeSettings({ ...settings, sessions: remaining, activeSessionId: remaining[0].id });
  editingSessionId = settings.activeSessionId;
  saveSettingsLocal();
  renderSessionSelect(editingSessionId);
  applySessionToForm(getActiveSession());
  updateActiveSessionLabel();
  await applySessionDesign();
  els.settingsMessage.textContent = 'Album wurde aus der Fotobox entfernt. Bereits gespeicherte Fotos bleiben erhalten.';
}

function saveSettingsLocal() {
  settings = normalizeSettings(settings);
  localStorage.setItem('chaosCrewSettings', JSON.stringify(settings));
}

function showScreen(screen) {
  els.screens.forEach((item) => item.classList.toggle('active', item === screen));
}

function isPortrait() {
  return window.innerHeight >= window.innerWidth;
}

function makeId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function hashPin(pin) {
  const data = new TextEncoder().encode(pin);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((value) => value.toString(16).padStart(2, '0')).join('');
}

function validPin(pin) {
  return /^\d{4,8}$/.test(pin);
}

function armBlankPinField(field) {
  if (!field) return;

  const unlockField = () => {
    field.removeAttribute('readonly');
    field.value = '';
  };

  field.addEventListener('pointerdown', unlockField);
  field.addEventListener('keydown', unlockField);
  field.addEventListener('focus', unlockField);
  field.addEventListener('blur', () => {
    if (!field.value) field.setAttribute('readonly', 'readonly');
  });
}

function clearPinField(field) {
  if (!field) return;
  field.value = '';
  field.setAttribute('readonly', 'readonly');
}

function armKioskHistoryGuard() {
  if (!kioskActive || kioskHistoryGuardArmed) return;
  history.pushState({ ...(history.state || {}), chaosCrewKioskGuard: true }, '', location.href);
  kioskHistoryGuardArmed = true;
}

function applyKioskState() {
  document.body.classList.toggle('kiosk-mode', kioskActive);
  els.unlockHotspot.setAttribute('aria-hidden', kioskActive ? 'false' : 'true');
  els.unlockHoldFeedback.classList.add('hidden');
  els.fullscreenRecovery.classList.add('hidden');
}

async function enterFullscreen() {
  if (document.fullscreenElement || !document.documentElement.requestFullscreen) return;
  try {
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    try {
      await document.documentElement.requestFullscreen();
    } catch (error) {
      console.warn('Vollbild konnte nicht gestartet werden:', error);
    }
  }
  kioskWasFullscreen = Boolean(document.fullscreenElement);
}

async function exitFullscreen() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) await document.exitFullscreen();
  } catch (error) {
    console.warn('Vollbild konnte nicht beendet werden:', error);
  }
}

async function activateKioskMode() {
  kioskActive = true;
  localStorage.setItem('chaosCrewKioskActive', 'true');
  applyKioskState();
  armKioskHistoryGuard();
  if (els.settingsDialog.open) els.settingsDialog.close();
  await enterFullscreen();
  await requestWakeLock();
}

async function deactivateKioskMode() {
  clearTimeout(unlockHoldTimer);
  clearTimeout(unlockTapResetTimer);
  unlockHoldTimer = null;
  unlockTapResetTimer = null;
  unlockTapCount = 0;
  unlockHoldStartedAt = 0;
  kioskActive = false;
  kioskHistoryGuardArmed = false;
  kioskWasFullscreen = false;
  localStorage.removeItem('chaosCrewKioskActive');
  applyKioskState();
  await exitFullscreen();
}

function openUnlockDialog() {
  if (!kioskActive || els.unlockDialog.open) return;
  clearTimeout(unlockHoldTimer);
  unlockHoldTimer = null;
  unlockHoldStartedAt = 0;
  els.unlockHoldFeedback.classList.add('hidden');
  clearPinField(els.unlockPinInput);
  els.unlockMessage.textContent = '';
  els.unlockDialog.showModal();
  setTimeout(() => {
    els.unlockPinInput.removeAttribute('readonly');
    els.unlockPinInput.focus();
  }, 50);
}

function resetUnlockTapCounter() {
  unlockTapCount = 0;
  clearTimeout(unlockTapResetTimer);
  unlockTapResetTimer = null;
}

function registerUnlockTap() {
  if (!kioskActive || els.unlockDialog.open) return;
  unlockTapCount += 1;
  clearTimeout(unlockTapResetTimer);
  unlockTapResetTimer = setTimeout(resetUnlockTapCounter, 2600);

  if (unlockTapCount >= 5) {
    resetUnlockTapCounter();
    openUnlockDialog();
  }
}

function beginUnlockHold(event) {
  if (!kioskActive || els.unlockDialog.open) return;
  event.preventDefault();

  clearTimeout(unlockHoldTimer);
  unlockHoldStartedAt = Date.now();
  els.unlockHoldFeedback.classList.remove('hidden');

  try {
    if (event.pointerId !== undefined && els.unlockHotspot.setPointerCapture) {
      els.unlockHotspot.setPointerCapture(event.pointerId);
    }
  } catch {}

  unlockHoldTimer = setTimeout(() => {
    unlockHoldTimer = null;
    els.unlockHoldFeedback.classList.add('hidden');
    resetUnlockTapCounter();
    openUnlockDialog();
  }, 3000);
}

function cancelUnlockHold(event) {
  if (event) event.preventDefault();

  const heldFor = unlockHoldStartedAt ? Date.now() - unlockHoldStartedAt : 0;
  const wasPending = Boolean(unlockHoldTimer);

  clearTimeout(unlockHoldTimer);
  unlockHoldTimer = null;
  unlockHoldStartedAt = 0;
  els.unlockHoldFeedback.classList.add('hidden');

  if (wasPending && heldFor > 0 && heldFor < 850) {
    registerUnlockTap();
  }
}

function openDb() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open('chaosCrewFotobox', 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('photos')) {
        const photos = db.createObjectStore('photos', { keyPath: 'id' });
        photos.createIndex('status', 'status', { unique: false });
        photos.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!db.objectStoreNames.contains('assets')) {
        db.createObjectStore('assets', { keyPath: 'key' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return dbPromise;
}

async function dbPut(storeName, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value);
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error);
  });
}

async function dbGet(storeName, key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

async function dbGetAll(storeName) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
    request.onsuccess = () => resolve(request.result || []);
    request.onerror = () => reject(request.error);
  });
}

async function dbDelete(storeName, key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).delete(key);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function updateQueueInfo() {
  try {
    const photos = await dbGetAll('photos');
    const pending = photos.filter((p) => p.status !== 'uploaded').length;
    els.queueInfo.textContent = `Warteschlange: ${pending}`;
    els.startStatus.textContent = pending ? `${pending} Foto${pending === 1 ? '' : 's'} warten auf Upload` : (navigator.onLine ? 'Bereit' : 'Offline – Fotos werden lokal gespeichert');
  } catch {
    els.queueInfo.textContent = 'Warteschlange nicht verfügbar';
  }
}

async function cleanupOldPhotos() {
  const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const photos = await dbGetAll('photos');
  await Promise.all(photos.filter((p) => p.status === 'uploaded' && p.createdAt < cutoff).map((p) => dbDelete('photos', p.id)));
}

function parsePhrases(value, fallback = DEFAULT_PROMPT_PHRASES) {
  const lines = String(value || '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.length ? lines : [...fallback];
}

function sessionAssetKey(sessionId, kind) {
  return `session:${sessionId}:${kind}`;
}

function getEditingSession() {
  return settings.sessions.find((session) => session.id === editingSessionId) || getActiveSession();
}

function collectSessionFromForm(baseSession = getEditingSession()) {
  return normalizeSession({
    ...baseSession,
    backgroundMode: els.backgroundMode.value,
    backgroundFit: els.backgroundFit.value,
    startButtonText: els.startButtonTextInput.value,
    startHintText: els.startHintInput.value,
    attractEnabled: els.attractEnabled.checked,
    attractPhrases: els.attractPhrases.value,
    promptEnabled: els.promptEnabled.checked,
    promptSeconds: Number(els.promptSeconds.value),
    promptPhrases: els.promptPhrases.value,
    speechEnabled: els.speechEnabled.checked,
    speechVolume: Number(els.speechVolume.value) / 100,
    countdownSeconds: Number(els.countdownSeconds.value),
    resultSeconds: Number(els.resultSeconds.value),
    beepEnabled: els.beepEnabled.checked,
    overlayMode: els.overlayMode.value,
    qrEnabled: els.qrEnabled.checked,
    emailEnabled: els.emailEnabled.checked,
    printEnabled: els.printEnabled.checked,
    shareEnabled: els.shareEnabled.checked
  });
}

function syncEditingSessionToSettings() {
  if (!editingSessionId || !settings.sessions.some((session) => session.id === editingSessionId)) return;
  settings = replaceSessionInSettings(collectSessionFromForm());
}

async function applySessionToForm(session) {
  const normalized = normalizeSession(session);
  editingSessionId = normalized.id;
  els.sessionNameInput.value = normalized.name;
  els.backgroundMode.value = normalized.backgroundMode;
  els.backgroundFit.value = normalized.backgroundFit;
  els.startButtonTextInput.value = normalized.startButtonText;
  els.startHintInput.value = normalized.startHintText;
  els.attractEnabled.checked = normalized.attractEnabled;
  els.attractPhrases.value = normalized.attractPhrases;
  els.promptEnabled.checked = normalized.promptEnabled;
  els.promptSeconds.value = String(normalized.promptSeconds);
  els.promptPhrases.value = normalized.promptPhrases;
  els.speechEnabled.checked = normalized.speechEnabled;
  els.speechVolume.value = String(Math.round(normalized.speechVolume * 100));
  els.speechVolumeValue.textContent = `${Math.round(normalized.speechVolume * 100)} %`;
  els.countdownSeconds.value = String(normalized.countdownSeconds);
  els.resultSeconds.value = String(normalized.resultSeconds);
  els.beepEnabled.checked = normalized.beepEnabled;
  els.overlayMode.value = normalized.overlayMode;
  els.qrEnabled.checked = normalized.qrEnabled;
  els.emailEnabled.checked = normalized.emailEnabled;
  els.printEnabled.checked = normalized.printEnabled;
  els.shareEnabled.checked = normalized.shareEnabled;
  toggleCustomBackgroundFields();
  toggleCustomOverlayFields();
  await refreshSessionAssetNames(normalized.id);
}

function applySettingsToForm() {
  renderSessionSelect(settings.activeSessionId);
  editingSessionId = settings.activeSessionId;
  els.newSessionName.value = '';
  els.keepAwakeEnabled.checked = Boolean(settings.keepAwakeEnabled);
  els.uploadEnabled.checked = Boolean(settings.uploadEnabled);
  els.supabaseUrl.value = settings.supabaseUrl;
  els.supabaseAnonKey.value = settings.supabaseAnonKey;
  els.supabaseBucket.value = settings.supabaseBucket;
  els.emailWebhookUrl.value = settings.emailWebhookUrl;
  els.emailWebhookToken.value = settings.emailWebhookToken;
  els.backupEnabled.checked = Boolean(settings.backupEnabled);
  els.backupWebhookUrl.value = settings.backupWebhookUrl;
  els.backupWebhookToken.value = settings.backupWebhookToken;
  clearPinField(els.kioskPinInput);
  applySessionToForm(getActiveSession());
}

function readSettingsFromForm() {
  syncEditingSessionToSettings();
  return normalizeSettings({
    ...settings,
    activeSessionId: els.sessionSelect.value || getActiveSession().id,
    keepAwakeEnabled: els.keepAwakeEnabled.checked,
    uploadEnabled: els.uploadEnabled.checked,
    supabaseUrl: els.supabaseUrl.value.trim().replace(/\/$/, ''),
    supabaseAnonKey: els.supabaseAnonKey.value.trim(),
    supabaseBucket: els.supabaseBucket.value.trim() || 'photobooth',
    emailWebhookUrl: els.emailWebhookUrl.value.trim(),
    emailWebhookToken: els.emailWebhookToken.value.trim(),
    backupEnabled: els.backupEnabled.checked,
    backupWebhookUrl: els.backupWebhookUrl.value.trim(),
    backupWebhookToken: els.backupWebhookToken.value.trim(),
    kioskPinHash: settings.kioskPinHash || ''
  });
}

function validateSettings(candidate, newPin = '') {
  if (newPin && !validPin(newPin)) return 'Die PIN muss aus 4 bis 8 Ziffern bestehen.';
  const session = getActiveSession(candidate);
  if ((session.qrEnabled || session.emailEnabled) && !candidate.uploadEnabled && !candidate.emailWebhookUrl) {
    return 'Für QR-Code und direkten Link sollte der Online-Upload aktiviert sein. Teilen per Datei funktioniert trotzdem.';
  }
  if (candidate.uploadEnabled && (!candidate.supabaseUrl || !candidate.supabaseAnonKey || !candidate.supabaseBucket)) {
    return 'Für den Upload fehlen Supabase-URL, Publishable Key oder Bucket.';
  }
  if (candidate.backupEnabled && !candidate.backupWebhookUrl) return 'Für das Google-Fotos-Backup fehlt die Backup-Webhook-URL.';
  return '';
}

function toggleCustomBackgroundFields() {
  els.customBackgroundFields.classList.toggle('hidden', els.backgroundMode.value !== 'custom');
}

function toggleCustomOverlayFields() {
  els.customOverlayFields.classList.toggle('hidden', els.overlayMode.value !== 'custom');
}

async function refreshSessionAssetNames(sessionId = editingSessionId) {
  const [backgroundPortrait, backgroundLandscape, overlayPortrait, overlayLandscape] = await Promise.all([
    dbGet('assets', sessionAssetKey(sessionId, 'backgroundPortrait')),
    dbGet('assets', sessionAssetKey(sessionId, 'backgroundLandscape')),
    dbGet('assets', sessionAssetKey(sessionId, 'overlayPortrait')),
    dbGet('assets', sessionAssetKey(sessionId, 'overlayLandscape'))
  ]);
  els.backgroundPortraitName.textContent = backgroundPortrait?.name || 'Noch keine Datei gewählt';
  els.backgroundLandscapeName.textContent = backgroundLandscape?.name || 'Noch keine Datei gewählt';
  els.overlayPortraitName.textContent = overlayPortrait?.name || 'Noch keine Datei gewählt';
  els.overlayLandscapeName.textContent = overlayLandscape?.name || 'Noch keine Datei gewählt';
}

async function storeSessionAsset(input, kind, label, pngOnly = false) {
  const file = input.files?.[0];
  if (!file) return;
  const allowedImage = file.type.startsWith('image/');
  if ((pngOnly && file.type !== 'image/png') || (!pngOnly && !allowedImage)) {
    els.settingsMessage.textContent = pngOnly ? 'Bitte eine PNG-Datei auswählen.' : 'Bitte eine Bilddatei auswählen.';
    input.value = '';
    return;
  }
  const sessionId = els.sessionSelect.value || editingSessionId;
  await dbPut('assets', { key: sessionAssetKey(sessionId, kind), blob: file, name: file.name, type: file.type, savedAt: Date.now() });
  label.textContent = file.name;
  input.value = '';

  const session = settings.sessions.find((item) => item.id === sessionId);
  if (session) {
    const patch = kind.startsWith('background') ? { backgroundMode: 'custom' } : { overlayMode: 'custom' };
    settings = replaceSessionInSettings({ ...session, ...patch });
    saveSettingsLocal();
    if (kind.startsWith('background')) els.backgroundMode.value = 'custom';
    else els.overlayMode.value = 'custom';
    toggleCustomBackgroundFields();
    toggleCustomOverlayFields();
  }
  els.settingsMessage.textContent = 'Datei für dieses Album gespeichert.';
  if (sessionId === settings.activeSessionId && kind.startsWith('background')) await applySessionDesign();
}

async function clearSessionAssets(kinds) {
  const sessionId = els.sessionSelect.value || editingSessionId;
  await Promise.all(kinds.map((kind) => dbDelete('assets', sessionAssetKey(sessionId, kind))));
  await refreshSessionAssetNames(sessionId);
}

async function getSessionAsset(session, kind) {
  const asset = await dbGet('assets', sessionAssetKey(session.id, kind));
  return asset?.blob ? asset : null;
}

async function migrateLegacyOverlayAssets() {
  const session = getActiveSession();
  for (const [legacyKey, kind] of [['overlayPortrait', 'overlayPortrait'], ['overlayLandscape', 'overlayLandscape']]) {
    const legacy = await dbGet('assets', legacyKey);
    if (!legacy?.blob) continue;
    const newKey = sessionAssetKey(session.id, kind);
    const existing = await dbGet('assets', newKey);
    if (!existing) await dbPut('assets', { ...legacy, key: newKey, savedAt: Date.now() });
    await dbDelete('assets', legacyKey);
  }
}

async function getOverlaySource(orientation, session = currentRunSession || getActiveSession()) {
  if (session.overlayMode === 'none') return '';
  if (session.overlayMode === 'builtin') {
    return orientation === 'portrait' ? 'assets/overlay-chaos-portrait.png' : 'assets/overlay-chaos-landscape.png';
  }
  const asset = await getSessionAsset(session, orientation === 'portrait' ? 'overlayPortrait' : 'overlayLandscape');
  if (!asset?.blob) return '';
  return URL.createObjectURL(asset.blob);
}

function stopAttractMode() {
  if (attractTimerId) clearInterval(attractTimerId);
  attractTimerId = null;
  els.attractLayer.classList.add('hidden');
  els.startButton.classList.remove('attention');
}

function pickDifferent(items, previous = '') {
  if (!items.length) return '';
  const choices = items.length > 1 ? items.filter((item) => item !== previous) : items;
  return choices[Math.floor(Math.random() * choices.length)] || items[0];
}

function showNextAttractBeat() {
  const session = getActiveSession();
  const phrases = parsePhrases(session.attractPhrases, DEFAULT_ATTRACT_PHRASES);
  const phrase = pickDifferent(phrases, lastAttractPhrase);
  lastAttractPhrase = phrase;
  els.attractText.textContent = phrase;
  els.attractBubble.style.setProperty('--attract-x', `${12 + Math.random() * 76}%`);
  els.attractBubble.style.setProperty('--attract-y', `${10 + Math.random() * 52}%`);
  const animation = pickDifferent(['float', 'wiggle', 'pop'], lastAttractAnimation);
  lastAttractAnimation = animation;
  els.attractBubble.className = 'attract-bubble';
  void els.attractBubble.offsetWidth;
  els.attractBubble.className = `attract-bubble attract-${animation}`;
}

function startAttractMode() {
  stopAttractMode();
  const session = getActiveSession();
  if (!session.attractEnabled || !els.startScreen.classList.contains('active')) return;
  els.attractLayer.classList.remove('hidden');
  els.startButton.classList.add('attention');
  showNextAttractBeat();
  attractTimerId = setInterval(showNextAttractBeat, 4200);
}

async function applySessionDesign() {
  const token = ++startBackgroundApplyToken;
  const session = getActiveSession();
  updateActiveSessionLabel();

  if (startBackgroundObjectUrl) {
    URL.revokeObjectURL(startBackgroundObjectUrl);
    startBackgroundObjectUrl = '';
  }
  els.startScreen.style.backgroundImage = '';
  els.startScreen.style.backgroundSize = '';
  els.startScreen.classList.remove('has-custom-background');

  if (session.backgroundMode === 'custom') {
    const orientation = isPortrait() ? 'portrait' : 'landscape';
    const primaryKind = orientation === 'portrait' ? 'backgroundPortrait' : 'backgroundLandscape';
    const fallbackKind = orientation === 'portrait' ? 'backgroundLandscape' : 'backgroundPortrait';
    const asset = await getSessionAsset(session, primaryKind) || await getSessionAsset(session, fallbackKind);
    if (token !== startBackgroundApplyToken) return;
    if (asset?.blob) {
      startBackgroundObjectUrl = URL.createObjectURL(asset.blob);
      els.startScreen.style.backgroundImage = `url("${startBackgroundObjectUrl}")`;
      els.startScreen.style.backgroundSize = session.backgroundFit;
      els.startScreen.classList.add('has-custom-background');
    }
  }
  if (els.startScreen.classList.contains('active')) startAttractMode();
}

async function updateCameraLayout() {
  const orientation = isPortrait() ? 'portrait' : 'landscape';
  els.cameraFrame.classList.toggle('portrait-frame', orientation === 'portrait');
  els.cameraFrame.classList.toggle('landscape-frame', orientation === 'landscape');

  if (cameraOverlayObjectUrl) {
    URL.revokeObjectURL(cameraOverlayObjectUrl);
    cameraOverlayObjectUrl = '';
  }
  const source = await getOverlaySource(orientation, currentRunSession || getActiveSession());
  if (!source) {
    els.cameraOverlay.removeAttribute('src');
    els.cameraOverlay.classList.add('hidden');
  } else {
    els.cameraOverlay.src = source;
    els.cameraOverlay.classList.remove('hidden');
    if (source.startsWith('blob:')) cameraOverlayObjectUrl = source;
  }
}

async function requestWakeLock() {
  if (!settings.keepAwakeEnabled) return;
  try {
    if ('wakeLock' in navigator && (!wakeLock || wakeLock.released)) {
      wakeLock = await navigator.wakeLock.request('screen');
    }
  } catch {
    wakeLock = null;
  }
}

async function releaseWakeLock() {
  try {
    if (wakeLock && !wakeLock.released) await wakeLock.release();
  } catch {}
  wakeLock = null;
}

async function startCamera() {
  stopCamera();
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Die Kamera wird von diesem Browser nicht unterstützt.');
  mediaStream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: { ideal: 'user' },
      width: { ideal: 3840 },
      height: { ideal: 2160 }
    }
  });
  els.cameraVideo.srcObject = mediaStream;
  await new Promise((resolve) => {
    if (els.cameraVideo.readyState >= 2) resolve();
    else els.cameraVideo.addEventListener('loadedmetadata', resolve, { once: true });
  });
  await els.cameraVideo.play();
}

function stopCamera() {
  if (mediaStream) {
    mediaStream.getTracks().forEach((track) => track.stop());
    mediaStream = null;
  }
  els.cameraVideo.srcObject = null;
}

function initAudio(session = currentRunSession || getActiveSession()) {
  if (!session.beepEnabled) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
  } catch {
    audioContext = null;
  }
}

function beep(frequency = 880, duration = 0.08, session = currentRunSession || getActiveSession()) {
  if (!session.beepEnabled || !audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.09, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function speakPrompt(phrase, session) {
  if (!session.speechEnabled || !('speechSynthesis' in window) || !phrase) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = 'de-DE';
    utterance.volume = session.speechVolume;
    utterance.rate = 1.02;
    utterance.pitch = 1.05;
    const voices = window.speechSynthesis.getVoices();
    const germanVoice = voices.find((voice) => /^de(-|_)/i.test(voice.lang)) || voices.find((voice) => /German|Deutsch/i.test(voice.name));
    if (germanVoice) utterance.voice = germanVoice;
    window.speechSynthesis.speak(utterance);
  } catch (error) {
    console.warn('Sprachausgabe nicht verfügbar:', error);
  }
}

async function runPosePrompt(session) {
  if (!session.promptEnabled) return;
  const phrases = parsePhrases(session.promptPhrases, DEFAULT_PROMPT_PHRASES);
  const phrase = pickDifferent(phrases, lastPromptPhrase);
  lastPromptPhrase = phrase;
  const animation = pickDifferent(['bounce', 'wiggle', 'pop', 'slide'], lastPromptAnimation);
  const position = pickDifferent(['top-left', 'top-right', 'center', 'bottom-left', 'bottom-right'], lastPromptPosition);
  lastPromptAnimation = animation;
  lastPromptPosition = position;

  els.posePromptText.textContent = phrase;
  els.posePrompt.className = `pose-prompt pose-${animation} pose-${position}`;
  speakPrompt(phrase, session);
  await wait(Math.round(session.promptSeconds * 1000));
  els.posePrompt.classList.add('hidden');
}

async function runCountdown(session = currentRunSession || getActiveSession()) {
  const seconds = Number(session.countdownSeconds) || 5;
  els.cameraHint.classList.add('hidden');
  for (let n = seconds; n > 0; n -= 1) {
    els.countdown.textContent = String(n);
    if (n <= 3) beep(n === 1 ? 1100 : 820, 0.1, session);
    await wait(1000);
  }
  els.countdown.textContent = '';
}
function cropForRatio(sourceWidth, sourceHeight, targetRatio) {
  const sourceRatio = sourceWidth / sourceHeight;
  if (sourceRatio > targetRatio) {
    const height = sourceHeight;
    const width = height * targetRatio;
    return { x: (sourceWidth - width) / 2, y: 0, width, height };
  }
  const width = sourceWidth;
  const height = width / targetRatio;
  return { x: 0, y: (sourceHeight - height) / 2, width, height };
}

async function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = url;
  });
}

async function getStillSource() {
  const track = mediaStream?.getVideoTracks()[0];
  if (track && 'ImageCapture' in window) {
    try {
      const blob = await new ImageCapture(track).takePhoto();
      return await createImageBitmap(blob, { imageOrientation: 'from-image' });
    } catch {
      // Fallback to the live video frame.
    }
  }
  return els.cameraVideo;
}

async function capturePhoto(session = currentRunSession || getActiveSession()) {
  const orientation = isPortrait() ? 'portrait' : 'landscape';
  const outputWidth = orientation === 'portrait' ? 2400 : 3200;
  const outputHeight = orientation === 'portrait' ? 3200 : 2400;
  const targetRatio = outputWidth / outputHeight;
  const source = await getStillSource();
  const sourceWidth = source.videoWidth || source.width;
  const sourceHeight = source.videoHeight || source.height;
  if (!sourceWidth || !sourceHeight) throw new Error('Das Kamerabild konnte nicht gelesen werden.');

  const crop = cropForRatio(sourceWidth, sourceHeight, targetRatio);
  const canvas = document.createElement('canvas');
  canvas.width = outputWidth;
  canvas.height = outputHeight;
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, outputWidth, outputHeight);

  if (source instanceof ImageBitmap) source.close();

  const overlaySource = await getOverlaySource(orientation, session);
  if (overlaySource) {
    try {
      const overlay = await loadImageFromUrl(overlaySource);
      ctx.drawImage(overlay, 0, 0, outputWidth, outputHeight);
    } finally {
      if (overlaySource.startsWith('blob:')) URL.revokeObjectURL(overlaySource);
    }
  }

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob((result) => result ? resolve(result) : reject(new Error('Das Foto konnte nicht gespeichert werden.')), 'image/jpeg', 0.94);
  });

  return { blob, orientation, width: outputWidth, height: outputHeight };
}

async function savePhotoRecord(photo, session = currentRunSession || getActiveSession()) {
  const record = {
    id: makeId(),
    blob: photo.blob,
    orientation: photo.orientation,
    width: photo.width,
    height: photo.height,
    createdAt: Date.now(),
    sessionId: session.id,
    sessionName: session.name,
    sessionSlug: session.slug,
    status: settings.uploadEnabled ? 'pending' : 'local',
    attempts: 0,
    url: '',
    path: ''
  };
  await dbPut('photos', record);
  await updateQueueInfo();
  return record;
}

function buildStoragePath(record) {
  const date = new Date(record.createdAt).toISOString().slice(0, 10);
  const sessionSlug = slugifySessionName(record.sessionSlug || record.sessionName || 'allgemein');
  return `${sessionSlug}/${date}/${record.id}.jpg`;
}

function supabaseConfigured() {
  return Boolean(settings.uploadEnabled && settings.supabaseUrl && settings.supabaseAnonKey && settings.supabaseBucket);
}

async function fetchWithTimeout(url, options, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function postWebhook(url, token, payload) {
  if (!url) return;
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetchWithTimeout(url, { method: 'POST', headers, body: JSON.stringify(payload) }, 15000);
  if (!response.ok) throw new Error(`Webhook-Fehler ${response.status}`);
}

async function uploadRecord(record) {
  if (!supabaseConfigured()) return null;
  const path = record.path || buildStoragePath(record);
  const encodedPath = path.split('/').map(encodeURIComponent).join('/');
  const bucket = encodeURIComponent(settings.supabaseBucket);
  const uploadUrl = `${settings.supabaseUrl}/storage/v1/object/${bucket}/${encodedPath}`;
  const response = await fetchWithTimeout(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: settings.supabaseAnonKey,
      'Content-Type': 'image/jpeg',
      'x-upsert': 'false'
    },
    body: record.blob
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Upload fehlgeschlagen (${response.status}) ${detail}`.trim());
  }

  const publicUrl = `${settings.supabaseUrl}/storage/v1/object/public/${bucket}/${encodedPath}`;
  const updated = { ...record, status: 'uploaded', url: publicUrl, path, uploadedAt: Date.now(), attempts: record.attempts + 1, lastError: '' };
  await dbPut('photos', updated);

  if (settings.backupEnabled && settings.backupWebhookUrl) {
    postWebhook(settings.backupWebhookUrl, settings.backupWebhookToken, {
      id: updated.id,
      path: updated.path,
      url: updated.url,
      createdAt: updated.createdAt,
      sessionId: updated.sessionId || '',
      sessionName: updated.sessionName || 'Allgemein',
      sessionSlug: updated.sessionSlug || 'allgemein'
    }).catch((error) => console.warn('Backup-Webhook:', error));
  }
  return updated;
}

async function uploadOne(record) {
  try {
    return await uploadRecord(record);
  } catch (error) {
    const updated = { ...record, status: 'pending', attempts: (record.attempts || 0) + 1, lastError: String(error.message || error) };
    await dbPut('photos', updated);
    throw error;
  } finally {
    updateQueueInfo();
  }
}

async function processUploadQueue() {
  if (uploadInProgress || !navigator.onLine || !supabaseConfigured()) return;
  uploadInProgress = true;
  try {
    const photos = (await dbGetAll('photos')).filter((p) => p.status !== 'uploaded').sort((a, b) => a.createdAt - b.createdAt);
    for (const photo of photos) {
      try {
        await uploadOne(photo);
      } catch {
        break;
      }
    }
  } finally {
    uploadInProgress = false;
    updateQueueInfo();
  }
}

function setQrUrl(url) {
  const session = currentRunSession || getActiveSession();
  currentUploadedUrl = url || '';
  if (!session.qrEnabled || !url) {
    els.qrBlock.classList.add('hidden');
    els.qrImage.removeAttribute('src');
    return;
  }
  els.qrImage.src = `https://quickchart.io/qr?size=320&margin=1&text=${encodeURIComponent(url)}`;
  els.photoLink.href = url;
  els.qrBlock.classList.remove('hidden');
}

function clearResultTimer() {
  if (resultTimerId) clearInterval(resultTimerId);
  resultTimerId = null;
  els.returnTimer.textContent = '';
}

function startResultTimer() {
  clearResultTimer();
  const session = currentRunSession || getActiveSession();
  let remaining = Number(session.resultSeconds) || 0;
  if (remaining <= 0) {
    els.returnTimer.textContent = 'Bleibt geöffnet, bis „Weiter“ gedrückt wird.';
    return;
  }
  els.returnTimer.textContent = `Zurück in ${remaining} Sekunden`;
  resultTimerId = setInterval(() => {
    remaining -= 1;
    if (remaining <= 0) {
      clearResultTimer();
      resetToStart();
      return;
    }
    els.returnTimer.textContent = `Zurück in ${remaining} Sekunden`;
  }, 1000);
}

async function prepareResultDistribution(record) {
  const session = currentRunSession || getActiveSession();
  els.qrBlock.classList.add('hidden');
  els.emailBlock.classList.toggle('hidden', !session.emailEnabled);
  els.printButton.classList.toggle('hidden', !session.printEnabled);
  els.shareButton.classList.toggle('hidden', !session.shareEnabled);
  els.emailInput.value = '';
  currentUploadedUrl = record.url || '';

  if (!settings.uploadEnabled) {
    els.uploadState.textContent = 'Lokal gespeichert';
    setQrUrl('');
    startResultTimer();
    return;
  }
  if (!supabaseConfigured()) {
    els.uploadState.textContent = 'Upload noch nicht eingerichtet – Foto bleibt lokal';
    setQrUrl('');
    startResultTimer();
    return;
  }
  if (!navigator.onLine) {
    els.uploadState.textContent = 'Offline – Upload steht in der Warteschlange';
    setQrUrl('');
    startResultTimer();
    return;
  }

  els.uploadState.textContent = 'Foto wird hochgeladen …';
  try {
    const uploaded = await uploadOne(record);
    currentPhoto = uploaded;
    els.uploadState.textContent = 'Foto hochgeladen';
    setQrUrl(uploaded.url);
  } catch (error) {
    els.uploadState.textContent = 'Upload später automatisch – Foto ist sicher lokal gespeichert';
    setQrUrl('');
    console.warn(error);
  }
  startResultTimer();
}

async function showResult(record) {
  stopCamera();
  currentPhoto = record;
  if (currentPhotoUrl) URL.revokeObjectURL(currentPhotoUrl);
  currentPhotoUrl = URL.createObjectURL(record.blob);
  els.resultPhoto.src = currentPhotoUrl;
  els.printImage.src = currentPhotoUrl;
  showScreen(els.resultScreen);
  await prepareResultDistribution(record);
}

async function beginSession() {
  if (kioskActive) await enterFullscreen();
  currentRunSession = { ...getActiveSession() };
  stopAttractMode();
  els.startButton.disabled = true;
  clearResultTimer();
  showScreen(els.cameraScreen);
  els.cameraHint.textContent = 'Kamera wird vorbereitet …';
  els.cameraHint.classList.remove('hidden');
  els.posePrompt.classList.add('hidden');
  els.countdown.textContent = '';
  initAudio(currentRunSession);
  await requestWakeLock();
  await updateCameraLayout();
  try {
    await startCamera();
    els.cameraHint.classList.add('hidden');
    await runPosePrompt(currentRunSession);
    await runCountdown(currentRunSession);
    els.flash.classList.remove('fire');
    void els.flash.offsetWidth;
    els.flash.classList.add('fire');
    beep(1300, 0.13, currentRunSession);
    const photo = await capturePhoto(currentRunSession);
    const record = await savePhotoRecord(photo, currentRunSession);
    await showResult(record);
  } catch (error) {
    stopCamera();
    currentRunSession = null;
    showScreen(els.startScreen);
    els.startStatus.textContent = error.message || 'Die Kamera konnte nicht gestartet werden.';
    await applySessionDesign();
  } finally {
    els.startButton.disabled = false;
  }
}
function resetToStart() {
  clearResultTimer();
  stopCamera();
  setQrUrl('');
  currentUploadedUrl = '';
  currentPhoto = null;
  els.resultPhoto.removeAttribute('src');
  els.printImage.removeAttribute('src');
  if (currentPhotoUrl) {
    URL.revokeObjectURL(currentPhotoUrl);
    currentPhotoUrl = '';
  }
  currentRunSession = null;
  showScreen(els.startScreen);
  applySessionDesign();
  updateQueueInfo();
  processUploadQueue();
}

async function sharePhoto() {
  if (!currentPhoto?.blob) return;
  clearResultTimer();
  const sessionSlug = slugifySessionName(currentPhoto.sessionSlug || currentPhoto.sessionName || 'allgemein');
  const file = new File([currentPhoto.blob], `${sessionSlug}-${currentPhoto.id}.jpg`, { type: 'image/jpeg' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title: currentPhoto.sessionName || 'Chaos-Crew-Foto', text: currentUploadedUrl ? `Foto: ${currentUploadedUrl}` : 'Dein Fotobox-Foto', files: [file] });
    } else if (currentUploadedUrl && navigator.share) {
      await navigator.share({ title: 'Chaos-Crew-Foto', url: currentUploadedUrl });
    } else if (currentUploadedUrl) {
      window.open(currentUploadedUrl, '_blank', 'noopener');
    } else {
      els.uploadState.textContent = 'Teilen wird von diesem Browser nicht unterstützt.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') els.uploadState.textContent = 'Teilen war nicht möglich.';
  } finally {
    startResultTimer();
  }
}

async function sendEmail() {
  const email = els.emailInput.value.trim();
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    els.uploadState.textContent = 'Bitte eine gültige E-Mail-Adresse eingeben.';
    return;
  }
  clearResultTimer();
  if (settings.emailWebhookUrl && currentUploadedUrl) {
    els.uploadState.textContent = 'E-Mail wird gesendet …';
    try {
      await postWebhook(settings.emailWebhookUrl, settings.emailWebhookToken, {
        email,
        photoUrl: currentUploadedUrl,
        photoId: currentPhoto?.id,
        createdAt: currentPhoto?.createdAt,
        sessionId: currentPhoto?.sessionId || '',
        sessionName: currentPhoto?.sessionName || 'Allgemein'
      });
      els.uploadState.textContent = 'E-Mail wurde versendet.';
      els.emailInput.value = '';
    } catch {
      els.uploadState.textContent = 'E-Mail konnte nicht versendet werden.';
    }
  } else if (currentUploadedUrl) {
    const subject = encodeURIComponent('Dein Chaos-Crew-Foto');
    const body = encodeURIComponent(`Hier kannst du dein Foto öffnen:\n${currentUploadedUrl}`);
    window.location.href = `mailto:${encodeURIComponent(email)}?subject=${subject}&body=${body}`;
  } else {
    els.uploadState.textContent = 'Für E-Mail wird ein hochgeladenes Foto oder ein E-Mail-Webhook benötigt.';
  }
  startResultTimer();
}

function printPhoto() {
  if (!currentPhotoUrl) return;
  clearResultTimer();
  window.print();
  setTimeout(startResultTimer, 600);
}

function openSettings() {
  if (kioskActive) return;
  applySettingsToForm();
  els.settingsMessage.textContent = '';
  els.settingsDialog.showModal();
}

async function buildSettingsCandidate() {
  const candidate = readSettingsFromForm();
  const newPin = els.kioskPinInput.value.trim();
  const warning = validateSettings(candidate, newPin);
  if (warning) return { candidate, newPin, warning };
  if (newPin) candidate.kioskPinHash = await hashPin(newPin);
  return { candidate, newPin, warning: '' };
}

async function saveSettingsFromDialog(event) {
  event.preventDefault();
  const { candidate, warning } = await buildSettingsCandidate();
  if (warning) {
    els.settingsMessage.textContent = warning;
    return;
  }
  settings = candidate;
  saveSettingsLocal();
  editingSessionId = settings.activeSessionId;
  updateActiveSessionLabel();
  await applySessionDesign();
  if (settings.keepAwakeEnabled) await requestWakeLock(); else await releaseWakeLock();
  clearPinField(els.kioskPinInput);
  els.settingsMessage.textContent = 'Gespeichert.';
  await updateQueueInfo();
  setTimeout(() => els.settingsDialog.close(), 300);
  processUploadQueue();
}

async function startKioskModeFromSettings() {
  const candidate = readSettingsFromForm();
  const newPin = els.kioskPinInput.value.trim();
  const warning = validateSettings(candidate, newPin);
  if (warning) {
    els.settingsMessage.textContent = warning;
    return;
  }
  if (!newPin && !candidate.kioskPinHash) {
    els.settingsMessage.textContent = 'Bitte zuerst eine PIN mit 4 bis 8 Ziffern festlegen.';
    return;
  }

  // Vollbild muss direkt aus dem Tastendruck heraus angefordert werden.
  kioskActive = true;
  localStorage.setItem('chaosCrewKioskActive', 'true');
  applyKioskState();
  armKioskHistoryGuard();
  if (els.settingsDialog.open) els.settingsDialog.close();
  await enterFullscreen();

  if (newPin) candidate.kioskPinHash = await hashPin(newPin);
  settings = candidate;
  saveSettingsLocal();
  editingSessionId = settings.activeSessionId;
  updateActiveSessionLabel();
  await applySessionDesign();
  await requestWakeLock();
  await updateQueueInfo();
}

async function unlockKiosk(event) {
  event.preventDefault();
  const pin = els.unlockPinInput.value.trim();
  if (!validPin(pin)) {
    els.unlockMessage.textContent = 'Bitte die 4- bis 8-stellige PIN eingeben.';
    return;
  }
  const enteredHash = await hashPin(pin);
  if (!settings.kioskPinHash || enteredHash !== settings.kioskPinHash) {
    els.unlockMessage.textContent = 'PIN ist nicht richtig.';
    els.unlockPinInput.select();
    return;
  }
  els.unlockDialog.close();
  await deactivateKioskMode();
  openSettings();
}

els.startButton.addEventListener('click', beginSession);
els.settingsButton.addEventListener('click', openSettings);
els.sessionSelect.addEventListener('change', async () => {
  syncEditingSessionToSettings();
  settings.activeSessionId = els.sessionSelect.value;
  editingSessionId = settings.activeSessionId;
  saveSettingsLocal();
  await applySessionToForm(getActiveSession());
  updateActiveSessionLabel();
  await applySessionDesign();
  els.settingsMessage.textContent = `Aktives Album: ${getActiveSession().name}`;
});
els.addSessionButton.addEventListener('click', addSessionFromSettings);
els.renameSessionButton.addEventListener('click', renameActiveSession);
els.deleteSessionButton.addEventListener('click', deleteActiveSession);
els.newSessionName.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addSessionFromSettings();
  }
});
els.backgroundMode.addEventListener('change', toggleCustomBackgroundFields);
els.backgroundFit.addEventListener('change', () => { syncEditingSessionToSettings(); saveSettingsLocal(); applySessionDesign(); });
els.backgroundPortraitFile.addEventListener('change', () => storeSessionAsset(els.backgroundPortraitFile, 'backgroundPortrait', els.backgroundPortraitName));
els.backgroundLandscapeFile.addEventListener('change', () => storeSessionAsset(els.backgroundLandscapeFile, 'backgroundLandscape', els.backgroundLandscapeName));
els.clearBackgroundButton.addEventListener('click', async () => {
  await clearSessionAssets(['backgroundPortrait', 'backgroundLandscape']);
  els.backgroundMode.value = 'default';
  syncEditingSessionToSettings();
  saveSettingsLocal();
  toggleCustomBackgroundFields();
  els.settingsMessage.textContent = 'Hintergrundbilder dieses Albums wurden entfernt.';
  await applySessionDesign();
});
els.overlayMode.addEventListener('change', toggleCustomOverlayFields);
els.overlayPortraitFile.addEventListener('change', () => storeSessionAsset(els.overlayPortraitFile, 'overlayPortrait', els.overlayPortraitName, true));
els.overlayLandscapeFile.addEventListener('change', () => storeSessionAsset(els.overlayLandscapeFile, 'overlayLandscape', els.overlayLandscapeName, true));
els.clearOverlayButton.addEventListener('click', async () => {
  await clearSessionAssets(['overlayPortrait', 'overlayLandscape']);
  els.overlayMode.value = 'none';
  syncEditingSessionToSettings();
  saveSettingsLocal();
  toggleCustomOverlayFields();
  els.settingsMessage.textContent = 'Eigene Rahmen dieses Albums wurden entfernt.';
});
els.speechVolume.addEventListener('input', () => { els.speechVolumeValue.textContent = `${els.speechVolume.value} %`; });
els.saveSettingsButton.addEventListener('click', saveSettingsFromDialog);
els.startKioskButton.addEventListener('click', startKioskModeFromSettings);
els.unlockButton.addEventListener('click', unlockKiosk);
els.resumeFullscreenButton.addEventListener('click', enterFullscreen);
els.unlockHotspot.addEventListener('pointerdown', beginUnlockHold);
els.unlockHotspot.addEventListener('pointerup', cancelUnlockHold);
els.unlockHotspot.addEventListener('pointercancel', cancelUnlockHold);
els.unlockHotspot.addEventListener('lostpointercapture', cancelUnlockHold);
els.unlockHotspot.addEventListener('contextmenu', (event) => event.preventDefault());
els.retryUploadsButton.addEventListener('click', async () => {
  settings = readSettingsFromForm();
  saveSettingsLocal();
  els.settingsMessage.textContent = navigator.onLine ? 'Upload wird erneut versucht …' : 'Noch offline – die Warteschlange bleibt erhalten.';
  await processUploadQueue();
  await updateQueueInfo();
});
els.nextButton.addEventListener('click', resetToStart);
els.shareButton.addEventListener('click', sharePhoto);
els.emailButton.addEventListener('click', sendEmail);
els.printButton.addEventListener('click', printPhoto);

window.addEventListener('popstate', () => {
  if (!kioskActive) return;
  history.pushState({ ...(history.state || {}), chaosCrewKioskGuard: true }, '', location.href);
  kioskHistoryGuardArmed = true;
  if (!document.fullscreenElement) {
    els.fullscreenRecovery.classList.remove('hidden');
  }
});

window.addEventListener('online', () => { updateQueueInfo(); processUploadQueue(); });
window.addEventListener('offline', updateQueueInfo);
let resizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    if (els.cameraScreen.classList.contains('active')) updateCameraLayout();
    if (els.startScreen.classList.contains('active')) applySessionDesign();
  }, 120);
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && settings.keepAwakeEnabled) requestWakeLock();
});
document.addEventListener('fullscreenchange', () => {
  if (!kioskActive) {
    els.fullscreenRecovery.classList.add('hidden');
    return;
  }
  if (document.fullscreenElement) {
    kioskWasFullscreen = true;
    els.fullscreenRecovery.classList.add('hidden');
  } else if (kioskWasFullscreen) {
    els.fullscreenRecovery.classList.remove('hidden');
  }
});

if ('serviceWorker' in navigator) {
  let serviceWorkerReloaded = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (serviceWorkerReloaded) return;
    serviceWorkerReloaded = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./sw.js?v=0.7', {
        updateViaCache: 'none'
      });
      await registration.update();
    } catch (error) {
      console.warn('Service Worker konnte nicht aktualisiert werden:', error);
    }
  });
}

(async function init() {
  if (kioskActive && !settings.kioskPinHash) {
    kioskActive = false;
    localStorage.removeItem('chaosCrewKioskActive');
  }
  armBlankPinField(els.kioskPinInput);
  armBlankPinField(els.unlockPinInput);
  applyKioskState();
  if (kioskActive) armKioskHistoryGuard();
  applySettingsToForm();
  updateActiveSessionLabel();
  await openDb();
  await migrateLegacyOverlayAssets();
  await applySessionDesign();
  await cleanupOldPhotos();
  await updateQueueInfo();
  processUploadQueue();
  if (kioskActive && settings.keepAwakeEnabled) requestWakeLock();
})();
