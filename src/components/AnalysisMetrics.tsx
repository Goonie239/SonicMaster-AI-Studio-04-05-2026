/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';
import { AudioMetrics } from '../lib/gemini';
import { Activity, BarChart3, Maximize2, Sparkles } from 'lucide-react';

interface AnalysisMetricsProps {
  metrics: AudioMetrics | null;
}

export const AnalysisMetrics: React.FC<AnalysisMetricsProps> = ({ metrics }) => {
  if (!metrics) return null;

  const MetricBar = ({ label, value, color, max = 100, unit = "%" }: { label: string, value: number, color: string, max?: number, unit?: string }) => (
    <div className="space-y-1.5">
      <div className="flex justify-between text-[10px] uppercase tracking-wider font-bold">
        <span className="text-gray-400">{label}</span>
        <span className="text-white">{unit === "LUFS" ? value.toFixed(1) : Math.round(value)}{unit}</span>
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${unit === "LUFS" ? Math.max(0, Math.min(100, ((value + 20) / 20) * 100)) : Math.max(0, Math.min(100, (value / max) * 100))}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={`h-full ${color}`}
        />
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Frequency Balance */}
        <div className="p-4 bg-black/20 rounded-2xl border border-gray-800/50 space-y-4">
          <div className="flex items-center gap-2 text-blue-400">
            <BarChart3 className="w-4 h-4" />
            <h5 className="text-[10px] font-black uppercase tracking-widest">Spectral Balance</h5>
          </div>
          <div className="space-y-3">
            <MetricBar label="Sub/Low" value={metrics.frequencyBalance.low} color="bg-blue-600" />
            <MetricBar label="Low-Mid" value={metrics.frequencyBalance.lowMid} color="bg-blue-400" />
            <MetricBar label="Mid Range" value={metrics.frequencyBalance.mid} color="bg-indigo-500" />
            <MetricBar label="High-Mid" value={metrics.frequencyBalance.highMid} color="bg-purple-400" />
            <MetricBar label="High End" value={metrics.frequencyBalance.high} color="bg-purple-600" />
          </div>
        </div>

        {/* Dynamics */}
        <div className="p-4 bg-black/20 rounded-2xl border border-gray-800/50 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400">
            <Activity className="w-4 h-4" />
            <h5 className="text-[10px] font-black uppercase tracking-widest">Dynamics & LUFS</h5>
          </div>
          <div className="space-y-3">
            <MetricBar label="Integrated LUFS" value={metrics.dynamics.lufsIntegrated} color="bg-emerald-600" unit="LUFS" />
            <MetricBar label="Crest Factor" value={metrics.dynamics.crestFactor} color="bg-emerald-400" max={20} unit="dB" />
            <MetricBar label="Peak-to-RMS" value={metrics.dynamics.peakToRms} color="bg-teal-500" />
            <MetricBar label="Comp Need" value={metrics.dynamics.compressionNeed} color="bg-teal-600" />
          </div>
        </div>

        {/* Imaging */}
        <div className="p-4 bg-black/20 rounded-2xl border border-gray-800/50 space-y-4">
          <div className="flex items-center gap-2 text-amber-400">
            <Maximize2 className="w-4 h-4" />
            <h5 className="text-[10px] font-black uppercase tracking-widest">Stereo Field</h5>
          </div>
          <div className="space-y-3">
            <MetricBar label="Stereo Width" value={metrics.stereoWidth} color="bg-amber-500" />
            <div className="pt-2">
              <div className="flex justify-between text-[8px] text-gray-500 uppercase font-bold">
                <span>Mono</span>
                <span>Wide</span>
              </div>
              <div className="relative h-1 bg-gray-800 mt-1 rounded-full">
                <motion.div 
                  className="absolute top-1/2 -translate-y-1/2 w-2 h-2 bg-amber-400 rounded-full shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                  animate={{ left: `${metrics.stereoWidth}%` }}
                  style={{ marginLeft: '-4px' }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Character */}
        <div className="p-4 bg-black/20 rounded-2xl border border-gray-800/50 space-y-4">
          <div className="flex items-center gap-2 text-rose-400">
            <Sparkles className="w-4 h-4" />
            <h5 className="text-[10px] font-black uppercase tracking-widest">Sonic Character</h5>
          </div>
          <div className="space-y-3">
            <MetricBar label="Clarity" value={metrics.clarity} color="bg-rose-500" />
            <MetricBar label="Punch" value={metrics.punch} color="bg-rose-600" />
          </div>
        </div>
      </div>
    </div>
  );
};
