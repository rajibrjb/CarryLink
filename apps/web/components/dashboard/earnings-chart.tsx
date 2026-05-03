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
import { TrendingUp } from 'lucide-react';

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

  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp size={20} className="text-primary-600" />
            Earnings Overview
          </CardTitle>

          <div className="flex gap-1">
            {(['week', 'month', 'year'] as const).map((p) => (
              <Button
                key={p}
                size="sm"
                variant={period === p ? 'default' : 'ghost'}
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
          <div className="bg-gradient-primary/10 rounded-lg p-3">
            <p className="text-xs text-slate-600 font-medium mb-1">Earnings</p>
            <p className="text-lg font-bold text-primary-600">${totalEarnings}</p>
          </div>

          <div className="bg-red-50 rounded-lg p-3">
            <p className="text-xs text-slate-600 font-medium mb-1">Spent</p>
            <p className="text-lg font-bold text-red-600">${totalSpent}</p>
          </div>

          <div className="bg-green-50 rounded-lg p-3">
            <p className="text-xs text-slate-600 font-medium mb-1">Net</p>
            <p className="text-lg font-bold text-green-600">${netEarnings}</p>
          </div>
        </div>

        {/* Chart */}
        {loading ? (
          <div className="h-64 bg-slate-200 rounded-lg animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorEarnings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" stroke="#94a3b8" style={{ fontSize: '12px' }} />
              <YAxis stroke="#94a3b8" style={{ fontSize: '12px' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(255, 255, 255, 0.95)',
                  borderRadius: '8px',
                  border: '1px solid #e2e8f0',
                }}
                formatter={(value) => `$${value}`}
              />

              <Area
                type="monotone"
                dataKey="earnings"
                stroke="#2563eb"
                fillOpacity={1}
                fill="url(#colorEarnings)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
};

export { EarningsChart };
