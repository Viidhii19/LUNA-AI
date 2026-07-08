# Luna AI - Personal Desktop Assistant

## Overview
Luna is an AI-powered personal desktop assistant that lives directly on your computer. Unlike traditional cloud-based AI assistants, Luna is designed to run primarily using local AI models, giving you a faster, more private, and personalized experience.

The vision behind Luna is to create an assistant that can understand conversations, remember user preferences, perform tasks, interact with desktop applications, and help organize everyday life from one place. Rather than being just another chatbot, Luna acts as an intelligent desktop companion throughout your day while keeping processing on your own device.

## Features
- **Local AI Processing**: Prioritizes privacy and speed by running models locally.
- **Conversational Interface**: Natural language understanding for seamless interactions.
- **Desktop Integration**: Capable of interacting with your environment and files.
- **Personalization**: Learns from interactions to adapt to your preferences.
- **Automation**: Streamlines daily desktop tasks.

## Installation Instructions
1. Download and run the `Luna AI Setup 1.0.0.exe` installer.
2. Follow the setup instructions to install Luna on your machine.
3. Launch Luna from your desktop or start menu!

## Development Setup
This project uses a monorepo structure with React (Frontend), Node.js (Backend), and Electron (Desktop Wrapper).

### Prerequisites
- Node.js (v18+)
- npm

### Running Locally
```bash
# Install dependencies
npm install

# Run the development server (frontend & backend)
npm run dev
```

### Packaging the Desktop App
```bash
# Build the Windows standalone executable
npm run package
```

## Hackathon Submission Details
This project was built as a functional desktop prototype to demonstrate the combination of conversation, automation, and personalization in a single local AI experience.
