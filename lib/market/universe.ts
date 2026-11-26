/** Fixed symbol lists for the Market screen (spec §7.7). Order is display order. */

export const INDICES: { symbol: string; label: string; group: 'Americas' | 'Europe' | 'Asia-Pacific' }[] = [
  { symbol: '^GSPC', label: 'S&P 500', group: 'Americas' },
  { symbol: '^IXIC', label: 'Nasdaq Composite', group: 'Americas' },
  { symbol: '^DJI', label: 'Dow Jones', group: 'Americas' },
  { symbol: '^GSPTSE', label: 'S&P/TSX Composite', group: 'Americas' },
  { symbol: '^FTSE', label: 'FTSE 100', group: 'Europe' },
  { symbol: '^GDAXI', label: 'DAX', group: 'Europe' },
  { symbol: '^FCHI', label: 'CAC 40', group: 'Europe' },
  { symbol: '^N225', label: 'Nikkei 225', group: 'Asia-Pacific' },
  { symbol: '^HSI', label: 'Hang Seng', group: 'Asia-Pacific' },
  { symbol: '^AXJO', label: 'S&P/ASX 200', group: 'Asia-Pacific' },
  { symbol: '^NSEI', label: 'Nifty 50', group: 'Asia-Pacific' },
];

export const FUTURES: { symbol: string; label: string; group: 'Equity futures' | 'Commodities' | 'Currencies' | 'Rates' }[] = [
  { symbol: 'ES=F', label: 'S&P 500 futures', group: 'Equity futures' },
  { symbol: 'NQ=F', label: 'Nasdaq 100 futures', group: 'Equity futures' },
  { symbol: 'GC=F', label: 'Gold', group: 'Commodities' },
  { symbol: 'CL=F', label: 'Crude oil (WTI)', group: 'Commodities' },
  { symbol: 'NG=F', label: 'Natural gas', group: 'Commodities' },
  { symbol: 'CAD=X', label: 'USD/CAD', group: 'Currencies' },
  { symbol: 'EURUSD=X', label: 'EUR/USD', group: 'Currencies' },
  { symbol: 'JPY=X', label: 'USD/JPY', group: 'Currencies' },
  { symbol: '^TNX', label: 'US 10-year yield', group: 'Rates' },
];

export const SECTORS: { name: string; tickers: string[] }[] = [
  { name: 'Technology', tickers: ['AAPL', 'MSFT', 'NVDA', 'SHOP.TO'] },
  { name: 'Financials', tickers: ['JPM', 'V', 'RY.TO', 'TD.TO'] },
  { name: 'Consumer', tickers: ['AMZN', 'COST', 'HD', 'ATZ.TO'] },
  { name: 'Healthcare', tickers: ['UNH', 'LLY', 'JNJ', 'ABBV'] },
  { name: 'Industrials', tickers: ['CAT', 'GE', 'CP.TO', 'WSP.TO'] },
  { name: 'Energy', tickers: ['XOM', 'CVX', 'ENB.TO', 'CNQ.TO'] },
];

export const MARKET_SESSIONS = [
  { label: 'TSX', tz: 'America/Toronto', open: [9, 30], close: [16, 0] },
  { label: 'NYSE', tz: 'America/New_York', open: [9, 30], close: [16, 0] },
] as const;
