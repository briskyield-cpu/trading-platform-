'use client';

import { useEffect, useRef, useState } from 'react';
import { createChart, CandlestickSeries } from 'lightweight-charts';

function sanitizeCandles(raw) {
  if (!Array.isArray(raw)) return [];
  const clean = [];
  for (const c of raw) {
    if (
      c &&
      typeof c.time === 'number' &&
      Number.isFinite(c.open) &&
      Number.isFinite(c.high) &&
      Number.isFinite(c.low) &&
      Number.isFinite(c.close)
    ) {
      clean.push({
        time: c.time,
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      });
    }
  }
  // Chart library requires strictly ascending unique timestamps
  clean.sort((a, b) => a.time - b.time);
  const deduped = [];
  let lastTime = null;
  for (const c of clean) {
    if (c.time !== lastTime) {
      deduped.push(c);
      lastTime = c.time;
    }
  }
  return deduped;
}

export default function PriceChart({ candles, loading }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!containerRef.current) return;

    let chart;
    try {
      chart = createChart(containerRef.current, {
        width: containerRef.current.clientWidth,
        height: 400,
        layout: {
          background: { color: '#111827' },
          textColor: '#9ca3af',
        },
        grid: {
          vertLines: { color: '#1f2937' },
          horzLines: { color: '#1f2937' },
        },
        timeScale: {
          borderColor: '#374151',
          timeVisible: true,
        },
        rightPriceScale: {
          borderColor: '#374151',
        },
      });

      const series = chart.addSeries(CandlestickSeries, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
      });

      chartRef.current = chart;
      seriesRef.current = series;
    } catch (e) {
      console.error('Chart init failed:', e);
      setError('Chart could not be initialized');
      return;
    }

    const handleResize = () => {
      try {
        if (containerRef.current && chartRef.current) {
          chartRef.current.applyOptions({ width: containerRef.current.clientWidth });
        }
      } catch {
        // chart disposed during hot reload
      }
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      try {
        chart.remove();
      } catch {
        // already disposed
      }
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!seriesRef.current || !chartRef.current) return;

    const safeCandles = sanitizeCandles(candles);

    if (safeCandles.length === 0) {
      return;
    }

    try {
      seriesRef.current.setData(safeCandles);
      chartRef.current.timeScale().fitContent();
      setError(null);
    } catch (e) {
      console.error('Chart data update failed:', e);
      setError('Chart data could not be displayed');
      try {
        seriesRef.current.setData([]);
      } catch {
        // ignore
      }
    }
  }, [candles]);

  return (
    <div className="relative">
      <div ref={containerRef} className="w-full" />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-900 bg-opacity-70">
          <p className="text-gray-400 text-sm">Loading chart...</p>
        </div>
      )}

      {!loading && error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <p className="text-yellow-400 text-sm font-semibold mb-1">Chart unavailable</p>
          <p className="text-gray-500 text-xs">{error}</p>
        </div>
      )}

      {!loading && !error && (!candles || candles.length === 0) && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-gray-500 text-sm">No chart data</p>
        </div>
      )}
    </div>
  );
}