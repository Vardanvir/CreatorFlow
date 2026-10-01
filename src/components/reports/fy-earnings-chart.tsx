'use client'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts'
import { formatINR } from '@/lib/utils'

interface FYEarningsChartProps {
  data: { month: string; earnings: number }[]
  fy: string
}

export function FYEarningsChart({ data, fy }: FYEarningsChartProps) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-ink-900">Earnings by month</h3>
        <span className="text-xs text-ink-300">FY {fy}</span>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="fyEarningsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4f6ef7" stopOpacity={0.18} />
              <stop offset="100%" stopColor="#4f6ef7" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7f0" />
          <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#9aa0b8' }} />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: '#9aa0b8' }}
            tickFormatter={(v) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`}
            width={48}
          />
          <Tooltip
            formatter={(value: number) => [formatINR(value), 'Earnings']}
            contentStyle={{
              borderRadius: '12px', border: '1px solid #e4e7f0', fontSize: '13px',
              boxShadow: '0 4px 12px rgba(15,17,23,0.08)'
            }}
          />
          <Area type="monotone" dataKey="earnings" stroke="#4f6ef7" strokeWidth={2} fill="url(#fyEarningsGradient)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
