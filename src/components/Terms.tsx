import React from 'react';
import { motion } from 'motion/react';
import { Scale, FileCheck, AlertTriangle, Gavel, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Terms() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors mb-12">
          <ArrowLeft size={20} />
          Back to Studio
        </Link>

        <header className="mb-16">
          <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent uppercase italic tracking-tighter">
            Terms of Service
          </h1>
          <p className="text-xl text-slate-400">
            Last Updated: April 5, 2026
          </p>
        </header>

        <div className="space-y-12 mb-16">
          <section>
            <div className="flex items-center gap-3 mb-4">
              <Scale className="text-indigo-400" size={24} />
              <h2 className="text-2xl font-semibold">1. Acceptance of Terms</h2>
            </div>
            <p className="text-slate-400 leading-relaxed">
              By accessing or using SonicMaster AI Studio ("the Service"), you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not use the Service.
            </p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <FileCheck className="text-indigo-400" size={24} />
              <h2 className="text-2xl font-semibold">2. Use of the Service</h2>
            </div>
            <p className="text-slate-400 leading-relaxed mb-4">
              SonicMaster provides AI-assisted audio mastering tools. You are responsible for the audio content you process through the Service.
            </p>
            <ul className="list-disc list-inside text-slate-400 space-y-2 ml-4">
              <li>You must own or have the necessary rights to the audio files you upload.</li>
              <li>You agree not to use the Service for any illegal purposes.</li>
              <li>The Service is provided "as-is" for creative assistance.</li>
            </ul>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="text-amber-400" size={24} />
              <h2 className="text-2xl font-semibold">3. AI-Generated Content</h2>
            </div>
            <p className="text-slate-400 leading-relaxed">
              Mastering recommendations and generated music clips are produced by AI models. While we strive for high-quality results, SonicMaster does not guarantee the technical accuracy or commercial viability of AI-generated outputs. Final engineering decisions rest solely with the user.
            </p>
          </section>

          <section>
            <div className="flex items-center gap-3 mb-4">
              <Gavel className="text-indigo-400" size={24} />
              <h2 className="text-2xl font-semibold">4. Limitation of Liability</h2>
            </div>
            <p className="text-slate-400 leading-relaxed">
              SonicMaster AI Studio and its creators shall not be liable for any damages arising out of the use or inability to use the Service, including but not limited to data loss, audio corruption, or loss of profits.
            </p>
          </section>

          <section className="p-8 rounded-3xl bg-indigo-500/5 border border-indigo-500/20">
            <h3 className="text-xl font-semibold mb-4">Third-Party Services Disclosure</h3>
            <p className="text-slate-400 text-sm leading-relaxed">
              This Service utilizes the **Google Gemini API** and **Google Lyria** for AI processing. By using these features, you acknowledge that technical audio data is processed by Google in accordance with their service terms.
            </p>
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
