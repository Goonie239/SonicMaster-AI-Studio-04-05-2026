/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { MasteringSettings } from '../lib/audioEngine';

interface MasteringControlsProps {
  settings: MasteringSettings;
  onChange: (settings: MasteringSettings) => void;
  disabled?: boolean;
}

export const MasteringControls: React.FC<MasteringControlsProps> = ({ settings, onChange, disabled }) => {
  const handleChange = (key: keyof MasteringSettings, value: number) => {
    onChange({ ...settings, [key]: value });
  };

  const Control = ({ label, value, min, max, step, unit, onChangeKey, controlDisabled }: any) => (
    <div className={`flex flex-col gap-2 p-4 bg-gray-800/50 rounded-xl border border-gray-700 transition-opacity ${controlDisabled ? 'opacity-50' : ''}`}>
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium text-gray-300">{label}</span>
        <span className="text-xs font-mono text-blue-400">{value.toFixed(1)}{unit}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled || controlDisabled}
        onChange={(e) => onChangeKey(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500 disabled:cursor-not-allowed"
      />
    </div>
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="flex flex-col gap-2 p-4 bg-gray-800/50 rounded-xl border border-gray-700">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-gray-300">Auto-Makeup Gain</span>
          <button
            onClick={() => onChange({ ...settings, autoGain: !settings.autoGain })}
            disabled={disabled}
            className={`w-10 h-5 rounded-full transition-colors relative ${settings.autoGain ? 'bg-blue-600' : 'bg-gray-700'}`}
          >
            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${settings.autoGain ? 'left-6' : 'left-1'}`} />
          </button>
        </div>
        <p className="text-[10px] text-gray-500 leading-tight">Automatically compensates for volume loss during compression.</p>
      </div>
      <Control label="Low Gain" value={settings.lowGain} min={-12} max={12} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('lowGain', v)} />
      <Control label="Low Mid" value={settings.lowMidGain} min={-12} max={12} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('lowMidGain', v)} />
      <Control label="Mid Gain" value={settings.midGain} min={-12} max={12} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('midGain', v)} />
      <Control label="High Mid" value={settings.highMidGain} min={-12} max={12} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('highMidGain', v)} />
      <Control label="High Gain" value={settings.highGain} min={-12} max={12} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('highGain', v)} />
      <Control label="Comp Threshold" value={settings.compressionThreshold} min={-60} max={0} step={1} unit="dB" onChangeKey={(v: number) => handleChange('compressionThreshold', v)} />
      <Control label="Comp Ratio" value={settings.compressionRatio} min={1} max={20} step={0.1} unit=":1" onChangeKey={(v: number) => handleChange('compressionRatio', v)} />
      <Control 
        label="Makeup Gain" 
        value={settings.autoGain ? -(settings.compressionThreshold * (1 - 1 / settings.compressionRatio)) * 0.6 : settings.makeupGain} 
        min={0} max={12} step={0.1} unit="dB" 
        onChangeKey={(v: number) => handleChange('makeupGain', v)}
        controlDisabled={settings.autoGain}
      />
      <Control label="Limiter Ceiling" value={settings.limiterThreshold} min={-6} max={0} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('limiterThreshold', v)} />
      <Control label="Reverb Decay" value={settings.reverbDecay} min={0.1} max={5} step={0.1} unit="s" onChangeKey={(v: number) => handleChange('reverbDecay', v)} />
      <Control label="Reverb Wet" value={settings.reverbWet} min={0} max={0.5} step={0.01} unit="" onChangeKey={(v: number) => handleChange('reverbWet', v)} />
      <Control label="Saturation" value={settings.saturation} min={0} max={100} step={1} unit="%" onChangeKey={(v: number) => handleChange('saturation', v)} />
      <Control label="Stereo Width" value={settings.stereoWidth} min={0} max={2} step={0.01} unit="x" onChangeKey={(v: number) => handleChange('stereoWidth', v)} />
      <Control label="Master Gain" value={settings.masterGain} min={-12} max={12} step={0.1} unit="dB" onChangeKey={(v: number) => handleChange('masterGain', v)} />
    </div>
  );
};
