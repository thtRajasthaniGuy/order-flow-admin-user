export default function Spinner({ size = 36, className = '' }) {
  return (
    <div
      className={`rounded-full border-2 border-white/10 border-t-[#FFB800] spinner ${className}`}
      style={{ width: size, height: size }}
    />
  )
}
