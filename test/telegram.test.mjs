import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Agent, createServer } from 'node:http';
import { test } from 'node:test';
import { Telegraf } from 'telegraf';

// Telegraf's multipart upload stalls on some Node versions, which text-only requests do not reveal
test('uploads a complete photo to the Telegram API', { timeout: 10_000 }, async (t) => {
    const photo = Buffer.alloc(20_000, 'x');
    let body;
    const server = createServer(async (request, response) => {
        const chunks = [];
        for await (const chunk of request) {
            chunks.push(chunk);
        }
        body = Buffer.concat(chunks);
        response.setHeader('content-type', 'application/json');
        response.end(JSON.stringify({ ok: true, result: {} }));
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => {
        server.closeAllConnections();
        server.close();
    });

    const apiRoot = `http://127.0.0.1:${server.address().port}`;
    const bot = new Telegraf('1:test', { telegram: { apiRoot, agent: new Agent() } });
    await bot.telegram.sendPhoto('1', { source: photo });

    assert.ok(body.includes(photo));
});
