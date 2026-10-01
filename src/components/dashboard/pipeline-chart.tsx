'use client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts'
import { DEAL_PIPELINE, DEAL_STATUS_CONFIG } from '@/lib/utils'

interface PipelineChartProps {
  data: { status: string; count: number }[]
}

const DOT_TO_HEX: Record<string, string> = {
  'bg-ink-400': '#9aa0b8',
  'bg-warning-500': '#f59e0b',
  'bg-amber-500': '#f59e0b',
  'bg-brand-500': '#4f6ef7',
  'bg-blue-500': '#3b82f6',
  'bg-violet-500': '#8b5cf6',
  'bg-teal-500': '#14b8a6',
  'bg-orange-500': '#f97316',
  'bg-success-500': '#22c55e',
}

export function PipelineChart({ data }: PipelineChartProps) {
  const chartData = DEAL_PIPELINE.map((status) => {
    const found = data.find((d) => d.status === status)
    return {
      status,
      label: DEAL_STATUS_CONFIG[status].label,
      count: found?.count || 0,
      color: DOT_TO_HEX[DEAL_STATUS_CONFIG[status].dot] || '#4f6ef7',
    }
  })

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-ink-900">Pipeline overview</h3>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7f0" />
          <XAxis
            dataKey="label"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 10, fill: '#9aa0b8' }}
            interval={0}
            angle={-35}
            textAnchor="end"
            height={70}
          />
          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#9aa0b8' }} width={28} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px', border: '1px solid #e4e7f0', fontSize: '13px',
              boxShadow: '0 4px 12px rgba(15,17,23,0.08)'
            }}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]}>
            {chartData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
