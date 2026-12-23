import { useEffect, useMemo, useRef, useState } from 'react';
import { echarts, type EChartsCoreOption } from '../charts/echarts';
import { useLateFont } from '../lib/font';
import { directLabels } from '../lib/labels';
import { link, type Mark } from '../lib/linked';

export interface ChartClick {
  name: string;
  seriesName?: string;
  data?: unknown;
  value?: unknown;
}

interface Props {
  option: EChartsCoreOption;
  height?: number;
  onClick?: (params: ChartClick) => void;
  /** Where each thing is drawn; links this chart to the others that show it. */
  marks?: Mark[];
  /** Accessible description of the chart. */
  label?: string;
}

/**
 * Thin typed wrapper around an ECharts instance: init, setOption, resize observer, dispose.
 * Failures (no layout engine, bad option) fall back to a placeholder instead of crashing the tab.
 */
export function EChart({ option, height = 260, onClick, marks, label }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<ReturnType<typeof echarts.init> | null>(null);
  const clickRef = useRef(onClick);
  const marksRef = useRef(marks);
  const font = useLateFont();
  const [failed, setFailed] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  clickRef.current = onClick;
  marksRef.current = marks;
  // Line charts name their lines at the line ends instead of in a legend, where there is room (lib/labels.ts).
  const step = Math.round(width / 40) * 40;
  const shown = useMemo(() => directLabels(option, step, height), [option, step, height]);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    try {
      const instance = echarts.init(node, 'vvizh', { renderer: 'svg' });
      chart.current = instance;
      setWidth(node.clientWidth);
      instance.on('click', (p: unknown) => clickRef.current?.(p as ChartClick));
      const unlink = link(instance as unknown as Parameters<typeof link>[0], () => ({ marks: marksRef.current }));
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
