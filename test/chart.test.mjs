import assert from 'node:assert/strict';
import { test } from 'node:test';

test('configures price colors, labels and summary and replaces the previous chart', async (t) => {
    const charts = [];
    class ChartStub {
        static defaults = { font: {} };

        constructor(ctx, config) {
            this.ctx = ctx;
            this.config = config;
            this.destroyed = false;
            charts.push(this);
        }

        destroy() {
            this.destroyed = true;
        }
    }

    const previousChart = Object.getOwnPropertyDescriptor(globalThis, 'Chart');
    globalThis.Chart = ChartStub;
    t.after(() => {
        if (previousChart) {
            Object.defineProperty(globalThis, 'Chart', previousChart);
        } else {
            delete globalThis.Chart;
        }
    });
    const { default: drawChart } = await import('../src/chart.mjs');
    const context = {};
    const canvas = { getContext: (type) => {
        assert.equal(type, '2d');
        return context;
    } };
    const data = [
        { TimeDK: '00:00', Price: -0.5 },
        { TimeDK: '01:00', Price: 0.99 },
        { TimeDK: '02:00', Price: 1 },
        { TimeDK: '03:00', Price: 1.99 },
        { TimeDK: '04:00', Price: 2 }
    ];

    drawChart(canvas, '2026-01-01', 'DK1', data);
    const first = charts[0];
    assert.equal(first.ctx, context);
    assert.deepEqual(first.config.data.datasets[0].data, data);
    assert.deepEqual(first.config.data.datasets[0].backgroundColor, [
        'rgba(0, 255, 0, 0.5)',
        'rgba(0, 255, 0, 0.5)',
        'rgba(240, 240, 0, 0.5)',
        'rgba(240, 240, 0, 0.5)',
        'rgba(255, 0, 0, 0.5)'
    ]);
    assert.equal(first.config.options.plugins.title.text, 'Elpriser for 2026-01-01 (vest for Storebælt, uden afgifter)');
    assert.equal(first.config.options.plugins.subtitle.text, 'min: -0,50 / max: 2,00 / gns: 1,10');
    assert.equal(first.config.options.scales.y.ticks.callback(1.25), '1,25');

    drawChart(canvas, '2026-01-02', 'DK2', [{ TimeDK: '00:00', Price: 2 }]);
    assert.equal(first.destroyed, true);
    assert.equal(charts[1].config.options.plugins.title.text, 'Elpriser for 2026-01-02 (øst for Storebælt, uden afgifter)');
});
