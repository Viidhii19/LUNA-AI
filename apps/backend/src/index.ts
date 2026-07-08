import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { Ollama } from 'ollama';
import { initSchema, db } from './database';
import { conversations, messages as dbMessages } from 'database';
import { memoryManager } from './memory/memoryManager';
import { toolRegistry } from './tools/registry';
import { executeTool } from './tools/executor';
import { eq, desc } from 'drizzle-orm';

dotenv.config({ path: '../../.env' });

const app = express();
const port = process.env.PORT || 3000;
const ollamaHost = process.env.OLLAMA_HOST || 'http://localhost:11434';

const ollama = new Ollama({ host: ollamaHost });

app.use(cors());
app.use(helmet());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Luna Backend API is running!');
});

// Conversations endpoint (Fetch all)
app.get('/api/conversations', async (req, res) => {
  try {
    const list = await db.select().from(conversations).orderBy(desc(conversations.createdAt));
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create/Register new conversation
app.post('/api/conversations', async (req, res) => {
  const { id, title } = req.body;
  try {
    const result = await db.insert(conversations).values({ id, title }).returning();
    res.status(201).json(result[0]);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Fetch messages of a specific conversation
app.get('/api/conversations/:id/messages', async (req, res) => {
  try {
    const list = await db.select()
      .from(dbMessages)
      .where(eq(dbMessages.conversationId, req.params.id));
    res.json(list);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Memories endpoint (Read)
app.get('/api/memories', async (req, res) => {
  try {
    const all = await memoryManager.getAllMemories();
    res.json(all);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Memories endpoint (Create)
app.post('/api/memories', async (req, res) => {
  const { content, category } = req.body;
  try {
    const newMemory = await memoryManager.addMemory(content, category);
    res.status(201).json(newMemory);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Memories endpoint (Delete)
app.delete('/api/memories/:id', async (req, res) => {
  try {
    await memoryManager.deleteMemory(parseInt(req.params.id));
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/data', async (_req, res) => {
  try {
    await db.delete(dbMessages);
    await db.delete(conversations);
    await memoryManager.clearAll();
    res.json({ success: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Chat endpoint supporting Memory retrieval + Streaming SSE + Attachments
app.post('/api/chat', async (req, res) => {
  const { conversationId, messages: clientMessages, model, attachment } = req.body;

  if (!clientMessages || !Array.isArray(clientMessages)) {
    return res.status(400).json({ error: 'Messages array is required' });
  }

  const userQuery = clientMessages[clientMessages.length - 1].content;

  // Retrieve relevant memories for the current prompt
  const matchedMemories = await memoryManager.search(userQuery);
  let contextPrompt = '';
  if (matchedMemories.length > 0) {
    contextPrompt = `[Memory Retrieval - Relevant Facts about User]\n` +
      matchedMemories.map(m => `- ${m.content} (Category: ${m.category})`).join('\n') +
      `\n\nUsing the relevant memories above to personalize the conversation if helpful, answer the user's prompt:`;
  }

  // Format LLM messages (Inject memories as a system instructions or prefix)
  const systemMsg = contextPrompt 
    ? [{ role: 'system', content: contextPrompt }] 
    : [];
  
  // Format client messages, appending attachments if present
  const formattedClientMessages = clientMessages.map((m, idx) => {
    const isLastMessage = idx === clientMessages.length - 1;
    const msg: any = { role: m.role, content: m.content };
    
    if (isLastMessage && attachment) {
      if (attachment.type.startsWith('image/')) {
        // base64 image data for multimodal local vision models (Llama 3.2 Vision, etc.)
        msg.images = [attachment.data];
      } else {
        // Document content injected directly as conversational context
        msg.content = `[Attached File: ${attachment.name}]\n` +
          `File Contents:\n${attachment.data}\n\n` +
          `User Prompt:\n${m.content}`;
      }
    }
    return msg;
  });

  const finalMessages = [...systemMsg, ...formattedClientMessages];

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const response = await ollama.chat({
      model: model || 'gemma3:8b',
      messages: finalMessages,
      stream: false, // Turn off streaming initially to check if it wants to use a tool
      tools: toolRegistry,
    });

    // If the LLM decided to use a tool:
    if (response.message.tool_calls && response.message.tool_calls.length > 0) {
      const toolCall = response.message.tool_calls[0];
      // Send a special event to the frontend to ask for permission
      res.write(`data: ${JSON.stringify({ 
        tool_call_request: { 
          name: toolCall.function.name, 
          args: toolCall.function.arguments 
        } 
      })}\n\n`);
      return res.end(); // Stop the stream, wait for user to approve from UI
    }

    // If no tool was called, we can just stream the normal response by calling it again with stream: true
    // (In a real app, we would use the non-streamed response or a better streaming library, but for hackathon we re-request or just send the static response chunked)
    const text = response.message.content;
    res.write(`data: ${JSON.stringify({ content: text })}\n\n`);

    // Save user & assistant messages if conversationId is provided
    if (conversationId) {
      await db.insert(dbMessages).values({
        conversationId,
        role: 'user',
        content: userQuery,
      });
      await db.insert(dbMessages).values({
        conversationId,
        role: 'assistant',
        content: text,
      });
    }

  } catch (error: any) {
    console.error('Ollama connection error:', error);
    res.write(`data: ${JSON.stringify({ error: 'Failed to connect to local Ollama. Please check if Ollama is running.' })}\n\n`);
  } finally {
    res.end();
  }
});

// Boot Server asynchronously after DB is fully ready
async function start() {
  try {
    await initSchema();
    app.listen(port, () => {
      console.log(`Backend server started on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to initialize database schema:', err);
    process.exit(1);
  }
}

start();

// Endpoint to Execute Tool after User Approval
app.post('/api/chat/tool-approve', async (req, res) => {
  const { toolCall, conversationId } = req.body;
  try {
    const result = await executeTool({ function: toolCall });
    
    // Save the tool execution context in the DB
    if (conversationId) {
       await db.insert(dbMessages).values({
        conversationId,
        role: 'system', // saving tool result as system context for the next turn
        content: `Tool ${toolCall.name} executed. Result: ${JSON.stringify(result)}`,
      });
    }
    
    res.json({ success: result.success !== false, result });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});
