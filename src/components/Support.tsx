import React from 'react';
import { motion } from 'motion/react';
import { Mail, MessageSquare, HelpCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Support() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12">
      <div className="max-w-4xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors mb-12">
          <ArrowLeft size={20} />
          Back to Studio
        </Link>

        <header className="mb-16">
          <h1 className="text-5xl font-black mb-4 bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent uppercase italic tracking-tighter">
            Customer Support
          </h1>
          <p className="text-xl text-slate-400">
            We're here to help you master your sound.
          </p>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
          <motion.div 
            whileHover={{ y: -5 }}
            className="p-8 rounded-3xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm"
          >
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400 mb-6">
              <Mail size={24} />
            </div>
            <h2 className="text-2xl font-semibold mb-3">Email Support</h2>
            <p className="text-slate-400 mb-6">
              For technical issues or business inquiries, reach out to our engineering team.
            </p>
            <a 
              href="mailto:support@sonicmaster.ai" 
              className="text-blue-400 font-medium hover:underline"
            >
              support@sonicmaster.ai
            </a>
          </motion.div>

          <motion.div 
            whileHover={{ y: -5 }}
            className="p-8 rounded-3xl bg-slate-900/50 border border-slate-800 backdrop-blur-sm"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-6">
              <MessageSquare size={24} />
            </div>
            <h2 className="text-2xl font-semibold mb-3">Community Discord</h2>
            <p className="text-slate-400 mb-6">
              Join our community of engineers and producers to share tips and get quick help.
            </p>
            <a 
              href="#" 
              className="text-purple-400 font-medium hover:underline"
            >
              Join Discord Server
            </a>
          </motion.div>
        </div>

        <section className="p-8 rounded-3xl bg-indigo-500/5 border border-indigo-500/20">
          <div className="flex items-start gap-6">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 shrink-0">
              <HelpCircle size={24} />
            </div>
            <div>
              <h3 className="text-2xl font-semibold mb-4">Frequently Asked Questions</h3>
              <div className="space-y-6">
                <div>
                  <h4 className="font-medium text-slate-200 mb-2">How does the AI mastering work?</h4>
                  <p className="text-slate-400">SonicMaster uses Gemini's deep reasoning to analyze your audio metrics and apply surgical adjustments based on professional target profiles.</p>
                </div>
                <div>
                  <h4 className="font-medium text-slate-200 mb-2">What file formats are supported?</h4>
                  <p className="text-slate-400">We support WAV, MP3, and AIFF. For best results, we recommend uploading high-quality 24-bit WAV files.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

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
