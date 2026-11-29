type LuminaSvgProps = {
  compact?: boolean
  className?: string
  loading?: boolean
}

export function LuminaSvg({ compact = false, className, loading = false }: LuminaSvgProps) {
  return (
    <svg
      className={className}
      viewBox={compact ? "210 30 380 340" : "0 0 800 600"}
      role="img"
      aria-label="Lumina car wash management system"
    >
      <defs>
        <radialGradient id="luminaBgGlow" cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#337cff" stopOpacity="0.15" />
          <stop offset="42%" stopColor="#2bdfff" stopOpacity="0.07" />
          <stop offset="90%" stopColor="#f8fafc" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="luminaCyanArc" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2bdfff" />
          <stop offset="50%" stopColor="#337cff" />
          <stop offset="100%" stopColor="#7357ff" />
        </linearGradient>
        <linearGradient id="luminaPurpleArc" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7357ff" />
          <stop offset="50%" stopColor="#337cff" />
          <stop offset="100%" stopColor="#2bdfff" />
        </linearGradient>
        <linearGradient id="luminaWingLeft" x1="0%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#2bdfff" />
          <stop offset="45%" stopColor="#337cff" />
          <stop offset="100%" stopColor="#0b132b" />
        </linearGradient>
        <linearGradient id="luminaWingRight" x1="100%" y1="0%" x2="20%" y2="100%">
          <stop offset="0%" stopColor="#7357ff" />
          <stop offset="50%" stopColor="#337cff" />
          <stop offset="100%" stopColor="#0b132b" />
        </linearGradient>
        <linearGradient id="luminaPrism" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="35%" stopColor="#2bdfff" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#337cff" stopOpacity="0.2" />
        </linearGradient>
        <linearGradient id="luminaGlass" x1="0%" y1="0%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#2bdfff" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#7357ff" stopOpacity="0.05" />
        </linearGradient>
        <linearGradient id="luminaSpray" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2bdfff" stopOpacity="0.9" />
          <stop offset="60%" stopColor="#337cff" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#7357ff" stopOpacity="0.05" />
        </linearGradient>
        <filter id="luminaSpark" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" result="blur1" />
          <feGaussianBlur stdDeviation="12" result="blur2" />
          <feMerge>
            <feMergeNode in="blur2" />
            <feMergeNode in="blur1" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <style>{`
        .lumina-logo-title {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
          font-weight: 800;
          letter-spacing: 0.32em;
          fill: #2bdfff;
          stroke: rgba(11, 19, 43, .55);
          stroke-width: 2px;
          paint-order: stroke fill;
        }
        .lumina-logo-sub {
          font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
          font-weight: 700;
          letter-spacing: 0.4em;
          font-size: 12px;
          fill: #337cff;
        }
      `}</style>

      {compact ? null : (
        <>
          <circle cx="400" cy="205" r="260" fill="url(#luminaBgGlow)" />

          <g opacity="0.25">
            <circle cx="400" cy="205" r="195" fill="none" stroke="#7357ff" strokeWidth="1.2" strokeDasharray="2 10" />
            <circle cx="400" cy="205" r="162" fill="none" stroke="#337cff" strokeWidth="1.2" strokeDasharray="4 8" />
            <circle cx="400" cy="205" r="130" fill="none" stroke="#2bdfff" strokeWidth="0.8" strokeDasharray="6 6" />
            <line x1="160" y1="205" x2="640" y2="205" stroke="#337cff" strokeWidth="0.8" strokeDasharray="8 6" />
            <line x1="400" y1="15" x2="400" y2="395" stroke="#2bdfff" strokeWidth="0.8" strokeDasharray="8 6" />
          </g>
        </>
      )}

      <g>
        <path d="M 235 205 C 235 115 310 50 400 50 C 490 50 565 115 565 205" fill="none" stroke="url(#luminaCyanArc)" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        <path d="M 565 205 C 565 295 490 360 400 360 C 310 360 235 295 235 205" fill="none" stroke="url(#luminaPurpleArc)" strokeWidth="4" strokeLinecap="round" opacity="0.8" />
        <circle cx="400" cy="205" r="142" fill="none" stroke="#2bdfff" strokeWidth="2.2" strokeDasharray="12 10" opacity="0.65" />
        <circle cx="400" cy="205" r="118" fill="none" stroke="#7357ff" strokeWidth="1.6" strokeDasharray="5 7" opacity="0.5" />

        <g className={loading ? "lumina-loader-wheels" : undefined} opacity="0.85">
          <polygon points="310,95 320,105 375,170 365,170" fill="url(#luminaSpray)" />
          <polygon points="490,95 480,105 425,170 435,170" fill="url(#luminaSpray)" />
          <polygon points="230,205 240,198 335,203 335,207" fill="url(#luminaSpray)" />
          <polygon points="570,205 560,198 465,203 465,207" fill="url(#luminaSpray)" />
          <polygon points="315,315 325,305 375,245 365,245" fill="url(#luminaSpray)" />
          <polygon points="485,315 475,305 425,245 435,245" fill="url(#luminaSpray)" />
        </g>

        <rect x="302" y="88" width="14" height="10" rx="3" fill="#2bdfff" filter="url(#luminaSpark)" />
        <rect x="484" y="88" width="14" height="10" rx="3" fill="#7357ff" filter="url(#luminaSpark)" />
        <rect x="222" y="200" width="10" height="14" rx="3" fill="#2bdfff" filter="url(#luminaSpark)" />
        <rect x="568" y="200" width="10" height="14" rx="3" fill="#7357ff" filter="url(#luminaSpark)" />
        <rect x="308" y="312" width="14" height="10" rx="3" fill="#7357ff" filter="url(#luminaSpark)" />
        <rect x="478" y="312" width="14" height="10" rx="3" fill="#2bdfff" filter="url(#luminaSpark)" />

        <circle cx="400" cy="50" r="6" fill="#2bdfff" filter="url(#luminaSpark)" />
        <circle cx="565" cy="205" r="5" fill="#7357ff" filter="url(#luminaSpark)" />
        <circle cx="400" cy="360" r="6" fill="#2bdfff" filter="url(#luminaSpark)" />
        <circle cx="235" cy="205" r="5" fill="#337cff" filter="url(#luminaSpark)" />

        <circle cx="400" cy="205" r="88" fill="#0b132b" stroke="url(#luminaCyanArc)" strokeWidth="3" />
        <circle cx="400" cy="205" r="82" fill="none" stroke="#2bdfff" strokeWidth="1" strokeDasharray="4 6" opacity="0.5" />

        <g transform="translate(400 205) scale(0.56) translate(-400 -205)">
          <polygon points="400,65 520,135 500,265 400,345 300,265 280,135" fill="#060a17" opacity="0.98" />
          <polygon points="400,65 300,265 280,135" fill="url(#luminaWingLeft)" />
          <polygon points="400,345 300,265 360,265" fill="#182747" opacity="0.9" />
          <polygon points="400,65 500,265 520,135" fill="url(#luminaWingRight)" />
          <polygon points="400,345 500,265 440,265" fill="#1e1847" opacity="0.9" />
          <polygon points="400,90 455,155 455,245 400,295 345,245 345,155" fill="#0e1938" />
          <polygon points="400,90 455,155 400,195" fill="url(#luminaGlass)" opacity="0.85" />
          <polygon points="400,90 345,155 400,195" fill="url(#luminaCyanArc)" opacity="0.9" />
          <polygon points="345,155 400,195 345,245" fill="#2bdfff" opacity="0.5" />
          <g className={loading ? "lumina-loader-core-hand" : undefined}>
            <polygon points="455,155 400,195 455,245" fill="#7357ff" opacity="0.5" />
          </g>
          <polygon points="400,195 455,245 400,295" fill="url(#luminaCyanArc)" opacity="0.9" />
          <polygon points="400,195 345,245 400,295" fill="url(#luminaPurpleArc)" opacity="0.85" />
          <polygon points="400,75 410,195 400,315 390,195" fill="url(#luminaPrism)" />
          <path d="M 400 70 L 515 137 L 497 260 L 400 338" fill="none" stroke="#2bdfff" strokeWidth="3" opacity="0.85" />
          <path d="M 400 70 L 285 137 L 303 260 L 400 338" fill="none" stroke="#7357ff" strokeWidth="3" opacity="0.8" />
          <line x1="398" y1="72" x2="310" y2="135" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" opacity="0.95" />
          <line x1="400" y1="72" x2="480" y2="125" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
          <g transform="translate(400 68)" filter="url(#luminaSpark)">
            <path d="M 0 -22 Q 0 0 22 0 Q 0 0 0 22 Q 0 0 -22 0 Q 0 0 0 -22 Z" fill="#ffffff" />
            <circle cx="0" cy="0" r="4" fill="#2bdfff" />
          </g>
          <circle cx="400" cy="195" r="7" fill="#ffffff" filter="url(#luminaSpark)" />
          <circle cx="400" cy="195" r="3.5" fill="#2bdfff" />
        </g>

        <g transform="translate(400 50)" filter="url(#luminaSpark)">
          <path d="M 0 -20 Q 0 0 20 0 Q 0 0 0 20 Q 0 0 -20 0 Q 0 0 0 -20 Z" fill="#ffffff" />
          <circle cx="0" cy="0" r="3" fill="#2bdfff" />
        </g>
        <g transform="translate(490 115) scale(0.65)" filter="url(#luminaSpark)">
          <path d="M 0 -18 Q 0 0 18 0 Q 0 0 0 18 Q 0 0 -18 0 Q 0 0 0 -18 Z" fill="#ffffff" />
          <circle cx="0" cy="0" r="3" fill="#2bdfff" />
        </g>
        <g transform="translate(310 295) scale(0.55)" filter="url(#luminaSpark)">
          <path d="M 0 -16 Q 0 0 16 0 Q 0 0 0 16 Q 0 0 -16 0 Q 0 0 0 -16 Z" fill="#ffffff" />
          <circle cx="0" cy="0" r="2.5" fill="#7357ff" />
        </g>
      </g>

      {compact ? null : (
        <g transform="translate(400 444)">
          <text x="0" y="0" textAnchor="middle" className="lumina-logo-title" fontSize="46">LUMINA</text>
          <circle cx="124" cy="-32" r="4.5" fill="#2bdfff" filter="url(#luminaSpark)" />
          <g transform="translate(0 16)">
            <line x1="-185" y1="0" x2="185" y2="0" stroke="url(#luminaCyanArc)" strokeWidth="2.5" strokeLinecap="round" />
            <polygon points="0,-4.5 4.5,0 0,4.5 -4.5,0" fill="#2bdfff" filter="url(#luminaSpark)" />
          </g>
          <text x="0" y="44" textAnchor="middle" className="lumina-logo-sub">CAR WASH MANAGEMENT SYSTEM</text>
        </g>
      )}
    </svg>
  )
}
