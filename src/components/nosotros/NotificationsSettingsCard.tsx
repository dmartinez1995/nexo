import { Bell, Send, Smartphone } from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendLocalNotification,
} from '../../services/notifications';

export function NotificationsSettingsCard() {
  const { locale, state, updateNotificationPrefs, pushToast } = useNexo();
  const isEn = locale === 'en';
  const prefs = state.settings.notifications;
  const perm = getNotificationPermission();

  const handleToggleMaster = async (next: boolean) => {
    if (!next) {
      updateNotificationPrefs({ enabled: false });
      return;
    }
    const status = await requestNotificationPermission();
    if (status === 'granted') {
      updateNotificationPrefs({ enabled: true });
      pushToast(isEn ? 'Notifications enabled' : 'Notificaciones activadas', {
        emoji: '🔔',
        tone: 'success',
      });
    } else {
      updateNotificationPrefs({ enabled: true });
      pushToast(
        isEn
          ? 'Saved — active inside app (browser blocked pop-ups)'
          : 'Guardado — activo dentro de la app',
        { emoji: 'ℹ️', tone: 'neutral' }
      );
    }
  };

  const handleTest = async () => {
    const sent = await sendLocalNotification(
      'Nexo 💛',
      isEn
        ? 'Notifications are ready for future native app sync!'
        : '¡Los avisos están listos para la futura app móvil!'
    );
    pushToast(
      sent
        ? isEn
          ? 'Notification sent'
          : 'Notificación enviada'
        : isEn
        ? 'Test alert (in-app fallback)'
        : 'Aviso de prueba (dentro de la app)',
      { emoji: '🔔', tone: 'success' }
    );
  };

  return (
    <section
      id="notifications-settings-card"
      className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-amber-soft dark:bg-amber/20 text-[#9E6B18] dark:text-[#F2C97D] flex items-center justify-center shrink-0">
            <Bell className="w-5 h-5" />
          </span>
          <div>
            <p className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">
              {isEn ? 'Notifications' : 'Notificaciones y avisos'}
            </p>
            <p className="text-[11px] text-ink-soft dark:text-[#A89F95] flex items-center gap-1">
              <Smartphone className="w-3 h-3" />
              {isEn
                ? 'Ready for PWA Push & native app'
                : 'Preparado para app nativa (iOS / Android)'}
            </p>
          </div>
        </div>

        <button
          id="notif-master-toggle"
          type="button"
          role="switch"
          aria-checked={prefs.enabled}
          onClick={() => handleToggleMaster(!prefs.enabled)}
          className={`w-12 h-7 rounded-full transition-colors p-0.5 flex items-center shrink-0 ${
            prefs.enabled ? 'bg-amber justify-end' : 'bg-line dark:bg-night-line justify-start'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
        </button>
      </div>

      {prefs.enabled && (
        <div className="rounded-2xl bg-cream dark:bg-night-elevated p-3 space-y-2.5">
          {(
            [
              {
                key: 'shoppingAlerts',
                label: isEn ? 'Market & shopping updates' : 'Cambios en el Mercado',
                emoji: '🛒',
              },
              {
                key: 'careReminders',
                label: isEn ? 'Pets & kids reminders' : 'Cuidados (mascotas e hijos)',
                emoji: '🐾',
              },
              {
                key: 'cycleAlerts',
                label: isEn ? 'Cycle phase updates' : 'Cambios de fase del ciclo',
                emoji: '🌙',
              },
              {
                key: 'questionPrompts',
                label: isEn ? 'Couple trivia prompts' : 'Preguntas periódicas',
                emoji: '💬',
              },
              {
                key: 'planReminders',
                label: isEn ? 'Upcoming plans & matches' : 'Planes próximos y Matches',
                emoji: '🎉',
              },
            ] as const
          ).map((item) => (
            <label key={item.key} className="flex items-center justify-between gap-2 cursor-pointer">
              <span className="text-[12.5px] font-semibold text-ink dark:text-[#E7E0D8]">
                {item.emoji} {item.label}
              </span>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={(e) => updateNotificationPrefs({ [item.key]: e.target.checked })}
                className="w-4 h-4 accent-terracotta"
              />
            </label>
          ))}

          {prefs.questionPrompts && (
            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-line/60 dark:border-night-line">
              <span className="text-[11.5px] font-semibold text-ink-soft dark:text-night-muted">
                {isEn ? 'Question frequency' : 'Frecuencia de preguntas'}
              </span>
              <div className="flex gap-1">
                {[1, 3, 7].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => updateNotificationPrefs({ questionFrequencyDays: days })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                      prefs.questionFrequencyDays === days
                        ? 'bg-terracotta text-white border-terracotta'
                        : 'bg-white dark:bg-night-surface border-line dark:border-night-line text-ink-soft'
                    }`}
                  >
                    {days}d
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-1.5">
            <span className="text-[10.5px] text-ink-soft">
              {perm === 'granted'
                ? isEn
                  ? 'System permission: granted'
                  : 'Permiso del móvil: activo'
                : isEn
                ? 'In-app fallback active'
                : 'Respaldo en app activo'}
            </span>
            <button
              type="button"
              onClick={handleTest}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-night-surface border border-line dark:border-night-line text-[11.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-1"
            >
              <Send className="w-3 h-3" />
              {isEn ? 'Test alert' : 'Probar aviso'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
