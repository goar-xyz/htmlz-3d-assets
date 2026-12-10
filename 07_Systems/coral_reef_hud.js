import { Script } from 'playcanvas';

/**
 * Minimalist DOM HUD overlay for Coral Reef (dive-in hint, mute toggle, touch controls).
 */
export class CoralReefHud extends Script {
  static scriptName = 'coralReefHud';

  _root = null;
  _hint = null;
  _audio = null;

  initialize() {
    if (typeof document === 'undefined') return;
    const cfg = this.app.root.findByName('ConfigSystem')?.script?.coralReefConfig;
    if (cfg && cfg.flags && cfg.flags.hud === false) return;

    this._audio = this.app.root.findByName('AudioSystem')?.script?.coralReefAudioLive || null;
    const camera = this.app.root.findByName('Camera');
    const swimmer = camera?.script?.coralReefSwimmer || null;

    const root = document.createElement('div');
    root.className = 'coral-reef-hud';
    root.style.cssText = 'position:fixed;inset:0;pointer-events:none;font-family:system-ui,sans-serif;z-index:20;';

    const hint = document.createElement('div');
    hint.style.cssText = 'position:absolute;bottom:28px;left:50%;transform:translateX(-50%);padding:10px 18px;border-radius:999px;background:rgba(8,28,44,0.68);color:#e6f6ff;font-size:13px;backdrop-filter:blur(8px);transition:opacity 0.5s;';
    hint.innerHTML = '<b>Click to dive in</b> · WASD swim · Space up · C down · Shift boost';
    root.appendChild(hint);

    const soundBtn = document.createElement('button');
    soundBtn.type = 'button';
    soundBtn.style.cssText = 'pointer-events:auto;position:absolute;top:16px;right:16px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,0.25);background:rgba(8,28,44,0.65);color:#fff;cursor:pointer;font-size:16px;';
    const syncLabel = () => {
      const muted = this._audio ? this._audio.muted : false;
      soundBtn.textContent = muted ? '🔇' : '🔊';
      soundBtn.title = muted ? 'Sound off (M)' : 'Sound on (M)';
    };
    syncLabel();
    soundBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._audio?.toggle();
      syncLabel();
      soundBtn.blur();
    });
    root.appendChild(soundBtn);

    if (swimmer) {
      swimmer.on((type) => {
        if (type === 'gesture') {
          hint.style.opacity = '0';
        }
      });
    }

    this._onKeyDown = (e) => {
      if (e.code === 'KeyM' && !e.repeat) {
        this._audio?.toggle();
        syncLabel();
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    document.body.appendChild(root);
    this._root = root;
    this._hint = hint;
  }

  onDestroy() {
    if (typeof window !== 'undefined' && this._onKeyDown) {
      window.removeEventListener('keydown', this._onKeyDown);
    }
    this._root?.remove();
  }
}
