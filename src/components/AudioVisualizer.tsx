/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import WaveSurfer from 'wavesurfer.js';

interface AudioVisualizerProps {
  file: File | string | null;
  onReady?: (wavesurfer: WaveSurfer) => void;
  height?: number;
  waveColor?: string;
  progressColor?: string;
  analyser?: AnalyserNode | null;
  analysersLR?: { L: AnalyserNode, R: AnalyserNode } | null;
  getGainReduction?: () => number | undefined;
  isPlaying?: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ 
  file, 
  onReady, 
  height = 100,
  waveColor = '#4b5563',
  progressColor = '#3b82f6',
  analyser,
  analysersLR,
  getGainReduction,
  isPlaying = false
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reductionCanvasRef = useRef<HTMLCanvasElement>(null);
  const meterCanvasRef = useRef<HTMLCanvasElement>(null);
  const correlationCanvasRef = useRef<HTMLCanvasElement>(null);
  const lufsCanvasRef = useRef<HTMLCanvasElement>(null);
  const wavesurferRef = useRef<WaveSurfer | null>(null);
  const animationRef = useRef<number | null>(null);
  const peakRef = useRef<number>(0);
  const lufsRef = useRef<number>(-60);

  useEffect(() => {
    if (!containerRef.current || !file) return;

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor,
      progressColor,
      cursorColor: '#ffffff',
      barWidth: 2,
      barRadius: 3,
      height,
      normalize: true,
    });

    if (typeof file === 'string') {
      ws.load(file);
    } else {
      const url = URL.createObjectURL(file);
      ws.load(url);
    }

    ws.on('ready', () => {
      wavesurferRef.current = ws;
      onReady?.(ws);
    });

    return () => {
      ws.destroy();
    };
  }, [file, waveColor, progressColor, height]);

  useEffect(() => {
    if (!analyser || !isPlaying || !canvasRef.current || !reductionCanvasRef.current || !meterCanvasRef.current || !correlationCanvasRef.current || !lufsCanvasRef.current) {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const redCanvas = reductionCanvasRef.current;
    const redCtx = redCanvas.getContext('2d');
    const meterCanvas = meterCanvasRef.current;
    const meterCtx = meterCanvas.getContext('2d');
    const corrCanvas = correlationCanvasRef.current;
    const corrCtx = corrCanvas.getContext('2d');
    const lufsCanvas = lufsCanvasRef.current;
    const lufsCtx = lufsCanvas.getContext('2d');
    if (!ctx || !redCtx || !meterCtx || !corrCtx || !lufsCtx) return;

    const bufferLength = analyser.frequencyBinCount;
    const freqData = new Uint8Array(bufferLength);
    const timeData = new Uint8Array(bufferLength);
    const timeDataL = new Uint8Array(bufferLength);
    const timeDataR = new Uint8Array(bufferLength);

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);
      
      if (analysersLR) {
        analysersLR.L.getByteTimeDomainData(timeDataL);
        analysersLR.R.getByteTimeDomainData(timeDataR);
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      redCtx.clearRect(0, 0, redCanvas.width, redCanvas.height);
      meterCtx.clearRect(0, 0, meterCanvas.width, meterCanvas.height);
      corrCtx.clearRect(0, 0, corrCanvas.width, corrCanvas.height);
      lufsCtx.clearRect(0, 0, lufsCanvas.width, lufsCanvas.height);
      
      // Draw Spectrum
      const barWidth = (canvas.width / bufferLength) * 2.5;
      let x = 0;

      for (let i = 0; i < bufferLength; i++) {
        const barHeight = (freqData[i] / 255) * canvas.height;
        const hue = (i / bufferLength) * 360;
        ctx.fillStyle = `hsla(${hue}, 70%, 60%, 0.3)`;
        ctx.fillRect(x, canvas.height - barHeight, barWidth, barHeight);
        x += barWidth + 1;
      }

      // Draw Gain Reduction
      if (getGainReduction) {
        const reduction = getGainReduction();
        if (reduction !== undefined) {
          const redHeight = (Math.abs(reduction) / 20) * redCanvas.height;
          redCtx.fillStyle = '#ef4444';
          redCtx.fillRect(0, 0, redCanvas.width, redHeight);
        }
      }

      // Calculate RMS and Peak
      let sum = 0;
      let max = 0;
      let correlation = 0;
      let sumL = 0;
      let sumR = 0;
      let sumLR = 0;

      for (let i = 0; i < bufferLength; i++) {
        const sample = (timeData[i] - 128) / 128;
        sum += sample * sample;
        if (Math.abs(sample) > max) max = Math.abs(sample);
        
        if (analysersLR) {
          const sL = (timeDataL[i] - 128) / 128;
          const sR = (timeDataR[i] - 128) / 128;
          sumL += sL * sL;
          sumR += sR * sR;
          sumLR += sL * sR;
        }
      }
      
      const rms = Math.sqrt(sum / bufferLength);
      
      // Calculate Correlation
      if (analysersLR && sumL > 0 && sumR > 0) {
        correlation = sumLR / (Math.sqrt(sumL) * Math.sqrt(sumR));
      } else if (!analysersLR) {
        correlation = 1; // Mono
      }

      // Smooth peak decay
      if (max > peakRef.current) {
        peakRef.current = max;
      } else {
        peakRef.current *= 0.95;
      }

      // Draw Peak/RMS Meter
      const rmsHeight = rms * meterCanvas.height;
      meterCtx.fillStyle = '#3b82f6';
      meterCtx.fillRect(0, meterCanvas.height - rmsHeight, meterCanvas.width, rmsHeight);

      const peakY = meterCanvas.height - (peakRef.current * meterCanvas.height);
      meterCtx.fillStyle = '#ffffff';
      meterCtx.fillRect(0, peakY, meterCanvas.width, 2);

      // Draw Correlation Meter
      // Correlation is -1 to 1. Map to 0 to height.
      const corrX = ((correlation + 1) / 2) * corrCanvas.width;
      corrCtx.fillStyle = correlation > 0 ? '#10b981' : '#ef4444';
      corrCtx.fillRect(corrX - 1, 0, 2, corrCanvas.height);
      
      // Draw center line
      corrCtx.strokeStyle = 'rgba(255,255,255,0.2)';
      corrCtx.beginPath();
      corrCtx.moveTo(corrCanvas.width / 2, 0);
      corrCtx.lineTo(corrCanvas.width / 2, corrCanvas.height);
      corrCtx.stroke();

      // Calculate LUFS (simplified)
      const lufs = 20 * Math.log10(rms + 1e-6);
      lufsRef.current = lufsRef.current * 0.9 + lufs * 0.1;
      
      // Draw LUFS Meter (-60 to 0)
      const lufsHeight = ((lufsRef.current + 60) / 60) * lufsCanvas.height;
      lufsCtx.fillStyle = lufsRef.current > -14 ? '#fbbf24' : '#10b981';
      lufsCtx.fillRect(0, lufsCanvas.height - lufsHeight, lufsCanvas.width, lufsHeight);
    };

    draw();

    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [analyser, analysersLR, isPlaying, getGainReduction]);

  return (
    <div className="relative w-full flex flex-col gap-4">
      <div className="relative w-full flex gap-2">
        <div className="relative flex-1">
          <div ref={containerRef} className="w-full" id="waveform-container" />
          <canvas 
            ref={canvasRef} 
            className="absolute inset-0 w-full h-full pointer-events-none opacity-50"
            width={800}
            height={height}
          />
        </div>
        
        {/* Gain Reduction Meter */}
        <div className="flex flex-col gap-1">
          <span className="text-[6px] text-gray-500 font-bold uppercase text-center">GR</span>
          <div className="w-4 bg-gray-900 rounded-lg overflow-hidden relative border border-gray-800 flex-1">
            <canvas 
              ref={reductionCanvasRef}
              className="w-full h-full"
              width={16}
              height={height}
            />
            <div className="absolute inset-0 flex flex-col justify-between items-center py-1 pointer-events-none">
              <span className="text-[6px] text-gray-500 font-bold">0</span>
              <span className="text-[6px] text-gray-500 font-bold">-20</span>
            </div>
          </div>
        </div>

        {/* Peak/RMS Meter */}
        <div className="flex flex-col gap-1">
          <span className="text-[6px] text-gray-500 font-bold uppercase text-center">LVL</span>
          <div className="w-4 bg-gray-900 rounded-lg overflow-hidden relative border border-gray-800 flex-1">
            <canvas 
              ref={meterCanvasRef}
              className="w-full h-full"
              width={16}
              height={height}
            />
            <div className="absolute inset-0 flex flex-col justify-between items-center py-1 pointer-events-none">
              <span className="text-[6px] text-gray-500 font-bold">0</span>
              <span className="text-[6px] text-gray-500 font-bold">-inf</span>
            </div>
          </div>
        </div>

        {/* LUFS Meter */}
        <div className="flex flex-col gap-1">
          <span className="text-[6px] text-gray-500 font-bold uppercase text-center">LUFS</span>
          <div className="w-4 bg-gray-900 rounded-lg overflow-hidden relative border border-gray-800 flex-1">
            <canvas 
              ref={lufsCanvasRef}
              className="w-full h-full"
              width={16}
              height={height}
            />
            <div className="absolute inset-0 flex flex-col justify-between items-center py-1 pointer-events-none">
              <span className="text-[6px] text-gray-500 font-bold">0</span>
              <span className="text-[6px] text-gray-500 font-bold">-60</span>
            </div>
          </div>
        </div>
      </div>

      {/* Correlation Meter */}
      <div className="flex items-center gap-2 px-4">
        <span className="text-[8px] text-gray-500 font-bold uppercase tracking-widest">Phase Correlation</span>
        <div className="flex-1 h-2 bg-gray-900 rounded-full overflow-hidden relative border border-gray-800">
          <canvas 
            ref={correlationCanvasRef}
            className="w-full h-full"
            width={400}
            height={8}
          />
          <div className="absolute inset-0 flex justify-between items-center px-2 pointer-events-none">
            <span className="text-[6px] text-gray-600 font-bold">-1</span>
            <span className="text-[6px] text-gray-600 font-bold">0</span>
            <span className="text-[6px] text-gray-600 font-bold">+1</span>
          </div>
        </div>
      </div>
    </div>
  );
};
