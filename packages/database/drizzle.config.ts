import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './schema.ts',
  out: './drizzle',
  driver: 'turso', 
  dbCredentials: {
    url: 'file:sqlite.db',
  },
});
