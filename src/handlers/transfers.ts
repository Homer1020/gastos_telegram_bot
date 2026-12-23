import { Bot, InlineKeyboard, type CallbackQueryContext, type CommandContext, type Context } from "grammy";
import { parseTransferArgs } from "../schemes/index.js";
import { clearTransferDraft, getTransferDraft, setTransferDraft } from "../drafts/transfer.js";
import { addTransfer, listAccounts } from "../db/repo.js";
import { calculateExchangeRate } from "../utils/money.js";

export function startTransfer(ctx: CommandContext<Context>) {
    const userId = ctx.from!.id;
    const parsed = parseTransferArgs(ctx.match);

    if (!parsed.success) {
      return ctx.reply(
        'Formato: /cambio <monto que sale> <monto que entra>\nEj: /cambio 100 25'
      );
    }

    setTransferDraft(userId, {
      amountOut: Math.round(parsed.data.amountOut * 100), // convertir a centavos
      amountIn: Math.round(parsed.data.amountIn * 100), // convertir a centavos
    });

    const allAccounts = listAccounts(userId);

    const kb = new InlineKeyboard();

    for (const account of allAccounts) {
      kb.text(`${ account.name } (${ account.currency })`, `pickfrom:${ account.id }`).row();
    }

    ctx.reply('¿De qué cuenta quieres hacer el cambio?', { reply_markup: kb });
}

export function registerTransferHandlers(bot: Bot) {
  bot.command('cambio', startTransfer);

  bot.callbackQuery(/^pickfrom:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
    const userId = ctx.from.id;
    const fromId = Number(ctx.match[1]);
    
    const draft = getTransferDraft(userId);
    
    if(!draft) {
      return await ctx.answerCallbackQuery({ text: 'No hay cambio pendiente. Usa /cambio primero.', show_alert: true });
    }

    draft.fromId = fromId;

    const allAccounts = listAccounts(userId).filter(a => a.id !== fromId);

    const kb = new InlineKeyboard();

    for (const account of allAccounts) {
      kb.text(`${ account.name } (${ account.currency })`, `pickto:${ account.id }`).row();
    }

    await ctx.answerCallbackQuery();
    return await ctx.editMessageText('¿A qué cuenta quieres hacer el cambio?', { reply_markup: kb });
  });

  bot.callbackQuery(/^pickto:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
    const userId = ctx.from.id;
    const toId = Number(ctx.match[1]);
    const draft = getTransferDraft(userId);

    if (!draft) {
      return await ctx.answerCallbackQuery({ text: 'No hay cambio pendiente. Usa /cambio primero.', show_alert: true });
    }

    if(draft.fromId === toId) {
      return ctx.answerCallbackQuery({ text: 'No puedes transferir a la misma cuenta.', show_alert: true });
    }

    if (!draft.fromId) {
      return await ctx.answerCallbackQuery({ text: 'No hay cuenta de origen seleccionada.', show_alert: true });
    }

    const allAccounts = listAccounts(userId);
    const fromAccount = allAccounts.find(a => a.id === draft.fromId);
    const toAccount = allAccounts.find(a => a.id === toId);

    if (!fromAccount || !toAccount) {
      return await ctx.answerCallbackQuery({ text: 'Cuenta inválida.', show_alert: true });
    }
    
    draft.toId = toId;

    const exchangeRate = calculateExchangeRate(draft.amountIn, draft.amountOut);

    // Mostrar texto de para confirmar antes de realizar la transferencia y botones de acciones guardar o cancelar editar monto recibido
    const confirmText = `Confirmación:\nSale ${(draft.amountOut / 100).toFixed(2)} ${fromAccount?.currency} de ${fromAccount?.name}, entran ${(draft.amountIn / 100).toFixed(2)} ${toAccount?.currency} al ${toAccount?.name}. Tasa efectiva: ${exchangeRate} (VES)`;

    await ctx.answerCallbackQuery();

    return await ctx.editMessageText(confirmText, {
      reply_markup: new InlineKeyboard()
        .text('✅ Confirmar', `confirmtransfer:${toId}`)
        .text('❌ Cancelar', 'canceltransfer')
        .row()
        .text('✏️ Editar monto recibido', `editamount:${toId}`)
    });
  });

  bot.callbackQuery(/^confirmtransfer:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
    const userId = ctx.from.id;
    const toId = Number(ctx.match[1]);
    const draft = getTransferDraft(userId);

    if (!draft) {
      return await ctx.answerCallbackQuery({ text: 'No hay cambio pendiente. Usa /cambio primero.', show_alert: true });
    }

    if (!draft.fromId) {
      return await ctx.answerCallbackQuery({ text: 'No hay cuenta de origen seleccionada.', show_alert: true });
    }

    addTransfer(userId, {
      fromId: draft.fromId,
      toId: toId,
      amountOut: draft.amountOut,
      amountIn: draft.amountIn,
    });

    const allAccounts = listAccounts(userId);
    const fromAccount = allAccounts.find(a => a.id === draft.fromId);
    const toAccount = allAccounts.find(a => a.id === toId);

    await ctx.answerCallbackQuery();

    clearTransferDraft(userId);

    const exchangeRate = calculateExchangeRate(draft.amountIn, draft.amountOut);

    return await ctx.editMessageText(`✅ Cambio realizado:\nSale ${(draft.amountOut / 100).toFixed(2)} ${fromAccount?.currency} de ${fromAccount?.name}, entran ${(draft.amountIn / 100).toFixed(2)} ${toAccount?.currency} al ${toAccount?.name}. Tasa efectiva: ${exchangeRate} (VES)`);
  });

  bot.callbackQuery('canceltransfer', async (ctx: CallbackQueryContext<Context>) => {
    const userId = ctx.from.id;
    clearTransferDraft(userId);
    await ctx.answerCallbackQuery();
    return await ctx.editMessageText('Cambio cancelado.');
  });

  bot.callbackQuery(/^editamount:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
    const userId = ctx.from.id;
    const toId = Number(ctx.match[1]);
    const draft = getTransferDraft(userId);

    if (!draft) {
      return ctx.answerCallbackQuery({ text: 'No hay cambio pendiente. Usa /cambio primero.', show_alert: true });
    }

    draft.awaitingNewAmount = true;

    await ctx.answerCallbackQuery();

    return await ctx.reply('Por favor, envía el nuevo monto que entrará en la cuenta de destino (en la moneda de la cuenta de destino).');
  });
}