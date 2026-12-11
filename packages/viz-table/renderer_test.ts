import {afterEach, beforeEach, describe, expect, it} from 'vitest';

import type {LookerQueryResponse, LookerRow} from '../ibcs-core/looker_types';
import {ibcsTablePlugin} from './plugin';

describe('ibcs_table visualization', () => {
  let container: HTMLDivElement;

  beforeEach(() => {
    container = document.createElement('div');
    container.style.width = '780px';
    container.style.height = '420px';
    document.body.appendChild(container);
  });

  afterEach(() => {
    container.remove();
  });

  it('renders hierarchical subtotal rows, inline SVG variance visuals, and emits printSize', () => {
    const queryResponse: LookerQueryResponse = {
      fields: {
        dimension_like: [
          {name: 'fin.region', label: 'Region'},
          {name: 'fin.product', label: 'Product'},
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
        'fin.region': {value: 'Europe'},
        'fin.product': {value: 'Alpha'},
        'fin.net_revenue': {'AC': {value: 200}, 'PY': {value: 180}},
      },
      {
        'fin.region': {value: 'Europe'},
        'fin.product': {value: 'Beta'},
        'fin.net_revenue': {'AC': {value: 100}, 'PY': {value: 110}},
      },
    ];
    let doneCalled = false;
    let printHeightReported = 0;

    ibcsTablePlugin.trigger = (event: string, payload: unknown) => {
      if (
        event === 'printSize' &&
        payload != null &&
        typeof payload === 'object' &&
        'heightExpanded' in payload
      ) {
        printHeightReported = Number(
          (payload as {heightExpanded: number}).heightExpanded,
        );
      }
    };

    ibcsTablePlugin.create(container, {});
    ibcsTablePlugin.updateAsync(
      data,
      container,
      {'comparison_scenario': 'PY', 'total_row_position': 'top'},
      queryResponse,
      {print: true},
      () => {
        doneCalled = true;
      },
    );

    const rows = container.querySelectorAll('tbody tr');
    expect(doneCalled).toBe(true);
    // Grand Total + Europe subtotal + 2 leaf rows = 4 rows.
    expect(rows.length).toBe(4);
    expect(rows[0].textContent).toContain('Total');
    expect(rows[1].textContent).toContain('Europe');
    expect(container.querySelectorAll('tbody svg').length).toBeGreaterThan(0);
    expect(printHeightReported).toBeGreaterThan(0);
  });
});
