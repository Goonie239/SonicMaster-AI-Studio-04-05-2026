/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { Support } from './components/Support';
import { Privacy } from './components/Privacy';
import { Terms } from './components/Terms';
import ReactMarkdown from 'react-markdown';
import confetti from 'canvas-confetti';

import { AudioEngine, DEFAULT_SETTINGS, MasteringSettings } from './lib/audioEngine';
import { analyzeAudio, AudioMetrics, getLiveFeedback, GearRecommendation } from './lib/gemini';
import { AudioVisualizer } from './components/AudioVisualizer';
import { MasteringControls } from './components/MasteringControls';
import { MusicGenerator } from './components/MusicGenerator';
import { PresetManager } from './components/PresetManager';
import { BatchProcessor } from './components/BatchProcessor';
import { Studio } from './components/Studio';

type Tab = 'mastering' | 'generate' | 'history';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Studio />} />
        <Route path="/support" element={<Support />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
      </Routes>
    </Router>
  );
}
