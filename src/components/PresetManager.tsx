/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Save, Trash2, FolderOpen, Plus, Check } from 'lucide-react';
import { MasteringSettings, FACTORY_PRESETS } from '../lib/audioEngine';

interface PresetManagerProps {
  currentSettings: MasteringSettings;
  onLoadPreset: (settings: MasteringSettings) => void;
  disabled?: boolean;
}

interface CustomPreset {
  name: string;
  settings: MasteringSettings;
}

export const PresetManager: React.FC<PresetManagerProps> = ({ currentSettings, onLoadPreset, disabled }) => {
  const [customPresets, setCustomPresets] = useState<CustomPreset[]>([]);
  const [newPresetName, setNewPresetName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('sonicmaster_presets');
    if (saved) {
      try {
        setCustomPresets(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to load presets from localStorage', e);
      }
    }
  }, []);

  const savePresets = (presets: CustomPreset[]) => {
    localStorage.setItem('sonicmaster_presets', JSON.stringify(presets));
    setCustomPresets(presets);
  };

  const handleSave = () => {
    if (!newPresetName.trim()) return;
    const newPresets = [
      ...customPresets.filter(p => p.name !== newPresetName),
      { name: newPresetName, settings: { ...currentSettings } }
    ];
    savePresets(newPresets);
    setNewPresetName('');
    setIsSaving(false);
    setActivePreset(newPresetName);
  };

  const handleDelete = (name: string) => {
    const newPresets = customPresets.filter(p => p.name !== name);
    savePresets(newPresets);
    if (activePreset === name) setActivePreset(null);
  };

  const handleLoad = (name: string, settings: MasteringSettings) => {
    onLoadPreset(settings);
    setActivePreset(name);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-gray-400">
          <FolderOpen className="w-4 h-4" />
          <span className="text-sm font-semibold uppercase tracking-wider">Presets</span>
        </div>
        <button
          onClick={() => !disabled && setIsSaving(!isSaving)}
          disabled={disabled}
          className="text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed"
        >
          {isSaving ? 'Cancel' : <><Plus className="w-3 h-3" /> Save Current</>}
        </button>
      </div>

      {isSaving && (
        <div className="flex gap-2 animate-in fade-in slide-in-from-top-2 duration-200">
          <input
            type="text"
            value={newPresetName}
            onChange={(e) => setNewPresetName(e.target.value)}
            placeholder="Preset name..."
            className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-1 focus:ring-blue-500 outline-none"
            autoFocus
          />
          <button
            onClick={handleSave}
            disabled={!newPresetName.trim()}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-white text-sm font-bold flex items-center gap-1"
          >
            <Check className="w-4 h-4" /> Save
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {/* Factory Presets */}
        {Object.entries(FACTORY_PRESETS).map(([name, settings]) => (
          <button
            key={`factory-${name}`}
            onClick={() => !disabled && handleLoad(name, settings)}
            disabled={disabled}
            className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all text-left flex items-center justify-between group disabled:opacity-30 disabled:cursor-not-allowed ${
              activePreset === name 
                ? 'bg-blue-600/20 border-blue-500 text-blue-400' 
                : 'bg-gray-800/30 border-gray-700 text-gray-400 hover:border-gray-600 hover:bg-gray-800/50'
            }`}
          >
            <span className="truncate">{name}</span>
            <span className="text-[8px] opacity-30 uppercase font-bold">Factory</span>
          </button>
        ))}

        {/* Custom Presets */}
        {customPresets.map((preset) => (
          <div key={`custom-${preset.name}`} className="relative group">
            <button
              onClick={() => !disabled && handleLoad(preset.name, preset.settings)}
              disabled={disabled}
              className={`w-full px-3 py-2 rounded-xl text-xs font-medium border transition-all text-left pr-8 disabled:opacity-30 disabled:cursor-not-allowed ${
                activePreset === preset.name 
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400' 
                  : 'bg-gray-800/30 border-gray-700 text-gray-400 hover:border-gray-600 hover:bg-gray-800/50'
              }`}
            >
              <span className="truncate block">{preset.name}</span>
            </button>
            <button
              onClick={(e) => { e.stopPropagation(); !disabled && handleDelete(preset.name); }}
              disabled={disabled}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all disabled:hidden"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
