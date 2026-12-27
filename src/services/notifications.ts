/**
 * Capa de notificaciones desacoplada para Nexo.
 * Hoy usa la Web Notification API del navegador/PWA con respaldo visual en app (toasts).
 * Cuando Nexo pase a app nativa (Capacitor / iOS / Android), solo se cambia la implementación
 * interna por `@capacitor/local-notifications` o `@capacitor/push-notifications`.
 */

export type NotificationPermissionState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getNotificationPermission(): NotificationPermissionState {
  if (typeof window === 'undefined' || typeof Notification === 'undefined') {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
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

export function isInstalledPWA(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * Envía una notificación local inmediata (usando Service Worker si está disponible para Android/iOS PWA).
 */
export async function sendLocalNotification(
  title: string,
  body: string,
  tag = 'nexo-general'
): Promise<boolean> {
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
