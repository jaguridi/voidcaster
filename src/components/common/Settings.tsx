import { useEffect, useRef, useState } from 'react';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { SoundFX } from '../../audio/SoundFX';

export function Settings() {
  const [open, setOpen] = useState(false);
  const [prefs, update] = useState(getPreferences);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const sync = () => { const next = getPreferences(); update({ ...next }); document.documentElement.dataset.motion = next.motion ? 'full' : 'reduced'; SoundFX.setVolume(next.volume); };
    sync(); window.addEventListener('voidcaster:preferences', sync);
    return () => window.removeEventListener('voidcaster:preferences', sync);
  }, []);
  useEffect(() => { if (open) dialog.current?.showModal(); else dialog.current?.close(); }, [open]);
  return <>
    <button className="settings-trigger" aria-label="Ajustes de audio y accesibilidad" onClick={() => setOpen(true)}>Ajustes</button>
    <dialog ref={dialog} onCancel={() => setOpen(false)} onClose={() => setOpen(false)} className="signal-dialog">
      <div className="signal-label">Consola de operador</div><h2>Ajustes</h2>
      <label>Volumen de audio <b>{Math.round(prefs.volume * 100)}%</b><input aria-label="Volumen de audio" type="range" min="0" max="1" step="0.05" value={prefs.volume} onChange={e => setPreferences({ volume: Number(e.target.value) })} /></label>
      <label className="toggle-row"><input type="checkbox" checked={prefs.motion} onChange={e => setPreferences({ motion: e.target.checked })} /> Animaciones y partículas</label>
      <label>Velocidad de resolución<select value={prefs.speed} onChange={e => setPreferences({ speed: Number(e.target.value) })}><option value="1">Normal</option><option value="2">Rápida ×2</option><option value="3">Rápida ×3</option></select></label>
      <p className="muted-copy">Las opciones se conservan en este dispositivo. Puedes ampliar la página con el navegador. Tab recorre los controles; Enter los activa; Esc cierra esta consola.</p>
      <button className="quiet-button" onClick={() => setPreferences({ tutorialSeen: false })}>Volver a mostrar guía táctica</button>
      <button className="signal-button" onClick={() => setOpen(false)}>Volver a la incursión</button>
    </dialog>
  </>;
}
