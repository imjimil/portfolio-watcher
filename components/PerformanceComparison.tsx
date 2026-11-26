'use client';

import { useState, useEffect } from 'react';
import { Portfolio, Holding } from '@/types';
import { getHistoricalData } from '@/lib/stockService';
import { calculateHistoricalPortfolioValue } from '@/lib/historicalPortfolio';
import { formatPercent, cn } from '@/lib/utils';
import { calculatePeriodPerformance } from '@/lib/portfolioPerformance';
import { TrendingUp, TrendingDown, Minus, ArrowUpRight, ArrowDownRight } from 'lucide-react';

interface PerformanceComparisonProps {
  portfolio: Portfolio | null;
  holdings: Holding[];
}

interface PerformanceData {
  portfolio: number;
  sp500: number;
  nasdaq: number;
}

export default function PerformanceComparison({ portfolio, holdings }: PerformanceComparisonProps) {
  const [performanceData, setPerformanceData] = useState<PerformanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'1M' | '3M' | '6M' | '1Y' | 'YTD' | 'ALL'>('YTD');

  useEffect(() => {
    const loadBenchmarkData = async () => {
      if (!portfolio || holdings.length === 0) {
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const rangeMap: Record<string, string> = {
          '1M': '1mo',
          '3M': '3mo',
          '6M': '6mo',
          '1Y': '1y',
          'YTD': '1y', // Fetch 1y to ensure we get prev year close
          'ALL': 'max',
        };
        const range = rangeMap[period] || '1y';

        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 1);
        const ytdDays = Math.ceil((now.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));

        const daysMap: Record<string, number> = {
          '1M': 35,
          '3M': 95,
          '6M': 185,
          '1Y': 370,
          'YTD': Math.max(ytdDays + 10, 50),
          'ALL': 2000,
        };
        const days = daysMap[period] || 370;

        const [sp500Data, nasdaqData] = await Promise.all([
          getHistoricalData('^GSPC', days, range, false),
          getHistoricalData('^IXIC', days, range, false),
        ]);

        const portfolioPeriodMap: Record<string, '1d' | '5d' | '1m' | '6m' | 'ytd' | 'all'> = {
          '1M': '1m',
          '3M': '1m',
          '6M': '6m',
          '1Y': '6m',
          'YTD': 'ytd',
          'ALL': 'all',
        };
        const portfolioPeriod = portfolioPeriodMap[period] || '1m';
        const portfolioHistory = await calculateHistoricalPortfolioValue(portfolio.transactions, portfolioPeriod);

        const performance = calculatePeriodPerformance({
          historicalData: portfolioHistory,
          currentValue: portfolio.totalValue,
          currentCostBasis: portfolio.totalCost,
          transactions: portfolio.transactions || [],
          selectedPeriod: period,
        });
        const portfolioReturn = performance.periodGainPercent;

        // Helper to calculate return
        const calculateReturn = (data: typeof sp500Data) => {
          if (data.length < 2) return 0;

          let startPrice = data[data.length - 1].price;
          const endPrice = data[0].price;

          if (period === 'YTD') {
            // Find the last available price from previous year
            const currentYear = new Date().getFullYear();
            const prevYearData = data.find(d => {
              const date = new Date(d.date);
              return date.getFullYear() < currentYear;
            });

            if (prevYearData) {
              startPrice = prevYearData.price;
            } else {
              // Fallback if no prev year data found in the fetched range (unlikely with 1y fetch)
              startPrice = data[data.length - 1].price;
            }
          } else {
            startPrice = data[data.length - 1].price;
          }

          if (startPrice > 0) {
            return ((endPrice - startPrice) / startPrice) * 100;
          }
          return 0;
        };

        let sp500Return = calculateReturn(sp500Data);
        let nasdaqReturn = calculateReturn(nasdaqData);

        if (!isFinite(sp500Return)) sp500Return = 0;
        if (!isFinite(nasdaqReturn)) nasdaqReturn = 0;

        setPerformanceData({
          portfolio: portfolioReturn,
          sp500: sp500Return,
          nasdaq: nasdaqReturn,
        });
      } catch (error) {
        console.error('Error loading benchmark data:', error);
        setPerformanceData({
          portfolio: portfolio.totalGainLossPercent,
          sp500: 0,
          nasdaq: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    loadBenchmarkData();
  }, [portfolio, holdings, period]);

  if (!portfolio || holdings.length === 0) return null;

  const periods = ['1M', '3M', '6M', '1Y', 'YTD', 'ALL'] as const;

  if (loading || !performanceData) {
    return (
      <div className="bg-white dark:bg-gray-800/40 backdrop-blur-xl rounded-3xl border border-gray-100/50 dark:border-gray-700/50 p-6 mb-6 shadow-xs">
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  const { portfolio: portfolioReturn, sp500: sp500Return, nasdaq: nasdaqReturn } = performanceData;
  const vsSP500 = portfolioReturn - sp500Return;
  const vsNasdaq = portfolioReturn - nasdaqReturn;

  const getGradient = (value: number) => {
    if (value >= 0) return 'from-emerald-500/10 to-emerald-500/5 dark:from-emerald-400/10 dark:to-emerald-400/5 text-emerald-700 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/20';
    return 'from-rose-500/10 to-rose-500/5 dark:from-rose-400/10 dark:to-rose-400/5 text-rose-700 dark:text-rose-400 border-rose-100 dark:border-rose-500/20';
  };

  const getValueColor = (value: number) => {
    if (value >= 0) return 'text-emerald-600 dark:text-emerald-400';
    return 'text-rose-600 dark:text-rose-400';
  };

  return (
    <div className="bg-white dark:bg-gray-800/40 backdrop-blur-xl rounded-3xl border border-gray-100/50 dark:border-gray-700/50 p-6 mb-6 shadow-xs">
      {/* Header with Period Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <div className="h-8 w-1 bg-blue-500 rounded-full" />
          <h3 className="text-lg font-bold text-gray-900 dark:text-white tracking-tight">
            Performance
          </h3>
        </div>
        <div className="flex gap-1 bg-gray-100/80 dark:bg-gray-800/80 rounded-xl p-1 self-start sm:self-auto">
          {periods.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={cn(
                'px-3 py-1.5 text-xs font-semibold rounded-lg transition-all duration-200',
                period === p
                  ? 'bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-xs ring-1 ring-black/5 dark:ring-white/10'
                  : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-700/50'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Portfolio Card */}
        <div className="relative overflow-hidden bg-linear-to-br from-blue-500 to-indigo-600 rounded-2xl p-5 text-white shadow-lg shadow-blue-500/20">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <TrendingUp className="h-24 w-24" />
          </div>
          <p className="text-blue-100 text-xs font-semibold uppercase tracking-wider mb-2">My Portfolio</p>
          <div className="text-3xl font-bold tracking-tight mb-1">
            {portfolioReturn >= 0 ? '+' : ''}{formatPercent(portfolioReturn)}
          </div>
          <p className="text-blue-100/80 text-xs">
            {period} Return
          </p>
        </div>

        {/* S&P 500 Card */}
        <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-5 bg-gray-50/50 dark:bg-gray-800/50">
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider">S&P 500</p>
            <div className={cn("px-2 py-0.5 rounded-sm text-[10px] font-bold", sp500Return >= 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400')}>
              {sp500Return >= 0 ? 'bullish' : 'bearish'}
            </div>
          </div>
          <div className={cn("text-2xl font-bold mb-1", getValueColor(sp500Return))}>
            {sp500Return >= 0 ? '+' : ''}{formatPercent(sp500Return)}
          </div>
          <div className="flex items-center gap-2">
            <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded-sm", vsSP500 >= 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400" : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400")}>
              {vsSP500 >= 0 ? 'Beating by' : 'Trailing by'} {formatPercent(Math.abs(vsSP500))}
            </span>
          </div>
        </div>

        {/* Nasdaq Card */}
        <div className="border border-gray-100 dark:border-gray-700 rounded-2xl p-5 bg-gray-50/50 dark:bg-gray-800/50">
          <div className="flex items-center justify-between mb-4">
            <p className="text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider">NASDAQ</p>
            <div className={cn("px-2 py-0.5 rounded-sm text-[10px] font-bold", nasdaqReturn >= 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400')}>
              {nasdaqReturn >= 0 ? 'bullish' : 'bearish'}
            </div>
          </div>
          <div className={cn("text-2xl font-bold mb-1", getValueColor(nasdaqReturn))}>
            {nasdaqReturn >= 0 ? '+' : ''}{formatPercent(nasdaqReturn)}
          </div>
          <div className="flex items-center gap-2">
            <span className={cn("text-xs font-medium px-1.5 py-0.5 rounded-sm", vsNasdaq >= 0 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400" : "bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-400")}>
              {vsNasdaq >= 0 ? 'Beating by' : 'Trailing by'} {formatPercent(Math.abs(vsNasdaq))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
