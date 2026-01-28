'use client';

import { useState, useMemo } from 'react';
import { Holding, Portfolio } from '@/types';
import { formatCurrency, formatPercent, formatNumber, cn } from '@/lib/utils';
import { TrendingUp, TrendingDown, Trash2, Bell, ChevronUp, ChevronDown, ChevronsUpDown, ArrowRight, Wallet, MoreHorizontal } from 'lucide-react';
import AddTransactionModal from './AddTransactionModal';
import HoldingDetailModal from './HoldingDetailModal';
import CompanyLogo from './CompanyLogo';
import { getWatchlist, saveWatchlist } from '@/lib/storage';
import { getStockPriceData } from '@/lib/stockService';

type SortField = 'symbol' | 'shares' | 'avgCost' | 'price' | 'value' | 'return' | 'allocation';
type SortDirection = 'asc' | 'desc';

interface HoldingsTableProps {
  holdings: Holding[];
  sparklineData?: Record<string, any[]>;
  activePortfolio?: Portfolio | null;
  onRowClick?: (holding: Holding) => void;
  onAddTransaction?: (transaction: Omit<import('@/types').Transaction, 'id'>, portfolioId: string) => void;
}

export default function HoldingsTable({
  holdings,
  sparklineData = {},
  activePortfolio,
  onRowClick,
  onAddTransaction
}: HoldingsTableProps) {
  const [showSellModal, setShowSellModal] = useState(false);
  const [selectedHolding, setSelectedHolding] = useState<Holding | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [addingToWatchlist, setAddingToWatchlist] = useState<string | null>(null);
  const [sortField, setSortField] = useState<SortField>('value');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  // Sort holdings
  const sortedHoldings = useMemo(() => {
    return [...holdings].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'symbol':
          comparison = a.symbol.localeCompare(b.symbol);
          break;
        case 'shares':
          comparison = a.quantity - b.quantity;
          break;
        case 'avgCost':
          comparison = a.averageCost - b.averageCost;
          break;
        case 'price':
          comparison = a.currentPrice - b.currentPrice;
          break;
        case 'value':
          comparison = a.currentValue - b.currentValue;
          break;
        case 'return':
          comparison = a.gainLossPercent - b.gainLossPercent;
          break;
        case 'allocation':
          comparison = a.allocation - b.allocation;
          break;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [holdings, sortField, sortDirection]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return <ChevronsUpDown className="h-3 w-3 text-gray-400 opacity-0 group-hover:opacity-50 transition-opacity" />;
    }
    return sortDirection === 'asc'
      ? <ChevronUp className="h-3 w-3 text-blue-500" />
      : <ChevronDown className="h-3 w-3 text-blue-500" />;
  };

  const SortableHeader = ({ field, children, align = 'left' }: {
    field: SortField;
    children: React.ReactNode;
    align?: 'left' | 'right' | 'center';
  }) => (
    <th
      onClick={() => handleSort(field)}
      className={cn(
        'group px-4 py-3 text-[11px] font-bold text-gray-400 uppercase tracking-wider cursor-pointer hover:text-gray-600 dark:hover:text-gray-300 transition-colors select-none bg-gray-50/50 dark:bg-gray-800/50 first:rounded-l-xl last:rounded-r-xl',
        align === 'right' && 'text-right',
        align === 'center' && 'text-center',
        sortField === field && 'text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/10'
      )}
    >
      <div className={cn(
        'flex items-center gap-1.5',
        align === 'right' && 'justify-end',
        align === 'center' && 'justify-center'
      )}>
        {children}
        <SortIcon field={field} />
      </div>
    </th>
  );

  const handleQuickSell = (holding: Holding, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedHolding(holding);
    setShowSellModal(true);
  };

  const handleAddToWatchlist = async (holding: Holding, e: React.MouseEvent) => {
    e.stopPropagation();
    setAddingToWatchlist(holding.symbol);

    try {
      const watchlist = await getWatchlist();
      if (watchlist.some(w => w.symbol === holding.symbol)) {
        alert(`${holding.symbol} is already in your watchlist`);
        return;
      }

      const stock = await getStockPriceData(holding.symbol, holding.name);
      if (stock && stock.currentPrice > 0) {
        const newItem = {
          symbol: stock.symbol,
          name: stock.name,
          currentPrice: stock.currentPrice,
          change: stock.change,
          changePercent: stock.changePercent,
          dateAdded: new Date().toISOString(),
        };

        const updated = [...watchlist, newItem];
        await saveWatchlist(updated);
        // Toast notification would be better here
      }
    } catch (error) {
      console.error('Error adding to watchlist:', error);
    } finally {
      setAddingToWatchlist(null);
    }
  };

  if (holdings.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800/40 backdrop-blur-xl rounded-3xl border border-dashed border-gray-200 dark:border-gray-700 p-12 text-center">
        <div className="w-16 h-16 bg-blue-50 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
          <Wallet className="h-8 w-8 text-blue-500" />
        </div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">No holdings yet</h3>
        <p className="text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
          Start building your portfolio by adding your first transaction.
        </p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile Card View - 1 Column Grid */}
      <div className="md:hidden space-y-3">
        {sortedHoldings.map((holding) => {
          const isPositive = holding.gainLoss >= 0;

          return (
            <div
              key={holding.symbol}
              onClick={() => {
                setSelectedHolding(holding);
                setShowDetailModal(true);
              }}
              className="bg-white dark:bg-gray-800/40 backdrop-blur-xl rounded-2xl border border-gray-100 dark:border-gray-700/50 p-4 active:scale-[0.98] transition-transform shadow-sm"
            >
              {/* Header: Symbol & Price */}
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3">
                  <CompanyLogo symbol={holding.symbol} name={holding.name} size={40} className="rounded-xl shadow-sm" />
                  <div>
                    <span className="font-bold text-base text-gray-900 dark:text-white block">{holding.symbol}</span>
                    <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[120px]">{holding.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-gray-900 dark:text-white tabular-nums">{formatCurrency(holding.currentPrice)}</p>
                  <div className={cn(
                    'flex items-center justify-end gap-1 text-xs font-medium',
                    isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  )}>
                    {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                    {formatPercent(holding.gainLossPercent)}
                  </div>
                </div>
              </div>

              {/* Stats Bar */}
              <div className="grid grid-cols-2 gap-4 py-3 border-t border-dashed border-gray-100 dark:border-gray-700/50">
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Total Value</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">{formatCurrency(holding.currentValue)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] uppercase font-bold text-gray-400 mb-1">Total Return</p>
                  <p className={cn(
                    "text-sm font-bold tabular-nums",
                    isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                  )}>
                    {isPositive ? '+' : ''}{formatCurrency(holding.gainLoss)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-dashed border-gray-100 dark:border-gray-700/50">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(holding.allocation, 100)}%` }} />
                  </div>
                  <span className="text-xs font-medium text-gray-500">{formatPercent(holding.allocation, 1)}</span>
                </div>
                <div className="flex justify-end items-center gap-2 text-xs text-gray-400">
                  <span className="font-medium bg-gray-100 dark:bg-gray-700/50 px-2 py-1 rounded-md text-gray-600 dark:text-gray-300">
                    {formatNumber(holding.quantity)} shares
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white dark:bg-gray-800/40 backdrop-blur-xl rounded-3xl border border-gray-100 dark:border-gray-700/50 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead>
              <tr className="border-b border-gray-100 dark:border-gray-700/50">
                <SortableHeader field="symbol">Asset</SortableHeader>
                <SortableHeader field="shares" align="right">Shares</SortableHeader>
                <SortableHeader field="avgCost" align="right">Avg Cost</SortableHeader>
                <SortableHeader field="price" align="right">Price</SortableHeader>
                <SortableHeader field="value" align="right">Value</SortableHeader>
                <SortableHeader field="return" align="right">Return</SortableHeader>
                <SortableHeader field="allocation" align="center">Alloc</SortableHeader>
                <th className="px-4 py-3 w-20"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 dark:divide-gray-700/30">
              {sortedHoldings.map((holding) => {
                const isPositive = holding.gainLoss >= 0;

                return (
                  <tr
                    key={holding.symbol}
                    onClick={() => {
                      setSelectedHolding(holding);
                      setShowDetailModal(true);
                    }}
                    className="group hover:bg-blue-50/30 dark:hover:bg-blue-900/5 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <CompanyLogo symbol={holding.symbol} name={holding.name} size={42} className="rounded-xl shadow-sm bg-white dark:bg-gray-800" />
                        <div>
                          <div className="font-bold text-gray-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{holding.symbol}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[140px]">{holding.name}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300 tabular-nums bg-gray-50 dark:bg-gray-800/50 px-2 py-1 rounded-md">{formatNumber(holding.quantity, 2)}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm text-gray-600 dark:text-gray-400 tabular-nums">{formatCurrency(holding.averageCost)}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">{formatCurrency(holding.currentPrice)}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <span className="text-sm font-bold text-gray-900 dark:text-white tabular-nums">{formatCurrency(holding.currentValue)}</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex flex-col items-end gap-0.5">
                        <div className={cn(
                          'flex items-center gap-1 text-sm font-bold tabular-nums',
                          isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        )}>
                          {isPositive ? '+' : ''}{formatCurrency(holding.gainLoss)}
                        </div>
                        <div className={cn(
                          'text-xs font-medium px-1.5 py-0.5 rounded-full tabular-nums inline-flex items-center gap-0.5',
                          isPositive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-500/10 dark:text-rose-400'
                        )}>
                          {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {formatPercent(holding.gainLossPercent)}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-300 tabular-nums">
                          {formatPercent(holding.allocation, 1)}
                        </span>
                        <div className="w-16 h-1.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                          <div
                            className="bg-blue-500 dark:bg-blue-400 h-full rounded-full"
                            style={{ width: `${Math.min(holding.allocation, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => handleAddToWatchlist(holding, e)}
                          disabled={addingToWatchlist === holding.symbol}
                          className="p-2 rounded-lg text-gray-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors disabled:opacity-50"
                          title="Add to Watchlist"
                        >
                          <Bell className="h-4 w-4" />
                        </button>
                        <button
                          onClick={(e) => handleQuickSell(holding, e)}
                          className="p-2 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors"
                          title="Sell"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showSellModal && selectedHolding && activePortfolio && (
        <AddTransactionModal
          isOpen={showSellModal}
          onClose={() => {
            setShowSellModal(false);
            setSelectedHolding(null);
          }}
          onAdd={async (transaction, portfolioId) => {
            if (onAddTransaction) {
              await onAddTransaction(transaction, portfolioId);
            }
            setShowSellModal(false);
            setSelectedHolding(null);
          }}
          existingSymbols={holdings.map(h => h.symbol)}
          portfolios={activePortfolio ? [activePortfolio] : []}
          activePortfolioId={activePortfolio?.id}
          prefillSymbol={selectedHolding.symbol}
          prefillType="sell"
        />
      )}

      {showDetailModal && selectedHolding && (
        <HoldingDetailModal
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedHolding(null);
          }}
          holding={selectedHolding}
          portfolio={activePortfolio}
        />
      )}
    </>
  );
}
