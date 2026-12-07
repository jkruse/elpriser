import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCanvas } from 'canvas';

import drawChart from '../src/chart.mjs';

test('renders a chart to a PNG stream', async () => {
    const canvas = createCanvas(800, 500);
    drawChart(canvas, '2026-01-01', 'DK1', [
        { TimeDK: '00:00', Price: 0.5 },
        { TimeDK: '01:00', Price: 2.5 }
    ]);

    const chunks = [];
    for await (const chunk of canvas.createPNGStream()) {
        chunks.push(chunk);
    }
    const png = Buffer.concat(chunks);
    assert.deepEqual(png.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    assert.equal(png.readUInt32BE(16), 800);
    assert.equal(png.readUInt32BE(20), 500);
});
