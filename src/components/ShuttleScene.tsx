import { useId, useRef } from 'react';
import { useInView } from 'framer-motion';

/** Road the bus follows, in the drawing's units. The stop positions in site.css are % along it. */
const ROAD =
  'M -140 360 C -40 360 60 344 190 344 L 310 344 C 400 344 440 368 540 368 L 660 368 C 760 368 800 336 900 336 L 1030 336 C 1130 336 1220 352 1340 352';
const SPARK = 'M12 2C12.6 8 16 11.4 22 12C16 12.6 12.6 16 12 22C11.4 16 8 12.6 2 12C8 11.4 11.4 8 12 2Z';

const STARS = [
  [60, 60, 2], [150, 110, 1.5], [400, 50, 2], [470, 120, 1.5], [560, 70, 2],
  [760, 56, 1.5], [815, 120, 2], [1110, 60, 2], [1165, 130, 1.5], [700, 130, 1.5],
];
const BULBS = [[818, 269], [834, 271], [850, 262], [1078, 258], [1096, 271], [1114, 270]];
const SPARKS: [number, number, number, number, string][] = [
  [880, 120, 26, 0, '#F2C4CC'],
  [1040, 105, 31, 0.15, '#FFF8F4'],
  [960, 64, 24, 0.3, '#F2C4CC'],
  [1078, 160, 19, 0.4, '#F2C4CC'],
  [852, 180, 19, 0.25, '#FFF8F4'],
];

function Person({ x, y, color, dress }: { x: number; y: number; color: string; dress?: boolean }) {
  return (
    <>
      {dress ? <path d={`M${x} ${y - 19} l7 19 h-14 z`} fill={color} /> : <rect x={x - 5} y={y - 19} width={10} height={19} rx={4} fill={color} />}
      <circle cx={x} cy={y - 24} r={5} fill="#FFF8F4" />
    </>
  );
}

function Windows({ x, y, cols, rows }: { x: number; y: number; cols: number; rows: number }) {
  return (
    <>
      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return <rect key={i} x={x + c * 28} y={y + r * 30} width={17} height={18} rx={2} fill={(r * 3 + c * 2) % 5 ? '#F7DCE0' : '#4A5F8C'} />;
      })}
    </>
  );
}

function StopSign({ x, y, n }: { x: number; y: number; n: number }) {
  return (
    <>
      <path d={`M${x} ${y} v-53`} stroke="#FFF8F4" strokeWidth={3} />
      <circle cx={x} cy={y - 57} r={12} fill="#F2C4CC" />
      <text className="shuttle__sign" x={x} y={y - 52} fontSize={13}>
        {n}
      </text>
    </>
  );
}

function Label({ x, stop, name, sub }: { x: number; stop: 1 | 2 | 3; name: string; sub: string }) {
  return (
    <g textAnchor="middle">
      <text className={`shuttle__place shuttle__place--${stop}`} x={x} y={405}>
        {name.length > 28 ? name.slice(0, 27).trimEnd() + '…' : name}
      </text>
      <text className="shuttle__sub" x={x} y={428}>
        {sub}
      </text>
    </g>
  );
}

export interface SceneStop {
  n: number;
  name: string;
}

/**
 * The shuttle's round trip: guests ride from one or two hotels to the venue, then back again,
 * from a sunny afternoon through sunset into night.
 * Plays only while on screen; on phones the view follows the bus. Motion lives in site.css.
 */
export function ShuttleScene({ stops, venue, pickupLabel, arriveLabel, alt }: { stops: SceneStop[]; venue: string; pickupLabel: string; arriveLabel: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.4 });
  const [first, second] = stops;
  // useId gives ":r0:"; colons don't survive inside url(#…).
  const uid = useId().replace(/:/g, '');
  const moonId = `moon-${uid}`;
  const glowId = `glow-${uid}`;
  return (
    <div ref={ref} className={`shuttle shuttle--stops-${second ? 2 : 1}${visible ? ' is-playing' : ''}`}>
      <svg className="shuttle__svg" role="img" aria-label={alt} viewBox="0 0 1200 440">
        <defs>
          <mask id={moonId}>
            <circle cx="700" cy="74" r="30" fill="#fff" />
            <circle cx="712" cy="66" r="27" fill="#000" />
          </mask>
          <linearGradient id={glowId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.15" stopColor="#F6B39C" stopOpacity={0} />
            <stop offset="0.7" stopColor="#F6B39C" />
          </linearGradient>
        </defs>

        {/* sky: afternoon on the way there, sunset at the venue, night on the way back (site.css) */}
        <rect className="shuttle__sky" width="1200" height="440" />
        <rect className="shuttle__glow" width="1200" height="440" fill={`url(#${glowId})`} />
        <circle className="shuttle__sun" cx="780" cy="82" r="34" />
        <g className="shuttle__day" fill="#FFF8F4">
          <path d="M120 96 a20 20 0 0 1 36 -10 a26 26 0 0 1 46 6 a16 16 0 0 1 4 30 H126 a14 14 0 0 1 -6 -26 Z" />
          <path d="M430 58 a16 16 0 0 1 29 -8 a21 21 0 0 1 37 5 a13 13 0 0 1 3 24 H435 a11 11 0 0 1 -5 -21 Z" opacity={0.8} />
          <path d="M1040 92 a18 18 0 0 1 32 -9 a23 23 0 0 1 41 5 a14 14 0 0 1 4 27 H1046 a12 12 0 0 1 -6 -23 Z" opacity={0.9} />
        </g>
        <g className="shuttle__night">
          {STARS.map(([x, y, r], i) => (
            <circle key={i} className="shuttle__star" style={{ animationDelay: `${-i * 0.7}s` }} cx={x} cy={y} r={r} fill="#FFF8F4" />
          ))}
          <circle cx="700" cy="74" r="30" fill="#FFF8F4" mask={`url(#${moonId})`} />
        </g>
        <path className="shuttle__hill-far" d="M0 300 C160 220 300 270 440 250 S720 200 860 250 S1100 230 1200 270 V440 H0 Z" />
        <path className="shuttle__hill-near" d="M0 330 C200 290 340 320 520 310 S900 280 1200 310 V440 H0 Z" />

        {/* first hotel */}
        <rect className="shuttle__building" x="185" y="140" width="130" height="200" rx="6" />
        <rect x="178" y="132" width="144" height="12" rx="4" fill="#F2C4CC" />
        <rect x="215" y="106" width="70" height="24" rx="5" fill="#F2C4CC" />
        <text className="shuttle__sign" x="250" y="123" fontSize={13} letterSpacing={2}>
          HOTEL
        </text>
        <Windows x={200} y={158} cols={4} rows={5} />

        {/* second hotel */}
        {second && (
          <>
            <rect className="shuttle__building" x="505" y="215" width="190" height="150" rx="6" />
            <path d="M495 217 L600 160 L705 217 Z" fill="#E3A9B5" />
            <circle cx="600" cy="196" r="10" fill="#FFF8F4" />
            <rect x="558" y="228" width="84" height="20" rx="5" fill="#E3A9B5" />
            <text className="shuttle__sign" x="600" y="243" fontSize={12} letterSpacing={2}>
              HOTEL
            </text>
            <Windows x={520} y={258} cols={6} rows={3} />
          </>
        )}

        {/* venue */}
        <path d="M870 332 V218 L965 142 L1060 218 V332 Z" fill="#FFF8F4" />
        <path d="M860 222 L965 138 L1070 222" fill="none" stroke="#F2C4CC" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M942 332 V262 a23 23 0 0 1 46 0 V332 Z" fill="#A8475C" />
        <path d="M890 300 V256 a13 13 0 0 1 26 0 V300 Z M1014 300 V256 a13 13 0 0 1 26 0 V300 Z" fill="#F2C4CC" />
        <path d="M965 214 s-15 -9 -15 -19 a8 8 0 0 1 15 -4 a8 8 0 0 1 15 4 c0 10 -15 19 -15 19 z" fill="#A8475C" />
        <path d="M806 262 Q838 286 870 236 M1060 236 Q1096 288 1130 262" fill="none" stroke="#F2C4CC" strokeWidth={1.5} />
        <path d="M806 350 V260 M1130 345 V260" stroke="#0E1730" strokeWidth={4} />
        {BULBS.map(([x, y], i) => (
          <circle key={i} className="shuttle__star" style={{ animationDelay: `${-i * 0.5}s` }} cx={x} cy={y} r={3.5} fill="#F7DCE0" />
        ))}

        {/* road */}
        <path d={`${ROAD} V460 H-140 Z`} fill="#16223E" />
        <path d={ROAD} fill="none" stroke="#0E1730" strokeWidth={26} transform="translate(0 9)" />
        <path d={ROAD} fill="none" stroke="#F2C4CC" strokeWidth={2} strokeDasharray="14 16" opacity={0.55} transform="translate(0 10)" />

        <StopSign x={338} y={343} n={first.n} />
        <g className="shuttle__wait1">
          <Person x={358} y={345} color="#E3A9B5" dress />
          <Person x={374} y={345} color="#9FB4D6" />
        </g>
        {second && (
          <>
            <StopSign x={716} y={364} n={second.n} />
            <g className="shuttle__wait2">
              <Person x={735} y={364} color="#9FB4D6" />
              <Person x={751} y={362} color="#F2C4CC" dress />
              <Person x={767} y={360} color="#E3A9B5" dress />
            </g>
          </>
        )}
        <g className="shuttle__arrived">
          <Person x={1062} y={335} color="#E3A9B5" dress />
          <Person x={1078} y={335} color="#5E78A8" />
          {second && (
            <>
              <Person x={1096} y={336} color="#F2C4CC" dress />
              <Person x={1112} y={337} color="#5E78A8" />
            </>
          )}
        </g>
        {SPARKS.map(([x, y, size, delay, color], i) => (
          <svg key={i} x={x} y={y} width={size} height={size} viewBox="0 0 24 24" overflow="visible">
            <path className="shuttle__spark" style={{ animationDelay: `${delay}s` }} d={SPARK} fill={color} />
          </svg>
        ))}

        {/* bus, drawn around the point where it touches the road */}
        <g className="shuttle__bus" style={{ offsetPath: `path('${ROAD}')` }}>
          <g className="shuttle__turn">
            <path d="M64 -30 L190 -8 L190 4 L64 -18 Z" fill="#FFF8F4" opacity={0.14} />
            <g className="shuttle__bob">
              <rect x="-66" y="-66" width="132" height="54" rx="14" fill="#FFF8F4" />
              <path d="M-66 -34 H66 V-24 a12 12 0 0 1 -12 12 H-54 a12 12 0 0 1 -12 -12 Z" fill="#F2C4CC" />
              {[-57, -27, 3].map((x) => (
                <rect key={x} x={x} y="-58" width="26" height="20" rx="5" fill="#1C2B4B" />
              ))}
              <path d="M34 -58 H52 a9 9 0 0 1 9 9 V-38 H34 Z" fill="#1C2B4B" />
              <circle cx="47" cy="-45" r="5" fill="#E3A9B5" />
              <path d="M40 -38 a7 6 0 0 1 14 0 z" fill="#9FB4D6" />
              <g className="shuttle__ride1">
                <circle cx="-49" cy="-45" r="5" fill="#FFF8F4" />
                <circle cx="-39" cy="-46" r="5" fill="#E3A9B5" />
              </g>
              {second && (
                <g className="shuttle__ride2">
                  <circle cx="-19" cy="-45" r="5" fill="#F2C4CC" />
                  <circle cx="-9" cy="-46" r="5" fill="#FFF8F4" />
                  <circle cx="16" cy="-45" r="5" fill="#E3A9B5" />
                </g>
              )}
              <text className="shuttle__name" x="0" y="-19" fontSize={15}>
                K &amp; R
              </text>
              <circle cx="62" cy="-25" r="3.5" fill="#FFF8F4" />
            </g>
            {[-36, 36].map((x) => (
              <g key={x} className="shuttle__wheel">
                <circle cx={x} cy="-11" r="11" fill="#0E1730" />
                <circle cx={x} cy="-11" r="5" fill="#F2C4CC" />
                <path d={`M${x} -20 V-2 M${x - 9} -11 H${x + 9}`} stroke="#FFF8F4" strokeWidth={1.6} />
              </g>
            ))}
          </g>
        </g>

        <Label x={250} stop={1} name={first.name} sub={`${pickupLabel} ${first.n}`} />
        {second && <Label x={600} stop={2} name={second.name} sub={`${pickupLabel} ${second.n}`} />}
        <Label x={965} stop={3} name={venue} sub={arriveLabel} />
      </svg>
    </div>
  );
}
