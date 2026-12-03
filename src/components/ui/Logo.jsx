export default function Logo({ compact = false, light = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-500 shadow-lg shadow-orange-950/20">
        <svg
          viewBox="0 0 512 512"
          className="h-8 w-8"
          role="img"
          aria-label="Funilaria Pro"
        >
          <path
            d="M112 292l28-82c7-21 27-35 49-35h134c22 0 42 14 49 35l28 82"
            fill="none"
            stroke="#fff7ed"
            strokeWidth="24"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="82" y="282" width="348" height="112" rx="38" fill="#ffffff" />
          <path
            d="M112 326h34m220 0h34"
            stroke="#0f172a"
            strokeWidth="22"
            strokeLinecap="round"
          />
          <circle cx="154" cy="394" r="31" fill="#0f172a" />
          <circle cx="358" cy="394" r="31" fill="#0f172a" />
          <path d="M218 282h76" stroke="#f97316" strokeWidth="16" strokeLinecap="round" />
        </svg>
      </div>

      {!compact && (
        <div>
          <p className={`text-lg font-extrabold tracking-tight ${light ? 'text-white' : 'text-slate-900'}`}>
            Funilaria<span className="text-brand-500">Pro</span>
          </p>
          <p className={`text-xs ${light ? 'text-slate-300' : 'text-slate-500'}`}>
            Gestão de funilaria e pintura
          </p>
        </div>
      )}
    </div>
  );
}