import React, { useMemo, useState } from 'react';
import { StepVisualId } from '../../types';
import {
  Ch5ModuloVsRingVisual,
  Ch6QuorumSimulator,
  Ch7SnowflakeAnatomy,
  Ch9FrontierVisual,
  Ch10ChannelIsolationVisual,
  Ch11FanoutHybridVisual,
  Ch12ChatProtocolsVisual,
  Ch13TrieTopKVisual,
  Ch14DagCdnVisual,
  Ch15DeltaSyncVisual,
  Ch16StudyMatrixVisual,
} from './ExtendedChapterVisuals';

interface ChapterVisualProps {
  visualId: StepVisualId;
}

/* -------------------------------------------------------------------------- */
/* Shared Refactoring.Guru Editorial Interactive Figure Wrapper               */
/* Always renders the flat-vector SVG scene on a crisp pure white plate       */
/* (matching Refactoring.Guru's illustrations even in Dark Mode) + italic     */
/* #999999 figcaption underneath.                                             */
/* -------------------------------------------------------------------------- */
const RgFigureShell: React.FC<{
  controls?: React.ReactNode;
  caption: React.ReactNode;
  children: React.ReactNode;
}> = ({ controls, caption, children }) => (
  <figure className="my-6">
    <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white overflow-hidden">
      {controls && (
        <div className="px-4 py-2.5 border-b border-[#f0f0f0] bg-[#fafafa] flex flex-wrap items-center justify-between gap-2">
          {controls}
        </div>
      )}
      <div className="p-3 sm:p-4 bg-white">{children}</div>
    </div>
    <figcaption className="mt-2 text-center text-[13.5px] italic text-[#999999] leading-snug px-2">
      {caption}
    </figcaption>
  </figure>
);

/* -------------------------------------------------------------------------- */
/* 1. CH 1 — Illustrated SVG Load Balancer & Failover Scene                   */
/* -------------------------------------------------------------------------- */
const Ch1FailoverVisual: React.FC = () => {
  const [server1Down, setServer1Down] = useState(false);

  return (
    <RgFigureShell
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Load Balancer &amp; Failover tự động
          </span>
          <button
            type="button"
            onClick={() => setServer1Down((v) => !v)}
            className={`px-3 py-1 rounded text-xs font-bold text-white transition-colors ${
              server1Down
                ? 'bg-[#45670d] hover:bg-[#3a570b]'
                : 'bg-[#e74c3c] hover:bg-[#d63d2d]'
            }`}
          >
            {server1Down ? '↺ Khôi phục Web Server 1' : '⚡ Thử làm sập Web Server 1'}
          </button>
        </>
      }
      caption={
        server1Down
          ? 'Web Server 1 ngừng hoạt động nhưng hệ thống vẫn chạy bình thường — Load Balancer lập tức dồn 100% lưu lượng sang Web Server 2.'
          : 'Người dùng chỉ kết nối tới Public IP của Load Balancer; các Web Server ẩn an toàn bên trong mạng Private IP.'
      }
    >
      <svg viewBox="0 0 680 250" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* Subtle ground line */}
        <line x1="28" y1="224" x2="652" y2="224" stroke="#e2e8f0" strokeWidth="2" strokeLinecap="round" />

        {/* LEFT: Minimalist Users Queue (Refactoring.Guru characters) */}
        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* User 1 */}
          <circle cx="62" cy="98" r="13" fill="#ffffff" />
          <circle cx="58" cy="96" r="1.4" fill="#2c3e50" stroke="none" />
          <circle cx="66" cy="96" r="1.4" fill="#2c3e50" stroke="none" />
          <path d="M58 102 Q62 105 66 102" strokeWidth="1.6" />
          <path d="M47 148 L51 116 Q62 112 73 116 L77 148 Z" fill="#dfe7ef" />
          <line x1="56" y1="148" x2="54" y2="176" />
          <line x1="68" y1="148" x2="70" y2="176" />

          {/* User 2 (front, mint shirt) */}
          <circle cx="114" cy="102" r="14" fill="#ffffff" />
          <circle cx="110" cy="100" r="1.5" fill="#2c3e50" stroke="none" />
          <circle cx="118" cy="100" r="1.5" fill="#2c3e50" stroke="none" />
          <path d="M110 106 Q114 110 118 106" strokeWidth="1.6" />
          <path d="M98 154 L102 120 Q114 116 126 120 L130 154 Z" fill="#a8e6cf" />
          <line x1="107" y1="154" x2="105" y2="184" />
          <line x1="121" y1="154" x2="123" y2="184" />
        </g>
        <text x="88" y="206" textAnchor="middle" fill="#2c3e50" fontSize="12" fontWeight="700">
          100,000 Users
        </text>
        <text x="88" y="220" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace">
          Public IP
        </text>

        {/* Animated Traffic Arrow: Users -> Load Balancer + Traveling Packets */}
        <path id="ch1-u-lb" d="M144 132 L242 132" stroke="#2c3e50" strokeWidth="2.4" className="rg-flow-dash" />
        <path d="M234 125 L245 132 L234 139" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        {[0, 0.55].map((delay) => (
          <circle key={`u-${delay}`} r="4.2" fill="#e74c3c" stroke="#ffffff" strokeWidth="1.5">
            <animateMotion dur="1.1s" begin={`${delay}s`} repeatCount="indefinite" path="M144 132 L242 132" />
          </circle>
        ))}

        {/* CENTER: Coral-Red Load Balancer Router Box */}
        <g stroke="#2c3e50" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="252" y="76" width="128" height="106" rx="10" fill="#e74c3c" />
          <rect x="264" y="88" width="104" height="58" rx="5" fill="#ffffff" />
          {/* Traffic split schematic inside LB */}
          <circle cx="282" cy="117" r="6" fill="#e74c3c" />
          <path d="M288 117 Q306 117 316 102 L342 102" stroke={server1Down ? '#cbd5e1' : '#45670d'} strokeWidth="2.4" />
          <path d="M288 117 Q306 117 316 132 L342 132" stroke="#45670d" strokeWidth={server1Down ? '3.4' : '2.4'} />
          <circle cx="344" cy="102" r="4" fill={server1Down ? '#e74c3c' : '#a8e6cf'} />
          <circle cx="344" cy="132" r="4" fill="#a8e6cf" />
          {/* Legs */}
          <rect x="274" y="182" width="14" height="16" rx="2" fill="#cbd5e1" />
          <rect x="344" y="182" width="14" height="16" rx="2" fill="#cbd5e1" />
        </g>
        <text x="316" y="166" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="700">
          LOAD BALANCER
        </text>
        <text x="316" y="214" textAnchor="middle" fill="#e74c3c" fontSize="10.5" fontFamily="monospace" fontWeight="700">
          {server1Down ? '0% → S1 | 100% → S2' : '50% → S1 | 50% → S2'}
        </text>

        {/* Arrows: Load Balancer -> Server 1 & Server 2 + Real Motion Packets */}
        {server1Down ? (
          <>
            <path d="M386 112 Q426 88 468 74" stroke="#cbd5e1" strokeWidth="2.2" strokeDasharray="4 4" />
            <circle cx="430" cy="91" r="14" fill="none" stroke="#e74c3c" strokeWidth="1.8" className="rg-pulse-ring" />
            <circle cx="430" cy="91" r="11" fill="#e74c3c" stroke="#2c3e50" strokeWidth="2" />
            <path d="M426 87 L434 95 M434 87 L426 95" stroke="#ffffff" strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <path d="M386 112 Q426 88 474 74" stroke="#45670d" strokeWidth="2.5" className="rg-flow-dash" />
            <path d="M466 69 L477 73 L469 81" stroke="#45670d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle r="4" fill="#45670d" stroke="#ffffff" strokeWidth="1.4">
              <animateMotion dur="1.25s" repeatCount="indefinite" path="M386 112 Q426 88 474 74" />
            </circle>
          </>
        )}

        <path
          d="M386 146 Q426 168 474 176"
          stroke="#45670d"
          strokeWidth={server1Down ? '3.5' : '2.5'}
          className={server1Down ? 'rg-flow-dash-fast' : 'rg-flow-dash'}
        />
        <path d="M467 169 L477 177 L465 182" stroke="#45670d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        {(server1Down ? [0, 0.35, 0.7] : [0.3]).map((delay) => (
          <circle key={`s2-${delay}`} r={server1Down ? '4.6' : '4'} fill="#45670d" stroke="#ffffff" strokeWidth="1.4">
            <animateMotion dur={server1Down ? '0.95s' : '1.25s'} begin={`${delay}s`} repeatCount="indefinite" path="M386 146 Q426 168 474 176" />
          </circle>
        ))}

        {/* RIGHT TOP: Web Server 1 Rack */}
        <g
          transform={server1Down ? 'translate(486, 34) rotate(3)' : 'translate(486, 30)'}
          stroke="#2c3e50"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="0" y="0" width="152" height="74" rx="8" fill={server1Down ? '#f1f5f9' : '#eef7ee'} />
          {/* Rack slots */}
          <rect x="12" y="14" width="66" height="14" rx="3" fill="#ffffff" />
          <rect x="12" y="34" width="66" height="14" rx="3" fill="#ffffff" />
          <circle cx="22" cy="21" r="2.6" fill={server1Down ? '#e74c3c' : '#45670d'} stroke="none" className={server1Down ? undefined : 'rg-led-blink'} />
          <circle cx="22" cy="41" r="2.6" fill={server1Down ? '#cbd5e1' : '#f6c667'} stroke="none" className={server1Down ? undefined : 'rg-led-blink-delay'} />
          <line x1="32" y1="21" x2="68" y2="21" strokeWidth="2" />
          <line x1="32" y1="41" x2="68" y2="41" strokeWidth="2" />
          {/* Status badge */}
          <circle cx="130" cy="24" r="12" fill={server1Down ? '#e74c3c' : '#a8e6cf'} />
          {server1Down ? (
            <path d="M125 19 L135 29 M135 19 L125 29" stroke="#ffffff" strokeWidth="2.4" />
          ) : (
            <path d="M124 24 L128 28 L136 19" stroke="#2c3e50" strokeWidth="2.4" />
          )}
          {/* Smoke puffs when crashed */}
          {server1Down && (
            <g fill="#e2e8f0" stroke="#94a3b8" strokeWidth="1.6">
              <circle cx="100" cy="-8" r="6" />
              <circle cx="112" cy="-14" r="8" />
            </g>
          )}
          <text x="12" y="64" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">
            Web Server 1
          </text>
          <text x="140" y="64" textAnchor="end" fill={server1Down ? '#e74c3c' : '#45670d'} fontSize="10" fontFamily="monospace" fontWeight="700" stroke="none">
            {server1Down ? 'DOWN (0%)' : '50%'}
          </text>
        </g>

        {/* RIGHT BOTTOM: Web Server 2 Rack */}
        <g transform="translate(486, 132)" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="152" height="74" rx="8" fill="#eef7ee" />
          <rect x="12" y="14" width="66" height="14" rx="3" fill="#ffffff" />
          <rect x="12" y="34" width="66" height="14" rx="3" fill="#ffffff" />
          <circle cx="22" cy="21" r="2.6" fill="#45670d" stroke="none" className="rg-led-blink" />
          <circle cx="22" cy="41" r="2.6" fill="#f6c667" stroke="none" className="rg-led-blink-delay" />
          <line x1="32" y1="21" x2="68" y2="21" strokeWidth="2" />
          <line x1="32" y1="41" x2="68" y2="41" strokeWidth="2" />
          <circle cx="130" cy="24" r="12" fill="#a8e6cf" />
          <path d="M124 24 L128 28 L136 19" stroke="#2c3e50" strokeWidth="2.4" />
          <text x="12" y="64" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">
            Web Server 2
          </text>
          <text x="140" y="64" textAnchor="end" fill="#45670d" fontSize="10" fontFamily="monospace" fontWeight="700" stroke="none">
            {server1Down ? '100% ★' : '50%'}
          </text>
        </g>
      </svg>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. CH 1 — Illustrated SVG Cache-Aside (Hit vs Miss) & CDN Hop Scene        */
/* -------------------------------------------------------------------------- */
const Ch1CacheCdnVisual: React.FC = () => {
  const [cacheHit, setCacheHit] = useState(true);

  return (
    <RgFigureShell
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Cache-Aside (Hit vs Miss) &amp; CDN
          </span>
          <div className="inline-flex rounded border border-[#e5e5e5] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCacheHit(true)}
              className={`px-2.5 py-0.5 rounded-sm font-bold transition-colors ${
                cacheHit ? 'bg-[#45670d] text-white' : 'text-[#7f8c8d]'
              }`}
            >
              Cache Hit (~0.5 ms)
            </button>
            <button
              type="button"
              onClick={() => setCacheHit(false)}
              className={`px-2.5 py-0.5 rounded-sm font-bold transition-colors ${
                !cacheHit ? 'bg-[#e74c3c] text-white' : 'text-[#7f8c8d]'
              }`}
            >
              Cache Miss (~30 ms)
            </button>
          </div>
        </>
      }
      caption={
        cacheHit
          ? 'Cache Hit: Redis trả dữ liệu ngay từ RAM trong ~0.5 ms — Database ổ cứng hoàn toàn được nghỉ ngơi (0 truy vấn).'
          : 'Cache Miss: Không có trong Redis → Web Server đọc từ Database ổ cứng (~30 ms) rồi nạp ngược vào Redis cho các lượt đọc sau.'
      }
    >
      <svg viewBox="0 0 680 265" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* TOP SCENE: Web Server -> Redis Cache -> DB Cylinder */}
        {/* 1. Web Server */}
        <g transform="translate(36, 46)" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="116" height="84" rx="8" fill="#eef7ee" />
          <rect x="14" y="16" width="88" height="14" rx="3" fill="#ffffff" />
          <rect x="14" y="36" width="88" height="14" rx="3" fill="#ffffff" />
          <circle cx="24" cy="23" r="2.5" fill="#45670d" stroke="none" />
          <circle cx="24" cy="43" r="2.5" fill="#f6c667" stroke="none" />
          <text x="58" y="72" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">
            Web Server
          </text>
        </g>

        {/* Arrow 1: Web -> Redis + Live Request Packet */}
        <path d="M158 76 L266 76" stroke="#2c3e50" strokeWidth="2.4" className="rg-flow-dash" />
        <path d="M258 70 L269 76 L258 82" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <circle r="4" fill="#2c3e50" stroke="#ffffff" strokeWidth="1.4">
          <animateMotion dur="1.3s" repeatCount="indefinite" path="M158 76 L266 76" />
        </circle>
        <text x="212" y="66" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace">
          1. get(user:42)
        </text>

        {/* Return Arrow on Cache Hit + Fast Green Return Packet */}
        {cacheHit && (
          <>
            <path d="M268 106 L160 106" stroke="#45670d" strokeWidth="2.8" className="rg-flow-dash-fast" />
            <path d="M168 100 L157 106 L168 112" stroke="#45670d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <circle r="4.4" fill="#45670d" stroke="#ffffff" strokeWidth="1.5">
              <animateMotion dur="0.9s" begin="0.4s" repeatCount="indefinite" path="M268 106 L160 106" />
            </circle>
            <text x="212" y="123" textAnchor="middle" fill="#45670d" fontSize="10.5" fontFamily="monospace" fontWeight="700">
              ✓ HIT (~0.5ms)
            </text>
          </>
        )}

        {/* 2. Redis Cache Box with Lightning Bolt */}
        <g transform="translate(274, 42)" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect
            x="0"
            y="0"
            width="132"
            height="92"
            rx="10"
            fill={cacheHit ? '#fef9e7' : '#fef5f4'}
            stroke={cacheHit ? '#45670d' : '#e74c3c'}
            strokeWidth="2.8"
          />
          {/* Lightning bolt icon */}
          <polygon points="68,14 54,40 65,40 61,60 79,33 67,33" fill="#f6c667" stroke="#2c3e50" strokeWidth="2" />
          {/* Hit/Miss Badge */}
          <circle cx="114" cy="18" r="12" fill={cacheHit ? '#a8e6cf' : '#e74c3c'} />
          {cacheHit ? (
            <path d="M108 18 L112 22 L120 14" stroke="#2c3e50" strokeWidth="2.4" />
          ) : (
            <path d="M109 13 L119 23 M119 13 L109 23" stroke="#ffffff" strokeWidth="2.4" />
          )}
          <text x="66" y="79" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">
            Redis Cache (RAM)
          </text>
        </g>

        {/* Arrow 2 on Miss: Redis -> Database Cylinder + Backfill with Motion Packets */}
        {!cacheHit ? (
          <>
            <path d="M412 76 L512 76" stroke="#e74c3c" strokeWidth="2.6" className="rg-flow-dash" />
            <path d="M504 70 L515 76 L504 82" stroke="#e74c3c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle r="4.2" fill="#e74c3c" stroke="#ffffff" strokeWidth="1.4">
              <animateMotion dur="1.4s" repeatCount="indefinite" path="M412 76 L512 76" />
            </circle>
            <text x="462" y="66" textAnchor="middle" fill="#e74c3c" fontSize="10" fontFamily="monospace" fontWeight="700">
              2. MISS → Đọc DB
            </text>
            {/* Backfill arc */}
            <path d="M518 112 Q462 146 410 112" stroke="#f39c12" strokeWidth="2.4" className="rg-flow-dash" />
            <path d="M416 121 L408 111 L421 111" stroke="#f39c12" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <circle r="4.2" fill="#f39c12" stroke="#ffffff" strokeWidth="1.4">
              <animateMotion dur="1.6s" begin="0.7s" repeatCount="indefinite" path="M518 112 Q462 146 410 112" />
            </circle>
            <text x="462" y="144" textAnchor="middle" fill="#b45309" fontSize="10" fontFamily="monospace" fontWeight="700">
              3. Nạp vào Cache
            </text>
          </>
        ) : (
          <path d="M412 88 L512 88" stroke="#e2e8f0" strokeWidth="2" strokeDasharray="4 4" />
        )}

        {/* 3. Database Cylinder Stack */}
        <g
          transform="translate(524, 38)"
          opacity={cacheHit ? 0.45 : 1}
          stroke="#2c3e50"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M10 20 L10 80 A48 14 0 0 0 106 80 L106 20" fill={cacheHit ? '#f1f5f9' : '#dfe7ef'} />
          <ellipse cx="58" cy="20" rx="48" ry="14" fill="#ffffff" />
          <path d="M10 42 A48 14 0 0 0 106 42" fill="none" />
          <path d="M10 62 A48 14 0 0 0 106 62" fill="none" />
          {cacheHit && (
            <text x="92" y="10" fill="#7f8c8d" fontSize="12" fontWeight="700" fontFamily="monospace" stroke="none">
              Zzz
            </text>
          )}
          <text x="58" y="112" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">
            Database (Disk)
          </text>
        </g>

        {/* DIVIDER */}
        <line x1="36" y1="168" x2="644" y2="168" stroke="#eeeeee" strokeWidth="1.5" />

        {/* BOTTOM MINI ILLUSTRATION: CDN Distance Comparison */}
        <text x="36" y="190" fill="#e74c3c" fontSize="10.5" fontFamily="monospace" fontWeight="700">
          KHOẢNG CÁCH CDN (USER TẠI VIỆT NAM TẢI ẢNH TỪ SERVER MỸ)
        </text>
        {/* CDN Row */}
        <text x="36" y="216" fill="#2c3e50" fontSize="11.5" fontWeight="700">
          Có CDN (Singapore)
        </text>
        <rect x="176" y="205" width="390" height="14" rx="7" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1.2" />
        <rect x="176" y="205" width="54" height="14" rx="7" fill="#a8e6cf" stroke="#45670d" strokeWidth="1.6" />
        <text x="644" y="216" textAnchor="end" fill="#45670d" fontSize="11.5" fontFamily="monospace" fontWeight="700">
          ~20 ms
        </text>

        {/* Origin Row */}
        <text x="36" y="244" fill="#2c3e50" fontSize="11.5" fontWeight="700">
          Không CDN (Mỹ)
        </text>
        <rect x="176" y="233" width="390" height="14" rx="7" fill="#f1f5f9" stroke="#e2e8f0" strokeWidth="1.2" />
        <rect x="176" y="233" width="356" height="14" rx="7" fill="#f9d5d1" stroke="#e74c3c" strokeWidth="1.6" />
        <text x="644" y="244" textAnchor="end" fill="#e74c3c" fontSize="11.5" fontFamily="monospace" fontWeight="700">
          ~220 ms
        </text>
      </svg>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. CH 1 — Illustrated SVG Sharding Router (user_id % 4)                    */
/* -------------------------------------------------------------------------- */
const Ch1ShardingVisual: React.FC = () => {
  const [userId, setUserId] = useState(103);
  const shardIdx = ((userId % 4) + 4) % 4;
  const shardCenters = [110, 260, 410, 560];

  return (
    <RgFigureShell
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Database Sharding (user_id % 4)
          </span>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono text-[#7f8c8d]">user_id:</span>
            <input
              type="number"
              min={0}
              max={99999}
              value={userId}
              onChange={(e) => setUserId(Math.max(0, Number(e.target.value)))}
              className="w-20 h-7 px-2 rounded border border-[#d0d5da] bg-white font-mono text-xs font-bold text-[#212529] tabular-nums focus:outline-none focus:border-[#e74c3c]"
            />
            <button
              type="button"
              onClick={() => setUserId((v) => v + 1)}
              className="px-2.5 py-1 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold"
            >
              +1 User
            </button>
          </div>
        </>
      }
      caption={
        <>
          Hàm băm <code>{userId} % 4 = {shardIdx}</code> định tuyến trực tiếp dữ liệu vào <strong>Shard {shardIdx}</strong>, giúp chia tải ghi và dung lượng ổ cứng ra 4 cụm độc lập.
        </>
      }
    >
      <svg viewBox="0 0 670 235" className="w-full h-auto max-w-[670px] mx-auto block" fill="none">
        {/* Top Router Box */}
        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="210" y="16" width="250" height="50" rx="8" fill="#fef5f4" stroke="#e74c3c" />
          <text x="335" y="38" textAnchor="middle" fill="#e74c3c" fontSize="11" fontFamily="monospace" fontWeight="700" stroke="none">
            SHARD ROUTER
          </text>
          <text x="335" y="55" textAnchor="middle" fill="#2c3e50" fontSize="12.5" fontFamily="monospace" fontWeight="700" stroke="none">
            user_id ({userId}) % 4 = Shard {shardIdx}
          </text>
        </g>

        {/* 4 Routing Paths from Router to 4 DB Cylinders */}
        {shardCenters.map((cx, idx) => {
          const active = idx === shardIdx;
          return (
            <g key={idx}>
              <path
                d={`M335 66 Q335 102 ${cx} 126`}
                stroke={active ? '#e74c3c' : '#cbd5e1'}
                strokeWidth={active ? 2.8 : 1.8}
                className={active ? 'rg-flow-dash' : undefined}
                strokeDasharray={active ? undefined : '4 4'}
              />
              {active && (
                <>
                  <path
                    d={`M${cx - 6} 118 L${cx} 129 L${cx + 6} 118`}
                    stroke="#e74c3c"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle r="4.5" fill="#e74c3c" stroke="#ffffff" strokeWidth="1.5">
                    <animateMotion
                      dur="1.15s"
                      repeatCount="indefinite"
                      path={`M335 66 Q335 102 ${cx} 126`}
                    />
                  </circle>
                </>
              )}

              {/* Drawn DB Cylinder */}
              <g
                transform={`translate(${cx - 46}, 134)`}
                opacity={active ? 1 : 0.55}
                stroke="#2c3e50"
                strokeWidth="2.3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M4 14 L4 66 A42 11 0 0 0 88 66 L88 14"
                  fill={active ? '#fef5f4' : '#f1f5f9'}
                  stroke={active ? '#e74c3c' : '#2c3e50'}
                />
                <ellipse
                  cx="46"
                  cy="14"
                  rx="42"
                  ry="11"
                  fill={active ? '#f9d5d1' : '#ffffff'}
                  stroke={active ? '#e74c3c' : '#2c3e50'}
                />
                <text
                  x="46"
                  y="44"
                  textAnchor="middle"
                  fill="#2c3e50"
                  fontSize="12"
                  fontWeight="700"
                  stroke="none"
                >
                  Shard {idx}
                </text>
                <text
                  x="46"
                  y="60"
                  textAnchor="middle"
                  fill={active ? '#e74c3c' : '#7f8c8d'}
                  fontSize="10"
                  fontFamily="monospace"
                  fontWeight="700"
                  stroke="none"
                >
                  {active ? `★ id=${userId}` : `${idx}, ${idx + 4}...`}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. CH 2 — Human-Scale Latency Analogy Plate                                */
/* -------------------------------------------------------------------------- */
const Ch2LatencyScaleVisual: React.FC = () => {
  const rows = [
    { name: 'L1 Cache (CPU)', real: '0.5 ns', human: '0.5 giây (1 cái chớp mắt)', pct: 4, fill: '#a8e6cf', stroke: '#45670d' },
    { name: 'Đọc RAM (Main Memory)', real: '100 ns', human: '1.7 phút (pha tách trà)', pct: 16, fill: '#a8e6cf', stroke: '#45670d' },
    { name: 'Mạng trong cùng Data Center', real: '500 µs', human: '5.8 ngày (nghỉ phép 1 tuần)', pct: 42, fill: '#dfe7ef', stroke: '#2c3e50' },
    { name: 'Tìm dữ liệu ổ cứng (Disk Seek)', real: '10 ms', human: '4 tháng (1 học kỳ đại học)', pct: 72, fill: '#f6c667', stroke: '#b45309' },
    { name: 'Gửi gói tin Mỹ ↔ Châu Âu', real: '150 ms', human: '4.7 năm (học xong Đại học!)', pct: 100, fill: '#f9d5d1', stroke: '#e74c3c' },
  ];

  return (
    <RgFigureShell
      controls={
        <span className="text-xs font-bold text-[#2c3e50]">
          Quy đổi tốc độ phần cứng sang thời gian đời thực (nếu 1 ns = 1 giây)
        </span>
      }
      caption="Đọc dữ liệu từ RAM (Redis) nhanh gấp ~100,000 lần so với tìm kiếm trên ổ đĩa cứng (Disk Seek)."
    >
      <div className="space-y-3 py-1">
        {rows.map((r) => (
          <div key={r.name} className="space-y-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
              <span className="font-bold text-[#212529]">{r.name}</span>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                <span className="text-[#e74c3c] font-bold">{r.real}</span>
                <span className="text-[#999999]">≈</span>
                <span className="text-[#555555]">{r.human}</span>
              </div>
            </div>
            <div className="h-3 w-full bg-[#f5f5f5] rounded-full overflow-hidden border border-[#eeeeee]">
              <div
                className="h-full rounded-full"
                style={{ width: `${r.pct}%`, backgroundColor: r.fill, borderRight: `2px solid ${r.stroke}` }}
              />
            </div>
          </div>
        ))}
      </div>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. CH 2 — SLA Downtime Visual Plate                                        */
/* -------------------------------------------------------------------------- */
const Ch2SlaTwitterVisual: React.FC = () => {
  const slas = [
    { nines: '99%', year: '3.65 ngày / năm', pct: 100, fill: '#f9d5d1', stroke: '#e74c3c' },
    { nines: '99.9%', year: '8.77 giờ / năm', pct: 62, fill: '#f6c667', stroke: '#b45309' },
    { nines: '99.99%', year: '52.6 phút / năm', pct: 34, fill: '#dfe7ef', stroke: '#2c3e50' },
    { nines: '99.999%', year: '5.26 phút / năm', pct: 12, fill: '#a8e6cf', stroke: '#45670d' },
  ];

  return (
    <RgFigureShell
      controls={
        <span className="text-xs font-bold text-[#2c3e50]">
          Thời gian ngừng hoạt động tối đa (Downtime) theo từng mức SLA
        </span>
      }
      caption="Mỗi số 9 thêm vào SLA giảm 10 lần thời gian cho phép sập hệ thống — nhưng chi phí hạ tầng dự phòng tăng theo cấp số nhân."
    >
      <div className="space-y-2.5 py-1">
        {slas.map((s) => (
          <div key={s.nines} className="grid grid-cols-12 items-center gap-2 text-xs">
            <span className="col-span-3 sm:col-span-2 font-mono font-bold text-[#212529] tabular-nums">
              {s.nines}
            </span>
            <div className="col-span-5 sm:col-span-6 h-3 bg-[#f5f5f5] rounded-full overflow-hidden border border-[#eeeeee]">
              <div
                className="h-full rounded-full"
                style={{ width: `${s.pct}%`, backgroundColor: s.fill, borderRight: `2px solid ${s.stroke}` }}
              />
            </div>
            <span className="col-span-4 font-mono text-[11px] font-bold text-[#444444] text-right tabular-nums">
              {s.year}
            </span>
          </div>
        ))}
      </div>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. CH 3 — Proportional 45-Min Timeline Bar                                 */
/* -------------------------------------------------------------------------- */
const Ch3TimelineVisual: React.FC = () => {
  const [selected, setSelected] = useState(0);
  const segs = [
    {
      step: 'Step 1 · Scope',
      min: '3–10p',
      flex: 2,
      bg: '#2c3e50',
      goal: 'Chậm lại và hỏi làm rõ: Tính năng nào cần làm? Bao nhiêu DAU? Mobile hay Web?',
    },
    {
      step: 'Step 2 · High-Level',
      min: '10–15p',
      flex: 3,
      bg: '#45670d',
      goal: 'Vẽ bức tranh tổng thể (Client → LB → API → Cache → DB), chốt API & xin đồng thuận (Buy-in).',
    },
    {
      step: 'Step 3 · Deep Dive',
      min: '10–25p',
      flex: 4,
      bg: '#e74c3c',
      goal: 'Đào sâu đúng 2–3 điểm khó nhất theo gợi ý của interviewer và so sánh Trade-offs.',
    },
    {
      step: 'Step 4 · Wrap Up',
      min: '3–5p',
      flex: 1.3,
      bg: '#d97706',
      goal: 'Chủ động nêu bottlenecks còn lại, Monitoring, xử lý lỗi (Error cases) và hướng scale 10x.',
    },
  ];

  return (
    <RgFigureShell
      controls={
        <span className="text-xs font-bold text-[#2c3e50]">
          Phân bổ thời gian 45 phút phỏng vấn (bấm từng khúc để xem trọng tâm)
        </span>
      }
      caption="Tránh lao vào vẽ giải pháp ngay phút đầu tiên — dành trọn 5–10 phút đầu để chốt phạm vi giúp bạn không thiết kế sai đề."
    >
      <div className="space-y-3">
        <div className="flex rounded overflow-hidden h-12 gap-1">
          {segs.map((seg, i) => (
            <button
              key={seg.step}
              type="button"
              onClick={() => setSelected(i)}
              style={{ flex: seg.flex, backgroundColor: seg.bg }}
              className={`text-white px-2 flex flex-col items-center justify-center text-center rounded transition-opacity ${
                selected === i ? 'opacity-100 ring-2 ring-offset-1 ring-[#2c3e50]' : 'opacity-75 hover:opacity-95'
              }`}
            >
              <span className="text-[11px] font-bold leading-tight truncate max-w-full">
                {seg.step.replace(/^Step \d · /, '')}
              </span>
              <span className="font-mono text-[10px] opacity-90">{seg.min}</span>
            </button>
          ))}
        </div>

        <blockquote className="border-l-[3px] border-dotted border-[#e74c3c] pl-4 py-1 text-[13.5px] text-[#444444]">
          <strong className="text-[#212529]">
            {segs[selected].step} ({segs[selected].min}):
          </strong>{' '}
          {segs[selected].goal}
        </blockquote>
      </div>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. CH 4 — 5 Rate Limiting Algorithms Illustrated SVG Plate                 */
/* -------------------------------------------------------------------------- */
const Ch4FiveAlgosVisual: React.FC = () => (
  <RgFigureShell
    controls={
      <span className="text-xs font-bold text-[#2c3e50]">
        5 Thuật toán Rate Limiting cốt lõi (Hình 4-4 → 4-11 trong sách)
      </span>
    }
    caption="Token Bucket (AWS, Stripe) và Sliding Window Counter (Cloudflare) là 2 lựa chọn phổ biến nhất trong thực tế."
  >
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {/* 1. Token Bucket */}
      <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#212529]">1. Token Bucket</span>
          <span className="font-mono text-[10px] font-bold text-[#45670d]">AWS · Stripe</span>
        </div>
        <svg viewBox="0 0 180 76" className="w-full h-20 bg-white rounded border border-[#f0f0f0]">
          <text x="90" y="13" textAnchor="middle" fill="#e74c3c" fontSize="9" fontFamily="monospace" fontWeight="700">↓ Refill đều đặn</text>
          <path d="M55 18 L60 64 L120 64 L125 18" fill="none" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="76" cy="52" r="7" fill="#f6c667" stroke="#2c3e50" strokeWidth="1.8" />
          <circle cx="92" cy="52" r="7" fill="#f6c667" stroke="#2c3e50" strokeWidth="1.8" />
          <circle cx="108" cy="52" r="7" fill="#f6c667" stroke="#2c3e50" strokeWidth="1.8" />
          <circle cx="84" cy="36" r="7" fill="#a8e6cf" stroke="#2c3e50" strokeWidth="1.8" />
          <text x="155" y="45" textAnchor="middle" fill="#45670d" fontSize="9" fontFamily="monospace" fontWeight="700">→ 1 Req</text>
        </svg>
        <p className="text-[11.5px] text-[#555555] leading-snug">
          Mỗi request rút 1 xu (token). Hết xu → 429. Cho phép <strong>burst ngắn</strong>.
        </p>
      </div>

      {/* 2. Leaking Bucket */}
      <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#212529]">2. Leaking Bucket</span>
          <span className="font-mono text-[10px] font-bold text-[#b45309]">Shopify</span>
        </div>
        <svg viewBox="0 0 180 76" className="w-full h-20 bg-white rounded border border-[#f0f0f0]">
          <text x="90" y="12" textAnchor="middle" fill="#b45309" fontSize="9" fontFamily="monospace" fontWeight="700">↓ Requests vào (FIFO)</text>
          <rect x="48" y="18" width="84" height="32" rx="4" fill="#fef9e7" stroke="#2c3e50" strokeWidth="2" />
          <rect x="55" y="24" width="16" height="20" rx="2" fill="#f6c667" stroke="#2c3e50" strokeWidth="1.5" />
          <rect x="75" y="24" width="16" height="20" rx="2" fill="#f6c667" stroke="#2c3e50" strokeWidth="1.5" />
          <rect x="95" y="24" width="16" height="20" rx="2" fill="#e74c3c" stroke="#2c3e50" strokeWidth="1.5" />
          <text x="90" y="67" textAnchor="middle" fill="#45670d" fontSize="9" fontFamily="monospace" fontWeight="700">↓ Xả đều cố định</text>
        </svg>
        <p className="text-[11.5px] text-[#555555] leading-snug">
          Hàng đợi FIFO xả đều như vòi nước nhỏ giọt. Queue đầy → drop request mới.
        </p>
      </div>

      {/* 3. Fixed Window Counter */}
      <div className="p-3 rounded border border-[#f5c6c1] bg-[#fafafa] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#212529]">3. Fixed Window</span>
          <span className="font-mono text-[10px] font-bold text-[#e74c3c]">Lỗi Spike 2x</span>
        </div>
        <svg viewBox="0 0 180 76" className="w-full h-20 bg-white rounded border border-[#f0f0f0]">
          <line x1="15" y1="58" x2="165" y2="58" stroke="#2c3e50" strokeWidth="2" />
          <line x1="90" y1="14" x2="90" y2="62" stroke="#e74c3c" strokeWidth="2" strokeDasharray="3 2" />
          <rect x="65" y="26" width="22" height="32" rx="2" fill="#f9d5d1" stroke="#e74c3c" strokeWidth="1.6" />
          <rect x="93" y="26" width="22" height="32" rx="2" fill="#f9d5d1" stroke="#e74c3c" strokeWidth="1.6" />
          <text x="50" y="70" textAnchor="middle" fill="#7f8c8d" fontSize="8" fontFamily="monospace">0:00–1:00</text>
          <text x="130" y="70" textAnchor="middle" fill="#7f8c8d" fontSize="8" fontFamily="monospace">1:00–2:00</text>
          <text x="90" y="11" textAnchor="middle" fill="#e74c3c" fontSize="8.5" fontFamily="monospace" fontWeight="700">2× quanh 1:00!</text>
        </svg>
        <p className="text-[11.5px] text-[#555555] leading-snug">
          Gửi sát mốc 0:59 và 1:01 sẽ lọt <strong>gấp đôi</strong> giới hạn trong 2 giây!
        </p>
      </div>

      {/* 4. Sliding Window Log */}
      <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa] space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#212529]">4. Sliding Window Log</span>
          <span className="font-mono text-[10px] font-bold text-[#2c3e50]">Chuẩn 100%</span>
        </div>
        <svg viewBox="0 0 180 60" className="w-full h-16 bg-white rounded border border-[#f0f0f0]">
          <rect x="44" y="14" width="110" height="28" rx="4" fill="#eef7ee" stroke="#2c3e50" strokeWidth="1.8" />
          <circle cx="24" cy="28" r="4" fill="#cbd5e1" />
          <circle cx="62" cy="28" r="4.5" fill="#e74c3c" />
          <circle cx="95" cy="28" r="4.5" fill="#e74c3c" />
          <circle cx="136" cy="28" r="4.5" fill="#e74c3c" />
          <text x="99" y="54" textAnchor="middle" fill="#2c3e50" fontSize="8" fontFamily="monospace">Đếm timestamp trong khung trượt</text>
        </svg>
        <p className="text-[11.5px] text-[#555555] leading-snug">
          Lưu timestamp vào Redis Sorted Set. Chuẩn tuyệt đối nhưng <strong>tốn RAM</strong>.
        </p>
      </div>

      {/* 5. Sliding Window Counter */}
      <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa] space-y-2 sm:col-span-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#212529]">5. Sliding Window Counter (Lai tối ưu)</span>
          <span className="font-mono text-[10px] font-bold text-[#e74c3c]">Cloudflare · 0.003% sai số</span>
        </div>
        <div className="p-2.5 rounded bg-white border border-[#e5e5e5] font-mono text-[11.5px] font-bold text-[#212529]">
          Requests = Current_Window + Previous_Window × (Overlap %)
        </div>
        <p className="text-[11.5px] text-[#555555] leading-snug">
          Kết hợp ưu điểm ít RAM của Fixed Window và độ mượt của Sliding Window: ở giây 18 của phút mới → lấy <strong>70%</strong> số req phút trước + số req phút hiện tại.
        </p>
      </div>
    </div>
  </RgFigureShell>
);

/* -------------------------------------------------------------------------- */
/* 8. CH 4 — Illustrated SVG Race Condition vs Redis Lua Script               */
/* -------------------------------------------------------------------------- */
const Ch4RaceConditionVisual: React.FC = () => (
  <RgFigureShell
    controls={
      <span className="text-xs font-bold text-[#2c3e50]">
        So sánh trực quan: Lỗi Race Condition vs Redis Lua Script (Atomic)
      </span>
    }
    caption="Không dùng Distributed Lock vì sẽ làm nghẽn độ trễ — luôn dùng Redis Lua Script để gom Read + Check + Increment thành 1 thao tác nguyên tử."
  >
    <svg viewBox="0 0 680 200" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
      {/* Divider */}
      <line x1="340" y1="16" x2="340" y2="188" stroke="#eeeeee" strokeWidth="2" strokeDasharray="5 4" />

      {/* LEFT SIDE: Race Condition */}
      <text x="170" y="24" textAnchor="middle" fill="#e74c3c" fontSize="11.5" fontFamily="monospace" fontWeight="700">
        ✕ RACE CONDITION (KHÔNG ATOMIC)
      </text>
      <g stroke="#2c3e50" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Req A & Req B */}
        <rect x="24" y="48" width="76" height="32" rx="6" fill="#dfe7ef" />
        <text x="62" y="68" textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">Req A</text>
        <rect x="24" y="122" width="76" height="32" rx="6" fill="#f6c667" />
        <text x="62" y="142" textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">Req B</text>

        {/* Both read counter=3 */}
        <path d="M104 64 L190 92" stroke="#e74c3c" strokeWidth="2.2" strokeDasharray="4 3" />
        <path d="M104 138 L190 108" stroke="#e74c3c" strokeWidth="2.2" strokeDasharray="4 3" />

        {/* Shared Redis counter box */}
        <rect x="196" y="66" width="122" height="68" rx="8" fill="#fef5f4" stroke="#e74c3c" strokeWidth="2.5" />
        <text x="257" y="92" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace" stroke="none">
          Đều đọc = 3
        </text>
        <text x="257" y="116" textAnchor="middle" fill="#e74c3c" fontSize="13" fontFamily="monospace" fontWeight="700" stroke="none">
          Ghi đè: 4 (Sai!)
        </text>
      </g>
      <text x="170" y="180" textAnchor="middle" fill="#7f8c8d" fontSize="11">
        Cả 2 cùng đọc 3 rồi ghi 4 (đáng lẽ là 5)
      </text>

      {/* RIGHT SIDE: Redis Lua Atomic */}
      <text x="510" y="24" textAnchor="middle" fill="#45670d" fontSize="11.5" fontFamily="monospace" fontWeight="700">
        ✓ REDIS LUA SCRIPT (NGUYÊN TỬ)
      </text>
      <g stroke="#2c3e50" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        {/* Queued Req A -> Req B */}
        <rect x="366" y="48" width="76" height="32" rx="6" fill="#dfe7ef" />
        <text x="404" y="68" textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">1. Req A</text>
        <rect x="366" y="122" width="76" height="32" rx="6" fill="#f6c667" />
        <text x="404" y="142" textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">2. Req B</text>

        <path d="M446 64 L528 84" stroke="#45670d" strokeWidth="2.4" className="rg-flow-dash" />
        <path d="M446 138 L528 118" stroke="#45670d" strokeWidth="2.4" className="rg-flow-dash" />

        {/* Atomic Turnstile Box */}
        <rect x="534" y="58" width="124" height="84" rx="8" fill="#eef7ee" stroke="#45670d" strokeWidth="2.5" />
        <text x="596" y="84" textAnchor="middle" fill="#2c3e50" fontSize="10.5" fontFamily="monospace" fontWeight="700" stroke="none">
          A: 3 → 4
        </text>
        <text x="596" y="106" textAnchor="middle" fill="#45670d" fontSize="10.5" fontFamily="monospace" fontWeight="700" stroke="none">
          B: 4 → 5 ✓
        </text>
        <text x="596" y="128" textAnchor="middle" fill="#7f8c8d" fontSize="9.5" fontFamily="monospace" stroke="none">
          Đơn luồng Atomic
        </text>
      </g>
      <text x="510" y="180" textAnchor="middle" fill="#7f8c8d" fontSize="11">
        Xếp hàng xử lý trọn vẹn từng lệnh, siêu nhanh!
      </text>
    </svg>
  </RgFigureShell>
);

/* -------------------------------------------------------------------------- */
/* 9. CH 8 — Illustrated SVG 301 vs 302 Two-Click Comparison                  */
/* -------------------------------------------------------------------------- */
const Ch8Redirect301vs302Visual: React.FC = () => {
  const [clickNum, setClickNum] = useState<1 | 2>(2);

  return (
    <RgFigureShell
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: So sánh HTTP 301 vs 302 ở Click 1 &amp; Click 2
          </span>
          <div className="inline-flex rounded border border-[#e5e5e5] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setClickNum(1)}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${
                clickNum === 1 ? 'bg-[#2c3e50] text-white' : 'text-[#7f8c8d]'
              }`}
            >
              Lần Click 1
            </button>
            <button
              type="button"
              onClick={() => setClickNum(2)}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${
                clickNum === 2 ? 'bg-[#e74c3c] text-white' : 'text-[#7f8c8d]'
              }`}
            >
              Lần Click 2 (Khác biệt!)
            </button>
          </div>
        </>
      }
      caption={
        clickNum === 2
          ? 'Ở lần click thứ 2: HTTP 301 đi thẳng tới trang đích (giảm tải server), còn HTTP 302 quay lại TinyURL để đếm Click Analytics.'
          : 'Ở lần click đầu tiên: Cả 301 và 302 đều hỏi TinyURL Server để lấy URL gốc.'
      }
    >
      <svg viewBox="0 0 680 256" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* ROW 1: HTTP 301 */}
        <text x="20" y="22" fill="#45670d" fontSize="11.5" fontFamily="monospace" fontWeight="700">
          HTTP 301 (PERMANENT) — TRÌNH DUYỆT CACHE LẠI
        </text>
        <g stroke="#2c3e50" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="78" width="112" height="44" rx="6" fill="#dfe7ef" />
          <text x="76" y="104" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">Browser</text>

          <rect x="278" y="78" width="124" height="44" rx="6" fill={clickNum === 2 ? '#f8f9fa' : '#fef5f4'} opacity={clickNum === 2 ? 0.45 : 1} />
          <text x="340" y="104" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">TinyURL Server</text>

          <rect x="548" y="78" width="112" height="44" rx="6" fill="#eef7ee" />
          <text x="604" y="104" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">Trang đích</text>
        </g>

        {clickNum === 1 ? (
          <>
            <path d="M136 100 L272 100" stroke="#2c3e50" strokeWidth="2.4" className="rg-flow-dash" />
            <path d="M264 94 L274 100 L264 106" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M406 100 L542 100" stroke="#45670d" strokeWidth="2.4" className="rg-flow-dash" />
            <path d="M534 94 L544 100 L534 106" stroke="#45670d" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </>
        ) : (
          <>
            <path d="M132 82 Q340 28 544 82" stroke="#45670d" strokeWidth="2.8" className="rg-flow-dash" />
            <path d="M535 74 L546 83 L533 86" stroke="#45670d" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="196" y="42" width="288" height="22" rx="11" fill="#eef7ee" stroke="#45670d" strokeWidth="1.5" />
            <text x="340" y="56.5" textAnchor="middle" fill="#45670d" fontSize="10.5" fontFamily="monospace" fontWeight="700">
              ✓ Bỏ qua TinyURL — Đi thẳng từ Cache!
            </text>
          </>
        )}

        <line x1="20" y1="146" x2="660" y2="146" stroke="#eeeeee" strokeWidth="1.5" />

        {/* ROW 2: HTTP 302 */}
        <text x="20" y="172" fill="#e74c3c" fontSize="11.5" fontFamily="monospace" fontWeight="700">
          HTTP 302 (TEMPORARY) — LUÔN ĐI QUA TINYURL ĐỂ ĐẾM CLICK
        </text>
        <g stroke="#2c3e50" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="190" width="112" height="44" rx="6" fill="#dfe7ef" />
          <text x="76" y="216" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">Browser</text>

          <rect x="278" y="190" width="124" height="44" rx="6" fill="#fef5f4" stroke="#e74c3c" strokeWidth="2.4" />
          <text x="340" y="210" textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700" stroke="none">TinyURL Server</text>
          <text x="340" y="226" textAnchor="middle" fill="#e74c3c" fontSize="10" fontFamily="monospace" fontWeight="700" stroke="none">
            +1 Click Analytics
          </text>

          <rect x="548" y="190" width="112" height="44" rx="6" fill="#eef7ee" />
          <text x="604" y="216" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">Trang đích</text>
        </g>
        <path d="M136 212 L272 212" stroke="#e74c3c" strokeWidth="2.6" className="rg-flow-dash" />
        <path d="M264 206 L274 212 L264 218" stroke="#e74c3c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M406 212 L542 212" stroke="#e74c3c" strokeWidth="2.6" className="rg-flow-dash" />
        <path d="M534 206 L544 212 L534 218" stroke="#e74c3c" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. CH 8 — Interactive Base 62 Step-by-Step Converter (Alex Xu Fig 8-6)    */
/* -------------------------------------------------------------------------- */
const BASE62_CHARS = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

const Ch8Base62StepperVisual: React.FC = () => {
  const [inputNum, setInputNum] = useState('11157');

  const conversion = useMemo(() => {
    let n: bigint;
    try {
      const cleaned = inputNum.replace(/[^0-9]/g, '');
      n = cleaned ? BigInt(cleaned) : 0n;
    } catch {
      n = 0n;
    }
    if (n === 0n) {
      return {
        steps: [{ dividend: '0', quotient: '0', remainder: 0, char: '0' }],
        result: '0',
      };
    }
    const steps: { dividend: string; quotient: string; remainder: number; char: string }[] = [];
    let curr = n;
    let guard = 0;
    while (curr > 0n && guard < 15) {
      const rem = Number(curr % 62n);
      const q = curr / 62n;
      steps.push({
        dividend: curr.toString(),
        quotient: q.toString(),
        remainder: rem,
        char: BASE62_CHARS[rem],
      });
      curr = q;
      guard++;
    }
    const result = steps
      .map((s) => s.char)
      .reverse()
      .join('');
    return { steps, result };
  }, [inputNum]);

  return (
    <RgFigureShell
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Phép đổi cơ số Base 62 (Hình 8-6 trong sách)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setInputNum('11157')}
              className="px-2 py-0.5 rounded border border-[#e5e5e5] bg-white font-mono text-[11px] font-bold text-[#444444] hover:border-[#e74c3c]"
            >
              Mẫu: 11157
            </button>
            <button
              type="button"
              onClick={() => setInputNum('2009215674938')}
              className="px-2 py-0.5 rounded border border-[#e5e5e5] bg-white font-mono text-[11px] font-bold text-[#444444] hover:border-[#e74c3c]"
            >
              Mẫu sách: 2009215674938
            </button>
          </div>
        </>
      }
      caption={
        <>
          Đọc ngược cột <strong>Ký tự Base 62</strong> từ dưới lên trên thu được mã <code>{conversion.result}</code> — hoàn toàn không bao giờ trùng lặp (0 collision).
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="font-mono text-xs text-[#7f8c8d]">Unique ID (Base 10):</label>
          <input
            type="text"
            value={inputNum}
            onChange={(e) => setInputNum(e.target.value.replace(/[^0-9]/g, '').slice(0, 18))}
            className="h-8 px-2.5 rounded border border-[#d0d5da] bg-[#fafafa] font-mono text-xs font-bold text-[#212529] w-44 tabular-nums focus:outline-none focus:border-[#e74c3c]"
          />
          <span className="font-mono text-xs text-[#999999]">→</span>
          <div className="px-3 py-1 rounded bg-[#eef7ee] border border-[#45670d]/40 font-mono text-xs font-bold text-[#45670d]">
            https://tinyurl.com/{conversion.result}
          </div>
        </div>

        <div className="overflow-x-auto border border-[#eeeeee] rounded">
          <table className="w-full text-left font-mono text-[11.5px] tabular-nums">
            <thead>
              <tr className="bg-[#fafafa] border-b border-[#eeeeee] text-[#7f8c8d]">
                <th className="py-1.5 px-3">Phép chia cho 62</th>
                <th className="py-1.5 px-3">Thương</th>
                <th className="py-1.5 px-3">Số dư (0–61)</th>
                <th className="py-1.5 px-3">Ký tự Base 62</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0f0f0]">
              {conversion.steps.map((st, idx) => (
                <tr key={idx}>
                  <td className="py-1.5 px-3 text-[#444444]">{st.dividend} ÷ 62</td>
                  <td className="py-1.5 px-3 text-[#7f8c8d]">{st.quotient}</td>
                  <td className="py-1.5 px-3 text-[#e74c3c] font-bold">{st.remainder}</td>
                  <td className="py-1.5 px-3 font-bold text-[#45670d]">&lsquo;{st.char}&rsquo;</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </RgFigureShell>
  );
};

/* -------------------------------------------------------------------------- */
/* 11. CH 8 — Illustrated SVG Hash + Collision + Bloom Filter Pipeline        */
/* -------------------------------------------------------------------------- */
const Ch8HashCollisionVisual: React.FC = () => (
  <RgFigureShell
    controls={
      <span className="text-xs font-bold text-[#2c3e50]">
        Quy trình xử lý trùng mã (Hash + Collision Resolution + Bloom Filter)
      </span>
    }
    caption="Dùng Bloom Filter trong RAM để kiểm tra nhanh xem mã ngắn đã tồn tại hay chưa trước khi chạm vào ổ đĩa Database."
  >
    <svg viewBox="0 0 680 175" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
      <g stroke="#2c3e50" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
        {/* Step 1: Hash */}
        <rect x="20" y="54" width="128" height="58" rx="8" fill="#dfe7ef" />
        <text x="84" y="79" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">1. Băm MD5</text>
        <text x="84" y="96" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace" stroke="none">Lấy 7 ký tự đầu</text>

        {/* Arrow 1->2 */}
        <path d="M152 83 L194 83" strokeWidth="2.3" className="rg-flow-dash" />
        <path d="M187 77 L196 83 L187 89" />

        {/* Step 2: Bloom Filter */}
        <rect x="200" y="54" width="142" height="58" rx="8" fill="#fef9e7" stroke="#d97706" />
        <text x="271" y="79" textAnchor="middle" fill="#b45309" fontSize="11.5" fontWeight="700" stroke="none">2. Bloom Filter</text>
        <text x="271" y="96" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace" stroke="none">Trùng trong DB?</text>

        {/* Collision Loop Back */}
        <path d="M271 54 Q271 14 176 14 Q84 14 84 48" stroke="#e74c3c" strokeWidth="2.3" className="rg-flow-dash" />
        <path d="M78 41 L84 51 L90 41" stroke="#e74c3c" strokeWidth="2.3" />
        <rect x="112" y="4" width="130" height="20" rx="10" fill="#fef5f4" stroke="#e74c3c" strokeWidth="1.6" />
        <text x="177" y="17" textAnchor="middle" fill="#e74c3c" fontSize="9.5" fontFamily="monospace" fontWeight="700" stroke="none">
          Trùng! + salt → Băm lại
        </text>

        {/* Arrow 2->3 (No collision) */}
        <path d="M346 83 L406 83" stroke="#45670d" strokeWidth="2.4" className="rg-flow-dash" />
        <path d="M398 77 L408 83 L398 89" stroke="#45670d" />
        <text x="376" y="74" textAnchor="middle" fill="#45670d" fontSize="9.5" fontFamily="monospace" fontWeight="700" stroke="none">
          Không!
        </text>

        {/* Step 3: Save DB Cylinder */}
        <rect x="414" y="54" width="110" height="58" rx="8" fill="#eef7ee" stroke="#45670d" />
        <text x="469" y="79" textAnchor="middle" fill="#45670d" fontSize="11.5" fontWeight="700" stroke="none">3. Lưu DB</text>
        <text x="469" y="96" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace" stroke="none">&lt;short, long&gt;</text>

        {/* Arrow 3->4 */}
        <path d="M528 83 L556 83" stroke="#45670d" strokeWidth="2.3" />
        <path d="M550 77 L559 83 L550 89" stroke="#45670d" />

        {/* Step 4: Return */}
        <rect x="564" y="54" width="96" height="58" rx="8" fill="#e74c3c" stroke="#2c3e50" />
        <text x="612" y="80" textAnchor="middle" fill="#ffffff" fontSize="11.5" fontWeight="700" stroke="none">4. Trả về</text>
        <text x="612" y="97" textAnchor="middle" fill="#fef5f4" fontSize="10" fontFamily="monospace" stroke="none">/zn9edcu</text>
      </g>
    </svg>
  </RgFigureShell>
);

export const ChapterVisual: React.FC<ChapterVisualProps> = ({ visualId }) => {
  switch (visualId) {
    case 'ch1-failover':
      return <Ch1FailoverVisual />;
    case 'ch1-cache-cdn':
      return <Ch1CacheCdnVisual />;
    case 'ch1-stateless-sharding':
      return <Ch1ShardingVisual />;
    case 'ch2-latency-scale':
      return <Ch2LatencyScaleVisual />;
    case 'ch2-sla-twitter':
      return <Ch2SlaTwitterVisual />;
    case 'ch3-timeline-dialogue':
      return <Ch3TimelineVisual />;
    case 'ch4-five-algos':
      return <Ch4FiveAlgosVisual />;
    case 'ch4-race-condition':
      return <Ch4RaceConditionVisual />;
    case 'ch5-modulo-vs-ring':
      return <Ch5ModuloVsRingVisual />;
    case 'ch6-quorum-simulator':
      return <Ch6QuorumSimulator />;
    case 'ch7-snowflake-anatomy':
      return <Ch7SnowflakeAnatomy />;
    case 'ch8-301-vs-302':
      return <Ch8Redirect301vs302Visual />;
    case 'ch8-base62-stepper':
      return <Ch8Base62StepperVisual />;
    case 'ch8-hash-collision':
      return <Ch8HashCollisionVisual />;
    case 'ch9-frontier-queues':
      return <Ch9FrontierVisual />;
    case 'ch10-channel-isolation':
      return <Ch10ChannelIsolationVisual />;
    case 'ch11-fanout-hybrid':
      return <Ch11FanoutHybridVisual />;
    case 'ch12-chat-protocols':
      return <Ch12ChatProtocolsVisual />;
    case 'ch13-trie-topk':
      return <Ch13TrieTopKVisual />;
    case 'ch14-dag-cdn':
      return <Ch14DagCdnVisual />;
    case 'ch15-delta-sync':
      return <Ch15DeltaSyncVisual />;
    case 'ch16-study-matrix':
      return <Ch16StudyMatrixVisual />;
    default:
      return null;
  }
};
