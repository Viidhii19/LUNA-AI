import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, ArrowRight, User, Cpu } from 'lucide-react';
import { useAppStore } from '../store/appStore';

export function Onboarding() {
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    userName: '',
    assistantName: 'Luna',
    model: 'gemma3:8b'
  });

  const handleNext = () => {
    if (step < 2) setStep(step + 1);
    else completeOnboarding(formData);
  };

  const variants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 }
  };

  return (
    <div className="flex h-screen w-full items-center justify-center p-4">
      {/* Glassmorphism Card */}
      <div className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-8 backdrop-blur-xl shadow-2xl">
        <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-primary/20 blur-[100px]" />
        <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-blue-500/20 blur-[100px]" />
        
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" variants={variants} initial="initial" animate="animate" exit="exit" className="relative z-10 flex flex-col items-center text-center">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-primary to-blue-500 shadow-lg">
                <Sparkles className="h-10 w-10 text-white" />
              </div>
              <h1 className="mb-2 text-4xl font-bold tracking-tight text-white">Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-blue-400">Luna</span></h1>
              <p className="mb-8 text-gray-400">Your powerful, local, and private AI desktop assistant. Let's get you set up.</p>
              
              <div className="w-full space-y-4">
                <div className="text-left">
                  <label className="mb-2 block text-sm font-medium text-gray-300">What should I call you?</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
                    <input 
                      type="text"
                      className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-white placeholder-gray-500 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                      placeholder="Your Name"
                      value={formData.userName}
                      onChange={e => setFormData({...formData, userName: e.target.value})}
                      onKeyDown={e => e.key === 'Enter' && formData.userName && handleNext()}
                    />
                  </div>
                </div>
              </div>

              <button 
                onClick={handleNext}
                disabled={!formData.userName}
                className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-white transition-all hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue <ArrowRight className="h-5 w-5" />
              </button>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" variants={variants} initial="initial" animate="animate" exit="exit" className="relative z-10">
              <h2 className="mb-2 text-3xl font-bold text-white">Customize Assistant</h2>
              <p className="mb-8 text-gray-400">Give your AI a name and pick a local model to power it.</p>
              
              <div className="space-y-6">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">Assistant Name</label>
                  <div className="relative">
                    <Sparkles className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
                    <input 
                      type="text"
                      className="w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-11 pr-4 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                      value={formData.assistantName}
                      onChange={e => setFormData({...formData, assistantName: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">Local LLM Model</label>
                  <div className="relative">
                    <Cpu className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-500" />
                    <select 
                      className="w-full appearance-none rounded-xl border border-white/10 bg-black py-3 pl-11 pr-4 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all"
                      value={formData.model}
                      onChange={e => setFormData({...formData, model: e.target.value})}
                    >
                      <option value="qwen3:8b">Qwen 3 (8B) - Fast & Capable</option>
                      <option value="gemma3:8b">Gemma 3 (8B) - Great Reasoning</option>
                      <option value="llama3:8b">Llama 3 (8B) - Balanced</option>
                    </select>
                  </div>
                  <p className="mt-2 text-xs text-gray-500">Models must be pulled via Ollama locally.</p>
                </div>
              </div>

              <div className="mt-8 flex gap-4">
                <button 
                  onClick={() => setStep(1)}
                  className="w-1/3 rounded-xl border border-white/10 bg-white/5 py-3 font-semibold text-white transition-all hover:bg-white/10"
                >
                  Back
                </button>
                <button 
                  onClick={handleNext}
                  className="flex w-2/3 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-semibold text-white transition-all hover:bg-primary/90"
                >
                  Complete Setup <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
