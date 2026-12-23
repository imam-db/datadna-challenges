import { useEffect, useMemo, useRef, useState } from 'react';
import { echarts, type EChartsCoreOption } from '../charts/echarts';
import { COMPACT_BELOW, compact, nameMargin } from '../lib/compact';
import { useLateFont } from '../lib/font';
import { directLabels } from '../lib/labels';
import { linked, storeAt, type StoreMark } from '../lib/linked';

interface Props {
  option: EChartsCoreOption;
  height?: number;
  /** Where each store is drawn; links this chart to the others that show stores. */
  marks?: StoreMark[];
  onStore?: (store: string) => void;
  /** Accessible description of the chart. */
  label?: string;
}

/**
 * Thin typed wrapper around an ECharts instance: init, setOption, resize observer, dispose.
 * Failures (no layout engine, bad option) fall back to a placeholder instead of crashing the tab.
 */
export function EChart({ option, height = 260, marks, onStore, label }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<ReturnType<typeof echarts.init> | null>(null);
  const link = useRef({ marks, onStore });
  const font = useLateFont();
  const [failed, setFailed] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  link.current = { marks, onStore };
  const narrow = width > 0 && width < COMPACT_BELOW;
  // Recompute only when crossing the threshold or, while narrow, when the width changes by a step.
  // Wider charts name their lines at the line ends instead of in a legend (lib/labels.ts).
  const step = narrow ? Math.round(width / 20) * 20 : Math.round(width / 40) * 40;
  const shown = useMemo(() => (narrow ? compact(option, step) : directLabels(nameMargin(option), step, height)), [option, narrow, step, height]);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    try {
      const instance = echarts.init(node, 'vvizh', { renderer: 'svg' });
      chart.current = instance;
      setWidth(node.clientWidth);
      const at = (p: unknown) => storeAt(link.current.marks ?? [], p as Parameters<typeof storeAt>[1]);
      instance.on('click', (p: unknown) => {
        const store = at(p);
        if (store) link.current.onStore?.(store);
      });
      instance.on('mouseover', (p: unknown) => {
        const store = at(p);
        if (store) linked.show(store, (p as { componentType?: string }).componentType === 'yAxis' ? null : instance);
      });
      instance.on('mouseout', (p: unknown) => {
        if (at(p)) linked.show(null);
      });
      const unlink = linked.subscribe((store, source) => {
        if (source === instance || !link.current.marks) return;
        instance.dispatchAction({ type: 'downplay' });
        const mark = link.current.marks.find((m) => m.store === store);
        if (mark) instance.dispatchAction({ type: 'highlight', seriesIndex: mark.seriesIndex, dataIndex: mark.dataIndex });
      });
      let observer: ResizeObserver | undefined;
      if (typeof ResizeObserver !== 'undefined') {
        observer = new ResizeObserver(() => {
          instance.resize();
          setWidth(node.clientWidth);
        });
        observer.observe(node);
      }
      return () => {
        unlink();
        observer?.disconnect();
        instance.dispose();
        chart.current = null;
      };
    } catch (err) {
      console.error('Chart init failed', err);
      setFailed(err instanceof Error ? err.message : 'init failed');
    }
  }, []);

  useEffect(() => {
    if (!chart.current) return;
    try {
      chart.current.setOption(font ? { ...shown, textStyle: { fontFamily: font } } : shown, { notMerge: true });
    } catch (err) {
      console.error('Chart render failed', err);
      setFailed(err instanceof Error ? err.message : 'render failed');
    }
  }, [shown, font]);

  if (failed) {
    return (
      <div role="alert" className="flex items-center justify-center text-sm text-muted" style={{ height }}>
        Chart could not be drawn.
      </div>
    );
  }
  return <div ref={el} role="img" aria-label={label} style={{ height, width: '100%' }} />;
}
