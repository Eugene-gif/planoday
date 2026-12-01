import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import SQLite from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';

interface MigrationJournal {
	entries: { tag: string; when: number }[];
}

async function migrateDatabase(sqlite: SQLite.Database): Promise<void> {
	const assets = useStorage('assets:drizzle');
	const journal = await assets.getItem<MigrationJournal>('meta/_journal.json');
	if (!journal) throw new Error('Drizzle migration journal is missing');

	const migrations = await Promise.all(
		journal.entries.map(async ({ tag, when }) => {
			const statements = await assets.getItem<string>(`${tag}.sql`);
			if (typeof statements !== 'string') throw new Error(`Drizzle migration is missing: ${tag}`);
			return {
				statements,
				when,
				hash: createHash('sha256').update(statements).digest('hex'),
			};
		}),
	);

	sqlite
		.transaction(() => {
			sqlite.exec(`
			CREATE TABLE IF NOT EXISTS __drizzle_migrations (
				id INTEGER PRIMARY KEY, hash TEXT NOT NULL, created_at NUMERIC
			)
		`);
			const last = sqlite
				.prepare('SELECT max(created_at) AS applied FROM __drizzle_migrations')
				.get() as { applied: number | null };
			const record = sqlite.prepare(
				'INSERT INTO __drizzle_migrations (hash, created_at) VALUES (?, ?)',
			);

			for (const migration of migrations) {
				if (last.applied !== null && migration.when <= last.applied) continue;
				sqlite.exec(migration.statements);
				record.run(migration.hash, migration.when);
			}
		})
		.immediate();
}

async function openDatabase(path: string) {
	mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
	const sqlite = new SQLite(path);

	try {
		sqlite.pragma('journal_mode = WAL');
		sqlite.pragma('foreign_keys = ON');
		await migrateDatabase(sqlite);
		return drizzle(sqlite);
	} catch (error) {
		sqlite.close();
		throw error;
	}
}

export type Database = Awaited<ReturnType<typeof openDatabase>>;
let database: Promise<Database> | undefined;

function appDirectory(): string {
	const entry = process.argv[1];
	if (!entry) return process.cwd();

	const serverDir = dirname(entry);
	const outputDir = dirname(serverDir);
	if (
		basename(entry) === 'index.mjs' &&
		basename(serverDir) === 'server' &&
		basename(outputDir) === '.output'
	) {
		return dirname(outputDir);
	}

	return process.cwd();
}

export function getDatabase(event: Parameters<typeof useRuntimeConfig>[0]): Promise<Database> {
	const { databasePath } = useRuntimeConfig(event);
	if (!databasePath.trim()) throw new Error('NUXT_DATABASE_PATH must be set');

	database ??= openDatabase(resolve(appDirectory(), databasePath)).catch((error) => {
		database = undefined;
		throw error;
	});
	return database;
}
