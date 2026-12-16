import React, { useEffect, useState } from "react";
import 'chart.js/auto';
import { Line } from "react-chartjs-2";
import './LineGraph.css'
import { getStockHistory } from './marketData';

const options = {
  plugins: {
    legend: {
        display: false,
    }
  },
  hover: {
    intersect: false
  },
  elements: {
    line: {
      tension: 0
    },
    point: {
      radius: 0,
    },
  },
  maintainAspectRatio: true,
  tooltips: {
    mode: "index",
    intersect: false,
    callbacks: {
    },
  },
  scales: {
    x: { 
      ticks: {
        display: false
      }
    },
    y: { 
      ticks: {
        display: false
      }
    },
  },
};

function LineGraph({
  onStockRowClick: symbol, setChartTitle, timeLineButtonActiveClick: range,
  setActiveButton,
}) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    setActiveButton(symbol ? 2 : 0);
  }, [symbol, setActiveButton]);

  const selectedRange = range || 'D';
  const showStock = Boolean(symbol);

  useEffect(() => {
    setChartTitle(showStock ? symbol : 'Stock Price History');
  }, [showStock, symbol, setChartTitle]);

  useEffect(() => {
    if (!showStock) return;

    let cancelled = false;
    async function refresh() {
      try {
        const points = await getStockHistory(symbol, selectedRange);
        if (!cancelled) setResult({ symbol, range: selectedRange, points });
      } catch (error) {
        if (!cancelled) setResult({ symbol, range: selectedRange, error: error.message });
      }
    }

    refresh();
    const timer = selectedRange === '1' ? setInterval(refresh, 60_000) : null;
    return () => {
      cancelled = true;
      if (timer !== null) clearInterval(timer);
    };
  }, [showStock, symbol, selectedRange]);

  if (!showStock) return <p role="status">Select a stock to view its price history.</p>;

  if (result?.symbol !== symbol || result.range !== selectedRange) {
    return <p role="status">Loading historical prices…</p>;
  }
  if (result.error) return <p role="alert">{result.error}</p>;

  const points = result.points;
  if (!points.length) return <p role="status">No prices are available for this range.</p>;

  return (
    <Line
      data={{
        labels: points.map(point => point.datetime),
        datasets: [{
          label: 'USD',
          borderColor: '#dde26a',
          borderWidth: 2,
          pointHoverRadius: 6,
          data: points.map(point => point.price),
        }],
      }}
      options={options}
    />
  );
}

export default LineGraph;
