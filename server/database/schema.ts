import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
	id: text('id').primaryKey(),
	email: text('email').notNull().unique(),
});

export const loginCodes = sqliteTable(
	'login_codes',
	{
		email: text('email').primaryKey(),
		id: text('id').notNull(),
		digest: text('digest').notNull(),
		issuedAt: integer('issued_at').notNull(),
		lastRequestedAt: integer('last_requested_at').notNull().default(0),
		attempts: integer('attempts').notNull().default(0),
		invalidated: integer('invalidated', { mode: 'boolean' }).notNull().default(false),
	},
	(table) => [index('login_codes_issued_at_idx').on(table.issuedAt)],
);

export const loginCodeRequests = sqliteTable(
	'login_code_requests',
	{
		id: integer('id').primaryKey(),
		clientHash: text('client_hash').notNull(),
		requestedAt: integer('requested_at').notNull(),
	},
	(table) => [
		index('login_code_requests_time_idx').on(table.requestedAt),
		index('login_code_requests_client_time_idx').on(table.clientHash, table.requestedAt),
	],
);

export const sessions = sqliteTable(
	'sessions',
	{
		tokenHash: text('token_hash').primaryKey(),
		userId: text('user_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		expiresAt: integer('expires_at').notNull(),
	},
	(table) => [
		index('sessions_user_id_idx').on(table.userId),
		index('sessions_expires_at_idx').on(table.expiresAt),
	],
);
