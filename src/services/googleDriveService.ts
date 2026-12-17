import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  User as FirebaseUser,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App singleton
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
export const auth = getAuth(app);

// Provider with Google Drive scope
const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');
// Force Google to prompt account chooser so user can select / switch account
provider.setCustomParameters({
  prompt: 'select_account',
});

// In-memory + sessionStorage access token cache (survives page reloads within browser session)
const OAUTH_SESSION_KEY = 'sim_gdrive_oauth_token';
let cachedAccessToken: string | null = null;
let cachedTokenExpiresAt = 0;
let isSigningIn = false;
let activeSignInPromise: Promise<{ user: FirebaseUser; accessToken: string }> | null = null;

const loadStoredSessionToken = (): { token: string; expiresAt: number } | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(OAUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed.token === 'string' &&
      parsed.token.length > 0 &&
      typeof parsed.expiresAt === 'number' &&
      parsed.expiresAt > Date.now() + 30_000
    ) {
      return { token: parsed.token, expiresAt: parsed.expiresAt };
    }
    window.sessionStorage.removeItem(OAUTH_SESSION_KEY);
  } catch {
    // Ignore storage read errors
  }
  return null;
};

// Hydrate once on module load
const initialStoredToken = loadStoredSessionToken();
if (initialStoredToken) {
  cachedAccessToken = initialStoredToken.token;
  cachedTokenExpiresAt = initialStoredToken.expiresAt;
}

export const isAuthPopupCancelledError = (error: any): boolean => {
  const code = error?.code || '';
  const message = error?.message || '';
  return (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request' ||
    code === 'auth/user-cancelled' ||
    message.includes('auth/popup-closed-by-user') ||
    message.includes('auth/cancelled-popup-request')
  );
};

export const isDriveApiDisabledError = (error: any): boolean => {
  const msg = String(error?.message || '');
  return (
    error?.code === 'drive/api-disabled' ||
    msg.includes('accessNotConfigured') ||
    msg.includes('drive.googleapis.com') ||
    msg.includes('API has not been used in project')
  );
};

export const formatGoogleAuthErrorMessage = (error: any): string => {
  const code = error?.code || '';
  const msg = String(error?.message || '');
  if (isAuthPopupCancelledError(error)) {
    return 'Jendela login Google ditutup sebelum proses selesai. Silakan klik kembali tombol login jika ingin melanjutkan.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Jendela login Google diblokir oleh browser. Harap izinkan popup untuk aplikasi ini lalu coba lagi.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain aplikasi belum diizinkan pada pengaturan Authorized Domains di Firebase Authentication.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
  }
  if (isDriveApiDisabledError(error)) {
    const urlMatch = msg.match(/https:\/\/console\.developers\.google\.com\/apis\/api\/drive\.googleapis\.com\/overview\?project=\d+/);
    const enableUrl =
      urlMatch?.[0] ||
      'https://console.developers.google.com/apis/api/drive.googleapis.com/overview';
    return `Google Drive API belum diaktifkan pada proyek Google Cloud Anda. Aktifkan Google Drive API di ${enableUrl} lalu tunggu beberapa menit dan coba kembali.`;
  }
  if (error?.code === 'drive/unauthorized' || msg.includes('401')) {
    return 'Sesi akses Google Drive telah berakhir. Silakan klik Hubungkan / Simpan ke Cloud untuk memperbarui izin.';
  }
  return error?.message || 'Gagal melakukan autentikasi dengan akun Google.';
};

export const SYNC_FILE_NAME = 'sim_inventory_cloud_sync.json';

export interface CloudDriveFileMeta {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
  description?: string;
}

export interface InventorySyncPayload {
  appName: string;
  appVersion: string;
  schemaVersion: number;
  lastUpdated: string;
  updatedBy: string;
  userEmail: string;
  device: string;
  data: {
    users: any[];
    categories: any[];
    units: any[];
    locations: any[];
    suppliers: any[];
    departments: any[];
    items: any[];
    stockIns: any[];
    stockOuts: any[];
    adjustments: any[];
    stockOpnames: any[];
    auditLogs: any[];
    orderRequests?: any[];
    purchaseOrders?: any[];
    sarpras?: any;
  };
}

/**
 * Detect client device name for multi-device sync traceability
 */
export const getDeviceName = (): string => {
  if (typeof window === 'undefined' || !navigator) return 'Perangkat Browser';
  const ua = navigator.userAgent;
  let os = 'Perangkat Lain';
  if (ua.indexOf('Win') !== -1) os = 'Windows PC';
  else if (ua.indexOf('Mac') !== -1) os = 'Mac / Apple';
  else if (ua.indexOf('Android') !== -1) os = 'HP / Tablet Android';
  else if (ua.indexOf('iPhone') !== -1 || ua.indexOf('iPad') !== -1) os = 'iPhone / iPad';
  else if (ua.indexOf('Linux') !== -1) os = 'Linux';

  let browser = 'Browser';
  if (ua.indexOf('Chrome') !== -1 && ua.indexOf('Edg') === -1) browser = 'Chrome';
  else if (ua.indexOf('Safari') !== -1 && ua.indexOf('Chrome') === -1) browser = 'Safari';
  else if (ua.indexOf('Firefox') !== -1) browser = 'Firefox';
  else if (ua.indexOf('Edg') !== -1) browser = 'Edge';

  return `${os} (${browser})`;
};

/**
 * Initialize Firebase Auth listener.
 */
export const initAuth = (
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
    const token = await getAccessToken();
    if (user && token) {
      if (onAuthSuccess) onAuthSuccess(user, token);
    } else if (!user && !isSigningIn) {
      setCachedAccessToken(null);
      if (onAuthFailure) onAuthFailure();
    }
  });
};

/**
 * Google Sign In with Drive access token acquisition
 */
export const googleSignIn = async (_forceAccountSelect = false): Promise<{ user: FirebaseUser; accessToken: string }> => {
  if (activeSignInPromise) {
    return activeSignInPromise;
  }

  activeSignInPromise = (async () => {
    try {
      isSigningIn = true;
      provider.setCustomParameters({
        prompt: 'select_account',
      });

      const result = await signInWithPopup(auth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error('Gagal mendapatkan token akses dari Google.');
      }

      setCachedAccessToken(credential.accessToken);
      return { user: result.user, accessToken: credential.accessToken };
    } catch (error: any) {
      if (!isAuthPopupCancelledError(error)) {
        console.error('Google Sign-in Error:', error);
      }
      throw error;
    } finally {
      isSigningIn = false;
      activeSignInPromise = null;
    }
  })();

  return activeSignInPromise;
};

/**
 * Switch Google Account: open Google account chooser without breaking popup user gesture
 */
export const switchGoogleAccount = async (): Promise<{ user: FirebaseUser; accessToken: string }> => {
  return googleSignIn(true);
};

/**
 * Retrieve cached token (in-memory or sessionStorage, if unexpired)
 */
export const getAccessToken = async (): Promise<string | null> => {
  if (cachedAccessToken && cachedTokenExpiresAt > Date.now() + 30_000) {
    return cachedAccessToken;
  }
  const stored = loadStoredSessionToken();
  if (stored) {
    cachedAccessToken = stored.token;
    cachedTokenExpiresAt = stored.expiresAt;
    return cachedAccessToken;
  }
  cachedAccessToken = null;
  cachedTokenExpiresAt = 0;
  return null;
};

export const hasValidAccessToken = (): boolean => {
  if (cachedAccessToken && cachedTokenExpiresAt > Date.now() + 30_000) {
    return true;
  }
  const stored = loadStoredSessionToken();
  if (stored) {
    cachedAccessToken = stored.token;
    cachedTokenExpiresAt = stored.expiresAt;
    return true;
  }
  return false;
};

/**
 * Set cached access token in memory & sessionStorage (55 minutes TTL)
 */
export const setCachedAccessToken = (token: string | null) => {
  cachedAccessToken = token;
  if (token) {
    cachedTokenExpiresAt = Date.now() + 55 * 60 * 1000;
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.setItem(
          OAUTH_SESSION_KEY,
          JSON.stringify({ token, expiresAt: cachedTokenExpiresAt })
        );
      } catch {
        // Ignore storage write errors
      }
    }
  } else {
    cachedTokenExpiresAt = 0;
    if (typeof window !== 'undefined') {
      try {
        window.sessionStorage.removeItem(OAUTH_SESSION_KEY);
      } catch {
        // Ignore storage removal errors
      }
    }
  }
};

/**
 * Logout from Firebase Auth and clear cached token
 */
export const logoutFromGoogle = async (): Promise<void> => {
  await signOut(auth);
  setCachedAccessToken(null);
};

/**
 * Search if the inventory backup file exists on the user's Google Drive
 */
export const findCloudSyncFile = async (
  token: string
): Promise<CloudDriveFileMeta | null> => {
  try {
    const query = encodeURIComponent(`name = '${SYNC_FILE_NAME}' and trashed = false`);
    const fields = encodeURIComponent('files(id, name, modifiedTime, size, description)');
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${query}&fields=${fields}&spaces=drive`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      console.error('Drive search error:', errText);
      const err: any = new Error(`Google Drive API error: ${res.status} - ${errText}`);
      if (res.status === 401) {
        setCachedAccessToken(null);
        err.code = 'drive/unauthorized';
      } else if (errText.includes('accessNotConfigured') || errText.includes('drive.googleapis.com')) {
        err.code = 'drive/api-disabled';
      }
      throw err;
    }

    const data = await res.json();
    if (data.files && data.files.length > 0) {
      return data.files[0] as CloudDriveFileMeta;
    }
    return null;
  } catch (err) {
    console.error('Error finding cloud sync file:', err);
    throw err;
  }
};

/**
 * Download inventory JSON content from Google Drive
 */
export const downloadCloudSyncFile = async (
  fileId: string,
  token: string
): Promise<InventorySyncPayload> => {
  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      const err: any = new Error(`Gagal mengunduh berkas dari Google Drive (Status: ${res.status}) - ${errText}`);
      if (errText.includes('accessNotConfigured') || errText.includes('drive.googleapis.com')) {
        err.code = 'drive/api-disabled';
      }
      throw err;
    }

    const json = await res.json();
    return json as InventorySyncPayload;
  } catch (err) {
    console.error('Error downloading cloud sync file:', err);
    throw err;
  }
};

/**
 * Save inventory payload to Google Drive (create new or update existing file)
 */
export const saveCloudSyncFile = async (
  payload: InventorySyncPayload,
  token: string,
  existingFileId?: string | null
): Promise<{ fileId: string; modifiedTime: string }> => {
  try {
    const boundary = '-------sim_inv_boundary_' + Date.now();
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const metadata = {
      name: SYNC_FILE_NAME,
      mimeType: 'application/json',
      description: `SIM Inventaris Data Sinkronisasi Multi-Device (Terakhir diperbarui oleh ${payload.updatedBy} di ${payload.device})`,
    };

    const multipartRequestBody =
      delimiter +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      JSON.stringify(metadata) +
      delimiter +
      'Content-Type: application/json\r\n\r\n' +
      JSON.stringify(payload, null, 2) +
      closeDelimiter;

    let targetFileId = existingFileId || null;
    if (!targetFileId) {
      const existing = await findCloudSyncFile(token);
      if (existing?.id) {
        targetFileId = existing.id;
      }
    }

    const uploadRequest = (fileId: string | null) =>
      fileId
        ? fetch(
            `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart&fields=id,name,modifiedTime`,
            {
              method: 'PATCH',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': `multipart/related; boundary=${boundary}`,
              },
              body: multipartRequestBody,
            }
          )
        : fetch(
            `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,modifiedTime`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': `multipart/related; boundary=${boundary}`,
              },
              body: multipartRequestBody,
            }
          );

    let res = await uploadRequest(targetFileId);

    // If cached fileId no longer exists on Drive (404), recreate cleanly
    if (res.status === 404 && targetFileId) {
      const found = await findCloudSyncFile(token);
      res = await uploadRequest(found?.id || null);
    }

    if (!res.ok) {
      const errText = await res.text();
      const err: any = new Error(`Gagal menyimpan ke Google Drive: ${res.status} - ${errText}`);
      if (res.status === 401) {
        setCachedAccessToken(null);
        err.code = 'drive/unauthorized';
      } else if (errText.includes('accessNotConfigured') || errText.includes('drive.googleapis.com')) {
        err.code = 'drive/api-disabled';
      }
      throw err;
    }

    const result = await res.json();
    return {
      fileId: result.id,
      modifiedTime: result.modifiedTime || new Date().toISOString(),
    };
  } catch (err) {
    console.error('Error saving to Google Drive:', err);
    throw err;
  }
};
