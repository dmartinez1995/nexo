import { useRef, useState } from 'react';
import {
  Download,
  Droplets,
  Moon,
  Percent,
  RotateCcw,
  Sun,
  Upload,
  Users,
} from 'lucide-react';
import { useNexo } from '../../context/useNexo';
import type { UserId } from '../../types/nexo';
import { Modal } from '../ui/Modal';

export function SettingsView() {
  const {
    state,
    updateUserName,
    updateSettings,
    updateCycle,
    exportBackup,
    importBackup,
    resetAllData,
    pushToast,
  } = useNexo();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [nameA, setNameA] = useState(state.users.A.name);
  const [nameB, setNameB] = useState(state.users.B.name);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSaveNames = () => {
    if (nameA.trim()) updateUserName('A', nameA);
    if (nameB.trim()) updateUserName('B', nameB);
    pushToast('Nombres guardados', { tone: 'success' });
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexo-copia-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Copia JSON descargada', { emoji: '💾', tone: 'success' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        importBackup(String(reader.result ?? ''));
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Error al importar el JSON', {
          tone: 'neutral',
          emoji: '⚠️',
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const splitA = state.settings.defaultSplitPercentA;
  const splitB = 100 - splitA;

  return (
    <div className="space-y-4">
      {/* Apariencia */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-cream-deep dark:bg-night-elevated flex items-center justify-center text-ink dark:text-[#F4EFEA]">
            {state.settings.darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
          </span>
          <div>
            <p className="text-[14px] font-bold text-ink dark:text-[#F4EFEA]">Modo oscuro</p>
            <p className="text-[11.5px] text-ink-soft dark:text-[#A89F95]">
              {state.settings.darkMode ? 'Activado (carbón cálido)' : 'Desactivado (arena suave)'}
            </p>
          </div>
        </div>
        <button
          id="dark-mode-toggle"
          type="button"
          role="switch"
          aria-checked={state.settings.darkMode}
          onClick={() => updateSettings({ darkMode: !state.settings.darkMode })}
          className={`w-12 h-7 rounded-full transition-colors p-0.5 flex items-center ${
            state.settings.darkMode ? 'bg-terracotta justify-end' : 'bg-line dark:bg-night-line justify-start'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-white shadow-sm block" />
        </button>
      </section>

      {/* Nombres de la pareja */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
          <Users className="w-4 h-4 text-sage" />
          Nombres
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-ink-soft mb-1">
              Usuario A ({state.users.A.roleLabel})
            </label>
            <input
              type="text"
              value={nameA}
              onChange={(e) => setNameA(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink-soft mb-1">
              Usuario B ({state.users.B.roleLabel})
            </label>
            <input
              type="text"
              value={nameB}
              onChange={(e) => setNameB(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13.5px] font-semibold text-ink dark:text-[#F4EFEA]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleSaveNames}
          className="w-full h-10 rounded-xl bg-ink dark:bg-[#F4EFEA] text-white dark:text-ink font-bold text-[13px]"
        >
          Guardar nombres
        </button>
      </section>

      {/* Reparto porcentual por defecto */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Percent className="w-4 h-4 text-terracotta" />
            Reparto proporcional
          </h3>
          <span className="text-[12.5px] font-extrabold text-terracotta tabular-nums">
            {splitA}% / {splitB}%
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={splitA}
          onChange={(e) => updateSettings({ defaultSplitPercentA: Number(e.target.value) })}
          aria-label="Porcentaje de Usuario A"
          className="w-full accent-terracotta"
        />

        <div className="flex justify-between text-[11.5px] font-medium text-ink-soft dark:text-[#A89F95]">
          <span>
            {state.users.A.name}: <strong className="text-ink dark:text-[#F4EFEA]">{splitA}%</strong>
          </span>
          <span>
            {state.users.B.name}: <strong className="text-ink dark:text-[#F4EFEA]">{splitB}%</strong>
          </span>
        </div>
        <p className="text-[11px] text-ink-soft dark:text-[#9C9288]">
          Se aplica a los nuevos gastos con reparto proporcional sin alterar el histórico.
        </p>
      </section>

      {/* Configuración del ciclo */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] flex items-center gap-2">
            <Droplets className="w-4 h-4 text-rose" />
            Sincronización de ciclo
          </h3>
          <input
            type="checkbox"
            checked={state.settings.cycle.enabled}
            onChange={(e) => updateCycle({ enabled: e.target.checked })}
            aria-label="Mostrar módulo de ciclo en Inicio"
            className="w-5 h-5 accent-rose"
          />
        </div>

        {state.settings.cycle.enabled && (
          <div className="space-y-3 pt-1">
            <div>
              <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                Quién registra el ciclo
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['A', 'B'] as UserId[]).map((uid) => (
                  <button
                    key={uid}
                    type="button"
                    onClick={() => updateCycle({ ownerId: uid })}
                    className={`h-9 rounded-xl text-[12.5px] font-bold border ${
                      state.settings.cycle.ownerId === uid
                        ? 'bg-rose-soft dark:bg-rose/20 border-rose text-rose'
                        : 'bg-cream dark:bg-night-elevated border-line dark:border-night-line text-ink-soft'
                    }`}
                  >
                    {state.users[uid].avatarEmoji} {state.users[uid].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                  Último periodo
                </label>
                <input
                  type="date"
                  value={state.settings.cycle.lastPeriodStart}
                  onChange={(e) => updateCycle({ lastPeriodStart: e.target.value })}
                  className="w-full h-10 px-2.5 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[12.5px] text-ink dark:text-[#F4EFEA]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-ink-soft mb-1">
                  Duración (días)
                </label>
                <input
                  type="number"
                  min={20}
                  max={45}
                  value={state.settings.cycle.cycleLength}
                  onChange={(e) =>
                    updateCycle({
                      cycleLength: Math.max(20, Math.min(45, Number(e.target.value) || 28)),
                    })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-cream dark:bg-night-elevated border border-line dark:border-night-line text-[13px] font-bold text-ink dark:text-[#F4EFEA]"
                />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Datos y copia de seguridad */}
      <section className="rounded-[26px] bg-white dark:bg-night-surface border border-line dark:border-night-line p-4 space-y-2.5">
        <h3 className="text-[14.5px] font-bold text-ink dark:text-[#F4EFEA] mb-1">
          Copia de seguridad local
        </h3>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="h-11 rounded-2xl bg-sage-soft dark:bg-sage/20 text-sage dark:text-[#9FD0C1] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-bold text-[12.5px] flex items-center justify-center gap-1.5"
          >
            <Upload className="w-4 h-4" />
            Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="w-full h-11 rounded-2xl bg-rose-soft/70 dark:bg-rose/15 text-rose font-bold text-[12.5px] flex items-center justify-center gap-1.5"
        >
          <RotateCcw className="w-4 h-4" />
          Resetear datos de prueba
        </button>

        <p className="text-[11px] text-ink-soft dark:text-[#9C9288] text-center pt-1">
          Los datos se guardan localmente en tu dispositivo (`localStorage`). Arquitectura lista para Supabase.
        </p>
      </section>

      <Modal
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        title="¿Resetear todos los datos?"
        subtitle="Se restaurarán los datos iniciales de ejemplo de Nexo"
      >
        <div className="flex gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => setResetConfirmOpen(false)}
            className="flex-1 h-11 rounded-2xl bg-cream-deep dark:bg-night-elevated text-ink dark:text-[#F4EFEA] font-semibold text-[13.5px]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              resetAllData();
              setResetConfirmOpen(false);
            }}
            className="flex-1 h-11 rounded-2xl bg-rose text-white font-bold text-[13.5px]"
          >
            Sí, resetear
          </button>
        </div>
      </Modal>
    </div>
  );
}
