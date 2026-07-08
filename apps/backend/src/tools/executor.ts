import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

function launch(command: string, args: string[] = []) {
  const child = spawn(command, args, { detached: true, stdio: 'ignore', windowsHide: true });
  child.unref();
}

export async function executeTool(toolCall: any): Promise<any> {
  const name = toolCall.function.name;
  const args = toolCall.function.arguments;

  switch (name) {
    case 'open_application':
      try {
        const apps: Record<string, [string, string[]]> = {
          calculator: ['calc.exe', []],
          notepad: ['notepad.exe', []],
          explorer: ['explorer.exe', []],
          spotify: ['explorer.exe', ['spotify:']],
          'visual studio code': ['code.cmd', []],
          'vs code': ['code.cmd', []]
        };
        const target = apps[String(args.appName).trim().toLowerCase()];
        if (!target) throw new Error('Application is not in the safe allow-list');
        launch(target[0], target[1]);
        return { success: true, message: `Opened application: ${args.appName}` };
      } catch (e: any) {
        return { success: false, error: `Failed to open ${args.appName}. Note: Exact path might be required if it's not in system PATH.` };
      }
      
    case 'open_url':
      try {
        const url = new URL(args.url);
        if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Only HTTP(S) URLs are allowed');
        launch('explorer.exe', [url.toString()]);
        return { success: true, message: `Opened URL: ${args.url}` };
      } catch (e: any) {
        return { success: false, error: e.message };
      }
      
    case 'read_file':
      try {
        const content = fs.readFileSync(args.filePath, 'utf-8');
        return { success: true, content: content.substring(0, 5000) }; // Cap to avoid huge context limits
      } catch (e: any) {
        return { success: false, error: e.message };
      }
      
    case 'write_file':
      try {
        // Ensure directory exists
        const dir = path.dirname(args.filePath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        
        fs.writeFileSync(args.filePath, args.content, 'utf-8');
        return { success: true, message: `File written successfully at ${args.filePath}` };
      } catch (e: any) {
        return { success: false, error: e.message };
      }

    case 'add_todo':
      // For the hackathon MVP, we can just save it using the MemoryManager
      const { memoryManager: todoManager } = require('../memory/memoryManager');
      await todoManager.addMemory(args.task, 'todo');
      return { success: true, message: `Added to Todo list: ${args.task}` };
      
    case 'save_memory':
      const { memoryManager: factManager } = require('../memory/memoryManager');
      await factManager.addMemory(args.fact, 'fact');
      return { success: true, message: `Successfully stored in memory: "${args.fact}"` };

    case 'list_directory':
      try {
        const files = fs.readdirSync(args.dirPath);
        return { success: true, files: files.slice(0, 100) }; // Cap limit to avoid token bloat
      } catch (e: any) {
        return { success: false, error: e.message };
      }
      
    default:
      return { success: false, error: `Unknown tool: ${name}` };
  }
}
