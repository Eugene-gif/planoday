import { defineConfig } from 'drizzle-kit';

const databasePath = process.env.NUXT_DATABASE_PATH;

export default defineConfig({
	schema: './server/database/schema.ts',
	out: './drizzle',
	dialect: 'sqlite',
	...(databasePath?.trim() ? { dbCredentials: { url: databasePath } } : {}),
});
