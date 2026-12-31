export const NEXO_APP_VERSION = '1.28.0';
export const ANDROID_BETA_RELEASE_URL =
  'https://github.com/dmartinez1995/nexo/releases/tag/android-beta';
export const ANDROID_BETA_APK_URL =
  'https://github.com/dmartinez1995/nexo/releases/download/android-beta/Nexo-beta.apk';

const UPDATE_CACHE_KEY = 'nexo_apk_update_check_v1';
const CACHE_TTL_MS = 30 * 60 * 1000;

export interface ApkUpdateStatus {
  hasUpdate: boolean;
  currentVersion: string;
  latestVersion: string | null;
  downloadUrl: string;
  releaseUrl: string;
  checkedAt: number;
}

interface CachedCheck {
  checkedAt: number;
  status: ApkUpdateStatus;
}

function parseSemver(ver: string | null | undefined): [number, number, number] | null {
  if (!ver) return null;
  const m = ver.match(/(\d+)\.(\d+)\.(\d+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

export function isNewerVersion(candidate: string | null | undefined, current: string): boolean {
  const c = parseSemver(candidate);
  const cur = parseSemver(current);
  if (!c || !cur) return false;
  for (let i = 0; i < 3; i++) {
    if (c[i] > cur[i]) return true;
    if (c[i] < cur[i]) return false;
  }
  return false;
}

export async function checkForApkUpdate(force = false): Promise<ApkUpdateStatus> {
  const fallback: ApkUpdateStatus = {
    hasUpdate: false,
    currentVersion: NEXO_APP_VERSION,
    latestVersion: null,
    downloadUrl: ANDROID_BETA_APK_URL,
    releaseUrl: ANDROID_BETA_RELEASE_URL,
    checkedAt: Date.now(),
  };

  if (!force) {
    try {
      const raw = window.localStorage.getItem(UPDATE_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw) as CachedCheck;
        if (cached && Date.now() - cached.checkedAt < CACHE_TTL_MS && cached.status) {
          return cached.status;
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  try {
    const res = await fetch(
      'https://api.github.com/repos/dmartinez1995/nexo/releases/tags/android-beta',
      { headers: { Accept: 'application/vnd.github+json' } }
    );
    if (!res.ok) return fallback;

    const data = (await res.json()) as {
      name?: string;
      body?: string;
      html_url?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    const versionMatch = `${data.name ?? ''} ${data.body ?? ''}`.match(/v?(\d+\.\d+\.\d+)/);
    const latestVersion = versionMatch ? versionMatch[1] : null;
    const apkAsset = data.assets?.find((a) => a.name?.endsWith('.apk'));
    const status: ApkUpdateStatus = {
      hasUpdate: isNewerVersion(latestVersion, NEXO_APP_VERSION),
      currentVersion: NEXO_APP_VERSION,
      latestVersion,
      downloadUrl: apkAsset?.browser_download_url ?? ANDROID_BETA_APK_URL,
      releaseUrl: data.html_url ?? ANDROID_BETA_RELEASE_URL,
      checkedAt: Date.now(),
    };

    try {
      window.localStorage.setItem(
        UPDATE_CACHE_KEY,
        JSON.stringify({ checkedAt: status.checkedAt, status })
      );
    } catch {
      // Ignore
    }
    return status;
  } catch {
    return fallback;
  }
}
