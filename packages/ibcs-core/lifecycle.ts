/**
 * @fileoverview Shared Looker Custom Visualization API v2 lifecycle wrapper.
 *
 * Handles container setup, `ResizeObserver`, Google Sans font resolution on
 * Looker origins, error clearing/reporting, dynamic `registerOptions`, native
 * cross-filter & drill-menu click dispatch, PDF `printSize`, and `done()`.
 */

import {
  extractQueryFields,
  normalizeIbcsData,
  type IbcsDataPoint,
  type IbcsDataset,
} from './data_adapter';
import type {
  LookerQueryResponse,
  LookerRow,
  LookerVisConfig,
  LookerVisDetails,
  LookerVisOptions,
  LookerVisualizationPlugin,
} from './looker_types';
import {
  buildDynamicScenarioOptions,
  type DynamicOptionsFilter,
} from './options_builder';
import {createEmptyStateElement, htmlEl} from './svg_primitives';

/** Context passed into each visualization's `render` callback. */
export interface IbcsRenderContext {
  readonly container: HTMLElement;
  readonly width: number;
  readonly height: number;
  readonly data: readonly LookerRow[];
  readonly queryResponse: LookerQueryResponse;
  readonly dataset: IbcsDataset;
  readonly config: LookerVisConfig;
  readonly details: LookerVisDetails | undefined;
  readonly isPrint: boolean;
  readonly isCrossfilterEnabled: boolean;
  readonly reportPrintHeight: (heightPx: number) => void;
}

/** Configuration for constructing a Looker IBCS visualization plugin. */
export interface CreateIbcsPluginSpec {
  readonly id: string;
  readonly label: string;
  readonly baseOptions: LookerVisOptions;
  readonly filterOptions?: DynamicOptionsFilter;
  readonly minDimensions?: number;
  readonly minMeasures?: number;
  readonly render: (ctx: IbcsRenderContext) => void;
}

interface InternalPluginState {
  wrap?: HTMLDivElement;
  resizeObserver?: ResizeObserver;
  registeredSignature?: string;
  lastRenderArgs?: {
    readonly data: readonly LookerRow[];
    readonly queryResponse: LookerQueryResponse;
    readonly config: LookerVisConfig;
    readonly details: LookerVisDetails | undefined;
  };
}

/**
 * Handles clicks on an IBCS datum: toggles Looker dashboard cross-filtering
 * when enabled, otherwise opens Looker's native drill menu if links exist.
 */
export function handleIbcsPointClick(
  event: Event,
  point: IbcsDataPoint,
  isCrossfilterEnabled: boolean,
): void {
  const utils =
    typeof window !== 'undefined' ? window.LookerCharts?.Utils : undefined;
  if (utils == null) {
    return;
  }
  if (isCrossfilterEnabled && typeof utils.toggleCrossfilter === 'function') {
    event.preventDefault();
    utils.toggleCrossfilter({
      row: point.row,
      pivot: point.primaryPivot,
      event,
    });
    return;
  }
  if (point.links.length > 0 && typeof utils.openDrillMenu === 'function') {
    event.preventDefault();
    utils.openDrillMenu({
      links: [...point.links],
      event,
    });
  }
}

/**
 * Returns whether an IBCS datum should appear dimmed because another item is
 * actively cross-filtered on the Looker dashboard.
 */
export function isPointCrossfilterDimmed(
  point: IbcsDataPoint,
  isCrossfilterEnabled: boolean,
): boolean {
  if (!isCrossfilterEnabled) {
    return false;
  }
  const utils =
    typeof window !== 'undefined' ? window.LookerCharts?.Utils : undefined;
  if (utils == null || typeof utils.getCrossfilterSelection !== 'function') {
    return false;
  }
  // Looker CrossfilterSelection enum: 0 = NONE, 1 = SELECTED, 2 = UNSELECTED.
  return utils.getCrossfilterSelection(point.row, point.primaryPivot) === 2;
}

/** Creates a complete Looker API v2 visualization plugin with shared guardrails. */
export function createIbcsPlugin(
  spec: CreateIbcsPluginSpec,
): LookerVisualizationPlugin {
  const state = new WeakMap<LookerVisualizationPlugin, InternalPluginState>();
  const minDimensions = spec.minDimensions ?? 1;
  const minMeasures = spec.minMeasures ?? 1;

  const getState = (
    plugin: LookerVisualizationPlugin,
  ): InternalPluginState => {
    let entry = state.get(plugin);
    if (entry == null) {
      entry = {};
      state.set(plugin, entry);
    }
    return entry;
  };

  const renderIntoWrap = (
    plugin: LookerVisualizationPlugin,
    wrap: HTMLDivElement,
    data: readonly LookerRow[],
    queryResponse: LookerQueryResponse,
    config: LookerVisConfig,
    details: LookerVisDetails | undefined,
  ): void => {
    const width = wrap.clientWidth || 640;
    const height = wrap.clientHeight || 400;
    const dataset = normalizeIbcsData(data, queryResponse, config);

    wrap.replaceChildren();
    spec.render({
      container: wrap,
      width,
      height,
      data,
      queryResponse,
      dataset,
      config,
      details,
      isPrint: details?.print === true,
      isCrossfilterEnabled: details?.crossfilterEnabled === true,
      reportPrintHeight: (heightPx: number) => {
        if (typeof plugin.trigger === 'function' && heightPx > 0) {
          plugin.trigger('printSize', {heightExpanded: Math.ceil(heightPx)});
        }
      },
    });
  };

  const plugin: LookerVisualizationPlugin = {
    id: spec.id,
    label: spec.label,
    options: {...spec.baseOptions},

    create(element: HTMLElement): void {
      const st = getState(this);
      st.resizeObserver?.disconnect();
      injectLookerFonts();

      const wrap = htmlEl('div', {
        style: [
          'position:relative',
          'width:100%',
          'height:100%',
          'box-sizing:border-box',
          'padding:4px 6px',
          'overflow:hidden',
          'display:flex',
          'flex-direction:column',
          'background:#FFFFFF',
        ].join(';'),
      });
      element.replaceChildren(wrap);
      st.wrap = wrap;

      if (typeof ResizeObserver !== 'undefined') {
        let lastW = 0;
        let lastH = 0;
        const ro = new ResizeObserver((entries) => {
          const rect = entries[0]?.contentRect;
          if (rect == null || rect.width <= 0 || rect.height <= 0) {
            return;
          }
          const w = Math.round(rect.width);
          const h = Math.round(rect.height);
          if (w === lastW && h === lastH) {
            return;
          }
          lastW = w;
          lastH = h;
          const args = st.lastRenderArgs;
          if (args != null && st.wrap != null) {
            renderIntoWrap(
              this,
              st.wrap,
              args.data,
              args.queryResponse,
              args.config,
              args.details,
            );
          }
        });
        ro.observe(wrap);
        st.resizeObserver = ro;
      }
    },

    updateAsync(
      data: LookerRow[],
      element: HTMLElement,
      config: LookerVisConfig,
      queryResponse: LookerQueryResponse,
      details: LookerVisDetails | undefined,
      done: () => void,
    ): void {
      if (typeof this.clearErrors === 'function') {
        this.clearErrors();
      }
      const st = getState(this);
      if (st.wrap == null || !element.contains(st.wrap)) {
        this.create(element, config);
      }
      const wrap = st.wrap;
      if (wrap == null) {
        done();
        return;
      }

      if (data == null || data.length === 0) {
        st.lastRenderArgs = undefined;
        wrap.replaceChildren(createEmptyStateElement('No results'));
        done();
        return;
      }

      const {dimensions, measures} = extractQueryFields(queryResponse);
      if (dimensions.length < minDimensions || measures.length < minMeasures) {
        st.lastRenderArgs = undefined;
        const reqText =
          minDimensions > 0
            ? `${minDimensions} dimension(s) and ${minMeasures} numeric measure(s)`
            : `${minMeasures} numeric measure(s)`;
        const shortReq =
          minDimensions > 0
            ? `${minDimensions} dimension and ${minMeasures} measure`
            : `${minMeasures} measure`;
        if (typeof this.addError === 'function') {
          this.addError({
            group: 'query_shape',
            title: 'Incompatible Query Shape',
            message: `This IBCS visualization requires at least ${reqText}.`,
          });
        }
        wrap.replaceChildren(
          createEmptyStateElement(`Select at least ${shortReq}.`),
        );
        done();
        return;
      }

      // Register dynamic options & progressive disclosure whenever schema changes.
      const datasetPreview = normalizeIbcsData(data, queryResponse, config);
      const dynamic = buildDynamicScenarioOptions(
        spec.baseOptions,
        {
          config,
          dataset: datasetPreview,
          dimensions,
          measures,
        },
        spec.filterOptions,
      );
      if (st.registeredSignature !== dynamic.signature) {
        st.registeredSignature = dynamic.signature;
        this.options = dynamic.options;
        if (typeof this.trigger === 'function') {
          this.trigger('registerOptions', dynamic.options);
        }
      }

      st.lastRenderArgs = {data, queryResponse, config, details};
      try {
        renderIntoWrap(this, wrap, data, queryResponse, config, details);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (typeof this.addError === 'function') {
          this.addError({
            group: 'render_error',
            title: 'Visualization Render Error',
            message,
          });
        }
        wrap.replaceChildren(createEmptyStateElement('Unable to render chart'));
        done();
        return;
      }

      // Signal PDF/image renderer reliably (even if RAF is throttled off-screen).
      if (details?.print === true) {
        done();
      } else {
        let settled = false;
        const finish = () => {
          if (!settled) {
            settled = true;
            done();
          }
        };
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(finish);
          setTimeout(finish, 100);
        } else {
          finish();
        }
      }
    },
  };

  return plugin;
}

/** Registers a plugin with Looker's global registry when running inside Looker. */
export function registerLookerPlugin(plugin: LookerVisualizationPlugin): void {
  if (
    typeof window !== 'undefined' &&
    window.looker?.plugins?.visualizations?.add != null
  ) {
    window.looker.plugins.visualizations.add(plugin);
  }
}

function injectLookerFonts(): void {
  if (
    typeof document === 'undefined' ||
    document.getElementById('ibcs-looker-native-fonts') != null
  ) {
    return;
  }
  let origin = '';
  try {
    origin = document.referrer
      ? new URL(document.referrer).origin
      : window.location.origin;
  } catch {
    return;
  }
  if (!/^https?:\/\//.test(origin)) {
    return;
  }
  const host = new URL(origin).hostname;
  if (['localhost', '127.0.0.1', '[::1]', '::1', '0.0.0.0'].includes(host)) {
    return;
  }

  const styleEl = document.createElement('style');
  styleEl.id = 'ibcs-looker-native-fonts';
  styleEl.textContent = [
    `@font-face{font-family:'Google Sans';font-weight:400;font-style:normal;src:local('Google Sans'),url('${origin}/fonts/vendor/google-sans/GoogleSans-Regular-cb71e97c92.woff') format('woff');}`,
    `@font-face{font-family:'Google Sans';font-weight:500;font-style:normal;src:local('Google Sans Medium'),url('${origin}/fonts/vendor/google-sans/GoogleSans-Medium-36c5aa25bb.woff') format('woff');}`,
  ].join('');
  document.head.appendChild(styleEl);
}
