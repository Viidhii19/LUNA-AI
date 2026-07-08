import React from 'react'
import { Onboarding } from './pages/Onboarding'
import { Chat } from './pages/Chat'
import { useAppStore } from './store/appStore'

function App() {
  const hasCompletedOnboarding = useAppStore(state => state.hasCompletedOnboarding);

  if (!hasCompletedOnboarding) {
    return <Onboarding />
  }

  return <Chat />
}

export default App
