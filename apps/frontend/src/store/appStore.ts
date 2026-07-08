import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AppState {
  hasCompletedOnboarding: boolean;
  userName: string;
  assistantName: string;
  model: string;
  currentTab: 'chat' | 'dashboard' | 'settings';
  setTab: (tab: 'chat' | 'dashboard' | 'settings') => void;
  completeOnboarding: (data: { userName: string, assistantName: string, model: string }) => void;
}

export const useAppStore = create<AppState>()(persist((set) => ({
  hasCompletedOnboarding: false,
  userName: '',
  assistantName: 'Luna',
  model: 'gemma3:8b',
  currentTab: 'chat',
  setTab: (tab) => set({ currentTab: tab }),
  completeOnboarding: (data) => set({
    hasCompletedOnboarding: true,
    userName: data.userName,
    assistantName: data.assistantName,
    model: data.model
  })
}), {
  name: 'luna-settings',
  partialize: (state) => ({
    hasCompletedOnboarding: state.hasCompletedOnboarding,
    userName: state.userName,
    assistantName: state.assistantName,
    model: state.model
  })
}));
