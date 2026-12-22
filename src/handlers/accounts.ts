import type { Bot } from "grammy";
import { createAccount, getBalance, listAccounts } from "../db/repo.js";
import { parseAccountArgs } from "../schemes/index.js";

export function registerAccountHandlers(bot: Bot) {
    // Comando para crear cuentas
    bot.command('cuenta', async (ctx) => {
        const userId = ctx.from!.id;
        const parsed = parseAccountArgs(ctx.match);
        if (!parsed.success) {
            return ctx.reply('Formato: /cuenta <nombre> <USD|VES|EUR>\nEj: /cuenta PayPal USD');
        }
        const { name, currency } = parsed.data;
        const exists = listAccounts(userId).some((a) => a.name.toLowerCase() === name.toLowerCase());
        if (exists) return ctx.reply(`Ya tienes una cuenta llamada "${name}".`);

        createAccount(userId, name, currency);
        return ctx.reply(`✅ Cuenta creada: ${name} (${currency})`);
    });

    // Comando para listar cuentas y saldos
    bot.command('cuentas', async (ctx) => {
        const userId = ctx.from!.id;
        const list = listAccounts(userId);
        if (list.length === 0) return ctx.reply('Aún no tienes cuentas. Crea una con /cuenta PayPal USD');

        const lines = list.map(
            (a) => `• ${a.name}: ${(getBalance(userId, a.id) / 100).toFixed(2)} ${a.currency}`
        );
        return ctx.reply(lines.join('\n'));
    });
}