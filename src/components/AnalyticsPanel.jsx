import { useEffect, useRef, useState } from 'react'
import { Bar, Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, ArcElement, Tooltip, Legend, Filler
} from 'chart.js'
import { getAnalytics, exportOrdersCSV } from '../lib/api'
import { fmt, STATUS_LABELS, downloadCSV } from '../lib/utils'
import Spinner from './Spinner'
import toast from 'react-hot-toast'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Tooltip, Legend, Filler)

const DAYS = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const DONUT_COLORS = ['#3B82F6','#14B8A6','#7C3AED','#F97316','#FBBF24','#10B981','#EF4444']

const chartOpts = (grid = true) => ({
  responsive: true, maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: grid ? {
    x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8B949E', font: { size: 11 } } },
    y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#8B949E', font: { size: 11 } }, beginAtZero: true },
  } : undefined,
})

function StatCard({ label, value, badge, badgeClass }) {
  return (
    <div className="bg-[#1a2133] border border-white/7 rounded-xl p-4">
      <div className="text-[11px] uppercase tracking-widest text-[#8B949E] mb-2">{label}</div>
      <div className="font-syne font-black text-2xl text-[#E6EDF3]">{value}</div>
      {badge && <div className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full mt-2 ${badgeClass}`}>{badge}</div>}
    </div>
  )
}

export default function AnalyticsPanel({ sellerId, apiKey, onClose }) {
  const [filter, setFilter] = useState('week')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async (f) => {
    setLoading(true)
    const r = await getAnalytics(sellerId, apiKey, f)
    setData(r)
    setLoading(false)
  }

  useEffect(() => { load(filter) }, [filter])

  const handleExport = async () => {
    toast('Preparing export...')
    const result = await exportOrdersCSV(sellerId, apiKey)
    if (result.success) { downloadCSV(result.csv); toast.success('CSV downloaded!') }
    else toast.error(result.error || 'Export failed')
  }

  const filters = [['today','Today'],['week','This Week'],['month','This Month']]

  return (
    <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-start justify-end" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-[720px] h-screen bg-[#161b22] border-l border-white/7 overflow-y-auto animate-slide-right">
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/7 sticky top-0 bg-[#161b22] z-10">
          <span className="font-syne font-black text-lg text-[#FFB800]">📊 Store Analytics</span>
          <div className="flex items-center gap-3">
            <div className="flex gap-1">
              {filters.map(([k,l]) => (
                <button key={k} onClick={() => setFilter(k)}
                  className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${filter===k ? 'bg-[#FFB800] border-[#FFB800] text-[#1A1000] font-bold' : 'border-white/7 text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800]'}`}>
                  {l}
                </button>
              ))}
            </div>
            <button onClick={onClose} className="w-8 h-8 rounded-full border border-white/7 text-[#8B949E] hover:border-red-500 hover:text-red-500 transition-all text-sm">✕</button>
          </div>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-20"><Spinner size={40} /></div>
          ) : !data?.success ? (
            <p className="text-center text-[#4D5566] py-20">Failed to load analytics</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 mb-6">
                <StatCard label={`💰 Revenue — ${data.filterLabel}`} value={`${data.currency}${fmt(data.totalRevenue)}`}
                  badge={`${data.weekRevenuePct >= 0 ? '▲' : '▼'} ${Math.abs(data.weekRevenuePct||0)}% vs last week`}
                  badgeClass={data.weekRevenuePct >= 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'} />
                <StatCard label={`📦 Orders — ${data.filterLabel}`} value={String(data.totalOrders)}
                  badge={`${data.weekOrdersPct >= 0 ? '▲' : '▼'} ${Math.abs(data.weekOrdersPct||0)}% vs last week`}
                  badgeClass={data.weekOrdersPct >= 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'} />
              </div>

              <h3 className="font-syne font-bold text-sm text-[#E6EDF3] mb-3">Order Pipeline</h3>
              <div className="grid grid-cols-4 gap-2 mb-6">
                {[
                  { key: 'packed', color: '#F97316', label: 'Packed' },
                  { key: 'shipped', color: '#3B82F6', label: 'Shipped' },
                  { key: 'out_for_delivery', color: '#FBBF24', label: 'Out for Delivery' },
                  { key: 'delivered', color: '#10B981', label: 'Delivered' },
                ].map(({ key, color, label }) => (
                  <div key={key} className="bg-[#1a2133] rounded-lg p-3 text-center" style={{ borderTop: `2px solid ${color}` }}>
                    <div className="font-syne font-black text-2xl" style={{ color }}>{(data.statusCounts || {})[key] || 0}</div>
                    <div className="text-[10px] text-[#8B949E] mt-1">{label}</div>
                  </div>
                ))}
              </div>

              <h3 className="font-syne font-bold text-sm text-[#E6EDF3] mb-3">📈 Orders This Week</h3>
              <div className="relative h-44 mb-6">
                <Bar data={{ labels: DAYS, datasets: [{ label: 'Orders', data: data.weeklyOrders || [], backgroundColor: 'rgba(255,184,0,0.8)', borderRadius: 6 }] }}
                  options={chartOpts()} />
              </div>

              <h3 className="font-syne font-bold text-sm text-[#E6EDF3] mb-3">💵 Revenue This Week</h3>
              <div className="relative h-44 mb-6">
                <Line data={{ labels: DAYS, datasets: [{ label: 'Revenue', data: data.weeklyRevenue || [], borderColor: 'rgba(16,185,129,0.8)', backgroundColor: 'rgba(16,185,129,0.1)', borderWidth: 2, fill: true, tension: 0.4, pointBackgroundColor: 'rgba(16,185,129,0.8)' }] }}
                  options={chartOpts()} />
              </div>

              <h3 className="font-syne font-bold text-sm text-[#E6EDF3] mb-3">🍩 Orders by Status</h3>
              <div className="relative h-44 mb-6">
                {Object.keys(data.statusCounts || {}).length > 0 ? (
                  <Doughnut
                    data={{ labels: Object.keys(data.statusCounts).map(k => STATUS_LABELS[k] || k), datasets: [{ data: Object.values(data.statusCounts), backgroundColor: DONUT_COLORS, borderWidth: 0 }] }}
                    options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'right', labels: { color: '#8B949E', font: { size: 11 } } } }, cutout: '65%' }}
                  />
                ) : <p className="text-center text-[#4D5566] pt-16">No data yet</p>}
              </div>

              <h3 className="font-syne font-bold text-sm text-[#E6EDF3] mb-3">⚡ Quick Summary</h3>
              <div className="grid grid-cols-2 gap-3 mb-6">
                <StatCard label="Biggest Sale" value={`${data.currency}${fmt(data.maxOrder)}`} />
                <StatCard label="Daily Average" value={`${data.currency}${fmt(data.dailyAvgEarnings)}`} />
                <StatCard label="Avg Order Value" value={`${data.currency}${fmt(data.avgOrderValue)}`} />
                <StatCard label="Busiest Day" value={data.busiestDay?.date || '—'}
                  badge={data.busiestDay?.date ? `${data.busiestDay.orders} orders` : ''} badgeClass="bg-[#FFB800]/10 text-[#FFB800]" />
              </div>

              <h3 className="font-syne font-bold text-sm text-[#E6EDF3] mb-3">💳 Payments</h3>
              <div className="bg-[#1a2133] border border-white/7 rounded-xl p-4 mb-6">
                <div className="flex justify-between text-sm mb-1">
                  <span><span className="inline-block w-2 h-2 rounded-full bg-green-400 mr-2" />Received: <b>{data.paymentReceivedCount} orders · {data.currency}{fmt(data.paymentReceivedAmount)}</b></span>
                </div>
                <div className="flex justify-between text-sm mb-3">
                  <span><span className="inline-block w-2 h-2 rounded-full bg-orange-400 mr-2" />Pending: <b>{data.paymentPendingCount} orders · {data.currency}{fmt(data.paymentPendingAmount)}</b></span>
                </div>
                <div className="h-2 rounded-full bg-[#1C2230] overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-green-400 to-emerald-400 transition-all duration-1000"
                    style={{ width: `${data.paymentReceivedAmount + data.paymentPendingAmount > 0 ? Math.round(data.paymentReceivedAmount / (data.paymentReceivedAmount + data.paymentPendingAmount) * 100) : 0}%` }} />
                </div>
              </div>

              <button onClick={handleExport}
                className="w-full py-3 border border-[#FFB800] bg-[#FFB800]/10 rounded-xl text-[#FFB800] font-semibold text-sm transition-all hover:bg-[#FFB800]/20">
                📥 Export All Orders as CSV
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
