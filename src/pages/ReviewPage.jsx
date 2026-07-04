import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { getConfig, submitReview } from '../lib/api'
import Spinner from '../components/Spinner'

const RATING_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent!']

export default function ReviewPage() {
  const { sellerId } = useParams()
  const [config, setConfig] = useState({})
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)
  const [dark, setDark] = useState(() => localStorage.getItem('darkMode') === 'true')

  const [name, setName] = useState('')
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [message, setMessage] = useState('')
  const [errors, setErrors] = useState({})

  const gold = config.primary_color || '#B8860B'

  useEffect(() => {
    if (!sellerId) { setLoading(false); return }
    getConfig(sellerId).then(r => {
      if (r.success) { setConfig(r); document.title = `Review — ${r.store_name || 'Store'}` }
      setLoading(false)
    })
  }, [sellerId])

  const validate = () => {
    const e = {}
    if (!name.trim()) e.name = 'Please enter your name'
    if (!rating) e.rating = 'Please select a rating'
    if (!message.trim()) e.message = 'Please write your review'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    setSubmitting(true)
    const result = await submitReview(sellerId, name, rating, message)
    setSubmitting(false)
    if (result.success) setDone(true)
    else toast.error(result.error || 'Failed to submit')
  }

  const bg = dark ? '#16120C' : '#FDFAF4'
  const cardBg = dark ? '#221C12' : '#FFFFFF'
  const textPrimary = dark ? '#F5EDD8' : '#1A1410'
  const textMuted = dark ? '#7A6540' : '#A08C6E'
  const textSoft = dark ? '#C4A96C' : '#6B5C45'
  const border = dark ? '#2E250F' : '#E8DCC8'
  const inputBg = dark ? '#1C1508' : '#FDFAF4'

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: bg }}>
        <Spinner size={40} />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col items-center px-4 pb-12 font-dm transition-colors duration-300" style={{ background: bg }}>
      <div className="w-full max-w-[480px] flex justify-end pt-4">
        <button onClick={() => { setDark(d => !d); localStorage.setItem('darkMode', String(!dark)) }}
          className="w-9 h-9 rounded-full border flex items-center justify-center text-base transition-all hover:scale-110"
          style={{ borderColor: border, background: cardBg, color: textPrimary }}>
          {dark ? '☀' : '🌙'}
        </button>
      </div>

      <div className="w-full max-w-[480px] rounded-2xl border p-7 mt-4 animate-slide-up"
        style={{ background: cardBg, borderColor: border, boxShadow: '0 4px 24px rgba(184,134,11,0.10)' }}>

        {done ? (
          <div className="text-center py-4">
            <div className="text-6xl mb-4 animate-pop-in inline-block">🎉</div>
            <div className="text-3xl mb-4" style={{ letterSpacing: 2 }}>{'⭐'.repeat(rating)}</div>
            <h2 className="font-playfair font-bold text-2xl mb-2" style={{ color: textPrimary }}>Thank You, {name}!</h2>
            <p className="text-sm leading-relaxed mb-6" style={{ color: textMuted }}>
              Your review has been submitted.<br />It means a lot to us at {config.store_name || 'our store'}.
            </p>
            <button onClick={() => { setDone(false); setName(''); setRating(0); setMessage('') }}
              className="w-full py-3 border rounded-xl text-sm font-medium transition-all hover:border-[#B8860B]"
              style={{ borderColor: border, color: textSoft }}>
              Submit Another Review
            </button>
          </div>
        ) : (
          <>
            <div className="text-center mb-6">
              <h1 className="font-playfair font-bold text-2xl mb-1.5" style={{ color: textPrimary }}>
                {config.store_name || 'Leave a Review'}
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: textMuted }}>
                How was your experience? Your feedback helps us grow.
              </p>
              <div className="w-10 h-0.5 mx-auto mt-3 rounded-full" style={{ background: `linear-gradient(90deg,${gold},#D4A017)` }} />
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: textSoft }}>
                Your Name <span style={{ color: gold }}>*</span>
              </label>
              <input
                className="w-full px-3.5 py-3 border-[1.5px] rounded-xl text-[15px] outline-none transition-all"
                style={{ background: inputBg, borderColor: errors.name ? '#C0392B' : border, color: textPrimary }}
                placeholder="Your full name" value={name} onChange={e => setName(e.target.value)}
              />
              {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
            </div>

            <div className="mb-4">
              <label className="block text-xs font-semibold uppercase tracking-wide mb-2" style={{ color: textSoft }}>
                Your Rating <span style={{ color: gold }}>*</span>
              </label>
              <div className="flex gap-1">
                {[1,2,3,4,5].map(v => (
                  <span key={v}
                    className="text-4xl cursor-pointer transition-transform hover:scale-125 select-none"
                    style={{ color: v <= (hoverRating || rating) ? gold : border }}
                    onMouseEnter={() => setHoverRating(v)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => { setRating(v); setErrors(e => ({ ...e, rating: '' })) }}>
                    ★
                  </span>
                ))}
              </div>
              {rating > 0 && <p className="text-sm mt-2 font-medium" style={{ color: gold }}>{RATING_LABELS[hoverRating || rating]}</p>}
              {errors.rating && <p className="text-xs text-red-500 mt-1">{errors.rating}</p>}
            </div>

            <div className="mb-6">
              <label className="block text-xs font-semibold uppercase tracking-wide mb-1.5" style={{ color: textSoft }}>
                Your Review <span style={{ color: gold }}>*</span>
              </label>
              <textarea
                className="w-full px-3.5 py-3 border-[1.5px] rounded-xl text-[15px] outline-none resize-y min-h-[110px] transition-all"
                style={{ background: inputBg, borderColor: errors.message ? '#C0392B' : border, color: textPrimary }}
                placeholder="Tell us about your experience with our products and service..."
                value={message} onChange={e => setMessage(e.target.value)}
              />
              {errors.message && <p className="text-xs text-red-500 mt-1">{errors.message}</p>}
            </div>

            <button
              onClick={handleSubmit} disabled={submitting}
              className="w-full py-4 rounded-xl font-bold text-white text-[15px] transition-all hover:-translate-y-0.5 disabled:opacity-60"
              style={{ background: `linear-gradient(135deg,${gold},#D4A017)`, boxShadow: '0 4px 16px rgba(184,134,11,0.35)' }}>
              {submitting ? 'Submitting...' : 'Submit Review ⭐'}
            </button>
          </>
        )}
      </div>
      <p className="mt-5 text-[11px]" style={{ color: textMuted }}>Powered by OrderFlow</p>
    </div>
  )
}
