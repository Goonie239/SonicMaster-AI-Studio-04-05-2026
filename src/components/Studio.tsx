import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Upload, 
  Music, 
  Sparkles, 
  Download, 
  Play, 
  Pause, 
  Settings2, 
  ChevronRight, 
  Zap,
  Waves,
  History,
  Info,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShoppingBag,
  Undo2,
  Redo2,
  HelpCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Markdown from 'react-markdown';
import confetti from 'canvas-confetti';

import { AudioEngine, DEFAULT_SETTINGS, MasteringSettings } from '../lib/audioEngine';
import { analyzeAudio, AudioMetrics, GearRecommendation } from '../lib/gemini';
import { AudioVisualizer } from './AudioVisualizer';
import { MasteringControls } from './MasteringControls';
import { MusicGenerator } from './MusicGenerator';
import { PresetManager } from './PresetManager';
import { BatchProcessor } from './BatchProcessor';
import { AnalysisMetrics } from './AnalysisMetrics';

type Tab = 'mastering' | 'generate' | 'history';

export function Studio() {
  const [activeTab, setActiveTab] = useState<Tab>('mastering');
  const [file, setFile] = useState<File | null>(null);
  const [batchFiles, setBatchFiles] = useState<File[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<AudioMetrics | null>(null);
  const [recommendations, setRecommendations] = useState<GearRecommendation[]>([]);
  const [aiSettings, setAiSettings] = useState<MasteringSettings | null>(null);
  const [shortcutFeedback, setShortcutFeedback] = useState<string | null>(null);
  const [settings, setSettings] = useState<MasteringSettings>(DEFAULT_SETTINGS);
  const [settingsA, setSettingsA] = useState<MasteringSettings>(DEFAULT_SETTINGS);
  const [settingsB, setSettingsB] = useState<MasteringSettings>(DEFAULT_SETTINGS);
  const [historyA, setHistoryA] = useState<MasteringSettings[]>([DEFAULT_SETTINGS]);
  const [historyIndexA, setHistoryIndexA] = useState(0);
  const [historyB, setHistoryB] = useState<MasteringSettings[]>([DEFAULT_SETTINGS]);
  const [historyIndexB, setHistoryIndexB] = useState(0);
  const [activeSlot, setActiveSlot] = useState<'A' | 'B'>('A');
  const [isBypassed, setIsBypassed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingFile, setIsLoadingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioEngine = useRef<AudioEngine | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!audioEngine.current) {
      audioEngine.current = new AudioEngine();
    }
    return () => {
      audioEngine.current?.destroy();
      audioEngine.current = null;
    };
  }, []);

  useEffect(() => {
    if (shortcutFeedback) {
      const timer = setTimeout(() => setShortcutFeedback(null), 2000);
      return () => clearTimeout(timer);
    }
  }, [shortcutFeedback]);

  const resetAndLoadFile = async (newFile: File) => {
    setIsLoadingFile(true);
    setFile(newFile);
    setError(null);
    setAnalysis(null);
    setMetrics(null);
    setRecommendations([]);
    setAiSettings(null);
    setShortcutFeedback(null);
    setSettings(DEFAULT_SETTINGS);
    setSettingsA(DEFAULT_SETTINGS);
    setSettingsB(DEFAULT_SETTINGS);
    setActiveSlot('A');
    setIsBypassed(false);
    
    try {
      if (audioEngine.current) {
        await audioEngine.current.loadAudio(newFile);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load audio file.');
    } finally {
      setIsLoadingFile(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploadedFiles = Array.from(e.target.files || []);
    if (uploadedFiles.length === 0) return;
    
    // Enhanced validation for audio files
    const validFiles = uploadedFiles.filter(f => {
      const isAudioType = f.type.startsWith('audio/');
      const hasAudioExtension = /\.(wav|mp3|aiff|flac|m4a|ogg)$/i.test(f.name);
      return isAudioType || hasAudioExtension;
    });

    if (validFiles.length === 0) {
      setError('Please upload valid audio files (WAV, MP3, AIFF, FLAC, M4A, OGG).');
      return;
    }

    if (validFiles.length > 1) {
      setBatchFiles(prev => [...prev, ...validFiles]);
      await resetAndLoadFile(validFiles[0]); // Preview the first one
    } else {
      await resetAndLoadFile(validFiles[0]);
    }
  };

  const analyze = async () => {
    if (!file) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = () => reject(new Error('Failed to read audio file.'));
        reader.readAsDataURL(file);
      });
      
      const result = await analyzeAudio(base64, file.type || 'audio/wav');
      setAnalysis(result.analysis);
      setMetrics(result.metrics);
      setRecommendations(result.recommendations);
      setAiSettings(result.settings);
      
      // Apply AI settings automatically
      setSettings(result.settings);
      if (activeSlot === 'A') {
        setSettingsA(result.settings);
        setHistoryA(prev => [...prev.slice(0, historyIndexA + 1), result.settings]);
        setHistoryIndexA(prev => prev + 1);
      } else {
        setSettingsB(result.settings);
        setHistoryB(prev => [...prev.slice(0, historyIndexB + 1), result.settings]);
        setHistoryIndexB(prev => prev + 1);
      }
      
      audioEngine.current?.applySettings(result.settings);
      
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#6366f1', '#8b5cf6']
      });
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Analysis failed. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const togglePlay = () => {
    if (!audioEngine.current) return;
    if (isPlaying) {
      audioEngine.current.stop();
      setIsPlaying(false);
    } else {
      audioEngine.current.play(() => setIsPlaying(false));
      setIsPlaying(true);
    }
  };

  const undo = () => {
    const currentHistory = activeSlot === 'A' ? historyA : historyB;
    const currentIndex = activeSlot === 'A' ? historyIndexA : historyIndexB;
    if (currentIndex > 0) {
      const newIndex = currentIndex - 1;
      const targetSettings = currentHistory[newIndex];
      if (activeSlot === 'A') setHistoryIndexA(newIndex);
      else setHistoryIndexB(newIndex);
      
      setSettings(targetSettings);
      if (activeSlot === 'A') setSettingsA(targetSettings);
      else setSettingsB(targetSettings);
      audioEngine.current?.applySettings(targetSettings);
      setShortcutFeedback('Undo');
    }
  };

  const redo = () => {
    const currentHistory = activeSlot === 'A' ? historyA : historyB;
    const currentIndex = activeSlot === 'A' ? historyIndexA : historyIndexB;
    if (currentIndex < currentHistory.length - 1) {
      const newIndex = currentIndex + 1;
      const targetSettings = currentHistory[newIndex];
      if (activeSlot === 'A') setHistoryIndexA(newIndex);
      else setHistoryIndexB(newIndex);
      
      setSettings(targetSettings);
      if (activeSlot === 'A') setSettingsA(targetSettings);
      else setSettingsB(targetSettings);
      audioEngine.current?.applySettings(targetSettings);
      setShortcutFeedback('Redo');
    }
  };

  const toggleBypass = () => {
    const newBypass = !isBypassed;
    setIsBypassed(newBypass);
    audioEngine.current?.setBypass(newBypass);
    setShortcutFeedback(newBypass ? 'Bypass (Dry)' : 'Mastered (Wet)');
  };

  const switchSlot = (slot: 'A' | 'B') => {
    setActiveSlot(slot);
    const targetSettings = slot === 'A' ? settingsA : settingsB;
    setSettings(targetSettings);
    audioEngine.current?.applySettings(targetSettings);
    setShortcutFeedback(`Slot ${slot} Active`);
  };

  const copyToOtherSlot = () => {
    if (activeSlot === 'A') setSettingsB(settingsA);
    else setSettingsA(settingsB);
    setShortcutFeedback(`Copied ${activeSlot} to ${activeSlot === 'A' ? 'B' : 'A'}`);
  };

  const exportAudio = async () => {
    if (!audioEngine.current) return;
    setIsExporting(true);
    try {
      const blob = await audioEngine.current.exportMastered();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mastered-${file?.name || 'audio.wav'}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setError('Failed to export audio.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-gray-100 font-sans selection:bg-blue-500/30">
      <AnimatePresence>
        {shortcutFeedback && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            className="fixed bottom-12 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 bg-blue-600 text-white font-bold rounded-full shadow-2xl shadow-blue-500/20 flex items-center gap-2 pointer-events-none"
          >
            <Zap className="w-4 h-4" />
            {shortcutFeedback}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="border-b border-gray-800/50 bg-black/40 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#0a1a3a] rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/20 border border-blue-500/30 relative group overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-transparent opacity-50" />
              <div className="absolute -inset-full bg-gradient-to-r from-transparent via-white/10 to-transparent -rotate-45 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
              <Waves className="text-blue-400 w-7 h-7 relative z-10 drop-shadow-[0_0_8px_rgba(96,165,250,0.5)]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black tracking-tighter text-white uppercase italic">SonicMaster</h1>
                <div className="px-2 py-0.5 bg-blue-600 text-white rounded text-[10px] font-black uppercase tracking-widest shadow-lg shadow-blue-900/40">
                  AI STUDIO
                </div>
              </div>
              <p className="text-[10px] text-blue-400/50 uppercase tracking-[0.4em] font-bold">Neural Mastering Suite</p>
            </div>
          </div>

          <nav className="hidden md:flex items-center bg-gray-900/50 p-1 rounded-xl border border-gray-800">
            <button 
              onClick={() => setActiveTab('mastering')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'mastering' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
            >
              Mastering
              <span className="text-[10px] opacity-40 bg-black/20 px-1 rounded">1</span>
            </button>
            <button 
              onClick={() => setActiveTab('generate')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'generate' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
            >
              AI Generate
              <span className="text-[10px] opacity-40 bg-black/20 px-1 rounded">2</span>
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 ${activeTab === 'history' ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'}`}
            >
              History
              <span className="text-[10px] opacity-40 bg-black/20 px-1 rounded">3</span>
            </button>
            <div className="w-px h-4 bg-gray-800 mx-2" />
            <Link 
              to="/support"
              className="px-6 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 text-gray-400 hover:text-indigo-400"
            >
              <HelpCircle className="w-4 h-4" />
              Support
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-xs font-medium">
              <Zap className="w-3 h-3" />
              AI Powered
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12">
        <AnimatePresence mode="wait">
          {activeTab === 'mastering' && (
            <motion.div
              key="mastering"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-12"
            >
              {/* Hero Section */}
              {!file ? (
                <div className="max-w-2xl mx-auto text-center space-y-8 py-20">
                  <div className="space-y-4">
                    <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] font-black text-blue-400 uppercase tracking-[0.2em] mb-4">
                      <Sparkles className="w-3 h-3" />
                      Curated by Goonie Finesse
                    </div>
                    <h2 className="text-5xl font-extrabold tracking-tight text-white leading-tight">
                      Master your sound with <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400">AI Precision</span>
                    </h2>
                    <p className="text-lg text-gray-400">
                      Upload your track and let our AI analyze the mix, suggest professional enhancements, and deliver a pro-grade master in seconds.
                    </p>
                  </div>

                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="group relative cursor-pointer"
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const files = Array.from(e.dataTransfer.files);
                      if (files.length > 0) {
                        const event = { target: { files: e.dataTransfer.files } } as unknown as React.ChangeEvent<HTMLInputElement>;
                        handleFileUpload(event);
                      }
                    }}
                  >
                    <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-3xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                    <div className="relative bg-gray-900 border-2 border-dashed border-gray-800 rounded-3xl p-12 transition-all hover:border-blue-500/50 hover:bg-gray-900/80">
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 bg-gray-800 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Upload className="w-8 h-8 text-blue-400" />
                        </div>
                        <div className="space-y-1">
                          <p className="text-lg font-semibold text-white">Drop your audio files here</p>
                          <p className="text-sm text-gray-500">WAV, MP3, or AIFF (Multiple files supported)</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <AnimatePresence>
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="flex items-center justify-center gap-2 text-red-400 text-sm font-medium"
                      >
                        <AlertCircle className="w-4 h-4" />
                        {error}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    onChange={handleFileUpload} 
                    accept="audio/*" 
                    multiple
                    className="hidden" 
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  {/* Left Column: Visualizer & Controls */}
                  <div className="lg:col-span-8 space-y-8">
                    <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 space-y-8 relative overflow-hidden">
                      <AnimatePresence>
                        {isLoadingFile && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-gray-900/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center gap-4"
                          >
                            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                            <p className="text-sm font-bold text-white uppercase tracking-widest">Loading Audio...</p>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-blue-600/10 rounded-xl flex items-center justify-center">
                            <Music className="text-blue-400 w-6 h-6" />
                          </div>
                          <div>
                            <h3 className="text-lg font-bold text-white">{file.name}</h3>
                            <p className="text-xs text-gray-500 uppercase tracking-wider font-semibold">
                              {Math.round(file.size / 1024 / 1024 * 10) / 10} MB • {file.type.split('/')[1]?.toUpperCase() || 'AUDIO'}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <button 
                            onClick={() => setFile(null)}
                            className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 transition-colors"
                            title="Remove track"
                          >
                            <AlertCircle className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      <AudioVisualizer 
                        file={file} 
                        height={120} 
                        waveColor="#1f2937" 
                        progressColor="#3b82f6" 
                        analyser={audioEngine.current?.getAnalyzer()}
                        analysersLR={audioEngine.current?.getAnalyzersLR()}
                        getGainReduction={() => audioEngine.current?.getGainReduction()}
                        isPlaying={isPlaying}
                      />

                      <div className="flex flex-wrap items-center justify-between gap-6 pt-4 border-t border-gray-800/50">
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={togglePlay}
                            className="w-12 h-12 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-full text-white transition-all shadow-lg shadow-blue-900/40"
                          >
                            {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
                          </button>
                          <div className="flex bg-gray-900 rounded-xl p-1 border border-gray-800">
                            <button 
                              onClick={() => switchSlot('A')}
                              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSlot === 'A' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                              SLOT A
                            </button>
                            <button 
                              onClick={() => switchSlot('B')}
                              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${activeSlot === 'B' ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-gray-500 hover:text-gray-300'}`}
                            >
                              SLOT B
                            </button>
                          </div>
                          <button 
                            onClick={copyToOtherSlot}
                            className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 transition-colors"
                            title={`Copy ${activeSlot} to ${activeSlot === 'A' ? 'B' : 'A'}`}
                          >
                            <Undo2 className="w-4 h-4 rotate-180" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex bg-gray-900 rounded-xl p-1 border border-gray-800">
                            <button 
                              onClick={undo}
                              disabled={(activeSlot === 'A' ? historyIndexA : historyIndexB) === 0}
                              className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 disabled:opacity-20 transition-colors"
                            >
                              <Undo2 className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={redo}
                              disabled={(activeSlot === 'A' ? historyIndexA : historyIndexB) === (activeSlot === 'A' ? historyA : historyB).length - 1}
                              className="p-2 hover:bg-gray-800 rounded-lg text-gray-400 disabled:opacity-20 transition-colors"
                            >
                              <Redo2 className="w-4 h-4" />
                            </button>
                          </div>

                          <button 
                            onClick={toggleBypass}
                            className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all border ${isBypassed ? 'bg-gray-800 text-gray-400 border-gray-700' : 'bg-blue-600/10 text-blue-400 border-blue-500/30'}`}
                          >
                            {isBypassed ? 'BYPASS' : 'MASTERED'}
                          </button>

                          <button 
                            onClick={exportAudio}
                            disabled={isExporting}
                            className="px-6 py-2 bg-white text-black rounded-xl text-xs font-black uppercase tracking-widest hover:bg-gray-200 transition-all flex items-center gap-2 disabled:opacity-50 relative overflow-hidden"
                          >
                            {isExporting && (
                              <motion.div 
                                initial={{ x: '-100%' }}
                                animate={{ x: '100%' }}
                                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-blue-400/20 to-transparent"
                              />
                            )}
                            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                            EXPORT
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800">
                      <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-600/10 rounded-xl flex items-center justify-center">
                            <Settings2 className="text-indigo-400 w-5 h-5" />
                          </div>
                          <h3 className="text-lg font-bold text-white uppercase tracking-tight">Mastering Chain</h3>
                        </div>
                        <PresetManager 
                          onLoadPreset={(p) => {
                            setSettings(p);
                            if (activeSlot === 'A') setSettingsA(p);
                            else setSettingsB(p);
                            audioEngine.current?.applySettings(p);
                            setShortcutFeedback('Preset Loaded');
                          }}
                          currentSettings={settings}
                        />
                      </div>
                      
                      <MasteringControls 
                        settings={settings} 
                        onChange={(newSettings) => {
                          setSettings(newSettings);
                          if (activeSlot === 'A') {
                            setSettingsA(newSettings);
                            setHistoryA(prev => [...prev.slice(0, historyIndexA + 1), newSettings]);
                            setHistoryIndexA(prev => prev + 1);
                          } else {
                            setSettingsB(newSettings);
                            setHistoryB(prev => [...prev.slice(0, historyIndexB + 1), newSettings]);
                            setHistoryIndexB(prev => prev + 1);
                          }
                          audioEngine.current?.applySettings(newSettings);
                        }}
                      />
                    </div>
                  </div>

                  {/* Right Column: AI Insights */}
                  <div className="lg:col-span-4 space-y-8">
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-8 rounded-3xl shadow-2xl shadow-blue-900/20 relative overflow-hidden group">
                      <AnimatePresence>
                        {isAnalyzing && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="absolute inset-0 bg-indigo-900/60 backdrop-blur-md z-20 flex flex-col items-center justify-center gap-4"
                          >
                            <div className="relative">
                              <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin" />
                              <Sparkles className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-white animate-pulse" />
                            </div>
                            <div className="text-center">
                              <p className="text-white font-bold text-sm">AI is listening...</p>
                              <p className="text-blue-100 text-[10px] uppercase tracking-widest mt-1">Surgical Spectral Analysis</p>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl group-hover:scale-150 transition-transform duration-1000"></div>
                      <div className="relative space-y-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center">
                            <Sparkles className="text-white w-5 h-5" />
                          </div>
                          <h3 className="text-lg font-bold text-white uppercase tracking-tight">AI Mastering Assistant</h3>
                        </div>
                        <p className="text-blue-100 text-sm leading-relaxed">
                          Let our AI analyze your mix and provide surgical recommendations for a professional finish.
                        </p>
                        <button 
                          onClick={analyze}
                          disabled={isAnalyzing}
                          className="w-full py-4 bg-white text-blue-600 rounded-2xl font-black uppercase tracking-widest hover:bg-blue-50 transition-all flex items-center justify-center gap-3 shadow-xl disabled:opacity-50"
                        >
                          {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Zap className="w-5 h-5" />}
                          {isAnalyzing ? 'Analyzing Mix...' : 'Start AI Analysis'}
                        </button>

                        <AnimatePresence>
                          {error && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-2 flex items-center gap-2 text-red-200 text-xs font-medium bg-red-500/20 p-3 rounded-xl border border-red-500/30">
                                <AlertCircle className="w-4 h-4 shrink-0" />
                                {error}
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {analysis && (
                      <motion.div 
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="space-y-8"
                      >
                        <AnalysisMetrics metrics={metrics} />

                        <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 space-y-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-blue-600/10 rounded-xl flex items-center justify-center">
                              <Info className="text-blue-400 w-5 h-5" />
                            </div>
                            <h3 className="text-lg font-bold text-white uppercase tracking-tight">Mix Critique</h3>
                          </div>
                          <div className="prose prose-invert prose-sm max-w-none prose-p:text-gray-400 prose-headings:text-white prose-strong:text-blue-400 markdown-body">
                            <Markdown>{analysis}</Markdown>
                          </div>
                        </div>

                        {recommendations.length > 0 && (
                          <div className="bg-gray-900/50 p-8 rounded-3xl border border-gray-800 space-y-6">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-indigo-600/10 rounded-xl flex items-center justify-center">
                                <ShoppingBag className="text-indigo-400 w-5 h-5" />
                              </div>
                              <h3 className="text-lg font-bold text-white uppercase tracking-tight">Gear Recommendations</h3>
                            </div>
                            <div className="space-y-4">
                              {recommendations.map((rec, i) => (
                                <div key={i} className="p-4 bg-gray-800/50 rounded-2xl border border-gray-700/50 space-y-2">
                                  <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-white text-sm">{rec.name}</h4>
                                    <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter">
                                      {rec.category}
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-400 leading-relaxed">{rec.reason}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'generate' && (
            <motion.div
              key="generate"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <MusicGenerator onLoadToMaster={async (blob, name) => {
                const newFile = new File([blob], name, { type: blob.type });
                await resetAndLoadFile(newFile);
                setActiveTab('mastering');
                setShortcutFeedback('Generated Track Loaded');
              }} />
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-4xl mx-auto"
            >
              <div className="bg-gray-900/50 p-12 rounded-[40px] border border-gray-800 text-center space-y-6">
                <div className="w-20 h-20 bg-gray-800 rounded-3xl flex items-center justify-center mx-auto">
                  <History className="w-10 h-10 text-gray-600" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-2xl font-bold text-white">Mastering History</h3>
                  <p className="text-gray-500">Your recent mastering sessions will appear here.</p>
                </div>
                <button 
                  onClick={() => setActiveTab('mastering')}
                  className="px-8 py-3 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-500 transition-all"
                >
                  Start New Session
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Batch Processor Overlay */}
      {batchFiles.length > 0 && (
        <BatchProcessor 
          files={batchFiles} 
          settings={settings}
          onRemoveFile={(index) => setBatchFiles(prev => prev.filter((_, i) => i !== index))}
          onClearAll={() => setBatchFiles([])}
        />
      )}

      {/* Error Toast */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-8 right-8 z-[100] bg-red-500 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border border-red-400/50 backdrop-blur-xl"
          >
            <AlertCircle className="w-6 h-6" />
            <div className="flex-1">
              <p className="font-bold text-sm">Error</p>
              <p className="text-xs opacity-90">{error}</p>
            </div>
            <button 
              onClick={() => setError(null)}
              className="p-1 hover:bg-white/20 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 rotate-90" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="mt-24 pt-12 pb-12 border-t border-gray-800/50 flex flex-col md:flex-row items-center justify-between gap-8 text-gray-500 text-xs">
        <div className="flex flex-col items-center md:items-start gap-2">
          <div className="flex items-center gap-2">
            <Waves className="w-4 h-4 text-blue-500" />
            <span className="font-black italic text-white uppercase tracking-tighter">SonicMaster</span>
            <span className="text-[8px] bg-blue-500/10 px-1 rounded text-blue-400 font-bold">AI STUDIO</span>
          </div>
          <p>© 2026 SonicMaster AI Studio. All rights reserved.</p>
        </div>
        <div className="flex items-center gap-6">
          <Link to="/terms" className="hover:text-blue-400 transition-colors">Terms of Service</Link>
          <Link to="/privacy" className="hover:text-blue-400 transition-colors">Privacy Policy</Link>
          <Link to="/support" className="hover:text-blue-400 transition-colors">Support</Link>
          <a href="https://github.com/Goonie239" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">GitHub</a>
        </div>
      </footer>
    </div>
  );
}
