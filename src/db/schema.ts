import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: integer('id').primaryKey(), // ID de Telegram
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
});

export const accounts = sqliteTable('accounts', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id),
  name: text('name').notNull(),            // "PayPal", "Banco de Venezuela"
  currency: text('currency').notNull(),    // "USD", "VES"
}, (t) => [index('accounts_user_idx').on(t.userId)]);

export const transactions = sqliteTable('transactions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: integer('user_id').notNull().references(() => users.id),
  type: text('type', { enum: ['income', 'expense', 'transfer', 'adjust'] }).notNull(),
  accountId: integer('account_id').notNull().references(() => accounts.id),
  amount: integer('amount').notNull(),               // lo que sale/entra en accountId
  toAccountId: integer('to_account_id').references(() => accounts.id), // solo transfer
  amountIn: integer('amount_in'),                    // lo que llega a toAccountId (editable)
  description: text('description'),
  occurredAt: integer('occurred_at', { mode: 'timestamp' }).notNull(),
}, (t) => [index('tx_user_idx').on(t.userId, t.occurredAt)]);