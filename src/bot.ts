import { Bot, InlineKeyboard } from 'grammy';
import { ensureUser, listAccounts } from './db/repo.js';
import { registerTransactionHandlers } from './handlers/transactions.js';
import { registerTransferHandlers } from './handlers/transfers.js';
import { getTransferDraft } from './drafts/transfer.js';
import { registerAccountHandlers } from './handlers/accounts.js';
import { registerMovementHandlers } from './handlers/movements.js';
import { clearAdjustDraft, getAdjustDraft } from './drafts/adjust.js';
import { parseAmount } from './utils/money.js';
import { registerAdjustHandlers } from './handlers/adjusts.js';

export function createBot(token: string) {
  const bot = new Bot(token);

  // Se ejecuta en TODOS los mensajes: el usuario sale del ID de Telegram, nunca del texto
  bot.use(async (ctx, next) => {
    if (ctx.from) ensureUser(ctx.from.id);
    await next();
  });

  // Mostrar doc de inicio
  bot.command('start', (ctx) =>
    ctx.reply(
      '¡Hola! Soy tu bot de gastos.\n\n' +
        'Puedes registrar tus cuentas, gastos, ingresos y cambios de dinero entre cuentas.\n\n' +
        'Usa /help para ver los comandos disponibles.'
    )
  );

  bot.command('help', (ctx) =>
    ctx.reply(
      'Comandos:\n' +
        '/cuenta <nombre> <USD|VES|EUR> - Crear una cuenta\n' +
        '/cuentas - Listar cuentas y saldos\n' +
        '/gasto <monto> [descripción] - Registrar un gasto\n' +
        '/ingreso <monto> [descripción] - Registrar un ingreso\n' +
        '/cambio <monto que sale> <monto que entra> - Cambiar dinero entre cuentas\n\n' +
        'Ejemplos:\n' +
        '/cuenta PayPal USD\n' +
        '/cuenta Banco de Venezuela VES\n' +
        '/gasto 100 Compra de comida\n' +
        '/ingreso 100 Salario\n' +
        '/cambio 100 25 (sale 100 de una cuenta, entran 25 a otra)'
    )
  );

  registerAccountHandlers(bot);

  registerTransactionHandlers(bot);

  registerTransferHandlers(bot);

  registerMovementHandlers(bot);

  registerAdjustHandlers(bot);

  // Manejo de errores global
  bot.catch((err) => console.error('Error en el bot:', err.error));

  bot.on('message:text', async (ctx, next) => {
    const userId = ctx.from!.id;
    const draft = getTransferDraft(userId);
    const adjustDraft = getAdjustDraft(userId);

    if (draft && draft.awaitingNewAmount) {
      const amount = parseFloat(ctx.message.text);
      if (isNaN(amount) || amount <= 0) {
        return await ctx.reply('Por favor, ingresa un monto válido.');
      }

      draft.amountIn = Math.round(amount * 100);
      draft.awaitingNewAmount = false;

      const allAccounts = listAccounts(userId);
      const fromAccount = allAccounts.find(a => a.id === draft.fromId);
      const toAccount = allAccounts.find(a => a.id === draft.toId);

      const confirmText = `Confirmación:\nSale ${(draft.amountOut / 100).toFixed(2)} ${fromAccount?.currency} de ${fromAccount?.name}, entran ${(draft.amountIn / 100).toFixed(2)} ${toAccount?.currency} al ${toAccount?.name}. Tasa efectiva: ${(draft.amountIn / draft.amountOut).toFixed(2)} ${toAccount?.currency}`;
      
      return await ctx.reply(confirmText, {
        reply_markup: new InlineKeyboard()
          .text('✅ Confirmar', `confirmtransfer:${draft.toId}`)
          .text('❌ Cancelar', 'canceltransfer')
          .row()
          .text('✏️ Editar monto recibido', `editamount:${draft.toId}`)
      });
    }

    if (adjustDraft && adjustDraft.awaitingNewBalance) {
      const newAmount = parseAmount(ctx.message.text);

      await ctx.reply(`Ajuste de +112.50 USD (de 387.50 a 500.00)`);

      clearAdjustDraft(userId);
    }

    return next();
  });

  return bot;
}