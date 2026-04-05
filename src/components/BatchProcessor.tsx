/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { FileAudio, Trash2, Play, Download, Loader2, CheckCircle2, AlertCircle, Layers } from 'lucide-react';
import { AudioEngine, MasteringSettings } from '../lib/audioEngine';

interface BatchFile {
  id: string;
  file: File;
  status: 'idle' | 'processing' | 'completed' | 'error';
  url?: string;
  error?: string;
}

interface BatchProcessorProps {
  files: File[];
  settings: MasteringSettings;
  onRemoveFile: (index: number) => void;
  onClearAll: () => void;
}

export const BatchProcessor: React.FC<BatchProcessorProps> = ({ files, settings, onRemoveFile, onClearAll }) => {
  const [batchStatus, setBatchStatus] = useState<BatchFile[]>(
    files.map((f, i) => ({ id: `${f.name}-${i}`, file: f, status: 'idle' }))
  );
  const [isProcessing, setIsProcessing] = useState(false);

  // Cleanup URLs on unmount
  React.useEffect(() => {
    return () => {
      batchStatus.forEach(item => {
        if (item.url) URL.revokeObjectURL(item.url);
      });
    };
  }, []);

  // Sync internal state with props
  React.useEffect(() => {
    setBatchStatus(prev => {
      const newFiles = files.map((f, i) => {
        const existing = prev.find(p => p.file === f);
        return existing || { id: `${f.name}-${i}`, file: f, status: 'idle' as const };
      });
      return newFiles;
    });
  }, [files]);

  const processAll = async () => {
    setIsProcessing(true);
    const engine = new AudioEngine();

    for (let i = 0; i < batchStatus.length; i++) {
      const item = batchStatus[i];
      if (item.status === 'completed') continue;

      setBatchStatus(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'processing' } : f));

      try {
        await engine.loadAudio(item.file);
        engine.applySettings(settings);
        const blob = await engine.exportMastered();
        
        const url = URL.createObjectURL(blob);
        
        setBatchStatus(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'completed', url } : f));
      } catch (err: any) {
        console.error(`Error processing ${item.file.name}:`, err);
        setBatchStatus(prev => prev.map((f, idx) => idx === i ? { ...f, status: 'error', error: err.message } : f));
      }
    }

    engine.destroy();
    setIsProcessing(false);
  };

  const handleRemoveFile = (index: number) => {
    const item = batchStatus[index];
    if (item?.url) URL.revokeObjectURL(item.url);
    onRemoveFile(index);
  };

  const handleClearAll = () => {
    batchStatus.forEach(item => {
      if (item.url) URL.revokeObjectURL(item.url);
    });
    onClearAll();
  };

  if (files.length === 0) return null;

  return (
    <div className="bg-gray-900/50 rounded-3xl border border-gray-800 overflow-hidden">
      <div className="p-6 border-b border-gray-800 flex items-center justify-between bg-gray-800/20">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-blue-400" />
          <h4 className="font-bold text-white">Batch Queue ({files.length})</h4>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleClearAll}
            className="text-xs text-gray-500 hover:text-red-400 transition-colors"
          >
            Clear All
          </button>
          <button
            onClick={processAll}
            disabled={isProcessing}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 rounded-lg text-white text-xs font-bold flex items-center gap-2 transition-all"
          >
            {isProcessing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
            Process All
          </button>
        </div>
      </div>

      <div className="max-h-[300px] overflow-y-auto p-4 space-y-2">
        <AnimatePresence initial={false}>
          {batchStatus.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="flex items-center justify-between p-3 bg-gray-800/40 rounded-xl border border-gray-700/50 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`p-2 rounded-lg ${
                  item.status === 'completed' ? 'bg-green-500/10 text-green-400' :
                  item.status === 'error' ? 'bg-red-500/10 text-red-400' :
                  item.status === 'processing' ? 'bg-blue-500/10 text-blue-400' :
                  'bg-gray-700/50 text-gray-400'
                }`}>
                  {item.status === 'processing' ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileAudio className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-200 truncate">{item.file.name}</p>
                  <p className="text-[10px] text-gray-500 uppercase tracking-wider">
                    {(item.file.size / (1024 * 1024)).toFixed(2)} MB • {item.status}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {item.status === 'completed' && item.url && (
                  <a
                    href={item.url}
                    download={`mastered-${item.file.name}`}
                    className="p-2 text-green-400 hover:bg-green-500/10 rounded-lg transition-all"
                    title="Download Mastered File"
                  >
                    <Download className="w-4 h-4" />
                  </a>
                )}
                {item.status === 'completed' && !item.url && <CheckCircle2 className="w-4 h-4 text-green-500" />}
                {item.status === 'error' && <AlertCircle className="w-4 h-4 text-red-500" />}
                <button
                  onClick={() => handleRemoveFile(index)}
                  disabled={isProcessing}
                  className="p-2 text-gray-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all disabled:opacity-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
