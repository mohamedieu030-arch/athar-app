// عملة أثر: مصحفٌ صغير ذهبي
export function CoinBook({ size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="coinG" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f8e6a2" />
          <stop offset="45%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#a97c08" />
        </linearGradient>
      </defs>
      <circle cx="12" cy="12" r="11" fill="url(#coinG)" />
      <circle cx="12" cy="12" r="9.2" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="0.7" />
      {/* مصحف مفتوح */}
      <path d="M6.2 8.2c1.6-.9 3.2-.9 5.8.2 2.6-1.1 4.2-1.1 5.8-.2v7.1c-1.6-.9-3.2-.9-5.8.2-2.6-1.1-4.2-1.1-5.8-.2V8.2Z" fill="#5a3d06" opacity="0.92" />
      <path d="M12 8.4v6.9" stroke="#f8e6a2" strokeWidth="0.9" strokeLinecap="round" />
      <path d="M7.4 10.1c1.2-.4 2.4-.4 3.8.2M7.4 12c1.2-.4 2.4-.4 3.8.2M12.8 10.3c1.4-.6 2.6-.6 3.8-.2M12.8 12.2c1.4-.6 2.6-.6 3.8-.2" stroke="#f8e6a2" strokeWidth="0.55" opacity="0.85" strokeLinecap="round" />
    </svg>
  )
}

export function CoinPill({ value = 0, size = 18, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${className}`}
      style={{ background: 'var(--gold-soft)', border: '1px solid var(--line)' }}
    >
      <CoinBook size={size} />
      <span className="text-[11px] font-extrabold tabular-nums" style={{ color: 'var(--gold-deep)' }}>
        {value}
      </span>
    </span>
  )
}

export default CoinBook
