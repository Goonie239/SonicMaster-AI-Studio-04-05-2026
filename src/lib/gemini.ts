/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { GoogleGenAI, Type } from "@google/genai";
import { MasteringSettings } from "./audioEngine";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface AudioMetrics {
  frequencyBalance: {
    low: number;
    lowMid: number;
    mid: number;
    highMid: number;
    high: number;
  };
  dynamics: {
    peakToRms: number;
    compressionNeed: number;
    crestFactor: number;
    lufsIntegrated: number;
  };
  stereoWidth: number;
  clarity: number;
  punch: number;
}

export interface GearRecommendation {
  name: string;
  category: string;
  reason: string;
  affiliateUrl: string;
}

async function handleAiError(error: any): Promise<never> {
  console.error('AI Error:', error);
  const message = error.message || String(error);
  if (error.name === 'AbortError' || message.includes('aborted') || message.includes('signal is aborted')) {
    throw new Error("The request was aborted. This can happen due to network instability or if the model took too long to respond. Please try again.");
  }
  throw error;
}

export async function analyzeAudio(audioBase64: string, mimeType: string): Promise<{ analysis: string, settings: MasteringSettings, metrics: AudioMetrics, recommendations: GearRecommendation[] }> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            {
              text: `You are a legendary, multi-Grammy-winning mastering engineer with decades of experience at top-tier studios like Abbey Road and Sterling Sound. Your task is to provide a deep, surgical analysis of the provided audio file and a professional mastering roadmap.

              ### 1. Mix Critique & Analysis
              Provide a detailed markdown analysis covering:
              - **Tonal Balance:** Identify specific frequency issues (e.g., "build-up at 300Hz", "harshness in the 3-5kHz range", "lack of air above 12kHz").
              - **Dynamics:** Analyze the transient response and overall dynamic range. Is it over-compressed? Does it lack impact?
              - **Stereo Image:** Evaluate the width, phase coherence, and placement of elements.
              - **Clarity & Separation:** How well do the instruments sit together? Are there masking issues?
              - **Mastering Roadmap:** A step-by-step plan on how you would approach this master.

              ### 2. Professional Mastering Settings
              Provide recommended settings for a Web Audio API mastering chain in JSON format. These settings should be your "starting point" for a world-class master.
              - lowGain (dB, -12 to 12)
              - lowMidGain (dB, -12 to 12)
              - midGain (dB, -12 to 12)
              - highMidGain (dB, -12 to 12)
              - highGain (dB, -12 to 12)
              - compressionThreshold (dB, -60 to 0)
              - compressionRatio (1 to 20)
              - makeupGain (dB, 0 to 12)
              - limiterThreshold (dB, -6 to 0)
              - reverbDecay (seconds, 0.1 to 5)
              - reverbWet (0 to 0.5)
              - stereoWidth (0 to 2, where 1 is original)
              - saturation (0 to 100, percentage of harmonic enhancement)
              - masterGain (dB, -12 to 12)
              - autoGain (boolean)

              ### 3. Technical Metrics (0-100 scale, except LUFS)
              - frequencyBalance: {low, lowMid, mid, highMid, high}
              - dynamics: {peakToRms, compressionNeed, crestFactor, lufsIntegrated (target -14 to -8 range)}
              - stereoWidth
              - clarity
              - punch

              ### 4. Gear & Plugin Recommendations
              Suggest 3 professional audio products (high-end hardware or industry-standard plugins) that would solve the specific problems identified in the mix.
              - name: Product name
              - category: (e.g., "Linear Phase EQ", "Optical Compressor", "Tape Saturation")
              - reason: A technical explanation of why this specific tool is the solution for this mix.
              - affiliateUrl: A placeholder URL.

              Return your response as a JSON object with four keys: "analysis" (markdown), "settings" (object), "metrics" (object), and "recommendations" (array).`
            },
            {
              inlineData: {
                data: audioBase64,
                mimeType: mimeType
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            analysis: { type: Type.STRING },
            settings: {
              type: Type.OBJECT,
              properties: {
                lowGain: { type: Type.NUMBER },
                lowMidGain: { type: Type.NUMBER },
                midGain: { type: Type.NUMBER },
                highMidGain: { type: Type.NUMBER },
                highGain: { type: Type.NUMBER },
                compressionThreshold: { type: Type.NUMBER },
                compressionRatio: { type: Type.NUMBER },
                makeupGain: { type: Type.NUMBER },
                limiterThreshold: { type: Type.NUMBER },
                reverbDecay: { type: Type.NUMBER },
                reverbWet: { type: Type.NUMBER },
                stereoWidth: { type: Type.NUMBER },
                saturation: { type: Type.NUMBER },
                masterGain: { type: Type.NUMBER },
                autoGain: { type: Type.BOOLEAN }
              },
              required: ["lowGain", "lowMidGain", "midGain", "highMidGain", "highGain", "compressionThreshold", "compressionRatio", "makeupGain", "limiterThreshold", "reverbDecay", "reverbWet", "stereoWidth", "saturation", "masterGain", "autoGain"]
            },
            metrics: {
              type: Type.OBJECT,
              properties: {
                frequencyBalance: {
                  type: Type.OBJECT,
                  properties: {
                    low: { type: Type.NUMBER },
                    lowMid: { type: Type.NUMBER },
                    mid: { type: Type.NUMBER },
                    highMid: { type: Type.NUMBER },
                    high: { type: Type.NUMBER }
                  },
                  required: ["low", "lowMid", "mid", "highMid", "high"]
                },
                dynamics: {
                  type: Type.OBJECT,
                  properties: {
                    peakToRms: { type: Type.NUMBER },
                    compressionNeed: { type: Type.NUMBER },
                    crestFactor: { type: Type.NUMBER },
                    lufsIntegrated: { type: Type.NUMBER }
                  },
                  required: ["peakToRms", "compressionNeed", "crestFactor", "lufsIntegrated"]
                },
                stereoWidth: { type: Type.NUMBER },
                clarity: { type: Type.NUMBER },
                punch: { type: Type.NUMBER }
              },
              required: ["frequencyBalance", "dynamics", "stereoWidth", "clarity", "punch"]
            },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  category: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  affiliateUrl: { type: Type.STRING }
                },
                required: ["name", "category", "reason", "affiliateUrl"]
              }
            }
          },
          required: ["analysis", "settings", "metrics", "recommendations"]
        }
      }
    });

    return JSON.parse(response.text || "{}");
  } catch (error) {
    return handleAiError(error);
  }
}

export async function getLiveFeedback(currentSettings: MasteringSettings, aiSettings: MasteringSettings, analysisContext: string, metrics: AudioMetrics | null): Promise<string> {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `You are an elite, multi-Grammy-winning mastering consultant. The user is currently fine-tuning their mastering chain, and they need your surgical precision.
      
      ### Context
      - **Initial Mix Analysis:** ${analysisContext}
      - **Original Mix Metrics:** ${JSON.stringify(metrics)}
      - **Target Mastering Profile (Your Recommendation):** ${JSON.stringify(aiSettings)}
      - **User's Current State (What they are hearing now):** ${JSON.stringify(currentSettings)}
      
      ### Task
      Provide a highly technical, concise (max 2 sentences) piece of advice. 
      - Analyze the *interaction* between their current settings and the original mix's problems.
      - If they have deviated from your target, explain *why* your target was chosen or if their deviation is a valid creative choice that needs compensation elsewhere (e.g., "The added saturation is giving the track a nice vintage warmth, but you might need to back off the high-mid EQ by 1dB to prevent the vocal from becoming too aggressive").
      - If they are close to the target, give a nuanced "finishing touch" suggestion (e.g., "The low-end is sitting perfectly now; maybe back off the high-shelf by 0.5dB to preserve the natural vocal timbre").
      - If they are far off, explain the technical consequence (e.g., "The 4:1 ratio at this threshold is causing audible pumping; try a softer knee or a 2:1 ratio to maintain transparency").
      - Use professional terminology (transients, masking, headroom, sibilance, etc.).
      - Be direct, expert, and helpful.`
    });

    return response.text || "";
  } catch (error) {
    // For live feedback, we can be more silent if it's an abort error
    const message = (error as any).message || String(error);
    if (message.includes('aborted') || message.includes('signal is aborted')) {
      return "";
    }
    return handleAiError(error);
  }
}

export async function generateMusic(prompt: string, duration: 'short' | 'long' = 'long'): Promise<{ audioUrl: string, lyrics: string }> {
  const model = duration === 'short' ? "lyria-3-clip-preview" : "lyria-3-pro-preview";
  
  try {
    const response = await ai.models.generateContentStream({
      model: model,
      contents: prompt,
    });

    let audioBase64 = "";
    let lyrics = "";
    let mimeType = "audio/wav";

    for await (const chunk of response) {
      const parts = chunk.candidates?.[0]?.content?.parts;
      if (!parts) continue;
      for (const part of parts) {
        if (part.inlineData?.data) {
          if (!audioBase64 && part.inlineData.mimeType) {
            mimeType = part.inlineData.mimeType;
          }
          audioBase64 += part.inlineData.data;
        }
        if (part.text && !lyrics) {
          lyrics = part.text;
        }
      }
    }

    if (!audioBase64) {
      throw new Error("No audio data received from the model.");
    }

    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    const audioUrl = URL.createObjectURL(blob);

    return { audioUrl, lyrics };
  } catch (error: any) {
    return handleAiError(error);
  }
}
