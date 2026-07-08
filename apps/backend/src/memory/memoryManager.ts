import { db } from '../database';
import { memories } from 'database';
import { eq, like } from 'drizzle-orm';
import Fuse from 'fuse.js';

export interface Memory {
  id: number;
  content: string;
  category: string;
  createdAt: string;
}

export class MemoryManager {
  private fuseInstance: Fuse<any> | null = null;

  constructor() {
    this.refreshFuse();
  }

  // Refreshes the local cache inside Fuse.js to match the DB
  public async refreshFuse() {
    const allMemories = await db.select().from(memories);
    this.fuseInstance = new Fuse(allMemories, {
      keys: ['content', 'category'],
      threshold: 0.4, // Match tolerance
    });
  }

  // Search memories based on user prompt
  public async search(query: string): Promise<any[]> {
    if (!this.fuseInstance) {
      await this.refreshFuse();
    }
    const results = this.fuseInstance!.search(query);
    return results.map(r => r.item);
  }

  // Add a new memory fact or preference
  public async addMemory(content: string, category: string = 'fact') {
    const result = await db.insert(memories).values({
      content,
      category,
      createdAt: new Date().toISOString()
    }).returning();
    
    await this.refreshFuse();
    return result[0];
  }

  // Retrieve all memories
  public async getAllMemories() {
    return await db.select().from(memories);
  }

  // Delete a memory by ID
  public async deleteMemory(id: number) {
    const res = await db.delete(memories).where(eq(memories.id, id)).returning();
    await this.refreshFuse();
    return res;
  }

  // Clear all memories (Privacy Dashboard utility)
  public async clearAll() {
    await db.delete(memories);
    await this.refreshFuse();
  }
}

export const memoryManager = new MemoryManager();
