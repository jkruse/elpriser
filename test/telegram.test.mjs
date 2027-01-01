import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { test } from 'node:test';

import sendPhoto from '../src/telegram.mjs';

// A streamed multipart upload can stall on some Node versions, which text-only requests do not reveal
test('uploads a complete photo to the Telegram API', { timeout: 10_000 }, async (t) => {
    const photo = Buffer.alloc(20_000, 'x');
    let url, body;
    const server = createServer(async (request, response) => {
        const chunks = [];
        for await (const chunk of request) {
            chunks.push(chunk);
        }
        url = request.url;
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
    await sendPhoto('1:test', '42', Readable.from([photo]), 'Caption', { apiRoot });

    assert.equal(url, '/bot1:test/sendPhoto');
    assert.ok(body.includes(photo));
    assert.ok(body.includes('Caption'));
    assert.ok(body.includes('42'));
});

test('keeps the bot token out of network errors', async () => {
    // Nothing listens on port 1
    const sending = sendPhoto('1:secret', '42', Buffer.from('x'), 'Caption', { apiRoot: 'http://127.0.0.1:1' });

    await assert.rejects(sending, (error) => {
        assert.match(error.message, /ECONNREFUSED/);
        assert.doesNotMatch(error.stack, /secret/);
        assert.equal(error.cause, undefined);
        return true;
    });
});
