import React from 'react';
import { motion } from 'motion/react';
import { Shield, Lock, Eye, FileText, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Privacy() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors mb-12">
          <ArrowLeft size={20} />
          Back to Studio
        </Link>

        <header className="mb-16">
          <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent uppercase italic tracking-tighter">
            Privacy Policy
          </h1>
          <p className="text-xl text-slate-400">
            Last Updated: April 5, 2026
          </p>
        </header>

        <div className="space-y-12 mb-16">
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Shield className="text-indigo-400" size={24} />
              <h2 className="text-2xl font-semibold">Our Commitment</h2>
            </div>
            <p className="text-slate-400 leading-relaxed">
              SonicMaster AI Studio is built with a "Privacy-by-Design" philosophy. We believe your creative data belongs to you. Our application is engineered to process audio locally whenever possible and to minimize data transmission to external services.
            </p>
          </section>

          <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <Lock className="text-emerald-400" size={20} />
                <h3 className="text-xl font-medium text-slate-200">Local Processing</h3>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                All core audio engineering (EQ, Compression, Limiting) happens entirely within your browser's memory using the Web Audio API. Your raw audio files are never uploaded to our servers.
              </p>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 border border-slate-800">
              <div className="flex items-center gap-3 mb-4">
                <Eye className="text-amber-400" size={20} />
                <h3 className="text-xl font-medium text-slate-200">AI Data Usage</h3>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed">
                When using AI Analysis, only technical audio metrics (frequency levels, dynamics) are sent to the Google Gemini API. This data is used solely to generate mastering recommendations and is not stored by SonicMaster.
              </p>
            </div>
          </section>

          <section className="space-y-6">
            <div className="flex items-center gap-3 mb-2">
              <FileText className="text-indigo-400" size={24} />
              <h2 className="text-2xl font-semibold">Detailed Policies</h2>
            </div>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-slate-200 mb-2">1. Data Collection</h4>
                <p className="text-slate-400">We do not collect Personally Identifiable Information (PII), such as names, email addresses (unless you contact support), or location data. We do not use tracking cookies or third-party analytics.</p>
              </div>

              <div>
                <h4 className="font-medium text-slate-200 mb-2">2. Third-Party Services</h4>
                <p className="text-slate-400">We utilize the Google Gemini API for AI-powered features. Your interaction with these features is subject to Google's Privacy Policy. We do not share your data with any other third parties.</p>
              </div>

              <div>
                <h4 className="font-medium text-slate-200 mb-2">3. Data Retention</h4>
                <p className="text-slate-400">Because we do not store your audio or personal data, there is no data retention period. Once you close your browser tab, all session-based audio data is cleared from memory.</p>
              </div>
            </div>
          </section>
        </div>

        <footer className="mt-24 pt-8 border-t border-slate-800 text-center text-slate-500 text-sm">
          <div className="flex items-center justify-center gap-2 mb-2">
            <span className="font-black italic text-white uppercase tracking-tighter">SonicMaster</span>
            <span className="text-[10px] bg-blue-500/10 px-1.5 rounded text-blue-400 font-bold">AI STUDIO</span>
          </div>
          <p>© 2026 SonicMaster AI Studio. All rights reserved.</p>
        </footer>
      </div>
    </div>
  );
}
