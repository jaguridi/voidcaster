import { useEffect, useState } from 'react';
import { getPreferences, setPreferences } from '../../engine/preferences';
import { SoundFX } from '../../audio/SoundFX';
import { Sheet } from './Sheet';

export function openSettingsDialog() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('voidcaster:open-settings'));
}

const KEYS: Array<[string, string]> = [['1 a 9', 'elegir o jugar una carta'], ['Intro', 'confirmar'], ['Esc', 'cancelar'], ['Q', 'cambiar de objetivo'], ['W', 'usar el arma'], ['E', 'terminar el turno']];

export function Settings() {
  const [open, setOpen] = useState(false);
  const [prefs, update] = useState(getPreferences);

  useEffect(() => {
    const sync = () => {
      const next = getPreferences();
      update({ ...next });
      document.documentElement.dataset.motion = next.motion ? 'full' : 'reduced';
      SoundFX.setVolume(next.volume);
      SoundFX.setMusicVolume(next.music);
    };
    const show = () => setOpen(true);
    sync();
    window.addEventListener('voidcaster:preferences', sync);
    window.addEventListener('voidcaster:open-settings', show);
    return () => {
      window.removeEventListener('voidcaster:preferences', sync);
      window.removeEventListener('voidcaster:open-settings', show);
    };
  }, []);

  if (!open) return null;
  return (
    <Sheet title="Ajustes" narrow onClose={() => setOpen(false)}>
      <div className="settings">
        <label className="field"><span>Volumen general <b className="num">{Math.round(prefs.volume * 100)}%</b></span>
          <input type="range" min="0" max="1" step="0.05" value={prefs.volume} onChange={e => setPreferences({ volume: Number(e.target.value) })} /></label>
        <label className="field"><span>Música <b className="num">{Math.round(prefs.music * 100)}%</b></span>
          <input type="range" min="0" max="1" step="0.05" value={prefs.music} onChange={e => setPreferences({ music: Number(e.target.value) })} /></label>
        <label className="field">Velocidad de los combates
          <select value={prefs.speed} onChange={e => setPreferences({ speed: Number(e.target.value) })}><option value="1">Normal</option><option value="2">Rápida</option><option value="3">Muy rápida</option></select></label>
        <label className="check"><input type="checkbox" checked={prefs.motion} onChange={e => setPreferences({ motion: e.target.checked })} /><span>Animaciones y partículas</span></label>
        <label className="check"><input type="checkbox" checked={prefs.quickPlay} onChange={e => setPreferences({ quickPlay: e.target.checked })} /><span>Jugar cartas con un solo toque<small>Si está apagado, el primer toque muestra el resultado y el segundo la juega.</small></span></label>
        <h3>Teclado en combate</h3>
        <dl className="keys">{KEYS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <button className="link-btn" onClick={() => setPreferences({ prologue: true })} disabled={prefs.prologue}>{prefs.prologue ? 'Tu próxima incursión empezará por el prólogo' : 'Volver a jugar el prólogo en la próxima incursión'}</button>
      </div>
    </Sheet>
  );
}
