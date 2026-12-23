import { useEffect, useMemo, useRef, useState } from 'react';
import { echarts, type EChartsCoreOption } from '../charts/echarts';
import { COMPACT_BELOW, compact, nameMargin } from '../lib/compact';
import { useLateFont } from '../lib/font';
import { directLabels } from '../lib/labels';
import { link, type Mark } from '../lib/linked';

interface Props {
  option: EChartsCoreOption;
  height?: number;
  /** Where each thing is drawn; links this chart to the others that show it. */
  marks?: Mark[];
  onOpen?: (name: string) => void;
  /** Accessible description of the chart. */
  label?: string;
}

/**
 * Thin typed wrapper around an ECharts instance: init, setOption, resize observer, dispose.
 * Failures (no layout engine, bad option) fall back to a placeholder instead of crashing the tab.
 */
export function EChart({ option, height = 260, marks, onOpen, label }: Props) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<ReturnType<typeof echarts.init> | null>(null);
  const links = useRef({ marks, onOpen });
  const font = useLateFont();
  const [failed, setFailed] = useState<string | null>(null);
  const [width, setWidth] = useState(0);
  links.current = { marks, onOpen };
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
      const unlink = link(instance as unknown as Parameters<typeof link>[0], () => links.current);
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
