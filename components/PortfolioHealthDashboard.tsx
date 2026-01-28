'use client';

import { useMemo, useState } from 'react';
import { Holding } from '@/types';
import { formatPercent, cn } from '@/lib/utils';
import { AlertTriangle, ChevronDown, Shield, PieChart, Activity, CheckCircle2 } from 'lucide-react';

interface PortfolioHealthDashboardProps {
  holdings: Holding[];
  totalValue: number;
}

export default function PortfolioHealthDashboard({ holdings, totalValue }: PortfolioHealthDashboardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const healthMetrics = useMemo(() => {
    if (holdings.length === 0) {
      return {
        diversificationScore: 0,
        concentrationWarnings: [] as string[],
        topHoldings: [] as Holding[],
        holdingsCount: 0,
      };
    }

    const numHoldings = holdings.length;
    const maxAllocation = Math.max(...holdings.map(h => h.allocation));
    const top3Allocation = holdings
      .sort((a, b) => b.allocation - a.allocation)
      .slice(0, 3)
      .reduce((sum, h) => sum + h.allocation, 0);

    let score = 0;
    score += Math.min(40, (numHoldings / 20) * 40);
    score += Math.max(0, 30 - (maxAllocation * 0.3));
    score += Math.max(0, 30 - (top3Allocation * 0.3));

    const warnings: string[] = [];
    if (maxAllocation > 20) {
      const topHolding = holdings.find(h => h.allocation === maxAllocation);
      warnings.push(`${topHolding?.symbol} is ${formatPercent(maxAllocation, 0)} of portfolio`);
    }
    if (top3Allocation > 50) {
      warnings.push(`Top 3 represent ${formatPercent(top3Allocation, 0)} of portfolio`);
    }
    if (numHoldings < 5) {
      warnings.push(`Only ${numHoldings} holdings - consider diversifying`);
    }

    const topHoldings = holdings
      .sort((a, b) => b.allocation - a.allocation)
      .slice(0, 5);

    return {
      diversificationScore: Math.round(score),
      concentrationWarnings: warnings,
      topHoldings,
      holdingsCount: numHoldings,
    };
  }, [holdings]);

  if (holdings.length === 0) return null;

  const { diversificationScore, concentrationWarnings, topHoldings, holdingsCount } = healthMetrics;

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (score >= 60) return 'text-amber-600 dark:text-amber-400';
    return 'text-rose-500 dark:text-rose-400';
  };

  const getScoreBg = (score: number) => {
    if (score >= 80) return 'bg-emerald-500';
    if (score >= 60) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent';
    if (score >= 60) return 'Good';
    return 'Needs Work';
  };

  return (
    <div className="bg-white dark:bg-gray-800/40 backdrop-blur-xl rounded-3xl border border-gray-100/50 dark:border-gray-700/50 p-6 mb-6 shadow-sm">
      <div className="flex flex-col md:flex-row gap-8">
        {/* Left Side: Score */}
        <div className="flex-shrink-0 flex flex-col items-center justify-center md:border-r border-gray-100 dark:border-gray-700/50 md:pr-8">
          <div className="relative w-32 h-32 mb-4">
            <svg className="w-full h-full transform -rotate-90">
              {/* Track */}
              <circle
                cx="64"
                cy="64"
                r="58"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                className="text-gray-100 dark:text-gray-700/30"
              />
              {/* Indicator */}
              <circle
                cx="64"
                cy="64"
                r="58"
                stroke="currentColor"
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
                className={cn("transition-all duration-1000 ease-out", getScoreColor(diversificationScore))}
                strokeDasharray={`${(diversificationScore / 100) * 364} 364`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-extrabold text-gray-900 dark:text-white">{diversificationScore}</span>
              <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400">Score</span>
            </div>
          </div>

          <div className="text-center">
            <h3 className={cn("text-lg font-bold mb-1", getScoreColor(diversificationScore))}>
              {getScoreLabel(diversificationScore)}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Based on {holdingsCount} holdings
            </p>
          </div>
        </div>

        {/* Right Side: Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-gray-400" />
              Portfolio Composition
            </h4>
          </div>

          {/* Top Allocations Bars */}
          <div className="space-y-3 mb-6">
            {topHoldings.slice(0, 4).map((holding, idx) => (
              <div key={holding.symbol} className="group">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-semibold text-gray-700 dark:text-gray-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {holding.symbol}
                  </span>
                  <span className="font-medium text-gray-500 dark:text-gray-400">
                    {formatPercent(holding.allocation, 1)}
                  </span>
                </div>
                <div className="h-2 w-full bg-gray-100 dark:bg-gray-700/50 rounded-full overflow-hidden">
                  <div
                    className={cn("h-full rounded-full transition-all duration-500",
                      idx === 0 ? 'bg-blue-500' :
                        idx === 1 ? 'bg-indigo-500' :
                          idx === 2 ? 'bg-violet-500' : 'bg-purple-500'
                    )}
                    style={{ width: `${Math.min(holding.allocation, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Warnings / Insights */}
          {concentrationWarnings.length > 0 ? (
            <div className="space-y-2">
              {concentrationWarnings.map((warning, i) => (
                <div key={i} className="flex items-start gap-2 text-xs bg-amber-50 dark:bg-amber-900/10 text-amber-700 dark:text-amber-400 p-3 rounded-xl border border-amber-100 dark:border-amber-900/20">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span className="font-medium">{warning}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400 p-3 rounded-xl border border-emerald-100 dark:border-emerald-900/20">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="font-medium">Your portfolio is well diversified!</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
