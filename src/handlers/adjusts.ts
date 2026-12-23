import { InlineKeyboard, type Bot, type CallbackQueryContext, type CommandContext, type Context } from "grammy";
import { getAccount, getBalance, listAccounts } from "../db/repo.js";
import { setAdjustDraft } from "../drafts/adjust.js";

export function registerAdjustHandlers(bot: Bot<Context>) {
    bot.command('ajuste', async (ctx: CommandContext<Context>) => {
        const userId = ctx.from!.id

        const accounts = await listAccounts(userId);

        if (accounts.length === 0) {
            return await ctx.reply('No tienes cuentas registradas. Usa /cuenta para agregar una.');
        }

        const kb = new InlineKeyboard();
        
        for (const account of accounts) {
            kb.text(`${account.name} (${account.currency})`, `adjust:${account.id}`).row();
        }
    
        await ctx.reply('¿Qué cuenta quieres ajustar?', { reply_markup: kb });
    });

    bot.callbackQuery(/^adjust:(\d+)$/, async (ctx: CallbackQueryContext<Context>) => {
        const accountId = Number(ctx.match[1]);
        const userId = ctx.from!.id;

        const account = await getAccount(userId, accountId);

        if(!account) return await ctx.editMessageText('Cuenta no encontrada.');
        
        const balance = await getBalance(userId, accountId);

        await ctx.editMessageText(`Según el bot tienes ${balance} ${account?.currency}. ¿Cuánto tienes realmente?`);

        setAdjustDraft(userId, {
            account,
            awaitingNewBalance: true
        });
    });
}