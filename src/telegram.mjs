import { Bot, HttpError, InputFile } from 'grammy';

export default async function sendPhoto(token, chatId, photo, caption, client) {
    const bot = new Bot(token, { client });
    try {
        await bot.api.sendPhoto(chatId, new InputFile(photo, 'chart.png'), { caption });
    } catch (error) {
        if (error instanceof HttpError) {
            // The underlying error names the request URL, which contains the bot token
            throw new Error(`${error.message} ${String(error.error?.message).replaceAll(token, '[REDACTED]')}`);
        }
        throw error;
    }
}
