import { useEffect, useState, useRef } from 'react'
import html2canvas from 'html2canvas'
import { getReviews } from '../lib/api'
import { timeAgo, BG_GRADIENTS } from '../lib/utils'
import Spinner from './Spinner'
import toast from 'react-hot-toast'

function Stars({ rating, size = 15 }) {
  return (
    <span style={{ fontSize: size, color: '#FFB800' }}>
      {'★'.repeat(rating)}{'☆'.repeat(5 - rating)}
    </span>
  )
}

function StoryModal({ review, onClose }) {
  const [bgIdx, setBgIdx] = useState(0)
  const [showName, setShowName] = useState(true)
  const [showRating, setShowRating] = useState(true)
  const previewRef = useRef(null)

  const download = async () => {
    if (!previewRef.current) return
    const canvas = await html2canvas(previewRef.current, { scale: 3, useCORS: true, backgroundColor: null })
    const a = document.createElement('a')
    a.download = 'review-story.png'
    a.href = canvas.toDataURL('image/png')
    a.click()
    toast.success('Story downloaded!')
  }

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[900] flex items-center justify-center p-5"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-[#161b22] border border-white/10 rounded-2xl p-6 w-full max-w-[480px] max-h-[90vh] overflow-y-auto animate-pop-in">
        <div className="flex justify-between items-center mb-5">
          <span className="font-syne font-black text-lg text-[#FFB800]">🎨 Create Story</span>
          <button onClick={onClose} className="text-[#8B949E] hover:text-red-400 text-lg transition-colors">✕</button>
        </div>

        <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-2">Background</p>
        <div className="flex gap-2 flex-wrap mb-4">
          {BG_GRADIENTS.map((g, i) => (
            <div key={i} onClick={() => setBgIdx(i)}
              className={`w-9 h-9 rounded-lg cursor-pointer transition-all ${i===bgIdx ? 'ring-2 ring-[#FFB800] ring-offset-2 ring-offset-[#161b22] scale-110' : 'hover:scale-105'}`}
              style={{ background: g }} />
          ))}
        </div>

        {[['Show Customer Name', showName, setShowName],['Show Star Rating', showRating, setShowRating]].map(([label, val, set]) => (
          <div key={label} className="flex justify-between items-center mb-3">
            <span className="text-sm text-[#8B949E]">{label}</span>
            <div onClick={() => set(v => !v)}
              className={`w-10 h-[22px] rounded-full cursor-pointer relative transition-all ${val ? 'bg-[#FFB800]' : 'bg-[#1C2230]'}`}>
              <div className={`absolute top-1 w-3.5 h-3.5 rounded-full bg-white transition-all ${val ? 'left-5' : 'left-1'}`} />
            </div>
          </div>
        ))}

        <p className="text-[11px] uppercase tracking-widest text-[#4D5566] mb-2 mt-4">Preview</p>
        <div ref={previewRef}
          className="rounded-2xl min-h-[260px] flex flex-col items-center justify-center p-8 text-center mb-4"
          style={{ background: BG_GRADIENTS[bgIdx] }}>
          {showRating && <div className="text-3xl mb-3" style={{ letterSpacing: 2 }}>{'⭐'.repeat(review.rating)}</div>}
          <div className="text-[17px] italic leading-7 text-white font-medium max-w-[340px]" style={{ textShadow: '0 1px 4px rgba(0,0,0,0.3)' }}>
            "{review.message}"
          </div>
          {showName && (
            <div className="mt-4 text-sm text-white/80 font-bold uppercase tracking-widest">— {review.customer_name}</div>
          )}
        </div>

        <button onClick={download}
          className="w-full py-3 rounded-xl text-[#1A1000] font-bold text-sm transition-all hover:-translate-y-0.5"
          style={{ background: 'linear-gradient(135deg,#FFB800,#FFD060)' }}>
          📸 Download Story (HQ)
        </button>
      </div>
    </div>
  )
}

export default function ReviewsPanel({ sellerId, apiKey, onClose }) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [storyReview, setStoryReview] = useState(null)

  useEffect(() => {
    getReviews(sellerId, apiKey).then(r => { setData(r); setLoading(false) })
  }, [])

  const getFiltered = () => {
    if (!data?.reviews) return []
    let list = [...data.reviews]
    if (search) list = list.filter(r => r.customer_name?.toLowerCase().includes(search.toLowerCase()) || r.message?.toLowerCase().includes(search.toLowerCase()))
    if (filter === 'five') list = list.filter(r => r.rating === 5)
    if (filter === 'low') list = list.sort((a, b) => a.rating - b.rating).filter(r => r.rating <= 2)
    if (filter === 'high') list = list.sort((a, b) => b.rating - a.rating)
    return list
  }

  const copy = (text) => {
    navigator.clipboard.writeText(text).then(() => toast.success('Copied!')).catch(() => toast.error('Copy failed'))
  }

  return (
    <>
      {storyReview && <StoryModal review={storyReview} onClose={() => setStoryReview(null)} />}
      <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-start justify-end" onClick={e => e.target === e.currentTarget && onClose()}>
        <div className="w-full max-w-[720px] h-screen bg-[#161b22] border-l border-white/7 overflow-y-auto animate-slide-right">
          <div className="flex items-center justify-between px-6 py-5 border-b border-white/7 sticky top-0 bg-[#161b22] z-10">
            <span className="font-syne font-black text-lg text-[#FFB800]">⭐ Customer Reviews</span>
            <button onClick={onClose} className="w-8 h-8 rounded-full border border-white/7 text-[#8B949E] hover:border-red-500 hover:text-red-500 transition-all text-sm">✕</button>
          </div>

          <div className="p-6">
            {loading ? (
              <div className="flex justify-center py-20"><Spinner size={40} /></div>
            ) : !data?.success ? (
              <p className="text-center text-[#4D5566] py-20">Failed to load reviews</p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3 mb-5">
                  {[
                    { num: `${data.avgRating || 0}⭐`, label: 'Average Rating', color: '#FFB800' },
                    { num: data.totalReviews, label: 'Total Reviews', color: '#E6EDF3' },
                    { num: `${data.fiveStarPct || 0}%`, label: '5-Star Reviews', color: '#10B981' },
                    { num: data.criticalCount, label: 'Critical Reviews', color: '#EF4444' },
                  ].map(({ num, label, color }) => (
                    <div key={label} className="bg-[#1a2133] border border-white/7 rounded-xl p-4 text-center">
                      <div className="font-syne font-black text-2xl" style={{ color }}>{num}</div>
                      <div className="text-[11px] text-[#4D5566] mt-1">{label}</div>
                    </div>
                  ))}
                </div>

                <input className="w-full px-4 py-2.5 bg-[#1a2133] border border-white/7 rounded-xl text-[#E6EDF3] text-sm outline-none mb-3 focus:border-[#FFB800] transition-all placeholder:text-[#4D5566]"
                  placeholder="Search by name or review..." value={search} onChange={e => setSearch(e.target.value)} />

                <div className="flex gap-1.5 flex-wrap mb-4">
                  {[['all','All'],['five','★★★★★ Highest'],['low','⚠ Low Rated'],['high','Most Recent']].map(([k,l]) => (
                    <button key={k} onClick={() => setFilter(k)}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition-all ${filter===k ? 'bg-[#FFB800] border-[#FFB800] text-[#1A1000] font-bold' : 'border-white/7 text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800]'}`}>
                      {l}
                    </button>
                  ))}
                </div>

                {getFiltered().length === 0 ? (
                  <div className="text-center py-12 text-[#4D5566]">
                    <div className="text-4xl mb-3">💬</div>
                    <div className="text-[#8B949E]">No reviews yet</div>
                  </div>
                ) : getFiltered().map(r => (
                  <div key={r.id || r.review_id} className="bg-[#1a2133] border border-white/7 rounded-xl p-4 mb-3 animate-fade-in">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-semibold text-sm text-[#E6EDF3]">{r.customer_name}</span>
                      <span className="text-xs text-[#4D5566]">{timeAgo(r.created_at)}</span>
                    </div>
                    <div className="mb-2"><Stars rating={r.rating} /></div>
                    <p className="text-sm text-[#8B949E] italic leading-relaxed mb-3">"{r.message}"</p>
                    <div className="flex gap-2">
                      <button onClick={() => copy(r.message)}
                        className="px-3.5 py-1.5 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800] transition-all">
                        📋 Copy
                      </button>
                      <button onClick={() => setStoryReview(r)}
                        className="px-3.5 py-1.5 border border-white/7 rounded-lg text-xs text-[#8B949E] hover:border-[#FFB800] hover:text-[#FFB800] transition-all">
                        📸 Story
                      </button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
