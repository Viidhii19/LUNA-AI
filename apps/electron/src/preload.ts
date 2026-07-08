import { contextBridge, ipcRenderer } from 'electron';

// IPC Bridges for future Electron functions (e.g. native notifications)
contextBridge.exposeInMainWorld('electronAPI', {
  sendNotification: (title: string, body: string) => ipcRenderer.send('notify', { title, body })
});
