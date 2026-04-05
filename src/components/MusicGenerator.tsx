/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Music, Sparkles, Loader2, Play, Pause, Download, Key, AlertCircle, Info, Zap } from 'lucide-react';
import { generateMusic } from '../lib/gemini';

// Extend window interface for AI Studio specific methods
declare global {
  interface Window {
    aistudio?: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

interface MusicGeneratorProps {
  onLoadToMaster?: (blob: Blob, name: string) => void;
}

export const MusicGenerator: React.FC<MusicGeneratorProps> = ({ onLoadToMaster }) => {
  const [prompt, setPrompt] = useState('');
  const [duration, setDuration] = useState<'short' | 'long'>('short');
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<{ audioUrl: string, lyrics: string } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasKey, setHasKey] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement>(null);

  useEffect(() => {
    return () => {
      if (result?.audioUrl) {
        URL.revokeObjectURL(result.audioUrl);
      }
    };
  }, [result]);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasKey(selected);
      } else {
        // Fallback or assume true if not in AI Studio environment
        setHasKey(true);
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasKey(true); // Assume success as per guidelines
    }
  };

  const handleGenerate = async () => {
    if (!prompt) return;
    setIsGenerating(true);
    setResult(null);
    setError(null);
    try {
      const res = await generateMusic(prompt, duration);
      setResult(res);
    } catch (err: any) {
      console.error('Generation error:', err);
      if (err?.message?.includes('Requested entity was not found')) {
        setHasKey(false);
        setError('API Key session expired or invalid. Please re-select your key.');
      } else {
        setError(err?.message || 'An unexpected error occurred during generation.');
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const togglePlay = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleDownload = () => {
    if (!result) return;
    setDownloading(true);
    try {
      const a = document.createElement('a');
      a.href = result.audioUrl;
      a.download = `SonicMaster-AI-${Date.now()}.wav`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      console.error('Download error:', err);
      setError('Failed to download audio file.');
    } finally {
      setTimeout(() => setDownloading(false), 1000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-900/50 p-6 rounded-2xl border border-gray-800 space-y-4 relative overflow-hidden">
        <AnimatePresence>
          {isGenerating && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-blue-900/60 backdrop-blur-md z-20 flex flex-col items-center justify-center gap-4"
            >
              <div className="relative">
                <div className="w-16 h-16 border-4 border-blue-400/20 border-t-blue-400 rounded-full animate-spin" />
                <Music className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-blue-400 animate-pulse" />
              </div>
              <div className="text-center">
                <p className="text-white font-bold text-sm">Composing Masterpiece...</p>
                <p className="text-blue-200 text-[10px] uppercase tracking-widest mt-1">Neural Audio Synthesis</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2 text-blue-400">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-semibold">AI Music Generation</h3>
          </div>
          <span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest bg-gray-800/50 px-2 py-1 rounded border border-gray-700/50">
            Curated by <span className="text-blue-400">Goonie Finesse</span>
          </span>
        </div>
        
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Describe the track you want to generate... (e.g., 'A cinematic orchestral track with heavy brass and fast violins')"
          className="w-full bg-gray-800 border border-gray-700 rounded-xl p-4 text-white placeholder-gray-500 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all h-32 resize-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex bg-gray-800 p-1 rounded-lg border border-gray-700">
            <button
              onClick={() => setDuration('short')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${duration === 'short' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
            >
              Short Clip (30s)
            </button>
            <button
              onClick={() => setDuration('long')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${duration === 'long' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-white'}`}
            >
              Full Track
            </button>
          </div>

          {hasKey === false ? (
            <button
              onClick={handleSelectKey}
              className="px-8 py-2.5 bg-amber-600 hover:bg-amber-500 rounded-xl font-semibold text-white shadow-lg shadow-amber-900/20 flex items-center gap-2 transition-all"
            >
              <Key className="w-5 h-5" />
              Select API Key
            </button>
          ) : (
            <button
              onClick={handleGenerate}
              disabled={isGenerating || !prompt || hasKey === null}
              className="px-8 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl font-semibold text-white shadow-lg shadow-blue-900/20 flex items-center gap-2 transition-all"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Music className="w-5 h-5" />
                  Generate Track
                </>
              )}
            </button>
          )}
        </div>

        {hasKey === false && (
          <p className="text-xs text-amber-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" />
            Lyria models require a paid API key. <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="underline">Learn more about billing</a>.
          </p>
        )}

        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start gap-2 text-red-400 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <p>{error}</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gray-900/50 p-6 rounded-2xl border border-gray-800 space-y-6"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={togglePlay}
                  className="w-12 h-12 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-full text-white transition-all shadow-lg shadow-blue-900/40"
                >
                  {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                </button>
                <div>
                  <h4 className="font-semibold text-white">Generated Masterpiece</h4>
                  <p className="text-sm text-gray-400">Ready for download</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                {onLoadToMaster && (
                  <button
                    onClick={async () => {
                      const response = await fetch(result.audioUrl);
                      const blob = await response.blob();
                      onLoadToMaster(blob, `AI-Generated-${Date.now()}.wav`);
                    }}
                    className="p-3 bg-blue-600/20 hover:bg-blue-600/30 rounded-xl text-blue-400 transition-all border border-blue-500/30 flex items-center gap-2 text-xs font-bold"
                  >
                    <Zap className="w-4 h-4" />
                    Master This
                  </button>
                )}
                
                <button
                  onClick={handleDownload}
                  disabled={downloading}
                  className="p-3 bg-gray-800 hover:bg-gray-700 rounded-xl text-gray-300 hover:text-white transition-all border border-gray-700 relative overflow-hidden"
                  title="Download Track"
                >
                  {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <audio
              ref={audioRef}
              src={result.audioUrl}
              onEnded={() => setIsPlaying(false)}
              className="hidden"
            />

            {result.lyrics && (
              <div className="space-y-2">
                <h5 className="text-sm font-medium text-gray-400 uppercase tracking-wider">Lyrics / Metadata</h5>
                <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700 text-gray-300 whitespace-pre-wrap font-mono text-sm">
                  {result.lyrics}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
