import React, { useState, useEffect, useCallback } from 'react'
import './Stats.css'
import { getStockQuote } from './marketData';
import StatsRow from './StatsRow';
import { db } from './firebase_db';
import firebase from 'firebase/compat/app';
import 'firebase/compat/auth';
import 'firebase/compat/firestore'

const stocksList = ["AAPL", "MSFT", "TSLA", "META", "BABA", "UBER", "DIS", "SBUX", "AMZN", "NIO", "IBM", "GOOGL"];

function Stats({
  OnSetOnStockRowClick, setTotalHoldingsValue,
  setHoldingsData, onLoggedIn, marketKey, onConnectMarketData, selectedSymbol,
}) {
  const hasKey = Boolean(marketKey);
  const [keyInput, setKeyInput] = useState('');
  const [quotes, setQuotes] = useState({});
  const [pending, setPending] = useState(0);
  const [quoteError, setQuoteError] = useState('');
  const [stockError, setStockError] = useState('');
  const [holdings, setHoldings] = useState([]);

  const getMyStocks = useCallback(async () => {
    const user = firebase.auth().currentUser;
    if (!onLoggedIn || !user) {
      setHoldings([]);
      return;
    }

    try {
      const doc = await db.collection('users').doc(user.uid).get();
      if (firebase.auth().currentUser?.uid !== user.uid) return;
      const data = doc.data() || {};
      setHoldings(stocksList.filter(name => Array.isArray(data[name]) && Number(data[name][1]) > 0).map(name => ({
        id: doc.id, name, shares: data[name][1],
      })).sort((a, b) => b.shares - a.shares));
      setStockError('');
    } catch {
      if (firebase.auth().currentUser?.uid === user.uid) setStockError('Could not load your holdings.');
    }
  }, [onLoggedIn]);

  useEffect(() => {
    getMyStocks();
  }, [getMyStocks]);

  useEffect(() => {
    setQuotes({});
    setPending(marketKey ? stocksList.length : 0);
    setQuoteError('');
    if (!marketKey) return;
    let cancelled = false;
    stocksList.forEach(async symbol => {
      try {
        const quote = await getStockQuote(symbol, marketKey);
        if (!cancelled) setQuotes(previous => ({ ...previous, [symbol]: quote }));
      } catch (error) {
        if (!cancelled) setQuoteError(error.message);
      } finally {
        if (!cancelled) setPending(previous => previous - 1);
      }
    });
    return () => { cancelled = true; };
  }, [marketKey]);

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
    onConnectMarketData(keyInput.trim());
    setKeyInput('');
  }

  const symbols = [...stocksList].sort((a, b) => (quotes[b]?.c || 0) - (quotes[a]?.c || 0));

  function stockRow(name, shares) {
    return (
      <StatsRow
        key={name}
        name={name}
        shares={shares}
        selected={name === selectedSymbol}
        onBuyGetMyStock={getMyStocks}
        isLoggedIn={onLoggedIn}
        openPrice={quotes[name]?.o}
        price={quotes[name]?.c}
        OnSetOnStockRowClick={OnSetOnStockRowClick}
      />
    );
  }

  return (
    <aside className="stats" id="watchlist">
      <div className="stats_container">
        <div className="stats_header"><h2>Your holdings</h2></div>
        {stockError && <p role="alert">{stockError}</p>}
        <div className="stats_content">
          <div className="stats_rows">
            {onLoggedIn && holdings.map(stock => stockRow(stock.name, stock.shares))}
            {!holdings.length && <p className="sidebar-note">{onLoggedIn ? 'No positions yet.' : 'Sign in to see your positions.'}</p>}
          </div>
        </div>
        <div className="stats_header stats_lists"><h2>Watchlist</h2></div>
        <div className="stats_content">
          <form id="market-data" className="market-key-form" onSubmit={connect}>
            <label htmlFor="market-key">{hasKey ? 'Replace API key' : 'Twelve Data API key'}</label>
            <input id="market-key" type="password" value={keyInput} autoComplete="off"
              onChange={event => setKeyInput(event.target.value)} required />
            <button type="submit">Connect</button>
            {!hasKey && <a href="https://twelvedata.com/pricing" target="_blank" rel="noreferrer">Get a free API key</a>}
          </form>
          {!hasKey && <p className="sidebar-note">Try AAPL, or connect a free key for all stocks.</p>}
          {pending > 0 && <p role="status">Loading quotes ({pending} remaining)…</p>}
          {quoteError && <p role="alert">{quoteError}</p>}
          <div className="stats_rows">{symbols.map(name => stockRow(name))}</div>
        </div>
      </div>
    </aside>
  );
}

export default Stats;
