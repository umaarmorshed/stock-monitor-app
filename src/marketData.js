const apiUrl = 'https://api.twelvedata.com';
const keyName = 'twelve-data-api-key';
const minute = 60_000;
const budgets = new Map();
const cache = new Map();

export const getMarketDataKey = () => sessionStorage.getItem(keyName) || '';

export function saveMarketDataKey(key) {
  sessionStorage.setItem(keyName, key.trim());
  cache.clear();
}

async function reserveCredit(key, limit) {
  if (!budgets.has(key)) budgets.set(key, []);
  const timestamps = budgets.get(key);
  while (true) {
    const now = Date.now();
    while (timestamps.length && timestamps[0] <= now - minute) timestamps.shift();
    if (timestamps.length < limit) {
      timestamps.push(now);
      return;
    }
    await new Promise(resolve => setTimeout(resolve, timestamps[0] + minute - now + 100));
  }
}

function request(endpoint, params, ttl, key) {
  const query = new URLSearchParams(params);
  const id = JSON.stringify([key, endpoint, query.toString()]);
  const cached = cache.get(id);
  if (cached && cached.expires > Date.now()) return cached.promise;

  const entry = { expires: Infinity };
  entry.promise = reserveCredit(key, endpoint === 'quote' ? 6 : 8).then(async () => {
    query.set('apikey', key);
    const response = await fetch(`${apiUrl}/${endpoint}?${query}`, {
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(20_000),
    });
    const data = await response.json().catch(() => ({}));
    const code = Number(data.code || response.status);
    if (code === 429) throw new Error('Market data limit reached. Try again later.');
    if (code === 401 || code === 403) {
      throw new Error('Twelve Data denied access. Check your API key and plan.');
    }
    if (!response.ok || data.status === 'error') {
      throw new Error('Twelve Data could not load prices for this stock.');
    }
    entry.expires = Date.now() + ttl;
    return data;
  }).catch(error => {
    if (cache.get(id) === entry) cache.delete(id);
    if (error.name === 'TimeoutError' || error instanceof TypeError) {
      throw new Error('Could not reach Twelve Data. Check your connection and retry.');
    }
    throw error;
  });
  cache.set(id, entry);
  return entry.promise;
}

export async function getStockQuote(symbol, key = getMarketDataKey()) {
  if (!key) throw new Error('Connect a free Twelve Data key to load quotes.');
  const quote = await request('quote', { symbol }, minute, key);
  const c = Number(quote.close);
  const o = Number(quote.open);
  if (!(c > 0 && Number.isFinite(c))) throw new Error(`No quote available for ${symbol}.`);
  return { c, o: o > 0 && Number.isFinite(o) ? o : null };
}

const ranges = {
  '1': { interval: '1min', outputsize: 390 },
  D: { interval: '5min', outputsize: 78 },
  W: { interval: '1day', outputsize: 5 },
  M: { interval: '1day', outputsize: 22 },
  Y: { interval: '1day', outputsize: 252 },
};

export async function getStockHistory(symbol, range, key = getMarketDataKey()) {
  const accessKey = key || (symbol === 'AAPL' ? 'demo' : '');
  if (!accessKey) throw new Error('Connect a free Twelve Data key to view this stock.');
  const options = ranges[range];
  const data = await request('time_series', { symbol, ...options, order: 'DESC' },
    range === '1' ? minute : 5 * minute, accessKey);
  if (!Array.isArray(data.values)) throw new Error('Historical prices are unavailable.');
  const points = data.values.flatMap(({ datetime, close }) => {
    const price = Number(close);
    return typeof datetime === 'string' && price > 0 && Number.isFinite(price)
      ? [{ datetime, price }] : [];
  }).sort((a, b) => a.datetime.localeCompare(b.datetime));
  if (range !== '1' && range !== 'D') return points;
  const session = points.at(-1)?.datetime.slice(0, 10);
  return points.filter(point => point.datetime.startsWith(session));
}
