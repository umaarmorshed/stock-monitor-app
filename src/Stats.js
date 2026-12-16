import React, { useState, useEffect, useCallback } from 'react'
import './Stats.css'
import { getMarketDataKey, getStockQuote, saveMarketDataKey } from './marketData';
import StatsRow from './StatsRow';
import { db } from './firebase_db';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore'

const stocksList = ["AAPL", "MSFT", "TSLA", "META", "BABA", "UBER", "DIS", "SBUX", "AMZN", "NIO", "IBM", "GOOGL"];

function Stats({
  OnSetOnStockRowClick, setTotalHoldingsValue, setTotalPurchasePrice,
  setHoldingsData, onLoggedIn,
}) {
  const [hasKey] = useState(() => Boolean(getMarketDataKey()));
  const [keyInput, setKeyInput] = useState('');
  const [quotes, setQuotes] = useState({});
  const [pending, setPending] = useState(hasKey ? stocksList.length : 0);
  const [quoteError, setQuoteError] = useState('');
  const [stockError, setStockError] = useState('');
  const [holdings, setHoldings] = useState([]);

  const getMyStocks = useCallback(async () => {
    const user = firebase.auth().currentUser;
    if (!onLoggedIn || !user) {
      setHoldings([]);
      setTotalPurchasePrice(0);
      return;
    }

    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (firebase.auth().currentUser?.uid !== user.uid) return;
      const data = doc.data() || {};
      setTotalPurchasePrice(data['Total Purchase Price'] || 0);
      setHoldings(stocksList.filter(name => Array.isArray(data[name])).map(name => ({
        id: doc.id, name, shares: data[name][1],
      })).sort((a, b) => b.shares - a.shares));
      setStockError('');
    } catch {
      if (firebase.auth().currentUser?.uid === user.uid) setStockError('Could not load your holdings.');
    }
  }, [onLoggedIn, setTotalPurchasePrice]);

  useEffect(() => {
    getMyStocks();
  }, [getMyStocks]);

  useEffect(() => {
    if (!hasKey) return;
    let cancelled = false;
    stocksList.forEach(async symbol => {
      try {
        const quote = await getStockQuote(symbol);
        if (!cancelled) setQuotes(previous => ({ ...previous, [symbol]: quote }));
      } catch (error) {
        if (!cancelled) setQuoteError(error.message);
      } finally {
        if (!cancelled) setPending(previous => previous - 1);
      }
    });
    return () => { cancelled = true; };
  }, [hasKey]);

  useEffect(() => {
    const rows = onLoggedIn ? holdings.map(stock => ({
      ...stock, info: quotes[stock.name] || { c: null, o: null },
    })) : [];
    setHoldingsData(rows);
    const total = rows.every(stock => Number.isFinite(stock.info.c))
      ? rows.reduce((sum, stock) => sum + stock.shares * stock.info.c, 0) : 0;
    setTotalHoldingsValue(total);
  }, [holdings, onLoggedIn, quotes, setHoldingsData, setTotalHoldingsValue]);

  function connect(event) {
    event.preventDefault();
    if (!keyInput.trim()) return;
    saveMarketDataKey(keyInput);
    window.location.reload();
  }

  const symbols = [...stocksList].sort((a, b) => (quotes[b]?.c || 0) - (quotes[a]?.c || 0));

  function stockRow(name, shares) {
    return (
      <StatsRow
        key={name}
        name={name}
        shares={shares}
        onBuyGetMyStock={getMyStocks}
        isLoggedIn={onLoggedIn}
        openPrice={quotes[name]?.o}
        price={quotes[name]?.c}
        OnSetOnStockRowClick={OnSetOnStockRowClick}
      />
    );
  }

  return (
    <div className="stats">
      <div className="stats_container">
        <div className="stats_header"><p>Stocks</p></div>
        {stockError && <p role="alert">{stockError}</p>}
        <div className="stats_content">
          <div className="stats_rows">
            {onLoggedIn && holdings.map(stock => stockRow(stock.name, stock.shares))}
          </div>
        </div>
        <div className="stats_header stats_lists"><p>Lists</p></div>
        <div className="stats_content">
          <form className="market-key-form" onSubmit={connect}>
            <label htmlFor="market-key">{hasKey ? 'Replace API key' : 'Twelve Data API key'}</label>
            <input id="market-key" type="password" value={keyInput} autoComplete="off"
              onChange={event => setKeyInput(event.target.value)} required />
            <button type="submit">Connect</button>
            {!hasKey && <a href="https://twelvedata.com/pricing" target="_blank" rel="noreferrer">Get a free API key</a>}
          </form>
          {pending > 0 && <p role="status">Loading quotes ({pending} remaining)…</p>}
          {quoteError && <p role="alert">{quoteError}</p>}
          <div className="stats_rows">{symbols.map(name => stockRow(name))}</div>
        </div>
      </div>
    </div>
  );
}

export default Stats;
