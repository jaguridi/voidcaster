import { useEffect, useRef, useState } from 'react';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { SoundFX } from '../../audio/SoundFX';

export function openSettingsDialog() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('voidcaster:open-settings'));
}

export function Settings({ hideTrigger = false }: { hideTrigger?: boolean }) {
  const [open, setOpen] = useState(false);
  const [prefs, update] = useState(getPreferences);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const sync = () => {
      const next = getPreferences();
      update({ ...next });
      document.documentElement.dataset.motion = next.motion ? 'full' : 'reduced';
      SoundFX.setVolume(next.volume);
    };
    const handleOpen = () => setOpen(true);
    sync();
    window.addEventListener('voidcaster:preferences', sync);
    window.addEventListener('voidcaster:open-settings', handleOpen);
    return () => {
      window.removeEventListener('voidcaster:preferences', sync);
      window.removeEventListener('voidcaster:open-settings', handleOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      if (dialog.current && !dialog.current.open) dialog.current.showModal();
    } else if (dialog.current?.open) {
      dialog.current.close();
    }
  }, [open]);

  return (
    <>
      {!hideTrigger && (
        <button
          className="settings-trigger"
          aria-label="Ajustes de audio y accesibilidad"
          onClick={() => setOpen(true)}
        >
          Ajustes
        </button>
      )}
      <dialog
        ref={dialog}
        onCancel={() => setOpen(false)}
        onClose={() => setOpen(false)}
        className="signal-dialog"
      >
        <div className="signal-label">Consola de operador</div>
        <h2>Ajustes</h2>
        <label>
          Volumen de audio <b>{Math.round(prefs.volume * 100)}%</b>
          <input
            aria-label="Volumen de audio"
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={prefs.volume}
            onChange={e => setPreferences({ volume: Number(e.target.value) })}
          />
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={prefs.motion}
            onChange={e => setPreferences({ motion: e.target.checked })}
          />
          <span>Animaciones y partículas</span>
        </label>
        <label className="toggle-row">
          <input
            type="checkbox"
            checked={prefs.quickPlay}
            onChange={e => setPreferences({ quickPlay: e.target.checked })}
          />
          <span>Ejecución rápida (1 clic en cartas no letales; pasa el cursor para previsualizar)</span>
        </label>
        <label>
          Velocidad de resolución
          <select
            value={prefs.speed}
            onChange={e => setPreferences({ speed: Number(e.target.value) })}
          >
            <option value="1">Normal</option>
            <option value="2">Rápida ×2</option>
            <option value="3">Rápida ×3</option>
          </select>
        </label>
        <p className="muted-copy">
          Atajos en combate: <b>1–9</b> seleccionar/ejecutar carta, <b>Enter</b> confirmar, <b>Esc</b> cancelar, <b>Q</b> cambiar objetivo, <b>W</b> arma, <b>E</b> fin de turno.
        </p>
        <button className="quiet-button" onClick={() => setPreferences({ tutorialSeen: false })}>
          Volver a mostrar guía táctica
        </button>
        <button className="signal-button" onClick={() => setOpen(false)}>
          Volver a la incursión
        </button>
      </dialog>
    </>
  );
}
