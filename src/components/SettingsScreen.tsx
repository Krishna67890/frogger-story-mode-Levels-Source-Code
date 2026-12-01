import React, { useEffect, useState } from 'react';
import { audioManager } from '../game/audioManager';
import { DEFAULT_CONTROLS, formatKeyCode } from '../game/constants';
import { saveManager } from '../game/saveManager';
import type {
  BindableAction,
  ControlMode,
  Difficulty,
  Handedness,
  SaveData,
  TouchControlSettings,
} from '../game/types';

type TabName = 'Graphics' | 'Audio' | 'Gameplay' | 'Controls' | 'Accessibility';
const TABS: TabName[] = ['Graphics', 'Audio', 'Gameplay', 'Controls', 'Accessibility'];

interface SettingsScreenProps {
  onBack: () => void;
  initialTab?: TabName;
}

const BINDABLE_LABELS: { action: BindableAction; label: string }[] = [
  { action: 'ui_left', label: 'MOVE LEFT' },
  { action: 'ui_right', label: 'MOVE RIGHT' },
  { action: 'ui_up', label: 'MOVE UP / HOP FORWARD' },
  { action: 'ui_down', label: 'MOVE DOWN' },
  { action: 'ui_accept', label: 'FIRE / CONFIRM' },
  { action: 'ui_cancel', label: 'BACK / PAUSE' },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({ onBack, initialTab = 'Graphics' }) => {
  const [tab, setTab] = useState<TabName>(initialTab);
  const [data, setData] = useState<SaveData>(() => ({ ...saveManager.getData() }));
  const [bindTarget, setBindTarget] = useState<BindableAction | null>(null);

  useEffect(() => {
    const unsub = saveManager.subscribe(() => {
      setData({ ...saveManager.getData() });
    });
    return unsub;
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (bindTarget) {
        e.preventDefault();
        saveManager.rebindAction(bindTarget, e.code);
        setBindTarget(null);
        return;
      }
      if (e.code === 'Escape') {
        audioManager.playNamedSfx('click');
        onBack();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bindTarget, onBack]);

  const update = (patch: Partial<SaveData>) => {
    saveManager.update(patch);
    audioManager.applyVolumes();
  };

  const updateTouch = (patch: Partial<TouchControlSettings>) => {
    saveManager.updateTouchControls(patch);
  };

  const toggleFullscreen = (checked: boolean) => {
    update({ fullscreen: checked, borderless: checked ? false : data.borderless });
    if (checked && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!checked && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const tc = data.touch_controls;

  return (
    <div className="w-full h-full bg-[#080d1f] flex flex-col items-center px-2.5 sm:px-4 py-2 sm:py-3 overflow-hidden safe-area-root">
      <h1 className="font-ui text-lg sm:text-2xl font-bold text-[#66ffbf] mb-1.5 text-center shrink-0">
        SETTINGS
      </h1>

      <div className="grid grid-cols-5 gap-1 sm:gap-2 mb-2 w-full max-w-3xl shrink-0">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              audioManager.playNamedSfx('click');
              setBindTarget(null);
              setTab(t);
            }}
            className={`h-7 sm:h-8 px-1 rounded-[12px] border-2 font-ui text-[10px] sm:text-xs font-bold text-[#0d141f] truncate transition-transform hover:scale-[1.02] cursor-pointer ${
              tab === t
                ? 'bg-[#66ffbf] border-[#b3ffdf]'
                : 'bg-[#4dd9ff] hover:bg-[#7ae3ff] border-[#99ebff]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="flex-1 w-full max-w-3xl rounded-2xl border-2 border-[#4d99ff]/35 bg-[#141f38]/70 p-3 sm:p-5 overflow-y-auto shadow-2xl">
        {tab === 'Graphics' && (
          <div className="space-y-4">
            <ToggleRow label="FULLSCREEN" checked={data.fullscreen} onChange={toggleFullscreen} />
            <ToggleRow
              label="BORDERLESS"
              checked={data.borderless}
              onChange={(v) => update({ borderless: v, fullscreen: v ? false : data.fullscreen })}
            />
            <ToggleRow label="V-SYNC" checked={data.vsync} onChange={(v) => update({ vsync: v })} />
            <SliderRow
              label="BRIGHTNESS"
              value={data.brightness}
              min={0.5}
              max={1.5}
              step={0.05}
              onChange={(v) => update({ brightness: v })}
            />
            <SliderRow
              label="UI SCALE"
              value={data.ui_scale}
              min={0.8}
              max={1.5}
              step={0.05}
              onChange={(v) => update({ ui_scale: v })}
            />
            <OptionRow
              label="FPS LIMIT"
              value={String(data.fps_limit)}
              options={['30', '60', '120', '144', '240'].map((fps) => ({
                value: fps,
                label: `${fps} FPS`,
              }))}
              onChange={(v) => update({ fps_limit: Number(v) })}
            />
          </div>
        )}

        {tab === 'Audio' && (
          <div className="space-y-4">
            <ToggleRow
              label="MUSIC ENABLED"
              checked={data.music_enabled !== false}
              onChange={(v) => update({ music_enabled: v })}
            />
            <ToggleRow
              label="SFX ENABLED"
              checked={data.sfx_enabled !== false}
              onChange={(v) => update({ sfx_enabled: v })}
            />
            <SliderRow
              label="MASTER VOLUME"
              value={data.master_volume}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ master_volume: v })}
            />
            <SliderRow
              label="MUSIC VOLUME"
              value={data.music_volume}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ music_volume: v })}
            />
            <SliderRow
              label="SFX VOLUME"
              value={data.sfx_volume}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ sfx_volume: v })}
            />
            <SliderRow
              label="AMBIENT VOLUME"
              value={data.ambient_volume}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => update({ ambient_volume: v })}
            />
            <ToggleRow label="MUTE ALL" checked={data.mute} onChange={(v) => update({ mute: v })} />
          </div>
        )}

        {tab === 'Gameplay' && (
          <div className="space-y-4">
            <OptionRow
              label="DIFFICULTY"
              value={String(data.difficulty)}
              options={[
                { value: '0', label: 'EASY' },
                { value: '1', label: 'NORMAL' },
                { value: '2', label: 'HARD' },
                { value: '3', label: 'EXPERT' },
              ]}
              onChange={(v) => update({ difficulty: Number(v) as Difficulty })}
            />
            <ToggleRow
              label="CAMERA SHAKE"
              checked={data.camera_shake}
              onChange={(v) => update({ camera_shake: v })}
            />
            <ToggleRow
              label="AUTO SAVE"
              checked={data.auto_save}
              onChange={(v) => update({ auto_save: v })}
            />
            <ToggleRow
              label="TUTORIAL"
              checked={data.tutorial}
              onChange={(v) => update({ tutorial: v })}
            />
            <ToggleRow
              label="HUD VISIBLE"
              checked={data.hud_visible}
              onChange={(v) => update({ hud_visible: v })}
            />
          </div>
        )}

        {tab === 'Controls' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#4dff99]/30 bg-[#0b1326]/70 p-4 space-y-3">
              <div className="font-ui text-sm font-bold text-[#66ffbf]">
                TOUCH &amp; COMBAT CONTROLS
              </div>

              <OptionRow
                label="CONTROL MODE"
                value={tc.control_mode}
                options={[
                  { value: 'combined', label: 'JOYSTICK + SWIPE + FIRE' },
                  { value: 'joystick', label: '360° VIRTUAL JOYSTICK' },
                  { value: 'buttons', label: 'DIRECTIONAL BUTTONS' },
                  { value: 'swipe', label: 'SCREEN SWIPE + FIRE' },
                ]}
                onChange={(v) => updateTouch({ control_mode: v as ControlMode })}
              />

              <OptionRow
                label="HANDEDNESS"
                value={tc.handedness}
                options={[
                  { value: 'right', label: 'RIGHT-HANDED (MOVE L / FIRE R)' },
                  { value: 'left', label: 'LEFT-HANDED (FIRE L / MOVE R)' },
                ]}
                onChange={(v) => updateTouch({ handedness: v as Handedness })}
              />

              <ToggleRow
                label="SHOOTING BUTTON"
                checked={tc.shoot_enabled}
                onChange={(v) => updateTouch({ shoot_enabled: v })}
              />
              <ToggleRow
                label="FLOATING JOYSTICK"
                checked={tc.joystick_floating}
                onChange={(v) => updateTouch({ joystick_floating: v })}
              />
              <ToggleRow
                label="DUAL-STICK AIM"
                checked={tc.dual_stick_aim}
                onChange={(v) => updateTouch({ dual_stick_aim: v })}
              />
              <ToggleRow
                label="VIBRATION FEEDBACK"
                checked={tc.vibration_enabled}
                onChange={(v) => updateTouch({ vibration_enabled: v })}
              />

              <SliderRow
                label="BUTTON / STICK SIZE"
                value={tc.button_size}
                min={0.7}
                max={1.5}
                step={0.05}
                onChange={(v) => updateTouch({ button_size: v })}
              />
              <SliderRow
                label="CONTROL OPACITY"
                value={tc.button_opacity}
                min={0.3}
                max={1.0}
                step={0.05}
                onChange={(v) => updateTouch({ button_opacity: v })}
              />
              <SliderRow
                label="JOYSTICK SENSITIVITY"
                value={tc.joystick_sensitivity}
                min={0.5}
                max={1.8}
                step={0.05}
                onChange={(v) => updateTouch({ joystick_sensitivity: v })}
              />
              <SliderRow
                label="MOVEMENT SPEED"
                value={tc.move_speed_scale}
                min={0.7}
                max={1.5}
                step={0.05}
                onChange={(v) => updateTouch({ move_speed_scale: v })}
              />
              <SliderRow
                label="FIRE RATE SENSITIVITY"
                value={tc.fire_sensitivity}
                min={0.6}
                max={1.5}
                step={0.05}
                onChange={(v) => updateTouch({ fire_sensitivity: v })}
              />
              <SliderRow
                label="SWIPE THRESHOLD"
                value={tc.swipe_sensitivity / 44}
                min={0.32}
                max={1.0}
                step={0.04}
                onChange={(v) => updateTouch({ swipe_sensitivity: Math.round(v * 44) })}
              />

              {/* Control Position Customizer */}
              <div className="pt-2 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-ui text-xs text-[#ffd94d]">
                    CUSTOMIZE CONTROL POSITIONS (X / Y OFFSET)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      audioManager.playNamedSfx('click');
                      updateTouch({
                        move_offset_x: 0,
                        move_offset_y: 0,
                        fire_offset_x: 0,
                        fire_offset_y: 0,
                      });
                    }}
                    className="px-3 py-1 rounded-lg bg-[#4dd9ff]/20 border border-[#4dd9ff]/40 font-ui text-[11px] text-[#99ebff] cursor-pointer"
                  >
                    CENTER POSITIONS
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-ui">
                  <div className="rounded-xl bg-[#080f1f]/70 p-2.5 space-y-1.5 border border-white/10">
                    <div className="text-[#66ffbf]">MOVE CONTROL OFFSET</div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#99b3ff]">X: {tc.move_offset_x}px</span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={4}
                        value={tc.move_offset_x}
                        onChange={(e) => updateTouch({ move_offset_x: Number(e.target.value) })}
                        className="w-28 accent-[#66ffbf]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#99b3ff]">Y: {tc.move_offset_y}px</span>
                      <input
                        type="range"
                        min={-80}
                        max={40}
                        step={4}
                        value={tc.move_offset_y}
                        onChange={(e) => updateTouch({ move_offset_y: Number(e.target.value) })}
                        className="w-28 accent-[#66ffbf]"
                      />
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#080f1f]/70 p-2.5 space-y-1.5 border border-white/10">
                    <div className="text-[#f472b6]">FIRE BUTTON OFFSET</div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#99b3ff]">X: {tc.fire_offset_x}px</span>
                      <input
                        type="range"
                        min={-80}
                        max={80}
                        step={4}
                        value={tc.fire_offset_x}
                        onChange={(e) => updateTouch({ fire_offset_x: Number(e.target.value) })}
                        className="w-28 accent-[#f472b6]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#99b3ff]">Y: {tc.fire_offset_y}px</span>
                      <input
                        type="range"
                        min={-80}
                        max={40}
                        step={4}
                        value={tc.fire_offset_y}
                        onChange={(e) => updateTouch({ fire_offset_y: Number(e.target.value) })}
                        className="w-28 accent-[#f472b6]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  saveManager.resetTouchControls();
                }}
                className="w-full h-9 rounded-xl border border-[#ffd94d]/50 bg-[#ffd94d]/15 hover:bg-[#ffd94d]/25 font-ui text-xs font-bold text-[#ffd94d] cursor-pointer"
              >
                RESET TOUCH CONTROL DEFAULTS
              </button>
            </div>

            <div className="rounded-2xl border border-[#4d99ff]/25 bg-[#0b1326]/55 p-4 space-y-2.5">
              <p className="font-ui text-xs text-center text-[#b3bfff]/90 mb-2">
                KEYBOARD &amp; GAMEPAD &bull; SPACE / F / CLICK = SHOOT &bull; LEFT STICK = MOVE
              </p>
              {BINDABLE_LABELS.map(({ action, label }) => {
                const current = data.controls[action] ?? DEFAULT_CONTROLS[action][0];
                const isWaiting = bindTarget === action;
                return (
                  <div key={action} className="flex items-center justify-between gap-4">
                    <span className="font-ui text-sm text-[#bfd1ff]">{label}</span>
                    <button
                      type="button"
                      onClick={() => setBindTarget(action)}
                      className={`w-44 h-8 rounded-[14px] border-2 font-ui text-xs font-bold cursor-pointer ${
                        isWaiting
                          ? 'bg-[#ffe666] border-[#fff2b3] text-[#050d1a]'
                          : 'bg-[#4dd9ff] border-[#99ebff] text-[#050d1a]'
                      }`}
                    >
                      {isWaiting ? 'PRESS A KEY...' : formatKeyCode(current)}
                    </button>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  audioManager.playNamedSfx('click');
                  saveManager.resetControls();
                  setBindTarget(null);
                }}
                className="mt-2 w-full h-9 rounded-[16px] border-2 border-[#ffeb99] bg-[#ffd94d] hover:bg-[#ffe37a] font-ui text-sm font-bold text-[#050d1a] cursor-pointer"
              >
                RESET DEFAULT KEYBOARD CONTROLS
              </button>
            </div>
          </div>
        )}

        {tab === 'Accessibility' && (
          <div className="space-y-4">
            <ToggleRow
              label="COLOR BLIND MODE"
              checked={data.color_blind}
              onChange={(v) => update({ color_blind: v })}
            />
            <ToggleRow
              label="LARGER TEXT"
              checked={data.larger_text}
              onChange={(v) => update({ larger_text: v })}
            />
            <ToggleRow
              label="HIGH CONTRAST"
              checked={data.high_contrast}
              onChange={(v) => update({ high_contrast: v })}
            />
            <ToggleRow
              label="REDUCE MOTION"
              checked={data.reduce_motion}
              onChange={(v) => update({ reduce_motion: v })}
            />
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          audioManager.playNamedSfx('click');
          onBack();
        }}
        className="mt-2.5 shrink-0 w-36 sm:w-44 h-8.5 sm:h-9.5 rounded-[16px] border-2 border-[#99ebff] bg-[#4dd9ff] hover:bg-[#7ae3ff] font-ui text-sm sm:text-base font-bold text-[#0d141f] shadow-md transition-transform hover:scale-105 active:scale-95 cursor-pointer"
      >
        BACK
      </button>
    </div>
  );
};

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="font-ui text-xs sm:text-sm text-[#bfd1ff] font-medium">{label}</span>
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-16 h-7 rounded-full border-2 font-ui text-[10px] font-bold transition-colors cursor-pointer shrink-0 ${
        checked
          ? 'bg-[#4dff99] border-[#99ffcc] text-[#050d1a]'
          : 'bg-[#1f2947] border-[#4d6699] text-[#bfd1ff]'
      }`}
    >
      {checked ? 'ON' : 'OFF'}
    </button>
  </div>
);

const SliderRow: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step, onChange }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="font-ui text-xs sm:text-sm text-[#bfd1ff] font-medium">{label}</span>
    <div className="flex items-center gap-2 shrink-0">
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-32 sm:w-40 accent-[#4dd9ff] cursor-pointer"
      />
      <span className="font-ui text-sm text-[#99b3ff] w-12 text-right">
        {Math.round(value * 100)}%
      </span>
    </div>
  </div>
);

const OptionRow: React.FC<{
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (val: string) => void;
}> = ({ label, value, options, onChange }) => (
  <div className="flex items-center justify-between gap-4">
    <span className="font-ui text-lg text-[#bfd1ff]">{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-48 h-9 rounded-xl border border-[#4dd9ff]/50 bg-[#0d1426] px-3 font-ui text-sm text-white cursor-pointer"
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  </div>
);
