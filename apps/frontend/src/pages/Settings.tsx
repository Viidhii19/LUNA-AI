import React, { useState } from 'react';
import { Settings as SettingsIcon, Sliders, Cpu, Save } from 'lucide-react';
import { useAppStore } from '../store/appStore';

export function Settings() {
  const { assistantName, model, completeOnboarding } = useAppStore();
  const [formData, setFormData] = useState({
    assistantName: assistantName,
    model: model,
    temperature: 0.7,
    personality: 'Friendly and helpful AI assistant.'
  });

  const handleSave = () => {
    // Sync to store
    completeOnboarding({
      userName: useAppStore.getState().userName, // preserve user name
      assistantName: formData.assistantName,
      model: formData.model
    });
    alert('Settings saved locally.');
  };

  return (
    <div className="flex h-screen w-full flex-col bg-black/40 p-8 overflow-y-auto font-sans">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <SettingsIcon className="text-primary h-8 w-8" /> Settings
          </h1>
          <p className="text-gray-400 mt-1">Configure Luna AI model parameters, system prompts, and personas.</p>
        </div>
        <button 
          onClick={handleSave}
          className="flex items-center gap-2 bg-primary hover:bg-primary/95 text-white px-5 py-2.5 rounded-xl font-bold transition-all text-sm"
        >
          <Save className="h-4 w-4" /> Save Configuration
        </button>
      </header>

      <div className="space-y-6 max-w-2xl">
        {/* Core Profile */}
        <div className="rounded-2xl border border-white/5 bg-black/20 p-6 backdrop-blur-md">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Cpu className="h-5 w-5 text-primary" /> Profile & System
          </h2>
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">Assistant Name</label>
              <input 
                type="text"
                className="w-full rounded-xl border border-white/10 bg-white/5 py-3 px-4 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-sm"
                value={formData.assistantName}
                onChange={e => setFormData({...formData, assistantName: e.target.value})}
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">Model Selection</label>
              <select 
                className="w-full appearance-none rounded-xl border border-white/10 bg-black py-3 px-4 text-white focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-sm"
                value={formData.model}
                onChange={e => setFormData({...formData, model: e.target.value})}
              >
                <option value="qwen3:8b">Qwen 3 (8B) - Fast & Capable</option>
                <option value="gemma3:8b">Gemma 3 (8B) - Great Reasoning</option>
                <option value="llama3:8b">Llama 3 (8B) - Balanced</option>
              </select>
            </div>
          </div>
        </div>

        {/* Hyperparameters */}
        <div className="rounded-2xl border border-white/5 bg-black/20 p-6 backdrop-blur-md">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Sliders className="h-5 w-5 text-purple-400" /> Model Hyperparameters
          </h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="text-sm font-medium text-gray-300">Temperature (Creativity)</label>
                <span className="text-xs font-semibold text-purple-300 bg-purple-500/20 px-2 py-0.5 rounded">{formData.temperature}</span>
              </div>
              <input 
                type="range"
                min="0.1"
                max="1.5"
                step="0.1"
                className="w-full h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer accent-primary"
                value={formData.temperature}
                onChange={e => setFormData({...formData, temperature: parseFloat(e.target.value)})}
              />
              <span className="text-xs text-gray-500 mt-1 block">Lower values are factual, higher values are creative.</span>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-300">System Personality Prompt</label>
              <textarea 
                rows={4}
                className="w-full rounded-xl border border-white/10 bg-white/5 py-3 px-4 text-white placeholder-gray-500 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-sm resize-none"
                value={formData.personality}
                onChange={e => setFormData({...formData, personality: e.target.value})}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
