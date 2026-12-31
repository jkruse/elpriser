import assert from 'node:assert/strict';
import { test } from 'node:test';

import getData from '../src/energidataservice.mjs';

test('requests the selected day and area and converts prices to DKK/kWh including VAT', async (t) => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => ({
        ok: true,
        json: async () => ({
            records: [
                { TimeDK: '2025-12-31T00:15:00', DayAheadPriceDKK: 1000 },
                { TimeDK: '2025-12-31T23:45:00', DayAheadPriceDKK: -400 }
            ]
        })
    }));

    assert.deepEqual(await getData('DK2', '2025-12-31'), [
        { TimeDK: '00:15', Price: 1.25 },
        { TimeDK: '23:45', Price: -0.5 }
    ]);

    assert.equal(fetch.mock.callCount(), 1);
    const url = new URL(fetch.mock.calls[0].arguments[0]);
    assert.equal(url.origin + url.pathname, 'https://api.energidataservice.dk/dataset/DayAheadPrices');
    assert.equal(url.searchParams.get('start'), '2025-12-31');
    assert.equal(url.searchParams.get('end'), '2026-01-01');
    assert.equal(url.searchParams.get('columns'), 'TimeDK,DayAheadPriceDKK');
    assert.deepEqual(JSON.parse(url.searchParams.get('filter')), { PriceArea: 'DK2' });
    assert.equal(url.searchParams.get('sort'), 'TimeDK');
});

test('requests tomorrow with dynamic timestamps when no date is given', async (t) => {
    const fetch = t.mock.method(globalThis, 'fetch', async () => ({
        ok: true,
        json: async () => ({ records: [{ TimeDK: '2026-01-01T00:00:00', DayAheadPriceDKK: 800 }] })
    }));

    assert.deepEqual(await getData('DK1'), [{ TimeDK: '00:00', Price: 1 }]);

    const url = new URL(fetch.mock.calls[0].arguments[0]);
    assert.equal(url.searchParams.get('start'), 'StartOfDay');
    assert.equal(url.searchParams.get('startOffset'), 'P1D');
    assert.equal(url.searchParams.get('end'), 'StartOfDay');
    assert.equal(url.searchParams.get('endOffset'), 'P2D');
});

test('returns false when the service has no records', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => ({
        ok: true,
        json: async () => ({ records: [] })
    }));

    assert.equal(await getData('DK1', '2026-01-01'), false);
});

test('returns false and logs HTTP errors', async (t) => {
    t.mock.method(globalThis, 'fetch', async () => ({
        ok: false,
        status: 503,
        statusText: 'Service Unavailable'
    }));
    const log = t.mock.method(console, 'log', () => {});

    assert.equal(await getData('DK1', '2026-01-01'), false);
    assert.match(log.mock.calls[0].arguments[0].message, /503 Service Unavailable/);
});

test('returns false and logs network errors', async (t) => {
    const error = new Error('network unavailable');
    t.mock.method(globalThis, 'fetch', async () => { throw error; });
    const log = t.mock.method(console, 'log', () => {});

    assert.equal(await getData('DK1', '2026-01-01'), false);
    assert.equal(log.mock.calls[0].arguments[0], error);
});
