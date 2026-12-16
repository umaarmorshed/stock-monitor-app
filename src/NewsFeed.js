import React from 'react';
import './NewsFeed.css';
import LineGraph from './LineGraph';
import TimeLine from './TimeLine';

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function NewsFeed({
  loggedIn, onSignIn, holdings, marketKey, onStockRowClick: symbol, onSelectStock,
  timeLineButtonActiveClick: range, setTimeLineButtonActiveClick,
  TotalHoldingsValue: marketValue,
}) {
  const hasPositions = loggedIn && holdings.length > 0;
  const pricedPositions = holdings.filter(stock => Number.isFinite(stock.info.c)).length;
  const hasValuation = hasPositions && pricedPositions === holdings.length;

  return (
    <main className="portfolio-dashboard">
      <section className="portfolio-hero">
        <h1>Portfolio overview</h1>
        {hasPositions ? (
          <dl className="portfolio-metrics">
            <div><dt>Holdings value</dt><dd>{hasValuation ? currency.format(marketValue) : 'Pending quotes'}</dd></div>
            <div><dt>Positions</dt><dd>{holdings.length}</dd></div>
            <div><dt>Quotes available</dt><dd>{pricedPositions} of {holdings.length}</dd></div>
          </dl>
        ) : (
          <div className="portfolio-intro">
            <p>{loggedIn ? 'Your portfolio is ready for its first position.' : 'Track your positions, review performance, and explore U.S. stock prices.'}</p>
            {loggedIn ? <a className="portfolio-action" href="#watchlist">Browse stocks</a> :
              <button type="button" className="portfolio-action" onClick={onSignIn}>Sign in to view holdings</button>}
          </div>
        )}
      </section>

      <section className="history-card" id="price-history">
        <header className="history-header">
          <div>
            <h2>{symbol ? `${symbol} price history` : 'Stock price history'}</h2>
            {symbol && <p>{!marketKey && symbol === 'AAPL' ? 'Twelve Data demo · USD' : 'USD'}</p>}
          </div>
          {symbol && <TimeLine range={range} onChange={setTimeLineButtonActiveClick} />}
        </header>
        {symbol ? <LineGraph symbol={symbol} range={range} marketKey={marketKey} /> :
          <div className="chart-state">
            <p>Select a stock from the watchlist to see its price history.</p>
            <button className="portfolio-action secondary" type="button" onClick={() => onSelectStock('AAPL')}>
              {marketKey ? 'View AAPL' : 'Try the AAPL demo'}
            </button>
          </div>}
      </section>
    </main>
  );
}

export default NewsFeed;
