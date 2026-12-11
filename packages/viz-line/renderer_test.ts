import {afterEach, beforeEach, describe, expect, it} from 'vitest';

import type {LookerQueryResponse, LookerRow} from '../ibcs-core/looker_types';
import {ibcsLinePlugin} from './plugin';

describe('ibcs_line visualization', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '760px';
    container.style.height = '420px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('renders continuous trend paths, explicit markers, variance shading, and AC/FC split', () => {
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
    const months = [
      ['Apr', 180, 180, 175],
      ['May', 185, 185, 182],
      ['Jun', 178, 178, 184],
      ['Jul', 192, 192, 186],
      ['Aug', 196, 196, 190],
      ['Sep', 201, 201, 194],
      ['Oct', 210, 210, 198],
      ['Nov', null, 204, 200],
      ['Dec', null, 198, 202],
      ['Jan', null, 208, 205],
    ] as const;
    const data: LookerRow[] = months.map(([m, ac, fc, pl]) => ({
      'fin.month': {value: m},
      'fin.revenue': {'AC': {value: ac}, 'rFC': {value: fc}, 'PL': {value: pl}},
    }));
    let doneCalled = false;

    ibcsLinePlugin.create(container, {});
    ibcsLinePlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PL', 'show_variance_shading': true},
      queryResponse,
      {print: true},
      () => {
        doneCalled = true;
      },
    );

    const svg = container.querySelector('svg[role="img"]');
    expect(doneCalled).toBe(true);
    expect(svg).not.toBeNull();
    // Explicit markers on every point: 10 AC/FC circles + 10 PL square markers.
    expect(svg!.querySelectorAll('circle').length).toBe(10);
    expect(svg!.querySelectorAll('path').length).toBeGreaterThanOrEqual(3);
    expect(svg!.querySelectorAll('polygon').length).toBeGreaterThan(0);
    expect(svg!.textContent).toContain('rFC');
  });

  it('supports shared-scale small multiples for 2-dimension trends', () => {
    const queryResponse: LookerQueryResponse = {
      fields: {
        dimension_like: [
          {name: 'fin.month', label: 'Month'},
          {name: 'fin.region', label: 'Region'},
        ],
        measure_like: [{name: 'fin.revenue', label: 'Net Revenue'}],
      },
      pivots: [
        {key: 'AC', data: {'fin.version': 'AC'}},
        {key: 'PY', data: {'fin.version': 'PY'}},
      ],
    };
    const data: LookerRow[] = [
      {'fin.month': {value: 'Apr'}, 'fin.region': {value: 'Europe'}, 'fin.revenue': {'AC': {value: 100}, 'PY': {value: 95}}},
      {'fin.month': {value: 'May'}, 'fin.region': {value: 'Europe'}, 'fin.revenue': {'AC': {value: 112}, 'PY': {value: 100}}},
      {'fin.month': {value: 'Apr'}, 'fin.region': {value: 'Americas'}, 'fin.revenue': {'AC': {value: 50}, 'PY': {value: 45}}},
      {'fin.month': {value: 'May'}, 'fin.region': {value: 'Americas'}, 'fin.revenue': {'AC': {value: 62}, 'PY': {value: 48}}},
    ];

    ibcsLinePlugin.create(container, {});
    ibcsLinePlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PY', 'enable_small_multiples': true},
      queryResponse,
      {print: true},
      () => {},
    );

    expect(container.querySelectorAll('svg[role="img"]').length).toBe(2);
    expect(container.textContent).toContain('Europe');
    expect(container.textContent).toContain('Americas');
  });
});
