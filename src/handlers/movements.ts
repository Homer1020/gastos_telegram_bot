import { InlineKeyboard, type Bot, type CallbackQueryContext, type CommandContext, type Context } from "grammy";
import { getAccount, listAccounts, listMovements } from "../db/repo.js";
import { formatDateStr } from "../utils/date.js";
import { formatAmount } from "../utils/money.js";

// listar movimientos de una cuenta
async function startMovement(ctx: CommandContext<Context>) {
    const accounts = listAccounts(ctx.from!.id);

    if (accounts.length === 0) {
        return await ctx.reply('No tienes cuentas registradas. Usa /cuenta para agregar una.');
    }

    const kb = new InlineKeyboard();

    for (const account of accounts) {
        kb.text(`${account.name} (${account.currency})`, `movimientos:${account.id}`).row();
    }

    await ctx.reply('Selecciona una cuenta para ver sus movimientos:', { reply_markup: kb });
}

export function registerMovementHandlers(bot: Bot<Context>) {
    bot.command('movimientos', (ctx: CommandContext<Context>) => { startMovement(ctx); });

    bot.callbackQuery(/^movimientos:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
        const accountId = Number(ctx.match[1]);
        const account = getAccount(ctx.from!.id, accountId);

        if (!account) {
            return await ctx.editMessageText('Cuenta no encontrada.');
        }

        const movements = await listMovements(ctx.from!.id, accountId, 5);

        let message = `📒 ${account.name} (${account.currency}):\n\n`;

        for (const { transactions: movement, accounts: toAccount  } of movements) {
            const date = new Date(movement.occurredAt);
            const dateStr = formatDateStr(date);

            let strMovement = '';

            const formatedAmount = formatAmount(movement?.amount || 0);
            const formatedAmountIn = formatAmount(movement?.amountIn || 0);

            switch (movement.type) {
                case 'transfer':
                    strMovement = `${dateStr} ${formatedAmount} (${account.currency}) cambio -> ${toAccount?.name} ${formatedAmountIn} (${toAccount?.currency})\n`
                    break;
                default:
                    strMovement = `${dateStr} ${formatedAmount} (${account.currency}) ${movement.description}\n`
            }

            message += strMovement;
        }

        await ctx.answerCallbackQuery();
        await ctx.editMessageText(message);
    });
}