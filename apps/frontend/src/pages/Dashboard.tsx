import React, { useState, useEffect } from 'react';
import { Shield, Trash2, Brain, CheckSquare, Sparkles, RefreshCw } from 'lucide-react';

interface Memory {
  id: number;
  content: string;
  category: string;
}

export function Dashboard() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://localhost:3000/api/memories');
      const data = await res.json();
      setMemories(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const deleteMemory = async (id: number) => {
    try {
      await fetch(`http://localhost:3000/api/memories/${id}`, { method: 'DELETE' });
      fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const clearEverything = async () => {
    if (confirm("Are you absolutely sure? This will delete all memories and conversation histories forever!")) {
      try {
        const response = await fetch('http://localhost:3000/api/data', { method: 'DELETE' });
        if (!response.ok) throw new Error('Failed to wipe local data');
        localStorage.removeItem('luna-settings');
        alert("All data wiped successfully.");
        window.location.reload();
      } catch (e) {
        console.error(e);
      }
    }
  };

  return (
    <div className="flex h-screen w-full flex-col bg-black/40 p-8 overflow-y-auto">
      <header className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-2">
            <Shield className="text-primary h-8 w-8" /> Privacy Dashboard
          </h1>
          <p className="text-gray-400 mt-1">Control your local footprints and manage what Luna remembers about you.</p>
        </div>
        <button 
          onClick={fetchData}
          className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all"
        >
          <RefreshCw className="h-5 w-5" />
        </button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="rounded-2xl border border-white/5 bg-black/20 p-6 backdrop-blur-md">
          <Brain className="h-8 w-8 text-primary mb-3" />
          <h3 className="text-gray-400 text-sm font-semibold uppercase">Total Memories</h3>
          <p className="text-4xl font-bold text-white mt-2">{memories.filter(m => m.category === 'fact').length}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-black/20 p-6 backdrop-blur-md">
          <CheckSquare className="h-8 w-8 text-green-400 mb-3" />
          <h3 className="text-gray-400 text-sm font-semibold uppercase">Todos Stored</h3>
          <p className="text-4xl font-bold text-white mt-2">{memories.filter(m => m.category === 'todo').length}</p>
        </div>
        <div className="rounded-2xl border border-white/5 bg-black/20 p-6 backdrop-blur-md">
          <Shield className="h-8 w-8 text-purple-400 mb-3" />
          <h3 className="text-gray-400 text-sm font-semibold uppercase">OS-Level Permissions</h3>
          <p className="text-4xl font-bold text-white mt-2">Dynamic</p>
        </div>
      </div>

      <div className="flex-1 rounded-2xl border border-white/5 bg-black/20 p-6 backdrop-blur-md mb-6">
        <h2 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
          <Brain className="h-5 w-5 text-primary" /> Active Memory Log
        </h2>

        {loading ? (
          <p className="text-gray-500">Loading memories...</p>
        ) : memories.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 text-gray-500">
             <Sparkles className="h-10 w-10 text-gray-600 mb-2" />
             <p className="text-sm">No memories recorded yet. Ask Luna something to build up context!</p>
          </div>
        ) : (
          <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2">
            {memories.map((m) => (
              <div 
                key={m.id} 
                className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 p-4"
              >
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary px-2 py-0.5 rounded bg-primary/10 mr-3">
                    {m.category}
                  </span>
                  <span className="text-gray-200 text-sm">{m.content}</span>
                </div>
                <button 
                  onClick={() => deleteMemory(m.id)}
                  className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-all"
                  title="Forget this memory"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-red-500/20 bg-red-500/5 p-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-red-200 text-lg">Danger Zone</h3>
          <p className="text-sm text-red-400/80">Wipe all sqlite caches, delete memories, clear settings, and start from scratch.</p>
        </div>
        <button 
          onClick={clearEverything}
          className="bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-xl font-bold transition-all text-sm whitespace-nowrap"
        >
          Wipe All Local Data
        </button>
      </div>
    </div>
  );
}
