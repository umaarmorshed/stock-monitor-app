import React, { useEffect, useState } from 'react';
import 'chart.js/auto';
import { Line } from 'react-chartjs-2';
import { getStockHistory } from './marketData';

const options = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { intersect: false, mode: 'index' },
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: '#a7b5c4', maxTicksLimit: 5 }, grid: { display: false } },
    y: { ticks: { color: '#a7b5c4', maxTicksLimit: 5, callback: value => `$${value}` },
      grid: { color: '#243443' } },
  },
};

export default function LineGraph({ symbol, range, marketKey }) {
  const [result, setResult] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!marketKey && symbol !== 'AAPL') return;
    let active = true;
    const update = async () => {
      try {
        const points = await getStockHistory(symbol, range, marketKey);
        if (active) setResult({ symbol, range, marketKey, attempt, points });
      } catch (error) {
        if (active) setResult({ symbol, range, marketKey, attempt, error: error.message });
      }
    };
    update();
    const timer = range === '1' && marketKey ? setInterval(update, 60_000) : null;
    return () => {
      active = false;
      if (timer !== null) clearInterval(timer);
    };
  }, [symbol, range, marketKey, attempt]);

  if (!marketKey && symbol !== 'AAPL') {
    return <div className="chart-state">
      <p>Connect your free Twelve Data key to view {symbol} history.</p>
      <a className="portfolio-action secondary" href="#market-data">Set up market data</a>
    </div>;
  }
  if (result?.symbol !== symbol || result.range !== range || result.marketKey !== marketKey || result.attempt !== attempt) {
    return <p className="chart-state" role="status">Loading {symbol} prices…</p>;
  }
  if (result.error || !result.points.length) {
    return <div className="chart-state">
      <p role="status">{result.error || 'No prices were returned for this range.'}</p>
      <button className="portfolio-action secondary" type="button" onClick={() => setAttempt(value => value + 1)}>Retry</button>
      {!marketKey && <a href="#market-data">Connect a free key</a>}
    </div>;
  }

  const { points } = result;
  return (
    <div className="history-canvas">
      <Line aria-label={`${symbol} historical prices in U.S. dollars`}
        data={{
          labels: points.map(point => point.datetime),
          datasets: [{
            label: 'Close (USD)',
            borderColor: '#67dfb6',
            borderWidth: 2,
            pointRadius: points.length === 1 ? 4 : 0,
            pointHoverRadius: 5,
            data: points.map(point => point.price),
          }],
        }}
        options={options}
      />
    </div>
  );
}
