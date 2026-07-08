import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Send, Sparkles, User, Copy, Check, RotateCcw, Square, Trash2, Plus, MessageSquare, Paperclip 
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useAppStore } from '../store/appStore';
import { Dashboard } from './Dashboard';
import { Settings } from './Settings';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface Conversation {
  id: string;
  title: string;
  createdAt: string;
}

export function Chat() {
  const { userName, assistantName, model, currentTab, setTab } = useAppStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [currentConvId, setCurrentConvId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [pendingToolCall, setPendingToolCall] = useState<any>(null);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const isCreatingConversationRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch Conversations List on mount
  useEffect(() => {
    fetchConversations();
  }, []);

  const fetchConversations = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/conversations');
      const data = await res.json();
      setConversations(data);
    } catch (e) {
      console.error('Failed to load conversations', e);
    }
  };

  // Load Messages when switching conversations
  useEffect(() => {
    if (currentConvId) {
      if (isCreatingConversationRef.current) {
        // Skip loading empty messages from database for a brand new conversation
        isCreatingConversationRef.current = false;
      } else {
        loadMessages(currentConvId);
      }
    } else {
      setMessages([]);
    }
  }, [currentConvId]);

  const loadMessages = async (convId: string) => {
    try {
      const res = await fetch(`http://localhost:3000/api/conversations/${convId}/messages`);
      const data = await res.json();
      setMessages(data.map((m: any) => ({ role: m.role, content: m.content })));
    } catch (e) {
      console.error('Failed to load messages', e);
    }
  };

  // Auto-scroll to bottom of chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const generateUUID = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve((reader.result as string).split(',')[1]);
      reader.onerror = error => reject(error);
    });
  };

  const fileToText = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsText(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachedFile(e.target.files[0]);
    }
  };

  const startNewConversation = async () => {
    const newId = generateUUID();
    const title = `Chat ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
    try {
      await fetch('http://localhost:3000/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: newId, title })
      });
      await fetchConversations();
      setCurrentConvId(newId);
    } catch (e) {
      console.error('Failed to create new conversation', e);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const prompt = textToSend || input;
    if ((!prompt.trim() && !attachedFile) || isGenerating) return;

    let activeConvId = currentConvId;
    
    // Automatically create a conversation if none is selected
    if (!activeConvId) {
      activeConvId = generateUUID();
      const title = prompt.length > 25 ? `${prompt.substring(0, 25)}...` : prompt;
      try {
        isCreatingConversationRef.current = true;
        await fetch('http://localhost:3000/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: activeConvId, title })
        });
        await fetchConversations();
        setCurrentConvId(activeConvId);
      } catch (e) {
        console.error('Failed to initialize conversation on send', e);
        setMessages(prev => [
          ...prev,
          { role: 'user', content: prompt },
          { role: 'assistant', content: '❌ **Connection Error**: Unable to reach the local backend server. Please verify that the Express backend is running (run `npm run dev -w backend` in your terminal).' }
        ]);
        setIsGenerating(false);
        return;
      }
    }

    if (!textToSend) setInput('');

    let attachmentPayload = null;
    let visualPrompt = prompt;

    if (attachedFile) {
      try {
        if (attachedFile.type.startsWith('image/')) {
          const b64 = await fileToBase64(attachedFile);
          attachmentPayload = { name: attachedFile.name, type: attachedFile.type, data: b64 };
          visualPrompt = `🖼️ *Attached Image: ${attachedFile.name}*\n\n` + prompt;
        } else {
          const txt = await fileToText(attachedFile);
          attachmentPayload = { name: attachedFile.name, type: attachedFile.type, data: txt };
          visualPrompt = `📄 *Attached File: ${attachedFile.name}*\n\n` + prompt;
        }
      } catch (err) {
        console.error('Failed to parse file attachment', err);
      }
      setAttachedFile(null);
    }

    const newUserMessage: Message = { role: 'user', content: visualPrompt };
    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    setIsGenerating(true);

    const assistantMessageIndex = updatedMessages.length;
    setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

    abortControllerRef.current = new AbortController();

    try {
      const response = await fetch('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: activeConvId,
          messages: updatedMessages.map(m => ({ role: m.role, content: m.content })),
          model: model,
          attachment: attachmentPayload
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.body) throw new Error('ReadableStream not supported');
      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');

      let done = false;
      let streamedText = '';

      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          const chunk = decoder.decode(value, { stream: !done });
          const lines = chunk.split('\n');
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              try {
                const data = JSON.parse(line.slice(6));
                if (data.error) {
                  streamedText = data.error;
                } else if (data.tool_call_request) {
                  setPendingToolCall(data.tool_call_request);
                  streamedText += `*Luna is asking to use a tool: **${data.tool_call_request.name}***\n\nWaiting for your permission...`;
                } else if (data.content) {
                  streamedText += data.content;
                }
                
                setMessages(prev => {
                  const updated = [...prev];
                  updated[assistantMessageIndex] = {
                    role: 'assistant',
                    content: streamedText
                  };
                  return updated;
                });
              } catch (e) {
                // Ignore incomplete JSON chunks
              }
            }
          }
        }
      }
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        console.error('Streaming error:', err);
      }
    } finally {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGenerating(false);
    }
  };

  const handleRegenerate = () => {
    if (messages.length < 2 || isGenerating) return;
    const historyWithoutLast = messages.slice(0, -1);
    const lastUserMessage = historyWithoutLast[historyWithoutLast.length - 1];
    if (lastUserMessage && lastUserMessage.role === 'user') {
      setMessages(historyWithoutLast);
      handleSend(lastUserMessage.content);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedId(index);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToolApprove = async () => {
    if (!pendingToolCall || !currentConvId) return;
    
    // Optimistically remove pending state
    const toolCallCache = pendingToolCall;
    setPendingToolCall(null);
    
    setMessages(prev => {
      const last = prev[prev.length - 1];
      if (last.role === 'assistant') {
        return [...prev.slice(0, -1), { role: 'assistant', content: `*Executing ${toolCallCache.name}...*` }];
      }
      return prev;
    });

    try {
      const response = await fetch('http://localhost:3000/api/chat/tool-approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: currentConvId,
          toolCall: toolCallCache
        })
      });
      
      if (!response.ok) throw new Error('Tool execution failed');
      const payload = await response.json();
      const resultText = JSON.stringify(payload.result, null, 2);
      setMessages(prev => [...prev.slice(0, -1), {
        role: 'assistant',
        content: payload.success
          ? `**Action completed**\n\n\`\`\`json\n${resultText}\n\`\`\``
          : `**Action failed**\n\n${resultText}`
      }]);
    } catch (e) {
      console.error(e);
      setMessages(prev => [...prev, { role: 'assistant', content: `Failed to execute ${toolCallCache.name}` }]);
    }
  };

  const handleToolDeny = () => {
    setPendingToolCall(null);
    setMessages(prev => {
      const updated = [...prev];
      updated[updated.length - 1] = { role: 'assistant', content: `*Tool execution cancelled by user.*` };
      return updated;
    });
  };

  return (
    <div className="flex h-screen w-full bg-transparent">
      {/* Sidebar */}
      <div className="hidden md:flex w-64 flex-col border-r border-white/5 bg-black/20 p-4 backdrop-blur-md">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-white text-md">{assistantName}</span>
          </div>
          <button 
            onClick={startNewConversation}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white transition-all"
            title="New Chat"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button 
          onClick={() => {
            setTab('chat');
            startNewConversation();
          }}
          className="flex items-center gap-2 rounded-xl bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-primary/95 transition-all mb-4 w-full justify-center"
        >
          <Plus className="h-4 w-4" /> New Chat
        </button>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto space-y-1 mb-4">
          {Array.isArray(conversations) && conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => {
                setTab('chat');
                setCurrentConvId(conv.id);
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-all ${
                currentConvId === conv.id && currentTab === 'chat'
                  ? 'bg-primary/20 text-white font-medium border border-primary/20' 
                  : 'text-gray-400 hover:bg-white/5 hover:text-white border border-transparent'
              }`}
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              <span className="truncate">{conv.title}</span>
            </button>
          ))}
        </div>

        <div className="mt-auto space-y-1.5 pt-4 border-t border-white/5">
          <button
            onClick={() => setTab('chat')}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
              currentTab === 'chat' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <MessageSquare className="h-4 w-4" /> Chat Assistant
          </button>
          <button
            onClick={() => setTab('dashboard')}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
              currentTab === 'dashboard' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Plus className="h-4 w-4 rotate-45" /> Privacy Dashboard
          </button>
          <button
            onClick={() => setTab('settings')}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all ${
              currentTab === 'settings' ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5 hover:text-white'
            }`}
          >
            <Plus className="h-4 w-4" /> Settings
          </button>
        </div>
      </div>

      {/* Main Panel Routing */}
      {currentTab === 'dashboard' && <Dashboard />}
      {currentTab === 'settings' && <Settings />}
      {currentTab === 'chat' && (
        <div className="flex flex-1 flex-col h-full bg-black/40">
        {/* Chat Header */}
        <header className="flex items-center justify-between border-b border-white/5 p-4 backdrop-blur-md bg-black/20">
          <div>
            <h2 className="font-semibold text-white">{assistantName}</h2>
            <p className="text-xs text-gray-500">Local Model: {model}</p>
          </div>
        </header>

        {/* Message Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center opacity-60 font-sans">
              <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center mb-4">
                <Sparkles className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">Hello, {userName}</h3>
              <p className="max-w-xs text-gray-400 text-sm">Ask me to check files, open apps, summarize, or just chat locally.</p>
            </div>
          ) : (
            messages.map((msg, index) => (
              <div 
                key={index} 
                className={`flex gap-4 max-w-3xl mx-auto ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role !== 'user' && (
                  <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg bg-primary shadow">
                    <Sparkles className="h-4 w-4 text-white" />
                  </div>
                )}
                <div 
                  className={`relative max-w-[85%] rounded-2xl p-4 border shadow-sm ${
                    msg.role === 'user' 
                      ? 'bg-primary/20 border-primary/20 text-white rounded-br-none' 
                      : 'bg-white/5 border-white/10 text-gray-200 rounded-bl-none'
                  }`}
                >
                  <ReactMarkdown 
                    remarkPlugins={[remarkGfm]}
                    className="prose prose-invert prose-sm break-words leading-relaxed"
                  >
                    {msg.content}
                  </ReactMarkdown>

                  {msg.role === 'assistant' && msg.content && (
                    <button 
                      onClick={() => copyToClipboard(msg.content, index)}
                      className="absolute right-2 top-2 p-1.5 rounded-lg bg-black/40 text-gray-400 hover:text-white opacity-0 hover:opacity-100 transition-all focus:opacity-100"
                    >
                      {copiedId === index ? <Check className="h-3.5 w-3.5 text-green-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  )}
                </div>
                {msg.role === 'user' && (
                  <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg bg-blue-500 shadow">
                    <User className="h-4 w-4 text-white" />
                  </div>
                )}
              </div>
            ))
          )}

          {/* Pending Tool Call Bubble */}
          {pendingToolCall && (
            <div className="flex gap-4 max-w-3xl mx-auto justify-start">
               <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-lg bg-purple-500 shadow">
                 <Sparkles className="h-4 w-4 text-white" />
               </div>
               <div className="relative max-w-[85%] rounded-2xl p-4 border shadow-lg bg-purple-500/20 border-purple-500/30 text-white rounded-bl-none">
                 <h4 className="font-bold mb-2">Permission Required</h4>
                 <p className="text-sm text-gray-300 mb-4">
                   Luna wants to execute: <span className="font-mono text-purple-300 bg-purple-500/20 px-1 rounded">{pendingToolCall.name}</span>
                 </p>
                 <div className="text-xs text-gray-400 bg-black/40 p-2 rounded mb-4 font-mono break-all">
                   {JSON.stringify(pendingToolCall.args)}
                 </div>
                 <div className="flex gap-3">
                   <button 
                     onClick={handleToolApprove}
                     className="bg-green-500 hover:bg-green-600 text-white px-4 py-1.5 rounded-lg text-sm font-semibold transition-all"
                   >
                     Allow
                   </button>
                   <button 
                     onClick={handleToolDeny}
                     className="bg-red-500/20 hover:bg-red-500/40 border border-red-500/50 text-red-200 px-4 py-1.5 rounded-lg text-sm transition-all"
                   >
                     Deny
                   </button>
                 </div>
               </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Controls */}
        <div className="p-4 border-t border-white/5 bg-black/20 backdrop-blur-md">
          <div className="max-w-3xl mx-auto flex flex-col gap-2">
            {isGenerating && (
              <div className="flex justify-center">
                <button 
                  onClick={handleStop}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition-all shadow-md"
                >
                  <Square className="h-3.5 w-3.5 text-red-500" /> Stop Generating
                </button>
              </div>
            )}

            {!isGenerating && messages.length > 0 && messages[messages.length - 1].role === 'assistant' && (
              <div className="flex justify-center">
                <button 
                  onClick={handleRegenerate}
                  className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-semibold text-white transition-all shadow-md"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-blue-400" /> Regenerate Response
                </button>
              </div>
            )}
                  {/* Attachment preview */}
            {attachedFile && (
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl text-xs text-gray-300 w-fit mb-1">
                <span>{attachedFile.type.startsWith('image/') ? '🖼️' : '📄'}</span>
                <span className="truncate max-w-[150px]">{attachedFile.name}</span>
                <button 
                  onClick={() => setAttachedFile(null)} 
                  className="text-red-400 hover:text-red-300 ml-1 font-bold text-sm"
                >
                  ×
                </button>
              </div>
            )}

            <div className="relative flex items-center">
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*,text/*,.json,.pdf,.md"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute left-3 p-2 rounded-xl hover:bg-white/5 text-gray-400 hover:text-white transition-all"
                title="Attach file/image"
              >
                <Paperclip className="h-4.5 w-4.5" />
              </button>
              
              <input 
                type="text"
                className="w-full rounded-2xl border border-white/10 bg-white/5 py-4 pl-12 pr-14 text-white placeholder-gray-500 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-all text-sm"
                placeholder={`Ask ${assistantName} anything...`}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
                disabled={isGenerating}
              />
              <button 
                onClick={() => handleSend()}
                disabled={isGenerating || (!input.trim() && !attachedFile)}
                className="absolute right-3 p-2.5 rounded-xl bg-primary text-white transition-all hover:bg-primary/90 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
