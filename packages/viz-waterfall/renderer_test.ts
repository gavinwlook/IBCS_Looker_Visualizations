import {afterEach, beforeEach, describe, expect, it} from 'vitest';

import type {LookerQueryResponse, LookerRow} from '../ibcs-core/looker_types';
import {ibcsWaterfallPlugin} from './plugin';

describe('ibcs_waterfall visualization', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '720px';
    container.style.height = '400px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('renders a variance bridge with start, delta steps, connectors, and end bar', () => {
    const queryResponse: LookerQueryResponse = {
      fields: {
        dimension_like: [{name: 'fin.segment', label: 'Segment'}],
        measure_like: [{name: 'fin.net_revenue', label: 'Net Revenue'}],
      },
      pivots: [
        {key: 'AC', data: {'fin.version': 'AC'}},
        {key: 'PY', data: {'fin.version': 'PY'}},
      ],
    };
    const data: LookerRow[] = [
      {
        'fin.segment': {value: 'Core'},
        'fin.net_revenue': {'AC': {value: 140}, 'PY': {value: 120}},
      },
      {
        'fin.segment': {value: 'Legacy'},
        'fin.net_revenue': {'AC': {value: 75}, 'PY': {value: 80}},
      },
    ];
    let doneCalled = false;

    ibcsWaterfallPlugin.create(container, {});
    ibcsWaterfallPlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PY', 'bridge_mode': 'variance_bridge'},
      queryResponse,
      {print: true},
      () => {
        doneCalled = true;
      },
    );

    const svg = container.querySelector('svg[role="img"]');
    expect(doneCalled).toBe(true);
    expect(svg).not.toBeNull();
    expect(svg!.textContent).toContain('PY');
    expect(svg!.textContent).toContain('Core');
    expect(svg!.textContent).toContain('AC');
    expect(svg!.querySelectorAll('line[stroke-dasharray="2,2"]').length).toBe(3);
  });
});
