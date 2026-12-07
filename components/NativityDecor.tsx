import { Icon } from "./Icon";

/** Small inline decorations: no requests, scripts, animation or projection overlays. */
export function NativityScene({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`nativity-scene ${className}`}
      viewBox="0 0 96 62"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <g stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="m48 2 1.8 7.2L57 11l-7.2 1.8L48 20l-1.8-7.2L39 11l7.2-1.8L48 2Z"
          fill="currentColor"
          strokeWidth=".6"
        />
        <path d="m15 35 33-16 33 16M22 33v25h52V33M9 58h78" />
        <path d="m33 46 15 3 15-3-7 11H40l-7-11ZM39 59l3-6m15 6-3-6" />
        <path d="M43 45q5-5 10 0" />
        <circle cx="48" cy="42" r="2.4" fill="currentColor" />
        <path d="M27 51q-2-12 5-15 6 3 6 9M65 51q3-11-2-17-5 2-6 10M70 53V35q0-5 4-5" />
        <circle cx="32" cy="32" r="3" />
        <circle cx="63" cy="30" r="3" />
        <path d="M18 10v4m-2-2h4M80 17v4m-2-2h4" strokeWidth="1.2" />
      </g>
    </svg>
  );
}

export function NativityNote() {
  return (
    <div className="nativity-note" aria-label="Nașterea Domnului Isus">
      <NativityScene />
      <div>
        <strong>Nașterea Domnului Isus</strong>
        <span>Slavă lui Dumnezeu în locurile preaînalte!</span>
        <small>Luca 2:14</small>
      </div>
    </div>
  );
}

export function FestiveBrandMark({ className, size }: { className: string; size: number }) {
  return (
    <span className={`${className} festive-brand-mark`}>
      <Icon name="music" size={size} />
      <svg
        className="brand-string-lights"
        viewBox="0 0 64 18"
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M3 2q29 17 58 0" stroke="#d8b15c" strokeWidth="1.3" />
        {[8, 20, 32, 44, 56].map((x, index) => {
          const y = [5, 9, 10.5, 9, 5][index];
          return (
            <g key={x}>
              <path d={`M${x} ${y}v3`} stroke="#d8b15c" />
              <ellipse cx={x} cy={y + 5} rx="2.1" ry="3" fill={index % 2 ? "#f1d9a0" : "#ffe9a8"} />
            </g>
          );
        })}
      </svg>
    </span>
  );
}
