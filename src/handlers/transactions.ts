import { InlineKeyboard, type CallbackQueryContext, type CommandContext, type Context } from 'grammy';
import { parseTransactionArgs } from '../schemes/index.js';
import { clearDraft, getDraft, setDraft } from '../drafts/transaction.js';
import { addExpense, addIncome, getBalance, listAccounts } from '../db/repo.js';

export async function startTransaction(ctx: CommandContext<Context>, type: 'gasto' | 'ingreso') {
    const userId = ctx.from!.id;
    const parsed = parseTransactionArgs(ctx.match);
    if (!parsed.success) {
      return await ctx.reply(type === 'gasto'
        ? 'Formato: /gasto <monto> [descripción]\nEj: /gasto 100 Compra de comida'
        : 'Formato: /ingreso <monto> [descripción]\nEj: /ingreso 100 Salario');
    }

    setDraft(userId, {
      amount: Math.round(parsed.data.amount * 100), // convertir a centavos
      description: parsed.data.description ?? '',
      type
    });

    const allAccounts = listAccounts(userId);

    const kb = new InlineKeyboard();

    for (const account of allAccounts) {
      kb.text(`${ account.name } (${ account.currency })`, `pick:${ account.id }`).row();
    }

    if(type === 'gasto') {
      return await ctx.reply('¿De qué cuenta quieres gastar?', { reply_markup: kb });
    } else {
      return await ctx.reply('¿A qué cuenta va este dinero?', { reply_markup: kb });
    }
}

export function registerTransactionHandlers(bot: any) {
    // Comando para registrar un gasto
  bot.command('gasto', (ctx: CommandContext<Context>) => { startTransaction(ctx, 'gasto'); });

  // Comando para registrar un ingreso
  bot.command('ingreso', (ctx: CommandContext<Context>) => { startTransaction(ctx, 'ingreso'); });

  // Callback para seleccionar la cuenta del gasto
  bot.callbackQuery(/^pick:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
    const userId = ctx.from.id;
    const accountId = Number(ctx.match[1]);
    const draft = getDraft(userId);

    const account = listAccounts(userId).find((a) => a.id === accountId);

    if (!draft) {
      return await ctx.answerCallbackQuery({ text: 'No hay gasto pendiente. Usa /gasto primero.', show_alert: true });
    }

    if (!account) {
      return await ctx.answerCallbackQuery({ text: 'Cuenta inválida.', show_alert: true });
    }

    if (draft.type === 'gasto') {
      addExpense(userId, accountId, draft.amount, draft.description);
    } else {
      addIncome(userId, accountId, draft.amount, draft.description);
    }

    clearDraft(userId);

    const prefixText = draft.type === 'gasto' ? 'Gasto' : 'Ingreso';

    const balance = getBalance(userId, accountId) / 100;
    await ctx.answerCallbackQuery();
    await ctx.editMessageText(
        `✅ ${prefixText} de ${(draft.amount / 100).toFixed(2)} ${account.currency} registrado en ${account.name}.\n` +
        `Saldo actual: ${balance.toFixed(2)} ${account.currency}`
    );
  });
}