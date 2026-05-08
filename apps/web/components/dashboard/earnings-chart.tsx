'use client';

import * as React from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { TrendingUp, TrendingDown, DollarSign, ArrowUp, ArrowDown, Minus } from 'lucide-react';

interface EarningsChartProps {
  data?: { date: string; earnings: number; spent: number }[];
  loading?: boolean;
  onPeriodChange?: (period: 'week' | 'month' | 'year') => void;
}

const defaultData = [
  { date: 'Mon', earnings: 120, spent: 30 },
  { date: 'Tue', earnings: 240, spent: 50 },
  { date: 'Wed', earnings: 200, spent: 45 },
  { date: 'Thu', earnings: 320, spent: 60 },
  { date: 'Fri', earnings: 280, spent: 55 },
  { date: 'Sat', earnings: 450, spent: 80 },
  { date: 'Sun', earnings: 380, spent: 70 },
];

const EarningsChart: React.FC<EarningsChartProps> = ({
  data = defaultData,
  loading = false,
  onPeriodChange,
}) => {
  const [period, setPeriod] = React.useState<'week' | 'month' | 'year'>('week');

  const totalEarnings = data.reduce((sum, item) => sum + item.earnings, 0);
  const totalSpent = data.reduce((sum, item) => sum + item.spent, 0);
  const netEarnings = totalEarnings - totalSpent;

  // Calculate trends
  const midpoint = Math.floor(data.length / 2);
  const firstHalfEarnings = data.slice(0, midpoint).reduce((sum, item) => sum + item.earnings, 0);
  const secondHalfEarnings = data.slice(midpoint).reduce((sum, item) => sum + item.earnings, 0);
  const earningsTrend = secondHalfEarnings > firstHalfEarnings ? 'up' : secondHalfEarnings < firstHalfEarnings ? 'down' : 'flat';
  const trendPercentage = firstHalfEarnings > 0
    ? Math.abs(((secondHalfEarnings - firstHalfEarnings) / firstHalfEarnings) * 100).toFixed(1)
    : 0;

  const getTrendIcon = (trend: string) => {
    if (trend === 'up') return <ArrowUp className="w-4 h-4" />;
    if (trend === 'down') return <ArrowDown className="w-4 h-4" />;
    return <Minus className="w-4 h-4" />;
  };

  const getTrendColor = (trend: string) => {
    if (trend === 'up') return 'text-green-600 bg-green-50 border-green-200';
    if (trend === 'down') return 'text-red-600 bg-red-50 border-red-200';
    return 'text-slate-600 bg-slate-50 border-slate-200';
  };

  return (
    <Card className="h-full shadow-lg">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-lg">
              <TrendingUp size={18} className="text-white" />
            </div>
            <div>
              <CardTitle className="text-lg">Earnings Overview</CardTitle>
              <p className="text-xs text-slate-500 mt-0.5">Track your income and spending</p>
            </div>
          </div>

          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {(['week', 'month', 'year'] as const).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={period === p ? 'default' : 'ghost'}
                className={period === p ? 'shadow-sm bg-white' : 'hover:bg-white/50'}
                onClick={() => {
                  setPeriod(p);
                  onPeriodChange?.(p);
                }}
              >
                {p[0].toUpperCase() + p.slice(1)}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-3">
          {/* Earnings */}
          <div className="relative bg-gradient-to-br from-blue-50 to-blue-100/50 border-2 border-blue-200 rounded-xl p-4 overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-blue-500/10 rounded-full -mr-10 -mt-10" />
            <div className="relative">
              <div className="flex items-center gap-1 mb-2">
                <DollarSign className="w-4 h-4 text-blue-600" />
                <p className="text-xs text-blue-700 font-semibold">Earnings</p>
              </div>
              <p className="text-2xl font-bold text-blue-600">${totalEarnings}</p>
              <div className={`flex items-center gap-1 mt-2 px-2 py-1 rounded-full text-xs font-semibold border ${getTrendColor(earningsTrend)}`}>
                {getTrendIcon(earningsTrend)}
                {trendPercentage}%
              </div>
            </div>
          </div>

          {/* Spent */}
          <div className="relative bg-gradient-to-br from-orange-50 to-orange-100/50 border-2 border-orange-200 rounded-xl p-4 overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-orange-500/10 rounded-full -mr-10 -mt-10" />
            <div className="relative">
              <div className="flex items-center gap-1 mb-2">
                <TrendingDown className="w-4 h-4 text-orange-600" />
                <p className="text-xs text-orange-700 font-semibold">Spent</p>
              </div>
              <p className="text-2xl font-bold text-orange-600">${totalSpent}</p>
              <p className="text-xs text-orange-600/70 mt-2">Platform fees</p>
            </div>
          </div>

          {/* Net */}
          <div className="relative bg-gradient-to-br from-green-50 to-green-100/50 border-2 border-green-200 rounded-xl p-4 overflow-hidden">
            <div className="absolute top-0 right-0 w-20 h-20 bg-green-500/10 rounded-full -mr-10 -mt-10" />
            <div className="relative">
              <div className="flex items-center gap-1 mb-2">
                <DollarSign className="w-4 h-4 text-green-600" />
                <p className="text-xs text-green-700 font-semibold">Net Income</p>
              </div>
              <p className="text-2xl font-bold text-green-600">${netEarnings}</p>
              <p className="text-xs text-green-600/70 mt-2">After fees</p>
            </div>
          </div>
        </div>

        {/* Chart */}
        {loading ? (
          <div className="h-64 bg-gradient-to-r from-slate-100 to-slate-50 rounded-xl animate-pulse" />
        ) : (
          <div className="bg-slate-50/50 rounded-xl p-4 border border-slate-200">
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.05} />
                  </linearGradient>
                  <linearGradient id="colorSpent" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#f97316" stopOpacity={0.05} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" opacity={0.5} />
                <XAxis
                  dataKey="date"
                  stroke="#64748b"
                  style={{ fontSize: '11px', fontWeight: 500 }}
                  tickLine={false}
                />
                <YAxis
                  stroke="#64748b"
                  style={{ fontSize: '11px', fontWeight: 500 }}
                  tickLine={false}
                  tickFormatter={(value) => `$${value}`}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.98)',
                    borderRadius: '12px',
                    border: '2px solid #e2e8f0',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                  }}
                  formatter={(value: number) => [`$${value}`, '']}
                  labelStyle={{ fontWeight: 'bold', color: '#1e293b' }}
                />

                <Area
                  type="monotone"
                  dataKey="earnings"
                  stroke="#2563eb"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorEarnings)"
                  dot={{ fill: '#2563eb', strokeWidth: 2, r: 4 }}
                  activeDot={{ r: 6, fill: '#2563eb', stroke: '#fff', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="spent"
                  stroke="#f97316"
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  fillOpacity={1}
                  fill="url(#colorSpent)"
                  dot={{ fill: '#f97316', strokeWidth: 2, r: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>

            {/* Legend */}
            <div className="flex items-center justify-center gap-6 mt-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-blue-500 rounded-full" />
                <span className="text-slate-600 font-medium">Earnings</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-slate-600 font-medium">Spent</span>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export { EarningsChart };
