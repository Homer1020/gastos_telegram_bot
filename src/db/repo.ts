import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.js';
import { accounts, transactions, users } from './schema.js';

export function createAccount(userId: number, name: string, currency: string) {
  return db.insert(accounts).values({ userId, name, currency }).returning().get();
}

export function addTransfer(userId: number, input: {
  fromId: number; toId: number; amountOut: number; amountIn: number; description?: string;
}) {
  return db.transaction((tx) => {
    // verifica que ambas cuentas son del usuario
    const owned = tx.select({ id: accounts.id }).from(accounts)
      .where(and(eq(accounts.userId, userId)))
      .all().map((a) => a.id);
    if (!owned.includes(input.fromId) || !owned.includes(input.toId)) {
      throw new Error('Cuenta inválida');
    }
    return tx.insert(transactions).values({
      userId, type: 'transfer', accountId: input.fromId, toAccountId: input.toId,
      amount: input.amountOut, amountIn: input.amountIn,
      description: input.description, occurredAt: new Date(),
    }).returning().get();
  });
}

// El saldo se calcula, no se guarda
export function getBalance(userId: number, accountId: number) {
  const row = db.get<{ balance: number }>(sql`
    SELECT COALESCE(SUM(CASE
      WHEN type = 'income'   AND account_id = ${accountId}    THEN amount
      WHEN type = 'expense'  AND account_id = ${accountId}    THEN -amount
      WHEN type = 'transfer' AND account_id = ${accountId}    THEN -amount
      WHEN type = 'transfer' AND to_account_id = ${accountId} THEN amount_in
      ELSE 0 END), 0) AS balance
    FROM transactions
    WHERE user_id = ${userId}
  `);
  return row?.balance ?? 0;
}

export function ensureUser(userId: number) {
  db.insert(users).values({ id: userId }).onConflictDoNothing().run();
}

export function listAccounts(userId: number) {
  return db.select().from(accounts).where(eq(accounts.userId, userId)).all();
}

export function addExpense(userId: number, accountId: number, amount: number, description?: string) {
  return db.insert(transactions).values({
    userId, type: 'expense', accountId, amount, description, occurredAt: new Date(),
  }).returning().get();
}

export function addIncome(userId: number, accountId: number, amount: number, description?: string) {
  return db.insert(transactions).values({
    userId, type: 'income', accountId, amount, description, occurredAt: new Date(),
  }).returning().get();
}

export function getAccount(userId: number, accountId: number) {
  return db.select().from(accounts).where(and(eq(accounts.userId, userId), eq(accounts.id, accountId))).get();
}

// usar limite y join con cuenta de destino
export function listMovements(userId: number, accountId: number, limit?: number) {
  return db.select().from(transactions).orderBy(desc(transactions.occurredAt)).leftJoin(accounts, eq(transactions.toAccountId, accounts.id)).where(and(eq(transactions.userId, userId), eq(transactions.accountId, accountId))).limit(limit || 10);
}