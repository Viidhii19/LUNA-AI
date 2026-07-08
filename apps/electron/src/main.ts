import { app, BrowserWindow } from 'electron';
import path from 'path';
import isDev from 'electron-is-dev';
import { fork, ChildProcess } from 'child_process';

let mainWindow: BrowserWindow | null = null;
let backendProcess: ChildProcess | null = null;

function startBackend() {
  // Path to backend compiled JS (which will be built during package step)
  const backendPath = isDev 
    ? path.join(__dirname, '../../backend/src/index.ts') // Use ts-node in dev
    : path.join(process.resourcesPath, 'backend/dist/server.js'); // Self-contained production backend

  console.log(`Starting backend server from: ${backendPath}`);
  
  if (isDev) {
    // In dev, run using ts-node
    backendProcess = fork(
      path.join(__dirname, '../../../node_modules/ts-node/dist/bin.js'),
      [backendPath],
      {
        env: { 
          ...process.env, 
          PORT: '3000',
          OLLAMA_HOST: 'http://localhost:11434',
          LUNA_DATA_DIR: app.getPath('userData')
        }
      }
    );
  } else {
    // In production, execute the compiled node script
    backendProcess = fork(backendPath, [], {
      env: { 
        ...process.env, 
        PORT: '3000',
        OLLAMA_HOST: 'http://localhost:11434',
        LUNA_DATA_DIR: app.getPath('userData')
      }
    });
  }

  backendProcess.on('message', (msg) => {
    console.log('[Backend Process]:', msg);
  });

  backendProcess.on('error', (err) => {
    console.error('Failed to start backend process:', err);
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1000,
    height: 750,
    title: "Luna AI Assistant",
    backgroundColor: '#09090b',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    frame: true, // Set to false if you want custom Raycast-style frameless window
  });

  // Load Vite Dev server in dev, local file index in prod
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(process.resourcesPath, 'frontend/dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  startBackend();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  // Terminate backend process when electron closes
  if (backendProcess) {
    backendProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
