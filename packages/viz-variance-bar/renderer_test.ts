import {afterEach, beforeEach, describe, expect, it} from 'vitest';

import type {LookerQueryResponse, LookerRow} from '../ibcs-core/looker_types';
import {ibcsVarianceBarPlugin} from './plugin';

describe('ibcs_variance_bar visualization', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '760px';
    container.style.height = '440px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('renders shared-scale small multiples when a second grouping dimension is present', () => {
    const queryResponse: LookerQueryResponse = {
      fields: {
        dimension_like: [
          {name: 'fin.product_group', label: 'Product Group'},
          {name: 'fin.region', label: 'Region'},
        ],
        measure_like: [{name: 'fin.net_revenue', label: 'Net Revenue'}],
      },
      pivots: [
        {key: 'AC', data: {'fin.version': 'AC'}},
        {key: 'PY', data: {'fin.version': 'PY'}},
      ],
    };
    const data: LookerRow[] = [
      {
        'fin.product_group': {value: 'Alpha'},
        'fin.region': {value: 'Europe'},
        'fin.net_revenue': {'AC': {value: 200}, 'PY': {value: 180}},
      },
      {
        'fin.product_group': {value: 'Beta'},
        'fin.region': {value: 'Europe'},
        'fin.net_revenue': {'AC': {value: 150}, 'PY': {value: 160}},
      },
      {
        'fin.product_group': {value: 'Alpha'},
        'fin.region': {value: 'Americas'},
        'fin.net_revenue': {'AC': {value: 80}, 'PY': {value: 60}},
      },
    ];
    let doneCalled = false;

    ibcsVarianceBarPlugin.create(container, {});
    ibcsVarianceBarPlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PY', 'enable_small_multiples': true},
      queryResponse,
      {print: true},
      () => {
        doneCalled = true;
      },
    );

    const panels = container.querySelectorAll('svg[role="img"]');
    expect(doneCalled).toBe(true);
    expect(panels.length).toBe(2);
    expect(container.textContent).toContain('Europe');
    expect(container.textContent).toContain('Americas');
  });
});
