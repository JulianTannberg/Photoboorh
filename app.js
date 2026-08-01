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
  cameraFrame: $('cameraFrame'),
  cameraVideo: $('cameraVideo'),
  cameraOverlay: $('cameraOverlay'),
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
  countdownSeconds: $('countdownSeconds'),
  resultSeconds: $('resultSeconds'),
  beepEnabled: $('beepEnabled'),
  overlayMode: $('overlayMode'),
  customOverlayFields: $('customOverlayFields'),
  overlayPortraitFile: $('overlayPortraitFile'),
  overlayLandscapeFile: $('overlayLandscapeFile'),
  overlayPortraitName: $('overlayPortraitName'),
  overlayLandscapeName: $('overlayLandscapeName'),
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

const DEFAULT_SETTINGS = {
  countdownSeconds: 5,
  resultSeconds: 10,
  beepEnabled: true,
  overlayMode: 'builtin',
  qrEnabled: true,
  emailEnabled: false,
  printEnabled: false,
  shareEnabled: true,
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
let wakeLock = null;
let audioContext = null;
let uploadInProgress = false;
let kioskActive = localStorage.getItem('chaosCrewKioskActive') === 'true';
let unlockHoldTimer = null;
let unlockHoldStartedAt = 0;
let unlockTapCount = 0;
let unlockTapResetTimer = null;
let kioskWasFullscreen = false;

function loadSettings() {
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(localStorage.getItem('chaosCrewSettings') || '{}') };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettingsLocal() {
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
  els.unlockPinInput.value = '';
  els.unlockMessage.textContent = '';
  els.unlockDialog.showModal();
  setTimeout(() => els.unlockPinInput.focus(), 50);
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

function applySettingsToForm() {
  els.countdownSeconds.value = String(settings.countdownSeconds);
  els.resultSeconds.value = String(settings.resultSeconds);
  els.beepEnabled.checked = Boolean(settings.beepEnabled);
  els.overlayMode.value = settings.overlayMode;
  els.qrEnabled.checked = Boolean(settings.qrEnabled);
  els.emailEnabled.checked = Boolean(settings.emailEnabled);
  els.printEnabled.checked = Boolean(settings.printEnabled);
  els.shareEnabled.checked = Boolean(settings.shareEnabled);
  els.uploadEnabled.checked = Boolean(settings.uploadEnabled);
  els.supabaseUrl.value = settings.supabaseUrl;
  els.supabaseAnonKey.value = settings.supabaseAnonKey;
  els.supabaseBucket.value = settings.supabaseBucket;
  els.emailWebhookUrl.value = settings.emailWebhookUrl;
  els.emailWebhookToken.value = settings.emailWebhookToken;
  els.backupEnabled.checked = Boolean(settings.backupEnabled);
  els.backupWebhookUrl.value = settings.backupWebhookUrl;
  els.backupWebhookToken.value = settings.backupWebhookToken;
  els.kioskPinInput.value = '';
  els.kioskPinInput.placeholder = settings.kioskPinHash ? 'PIN ist gesetzt – leer lassen zum Beibehalten' : 'PIN festlegen (4–8 Ziffern)';
  toggleCustomOverlayFields();
  refreshOverlayNames();
}

function readSettingsFromForm() {
  return {
    countdownSeconds: Number(els.countdownSeconds.value),
    resultSeconds: Number(els.resultSeconds.value),
    beepEnabled: els.beepEnabled.checked,
    overlayMode: els.overlayMode.value,
    qrEnabled: els.qrEnabled.checked,
    emailEnabled: els.emailEnabled.checked,
    printEnabled: els.printEnabled.checked,
    shareEnabled: els.shareEnabled.checked,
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
  };
}

function validateSettings(candidate, newPin = '') {
  if (newPin && !validPin(newPin)) {
    return 'Die PIN muss aus 4 bis 8 Ziffern bestehen.';
  }
  if ((candidate.qrEnabled || candidate.emailEnabled) && !candidate.uploadEnabled && !candidate.emailWebhookUrl) {
    return 'Für QR-Code und direkten Link sollte der Online-Upload aktiviert sein. Teilen per Datei funktioniert trotzdem.';
  }
  if (candidate.uploadEnabled && (!candidate.supabaseUrl || !candidate.supabaseAnonKey || !candidate.supabaseBucket)) {
    return 'Für den Upload fehlen Supabase-URL, Anon Key oder Bucket.';
  }
  if (candidate.backupEnabled && !candidate.backupWebhookUrl) {
    return 'Für das Google-Fotos-Backup fehlt die Backup-Webhook-URL.';
  }
  return '';
}

function toggleCustomOverlayFields() {
  els.customOverlayFields.classList.toggle('hidden', els.overlayMode.value !== 'custom');
}

async function refreshOverlayNames() {
  const portrait = await dbGet('assets', 'overlayPortrait');
  const landscape = await dbGet('assets', 'overlayLandscape');
  els.overlayPortraitName.textContent = portrait ? portrait.name : 'Noch keine Datei gewählt';
  els.overlayLandscapeName.textContent = landscape ? landscape.name : 'Noch keine Datei gewählt';
}

async function storeOverlayFile(input, key, label) {
  const file = input.files?.[0];
  if (!file) return;
  if (file.type !== 'image/png') {
    els.settingsMessage.textContent = 'Bitte eine PNG-Datei auswählen.';
    input.value = '';
    return;
  }
  await dbPut('assets', { key, blob: file, name: file.name, savedAt: Date.now() });
  label.textContent = file.name;
  els.settingsMessage.textContent = 'PNG gespeichert.';
}

async function getOverlaySource(orientation) {
  if (settings.overlayMode === 'none') return '';
  if (settings.overlayMode === 'builtin') {
    return orientation === 'portrait' ? 'assets/overlay-chaos-portrait.png' : 'assets/overlay-chaos-landscape.png';
  }
  const asset = await dbGet('assets', orientation === 'portrait' ? 'overlayPortrait' : 'overlayLandscape');
  if (!asset?.blob) return '';
  return URL.createObjectURL(asset.blob);
}

async function updateCameraLayout() {
  const orientation = isPortrait() ? 'portrait' : 'landscape';
  els.cameraFrame.classList.toggle('portrait-frame', orientation === 'portrait');
  els.cameraFrame.classList.toggle('landscape-frame', orientation === 'landscape');

  if (cameraOverlayObjectUrl) {
    URL.revokeObjectURL(cameraOverlayObjectUrl);
    cameraOverlayObjectUrl = '';
  }
  const source = await getOverlaySource(orientation);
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
  try {
    if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
  } catch {
    wakeLock = null;
  }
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

function initAudio() {
  if (!settings.beepEnabled) return;
  try {
    audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
  } catch {
    audioContext = null;
  }
}

function beep(frequency = 880, duration = 0.08) {
  if (!settings.beepEnabled || !audioContext) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.09, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

async function runCountdown() {
  const seconds = Number(settings.countdownSeconds) || 5;
  els.cameraHint.classList.add('hidden');
  for (let n = seconds; n > 0; n -= 1) {
    els.countdown.textContent = String(n);
    if (n <= 3) beep(n === 1 ? 1100 : 820, 0.1);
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

async function capturePhoto() {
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

  const overlaySource = await getOverlaySource(orientation);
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

async function savePhotoRecord(photo) {
  const record = {
    id: makeId(),
    blob: photo.blob,
    orientation: photo.orientation,
    width: photo.width,
    height: photo.height,
    createdAt: Date.now(),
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
  return `${date}/${record.id}.jpg`;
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
      createdAt: updated.createdAt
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
  currentUploadedUrl = url || '';
  if (!settings.qrEnabled || !url) {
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
  let remaining = Number(settings.resultSeconds) || 0;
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
  els.qrBlock.classList.add('hidden');
  els.emailBlock.classList.toggle('hidden', !settings.emailEnabled);
  els.printButton.classList.toggle('hidden', !settings.printEnabled);
  els.shareButton.classList.toggle('hidden', !settings.shareEnabled);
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
  els.startButton.disabled = true;
  clearResultTimer();
  showScreen(els.cameraScreen);
  els.cameraHint.textContent = 'Kamera wird vorbereitet …';
  els.cameraHint.classList.remove('hidden');
  els.countdown.textContent = '';
  initAudio();
  await requestWakeLock();
  await updateCameraLayout();
  try {
    await startCamera();
    els.cameraHint.textContent = 'Gleich geht’s los …';
    await wait(450);
    await runCountdown();
    els.flash.classList.remove('fire');
    void els.flash.offsetWidth;
    els.flash.classList.add('fire');
    beep(1300, 0.13);
    const photo = await capturePhoto();
    const record = await savePhotoRecord(photo);
    await showResult(record);
  } catch (error) {
    stopCamera();
    showScreen(els.startScreen);
    els.startStatus.textContent = error.message || 'Die Kamera konnte nicht gestartet werden.';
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
  showScreen(els.startScreen);
  updateQueueInfo();
  processUploadQueue();
}

async function sharePhoto() {
  if (!currentPhoto?.blob) return;
  clearResultTimer();
  const file = new File([currentPhoto.blob], `chaos-crew-${currentPhoto.id}.jpg`, { type: 'image/jpeg' });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ title: 'Chaos-Crew-Foto', text: currentUploadedUrl ? `Foto: ${currentUploadedUrl}` : 'Dein Chaos-Crew-Foto', files: [file] });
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
        createdAt: currentPhoto?.createdAt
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
  els.kioskPinInput.value = '';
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
  if (els.settingsDialog.open) els.settingsDialog.close();
  await enterFullscreen();

  if (newPin) candidate.kioskPinHash = await hashPin(newPin);
  settings = candidate;
  saveSettingsLocal();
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
els.overlayMode.addEventListener('change', toggleCustomOverlayFields);
els.overlayPortraitFile.addEventListener('change', () => storeOverlayFile(els.overlayPortraitFile, 'overlayPortrait', els.overlayPortraitName));
els.overlayLandscapeFile.addEventListener('change', () => storeOverlayFile(els.overlayLandscapeFile, 'overlayLandscape', els.overlayLandscapeName));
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
window.addEventListener('online', () => { updateQueueInfo(); processUploadQueue(); });
window.addEventListener('offline', updateQueueInfo);
window.addEventListener('resize', () => {
  if (els.cameraScreen.classList.contains('active')) updateCameraLayout();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && els.cameraScreen.classList.contains('active')) requestWakeLock();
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
      const registration = await navigator.serviceWorker.register('./sw.js?v=0.4', {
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
  applyKioskState();
  applySettingsToForm();
  await openDb();
  await cleanupOldPhotos();
  await updateQueueInfo();
  processUploadQueue();
})();
