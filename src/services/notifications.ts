import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

/**
 * Capa de notificaciones desacoplada para Nexo:
 * - En Android nativo (Capacitor APK): usa `@capacitor/local-notifications`.
 * - En Web / iOS Safari PWA: usa Web Notification API + Service Worker (`showNotification`).
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/**
 * Detecta iPhone/iPad abierto en Safari normal (NO instalado en Pantalla de inicio),
 * donde Apple exige añadir la PWA primero para habilitar Web Push y notificaciones.
 */
export function isIosSafariNotStandalone(): boolean {
  if (typeof window === 'undefined' || isNativeApp()) return false;
  const ua = window.navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    Boolean((window.navigator as { standalone?: boolean }).standalone);
  return !isStandalone;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (isNativeApp()) return 'default';
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (isNativeApp()) {
    try {
      const current = await LocalNotifications.checkPermissions();
      if (current.display === 'granted') return 'granted';
      const req = await LocalNotifications.requestPermissions();
      return req.display === 'granted'
        ? 'granted'
        : req.display === 'denied'
        ? 'denied'
        : 'default';
    } catch {
      return 'denied';
    }
  }

  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return 'denied';
  }
}

/**
 * Envía una notificación local inmediata (nativa en Android APK o vía Service Worker en iOS/Android PWA).
 */
export async function sendLocalNotification(
  title: string,
  body: string,
  tag = 'nexo-general'
): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const perm = await requestNotificationPermission();
      if (perm !== 'granted') return false;
      const numericId = Math.floor((Date.now() + Math.random() * 1000) % 2_000_000_000);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: numericId,
            title,
            body,
            schedule: { at: new Date(Date.now() + 250) },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (getNotificationPermission() !== 'granted') return false;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: './icon-192.png',
          badge: './icon-192.png',
          tag,
        });
        return true;
      }
    }
    new Notification(title, { body, icon: './icon-192.png', tag });
    return true;
  } catch {
    return false;
  }
}
