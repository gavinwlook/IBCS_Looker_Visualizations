import {afterEach, beforeEach, describe, expect, it} from 'vitest';

import type {LookerQueryResponse, LookerRow} from '../ibcs-core/looker_types';
import {ibcsPinPlugin} from './plugin';

describe('ibcs_pin_chart visualization', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '720px';
    container.style.height = '420px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('auto-detects horizontal structural pins with outlier arrowheads', () => {
    const queryResponse: LookerQueryResponse = {
      fields: {
        dimension_like: [{name: 'fin.product', label: 'Product Group'}],
        measure_like: [{name: 'fin.revenue', label: 'Net Revenue'}],
      },
      pivots: [
        {key: 'AC', data: {'fin.version': 'AC'}},
        {key: 'PY', data: {'fin.version': 'PY'}},
      ],
    };
    const data: LookerRow[] = [
      {'fin.product': {value: 'Oncology'}, 'fin.revenue': {'AC': {value: 260}, 'PY': {value: 100}}},
      {'fin.product': {value: 'Urology'}, 'fin.revenue': {'AC': {value: 92}, 'PY': {value: 100}}},
    ];
    let doneCalled = false;

    ibcsPinPlugin.create(container, {});
    ibcsPinPlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PY', 'outlier_cap_pct': 100},
      queryResponse,
      {print: true},
      () => {
        doneCalled = true;
      },
    );

    const svg = container.querySelector('svg[role="img"]');
    expect(doneCalled).toBe(true);
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute('aria-label')).toContain('Horizontal Pin');
    expect(svg!.querySelector('polygon')).not.toBeNull();
    expect(svg!.querySelector('circle')).not.toBeNull();
    expect(svg!.textContent).toContain('+160%');
    expect(svg!.textContent).toContain('-8%');
  });

  it('auto-detects vertical time-series pins for month dimensions', () => {
    const queryResponse: LookerQueryResponse = {
      fields: {
        dimension_like: [{name: 'fin.month', label: 'Month'}],
        measure_like: [{name: 'fin.revenue', label: 'Net Revenue'}],
      },
      pivots: [
        {key: 'AC', data: {'fin.version': 'AC'}},
        {key: 'rFC', data: {'fin.version': 'rFC'}},
        {key: 'PL', data: {'fin.version': 'PL'}},
      ],
    };
    const data: LookerRow[] = [
      {'fin.month': {value: 'Apr'}, 'fin.revenue': {'AC': {value: 110}, 'rFC': {value: 108}, 'PL': {value: 100}}},
      {'fin.month': {value: 'May'}, 'fin.revenue': {'AC': {value: 95}, 'rFC': {value: 96}, 'PL': {value: 100}}},
      {'fin.month': {value: 'Jun'}, 'fin.revenue': {'AC': {value: null}, 'rFC': {value: 104}, 'PL': {value: 100}}},
    ];

    ibcsPinPlugin.create(container, {});
    ibcsPinPlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PL'},
      queryResponse,
      {print: true},
      () => {},
    );

    const svg = container.querySelector('svg[role="img"]');
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute('aria-label')).toContain('Vertical Pin');
    expect(svg!.textContent).toContain('ΔPL%');
    expect(svg!.textContent).toContain('rFC');
  });
});
