const apiUrl = 'https://api.twelvedata.com';
const keyName = 'twelve-data-api-key';
const minute = 60_000;
const recentRequests = [];
const cache = new Map();
let nextSlot = Promise.resolve();

export const getMarketDataKey = () => sessionStorage.getItem(keyName);

export function saveMarketDataKey(key) {
  sessionStorage.setItem(keyName, key.trim());
}

function reserveCredit() {
  const slot = nextSlot.then(async () => {
    const now = Date.now();
    while (recentRequests.length && recentRequests[0] <= now - minute) {
      recentRequests.shift();
    }
    if (recentRequests.length >= 8) {
      await new Promise(resolve => setTimeout(resolve, recentRequests.shift() + minute - now + 100));
    }
    recentRequests.push(Date.now());
  });
  nextSlot = slot;
  return slot;
}

function request(endpoint, params, ttl) {
  const key = getMarketDataKey();
  if (!key) return Promise.reject(new Error('Enter a free Twelve Data API key to load market data.'));

  const query = new URLSearchParams(params);
  const id = `${endpoint}?${query}`;
  const cached = cache.get(id);
  if (cached && cached.expires > Date.now()) return cached.promise;

  // Share pending requests between the watchlist and holdings.
  const entry = { expires: Infinity };
  entry.promise = reserveCredit().then(async () => {
    query.set('apikey', key);
    const response = await fetch(`${apiUrl}/${endpoint}?${query}`, {
      referrerPolicy: 'no-referrer',
    });
    if (response.status === 429) throw new Error('Twelve Data rate limit reached. Try again later.');
    const data = await response.json();
    if (!response.ok || data.status === 'error') {
      throw new Error(data.code === 429 ? 'Twelve Data rate limit reached. Try again later.' :
        'Twelve Data could not load this stock. Check your API key and try again.');
    }
    entry.expires = Date.now() + ttl;
    return data;
  }).catch(error => {
    cache.delete(id);
    throw error;
  });
  cache.set(id, entry);
  return entry.promise;
}

export async function getStockQuote(symbol) {
  const quote = await request('quote', { symbol }, minute);
  const c = Number(quote.close);
  const o = Number(quote.open);
  if (!(c > 0 && o > 0 && Number.isFinite(c) && Number.isFinite(o))) {
    throw new Error(`No quote available for ${symbol}.`);
  }
  return { c, o };
}

const ranges = {
  '1': { interval: '1min', outputsize: 390 },
  D: { interval: '5min', outputsize: 78 },
  W: { interval: '1day', outputsize: 5 },
  M: { interval: '1day', outputsize: 22 },
  Y: { interval: '1day', outputsize: 252 },
};

export async function getStockHistory(symbol, range) {
  const options = ranges[range];
  const data = await request('time_series', { symbol, ...options, order: 'ASC' },
    range === '1' ? minute : 5 * minute);
  if (!Array.isArray(data.values)) throw new Error('Historical prices are unavailable.');
  const points = data.values.flatMap(({ datetime, close }) => {
    const price = Number(close);
    return datetime && price > 0 && Number.isFinite(price) ? [{ datetime, price }] : [];
  });
  if (range !== '1' && range !== 'D') return points;
  const session = points[points.length - 1]?.datetime.slice(0, 10);
  return points.filter(point => point.datetime.startsWith(session));
}
