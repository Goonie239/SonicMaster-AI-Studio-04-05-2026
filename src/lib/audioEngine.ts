/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface MasteringSettings {
  lowGain: number; // dB
  lowMidGain: number; // dB
  midGain: number; // dB
  highMidGain: number; // dB
  highGain: number; // dB
  compressionThreshold: number; // dB
  compressionRatio: number;
  makeupGain: number; // dB
  limiterThreshold: number; // dB
  reverbDecay: number; // seconds
  reverbWet: number; // 0 to 1
  stereoWidth: number; // 0 to 2 (1 = original)
  saturation: number; // 0 to 100
  masterGain: number; // dB
  autoGain: boolean;
}

export const DEFAULT_SETTINGS: MasteringSettings = {
  lowGain: 0,
  lowMidGain: 0,
  midGain: 0,
  highMidGain: 0,
  highGain: 0,
  compressionThreshold: -20,
  compressionRatio: 2,
  makeupGain: 0,
  limiterThreshold: -1,
  reverbDecay: 1.5,
  reverbWet: 0,
  stereoWidth: 1,
  saturation: 0,
  masterGain: 0,
  autoGain: false,
};

export const FACTORY_PRESETS: Record<string, MasteringSettings> = {
  "Default": DEFAULT_SETTINGS,
  "Clear & Bright": {
    ...DEFAULT_SETTINGS,
    lowGain: -1,
    midGain: 1,
    highGain: 3,
    compressionThreshold: -18,
    compressionRatio: 2.5,
    makeupGain: 2,
    limiterThreshold: -0.5,
    reverbDecay: 1.2,
    reverbWet: 0.03,
  },
  "Punchy Lows": {
    ...DEFAULT_SETTINGS,
    lowGain: 4,
    midGain: -1,
    highGain: 0,
    compressionThreshold: -22,
    compressionRatio: 4,
    makeupGain: 3,
    limiterThreshold: -0.5,
    reverbDecay: 1.5,
    reverbWet: 0.02,
  },
  "Balanced Master": {
    ...DEFAULT_SETTINGS,
    lowGain: 1,
    midGain: 0.5,
    highGain: 1.5,
    compressionThreshold: -16,
    compressionRatio: 2,
    makeupGain: 1.5,
    limiterThreshold: -0.3,
    reverbDecay: 1.8,
    reverbWet: 0.05,
  },
  "Radio Ready": {
    ...DEFAULT_SETTINGS,
    lowGain: 2,
    midGain: 1,
    highGain: 2,
    compressionThreshold: -24,
    compressionRatio: 3.5,
    makeupGain: 4,
    limiterThreshold: -0.1,
    reverbDecay: 1.4,
    reverbWet: 0.06,
  },
  "Ambient Space": {
    ...DEFAULT_SETTINGS,
    lowGain: 1,
    midGain: -1,
    highGain: 2,
    compressionThreshold: -20,
    compressionRatio: 2,
    makeupGain: 2,
    limiterThreshold: -0.5,
    reverbDecay: 4.5,
    reverbWet: 0.25,
  },
  "Goonie Finesse Signature": {
    ...DEFAULT_SETTINGS,
    lowGain: 3.5,
    midGain: 1.2,
    highGain: 2.8,
    compressionThreshold: -24,
    compressionRatio: 3.2,
    autoGain: true,
    limiterThreshold: -0.2,
    reverbDecay: 2.2,
    reverbWet: 0.12,
  }
};

export class AudioEngine {
  private context: AudioContext;
  private source: AudioBufferSourceNode | null = null;
  private buffer: AudioBuffer | null = null;

  // Mastering Nodes
  private lowFilter: BiquadFilterNode;
  private lowMidFilter: BiquadFilterNode;
  private midFilter: BiquadFilterNode;
  private highMidFilter: BiquadFilterNode;
  private highFilter: BiquadFilterNode;
  
  // Reverb Nodes
  private reverbNode: ConvolverNode;
  private reverbWetNode: GainNode;
  private dryNode: GainNode;
  private reverbOutput: GainNode;

  private compressor: DynamicsCompressorNode;
  private makeupGainNode: GainNode;
  private limiter: DynamicsCompressorNode;
  
  // Saturation
  private shaper: WaveShaperNode;
  
  // Stereo Width
  private splitter: ChannelSplitterNode;
  private merger: ChannelMergerNode;
  private midGain: GainNode;
  private sideGain: GainNode;
  
  private masterGainNode: GainNode;
  private analyzer: AnalyserNode;
  private analyzerL: AnalyserNode;
  private analyzerR: AnalyserNode;

  // Bypass Nodes
  private dryPath: GainNode;
  private wetPath: GainNode;

  constructor() {
    this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
    
    // EQ
    this.lowFilter = this.context.createBiquadFilter();
    this.lowFilter.type = 'lowshelf';
    this.lowFilter.frequency.value = 250;

    this.lowMidFilter = this.context.createBiquadFilter();
    this.lowMidFilter.type = 'peaking';
    this.lowMidFilter.frequency.value = 500;
    this.lowMidFilter.Q.value = 1;

    this.midFilter = this.context.createBiquadFilter();
    this.midFilter.type = 'peaking';
    this.midFilter.frequency.value = 1000;
    this.midFilter.Q.value = 1;

    this.highMidFilter = this.context.createBiquadFilter();
    this.highMidFilter.type = 'peaking';
    this.highMidFilter.frequency.value = 2500;
    this.highMidFilter.Q.value = 1;

    this.highFilter = this.context.createBiquadFilter();
    this.highFilter.type = 'highshelf';
    this.highFilter.frequency.value = 4000;

    // Reverb
    this.reverbNode = this.context.createConvolver();
    this.reverbWetNode = this.context.createGain();
    this.dryNode = this.context.createGain();
    this.reverbOutput = this.context.createGain();
    
    // Initialize reverb with a default impulse response
    this.updateReverbImpulse(DEFAULT_SETTINGS.reverbDecay);
    this.reverbWetNode.gain.value = DEFAULT_SETTINGS.reverbWet;
    this.dryNode.gain.value = 1 - DEFAULT_SETTINGS.reverbWet;

    // Compressor
    this.compressor = this.context.createDynamicsCompressor();
    this.compressor.threshold.value = -20;
    this.compressor.knee.value = 10;
    this.compressor.ratio.value = 2;
    this.compressor.attack.value = 0.01;
    this.compressor.release.value = 0.1;

    // Makeup Gain
    this.makeupGainNode = this.context.createGain();
    
    // Saturation
    this.shaper = this.context.createWaveShaper();
    this.shaper.curve = this.makeDistortionCurve(0);
    this.shaper.oversample = '4x';
    
    // Stereo Width (Mid/Side processing)
    this.splitter = this.context.createChannelSplitter(2);
    this.merger = this.context.createChannelMerger(2);
    this.midGain = this.context.createGain();
    this.sideGain = this.context.createGain();

    // Limiter (using a very fast compressor)
    this.limiter = this.context.createDynamicsCompressor();
    this.limiter.threshold.value = -1;
    this.limiter.knee.value = 0;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.001;
    this.limiter.release.value = 0.05;

    // Master Gain
    this.masterGainNode = this.context.createGain();
    this.masterGainNode.gain.value = 1;

    // Bypass Nodes
    this.dryPath = this.context.createGain();
    this.wetPath = this.context.createGain();
    this.dryPath.gain.value = 0; // Default to wet
    this.wetPath.gain.value = 1;

    // Analyzer
    this.analyzer = this.context.createAnalyser();
    this.analyzer.fftSize = 2048;
    
    this.analyzerL = this.context.createAnalyser();
    this.analyzerL.fftSize = 2048;
    this.analyzerR = this.context.createAnalyser();
    this.analyzerR.fftSize = 2048;
    
    const finalSplitter = this.context.createChannelSplitter(2);

    // Chain: Source -> EQ -> Saturation -> Reverb (Wet/Dry) -> Compressor -> Makeup -> Stereo Width -> Limiter -> WetPath -> Mixer -> Analyzer -> Destination
    // Dry Path: Source -> DryPath -> Mixer -> Analyzer -> Destination
    this.lowFilter.connect(this.lowMidFilter);
    this.lowMidFilter.connect(this.midFilter);
    this.midFilter.connect(this.highMidFilter);
    this.highMidFilter.connect(this.highFilter);
    this.highFilter.connect(this.shaper);
    
    // Split for Reverb
    this.shaper.connect(this.reverbNode);
    this.shaper.connect(this.dryNode);
    
    this.reverbNode.connect(this.reverbWetNode);
    this.reverbWetNode.connect(this.reverbOutput);
    this.dryNode.connect(this.reverbOutput);
    
    this.reverbOutput.connect(this.compressor);
    this.compressor.connect(this.makeupGainNode);
    
    // Stereo Width (Mid/Side processing)
    this.makeupGainNode.connect(this.splitter);
    
    // Mid = (L + R) / 2
    this.splitter.connect(this.midGain, 0);
    this.splitter.connect(this.midGain, 1);
    this.midGain.gain.value = 0.5;
    
    // Side = (L - R) / 2
    this.splitter.connect(this.sideGain, 0);
    const inverter = this.context.createGain();
    inverter.gain.value = -1;
    this.splitter.connect(inverter, 1);
    inverter.connect(this.sideGain);
    this.sideGain.gain.value = 0.5;
    
    // Reconstruct L/R
    // L = Mid + Side
    this.midGain.connect(this.merger, 0, 0);
    this.sideGain.connect(this.merger, 0, 0);
    
    // R = Mid - Side
    this.midGain.connect(this.merger, 0, 1);
    const sideInverter = this.context.createGain();
    sideInverter.gain.value = -1;
    this.sideGain.connect(sideInverter);
    sideInverter.connect(this.merger, 0, 1);
    
    this.merger.connect(this.limiter);
    this.limiter.connect(this.masterGainNode);
    this.masterGainNode.connect(this.wetPath);
    
    // Mixer
    this.wetPath.connect(this.analyzer);
    this.dryPath.connect(this.analyzer);
    
    this.analyzer.connect(finalSplitter);
    finalSplitter.connect(this.analyzerL, 0);
    finalSplitter.connect(this.analyzerR, 1);
    
    this.analyzer.connect(this.context.destination);
  }

  private makeDistortionCurve(amount: number) {
    const k = amount;
    const n_samples = 44100;
    const curve = new Float32Array(n_samples);
    const deg = Math.PI / 180;
    for (let i = 0; i < n_samples; ++i) {
      const x = (i * 2) / n_samples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  setBypass(bypass: boolean) {
    const now = this.context.currentTime;
    this.dryPath.gain.setTargetAtTime(bypass ? 1 : 0, now, 0.05);
    this.wetPath.gain.setTargetAtTime(bypass ? 0 : 1, now, 0.05);
  }

  private updateReverbImpulse(decayTime: number) {
    const sampleRate = this.context.sampleRate;
    const length = sampleRate * decayTime;
    const impulse = this.context.createBuffer(2, length, sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        // Exponential decay noise
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
      }
    }
    this.reverbNode.buffer = impulse;
  }

  async loadAudio(file: File) {
    const arrayBuffer = await file.arrayBuffer();
    this.buffer = await this.context.decodeAudioData(arrayBuffer);
  }

  applySettings(settings: MasteringSettings) {
    this.lowFilter.gain.setTargetAtTime(settings.lowGain, this.context.currentTime, 0.1);
    this.lowMidFilter.gain.setTargetAtTime(settings.lowMidGain, this.context.currentTime, 0.1);
    this.midFilter.gain.setTargetAtTime(settings.midGain, this.context.currentTime, 0.1);
    this.highMidFilter.gain.setTargetAtTime(settings.highMidGain, this.context.currentTime, 0.1);
    this.highFilter.gain.setTargetAtTime(settings.highGain, this.context.currentTime, 0.1);
    
    // Update Reverb
    const currentDecay = this.reverbNode.buffer?.duration || 0;
    if (Math.abs(currentDecay - settings.reverbDecay) > 0.1) {
      this.updateReverbImpulse(settings.reverbDecay);
    }
    this.reverbWetNode.gain.setTargetAtTime(settings.reverbWet, this.context.currentTime, 0.1);
    this.dryNode.gain.setTargetAtTime(1 - settings.reverbWet, this.context.currentTime, 0.1);

    // Update Saturation
    this.shaper.curve = this.makeDistortionCurve(settings.saturation);

    // Update Stereo Width
    // Mid gain stays at 0.5 (normalized)
    // Side gain is adjusted: width 1 = 0.5, width 2 = 1.0, width 0 = 0.0
    this.sideGain.gain.setTargetAtTime(0.5 * settings.stereoWidth, this.context.currentTime, 0.1);

    this.compressor.threshold.setTargetAtTime(settings.compressionThreshold, this.context.currentTime, 0.1);
    this.compressor.ratio.setTargetAtTime(settings.compressionRatio, this.context.currentTime, 0.1);
    
    let finalMakeupGain = settings.makeupGain;
    if (settings.autoGain) {
      // Auto-makeup gain formula: compensate for gain reduction
      // We use a factor of 0.6 to avoid over-compensating for peaks
      const autoMakeup = -(settings.compressionThreshold * (1 - 1 / settings.compressionRatio)) * 0.6;
      finalMakeupGain = autoMakeup;
    }

    this.makeupGainNode.gain.setTargetAtTime(Math.pow(10, finalMakeupGain / 20), this.context.currentTime, 0.1);
    
    this.limiter.threshold.setTargetAtTime(settings.limiterThreshold, this.context.currentTime, 0.1);

    this.masterGainNode.gain.setTargetAtTime(Math.pow(10, settings.masterGain / 20), this.context.currentTime, 0.1);
  }

  play(onEnded?: () => void) {
    if (!this.buffer) return;
    if (this.context.state === 'suspended') {
      this.context.resume();
    }
    this.stop();
    this.source = this.context.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.connect(this.lowFilter);
    this.source.connect(this.dryPath);
    this.source.onended = onEnded || null;
    this.source.start(0);
  }

  stop() {
    if (this.source) {
      this.source.stop();
      this.source = null;
    }
  }

  destroy() {
    if (this.context.state !== 'closed') {
      this.context.close();
    }
  }

  getAnalyzer() {
    return this.analyzer;
  }

  getAnalyzersLR() {
    return { L: this.analyzerL, R: this.analyzerR };
  }

  getGainReduction() {
    return this.compressor.reduction;
  }

  getContext() {
    return this.context;
  }

  getBuffer() {
    return this.buffer;
  }

  // Method to render the mastered audio to a Blob
  async exportMastered(): Promise<Blob> {
    if (!this.buffer) throw new Error('No audio loaded');

    const offlineCtx = new OfflineAudioContext(
      this.buffer.numberOfChannels,
      this.buffer.length,
      this.buffer.sampleRate
    );

    const source = offlineCtx.createBufferSource();
    source.buffer = this.buffer;

    const low = offlineCtx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 250;
    low.gain.value = this.lowFilter.gain.value;

    const lowMid = offlineCtx.createBiquadFilter();
    lowMid.type = 'peaking';
    lowMid.frequency.value = 500;
    lowMid.Q.value = 1;
    lowMid.gain.value = this.lowMidFilter.gain.value;

    const mid = offlineCtx.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1000;
    mid.Q.value = 1;
    mid.gain.value = this.midFilter.gain.value;

    const highMid = offlineCtx.createBiquadFilter();
    highMid.type = 'peaking';
    highMid.frequency.value = 2500;
    highMid.Q.value = 1;
    highMid.gain.value = this.highMidFilter.gain.value;

    const high = offlineCtx.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 4000;
    high.gain.value = this.highFilter.gain.value;

    // Saturation in Offline Context
    const shaper = offlineCtx.createWaveShaper();
    shaper.curve = this.shaper.curve;
    shaper.oversample = '4x';

    // Reverb in Offline Context
    const rev = offlineCtx.createConvolver();
    const revWet = offlineCtx.createGain();
    const dry = offlineCtx.createGain();
    const revOut = offlineCtx.createGain();
    
    // Synthesize same impulse for offline
    const decayTime = this.reverbNode.buffer?.duration || DEFAULT_SETTINGS.reverbDecay;
    const length = offlineCtx.sampleRate * decayTime;
    const impulse = offlineCtx.createBuffer(2, length, offlineCtx.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        channelData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
      }
    }
    rev.buffer = impulse;
    revWet.gain.value = this.reverbWetNode.gain.value;
    dry.gain.value = this.dryNode.gain.value;

    const comp = offlineCtx.createDynamicsCompressor();
    comp.threshold.value = this.compressor.threshold.value;
    comp.knee.value = 10;
    comp.ratio.value = this.compressor.ratio.value;
    comp.attack.value = 0.01;
    comp.release.value = 0.1;

    const makeup = offlineCtx.createGain();
    let finalMakeupGain = this.makeupGainNode.gain.value;
    makeup.gain.value = finalMakeupGain;

    // Stereo Width in Offline Context
    const splitter = offlineCtx.createChannelSplitter(2);
    const merger = offlineCtx.createChannelMerger(2);
    const midG = offlineCtx.createGain();
    const sideG = offlineCtx.createGain();
    midG.gain.value = 0.5;
    sideG.gain.value = this.sideGain.gain.value;

    const limit = offlineCtx.createDynamicsCompressor();
    limit.threshold.value = this.limiter.threshold.value;
    limit.knee.value = 0;
    limit.ratio.value = 20;
    limit.attack.value = 0.001;
    limit.release.value = 0.05;

    const master = offlineCtx.createGain();
    master.gain.value = this.masterGainNode.gain.value;

    source.connect(low);
    low.connect(lowMid);
    lowMid.connect(mid);
    mid.connect(highMid);
    highMid.connect(high);
    high.connect(shaper);
    
    shaper.connect(rev);
    shaper.connect(dry);
    rev.connect(revWet);
    revWet.connect(revOut);
    dry.connect(revOut);
    
    revOut.connect(comp);
    comp.connect(makeup);
    
    makeup.connect(splitter);
    splitter.connect(midG, 0);
    splitter.connect(midG, 1);
    splitter.connect(sideG, 0);
    const inverter = offlineCtx.createGain();
    inverter.gain.value = -1;
    splitter.connect(inverter, 1);
    inverter.connect(sideG);
    
    midG.connect(merger, 0, 0);
    sideG.connect(merger, 0, 0);
    midG.connect(merger, 0, 1);
    const sideInverter = offlineCtx.createGain();
    sideInverter.gain.value = -1;
    sideG.connect(sideInverter);
    sideInverter.connect(merger, 0, 1);
    
    merger.connect(limit);
    limit.connect(master);
    master.connect(offlineCtx.destination);

    source.start(0);
    const renderedBuffer = await offlineCtx.startRendering();

    // Convert AudioBuffer to WAV
    return this.audioBufferToWav(renderedBuffer);
  }

  private audioBufferToWav(buffer: AudioBuffer): Blob {
    const length = buffer.length * buffer.numberOfChannels * 2 + 44;
    const view = new DataView(new ArrayBuffer(length));
    const channels = [];
    let offset = 0;
    let pos = 0;

    // Write WAV header
    const setString = (s: string) => {
      for (let i = 0; i < s.length; i++) view.setUint8(pos++, s.charCodeAt(i));
    };

    setString('RIFF');
    view.setUint32(pos, length - 8, true); pos += 4;
    setString('WAVE');
    setString('fmt ');
    view.setUint32(pos, 16, true); pos += 4;
    view.setUint16(pos, 1, true); pos += 2;
    view.setUint16(pos, buffer.numberOfChannels, true); pos += 2;
    view.setUint32(pos, buffer.sampleRate, true); pos += 4;
    view.setUint32(pos, buffer.sampleRate * 2 * buffer.numberOfChannels, true); pos += 4;
    view.setUint16(pos, buffer.numberOfChannels * 2, true); pos += 2;
    view.setUint16(pos, 16, true); pos += 2;
    setString('data');
    view.setUint32(pos, length - pos - 4, true); pos += 4;

    // Write samples
    for (let i = 0; i < buffer.numberOfChannels; i++) channels.push(buffer.getChannelData(i));

    while (pos < length) {
      for (let i = 0; i < buffer.numberOfChannels; i++) {
        let sample = Math.max(-1, Math.min(1, channels[i][offset]));
        sample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF;
        view.setInt16(pos, sample, true);
        pos += 2;
      }
      offset++;
    }

    return new Blob([view], { type: 'audio/wav' });
  }
}
