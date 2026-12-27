import React, { useMemo, useState } from 'react';

/* Shared Refactoring.Guru Pure-White Editorial Book Plate Wrapper */
const RgPlate: React.FC<{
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
/* CH 5 — Modulo vs Consistent Hashing Ring Illustrated SVG Comparison        */
/* -------------------------------------------------------------------------- */
export const Ch5ModuloVsRingVisual: React.FC = () => {
  const [serverCount, setServerCount] = useState<3 | 4>(3);

  const keys = [
    { name: 'user_1', hash: 17, angle: 28 },
    { name: 'user_2', hash: 29, angle: 74 },
    { name: 'sess_8', hash: 42, angle: 112 },
    { name: 'cart_9', hash: 55, angle: 158 },
    { name: 'img_40', hash: 68, angle: 205 },
    { name: 'feed_1', hash: 73, angle: 248 },
    { name: 'tok_77', hash: 86, angle: 296 },
    { name: 'post_5', hash: 91, angle: 340 },
  ];

  const baseRing = [
    { id: 'S0', angle: 0 },
    { id: 'S1', angle: 120 },
    { id: 'S2', angle: 240 },
  ];
  const activeRing =
    serverCount === 3 ? baseRing : [...baseRing, { id: 'S3', angle: 60 }].sort((a, b) => a.angle - b.angle);

  const owner = (ang: number, list: { id: string; angle: number }[]) =>
    (list.find((s) => s.angle >= ang) ?? list[0]).id;

  const modMoved = keys.filter((k) => k.hash % 3 !== k.hash % serverCount).length;
  const ringMoved = keys.filter((k) => owner(k.angle, baseRing) !== owner(k.angle, activeRing)).length;

  const polar = (cx: number, cy: number, r: number, deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Modulo (%) vs Consistent Hashing Ring
          </span>
          <div className="inline-flex rounded border border-[#e5e5e5] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setServerCount(3)}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${
                serverCount === 3 ? 'bg-[#2c3e50] text-white' : 'text-[#7f8c8d]'
              }`}
            >
              3 Servers
            </button>
            <button
              type="button"
              onClick={() => setServerCount(4)}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${
                serverCount === 4 ? 'bg-[#e74c3c] text-white' : 'text-[#7f8c8d]'
              }`}
            >
              + Thêm Server S3
            </button>
          </div>
        </>
      }
      caption={
        serverCount === 4
          ? `Khi thêm Server S3: Modulo xáo trộn ${modMoved}/8 keys (${Math.round((modMoved / 8) * 100)}%) gây bão Cache Miss, còn Consistent Hashing chỉ di chuyển đúng ${ringMoved}/8 key liền kề!`
          : 'Bấm "+ Thêm Server S3" để thấy trực quan cách Consistent Hashing giữ nguyên hầu hết các key trên vòng tròn.'
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        {/* Left: Modulo list */}
        <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#212529]">hash(key) % {serverCount}</span>
            <span className={`font-mono text-[11px] font-bold ${modMoved > 0 ? 'text-[#e74c3c]' : 'text-[#45670d]'}`}>
              Đổi chỗ: {modMoved}/8 ({Math.round((modMoved / 8) * 100)}%)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
            {keys.map((k) => {
              const changed = k.hash % 3 !== k.hash % serverCount;
              return (
                <div
                  key={k.name}
                  className={`px-2 py-1.5 rounded border flex justify-between ${
                    changed
                      ? 'border-[#e74c3c] bg-[#fef5f4] text-[#e74c3c] font-bold'
                      : 'border-[#e5e5e5] bg-white text-[#444444]'
                  }`}
                >
                  <span>{k.name}</span>
                  <span>→ S{k.hash % serverCount}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Drawn SVG Hash Ring */}
        <div className="flex flex-col items-center">
          <div className="flex items-center justify-between w-full px-2 mb-1">
            <span className="text-xs font-bold text-[#212529]">Consistent Hashing Ring</span>
            <span className="font-mono text-[11px] font-bold text-[#45670d]">
              Đổi chỗ: {ringMoved}/8 ({Math.round((ringMoved / 8) * 100)}%)
            </span>
          </div>
          <svg viewBox="0 0 280 215" className="w-full max-w-[270px] h-auto" fill="none">
            <circle cx="140" cy="108" r="76" stroke="#2c3e50" strokeWidth="2.4" strokeDasharray="6 4" />
            <text x="140" y="106" textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700">
              Clockwise →
            </text>
            <text x="140" y="121" textAnchor="middle" fill="#7f8c8d" fontSize="9.5" fontFamily="monospace">
              {serverCount} Servers
            </text>

            {/* Keys on ring */}
            {keys.map((k) => {
              const pt = polar(140, 108, 76, k.angle);
              const changed = owner(k.angle, baseRing) !== owner(k.angle, activeRing);
              return (
                <circle
                  key={k.name}
                  cx={pt.x}
                  cy={pt.y}
                  r={changed ? 6 : 4.2}
                  fill={changed ? '#f6c667' : '#a8e6cf'}
                  stroke="#2c3e50"
                  strokeWidth="1.8"
                />
              );
            })}

            {/* Server Towers on ring */}
            {activeRing.map((s) => {
              const pt = polar(140, 108, 76, s.angle);
              const isNew = s.id === 'S3';
              return (
                <g key={s.id} transform={`translate(${pt.x - 14}, ${pt.y - 14})`} stroke="#2c3e50" strokeWidth="2">
                  <rect x="0" y="0" width="28" height="28" rx="5" fill={isNew ? '#e74c3c' : '#dfe7ef'} />
                  <text
                    x="14"
                    y="18"
                    textAnchor="middle"
                    fill={isNew ? '#ffffff' : '#2c3e50'}
                    fontSize="10.5"
                    fontFamily="monospace"
                    fontWeight="700"
                    stroke="none"
                  >
                    {s.id}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 6 — Illustrated SVG Quorum Vaults (N, W, R) Simulator                   */
/* -------------------------------------------------------------------------- */
export const Ch6QuorumSimulator: React.FC = () => {
  const [n, setN] = useState(3);
  const [w, setW] = useState(2);
  const [r, setR] = useState(2);

  const handleSetN = (nextN: number) => {
    setN(nextN);
    setW((prev) => Math.min(prev, nextN));
    setR((prev) => Math.min(prev, nextN));
  };

  const strong = w + r > n;
  const overlapCount = Math.max(0, w + r - n);

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Quorum Consensus (W + R &gt; N)
          </span>
          <span
            className={`font-mono text-[11px] font-bold px-2.5 py-0.5 rounded tabular-nums ${
              strong ? 'bg-[#eef7ee] text-[#45670d]' : 'bg-[#fef5f4] text-[#e74c3c]'
            }`}
          >
            W({w}) + R({r}) = {w + r} {strong ? '>' : '≤'} N({n}) ·{' '}
            {strong ? 'STRONG ✓' : 'STALE READ ✕'}
          </span>
        </>
      }
      caption={
        strong
          ? `Có ${overlapCount} tủ kho giao nhau giữa tập Ghi (đỏ) và tập Đọc (xanh) — chắc chắn nhận được phiên bản dữ liệu mới nhất v2!`
          : `Không có tủ kho nào giao nhau: client có thể đọc trúng ${r} tủ chưa kịp đồng bộ (v1 cũ). Tăng W hoặc R để W + R > ${n}.`
      }
    >
      <div className="space-y-4">
        {/* Compact Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-2.5 rounded border border-[#eeeeee] bg-[#fafafa]">
            <div className="flex justify-between font-bold text-[#212529] mb-1">
              <span>Tổng tủ sao lưu (N)</span>
              <span className="font-mono text-[#e74c3c]">{n}</span>
            </div>
            <div className="flex gap-1">
              {[3, 4, 5].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => handleSetN(val)}
                  className={`flex-1 py-1 rounded font-mono font-bold ${
                    n === val ? 'bg-[#2c3e50] text-white' : 'bg-white border border-[#e5e5e5] text-[#7f8c8d]'
                  }`}
                >
                  {val}
                </button>
              ))}
            </div>
          </div>
          <div className="p-2.5 rounded border border-[#eeeeee] bg-[#fafafa]">
            <div className="flex justify-between font-bold text-[#212529] mb-1">
              <span>Write Quorum (W)</span>
              <span className="font-mono text-[#e74c3c]">{w}</span>
            </div>
            <input type="range" min={1} max={n} value={w} onChange={(e) => setW(Number(e.target.value))} className="w-full" />
          </div>
          <div className="p-2.5 rounded border border-[#eeeeee] bg-[#fafafa]">
            <div className="flex justify-between font-bold text-[#212529] mb-1">
              <span>Read Quorum (R)</span>
              <span className="font-mono text-[#45670d]">{r}</span>
            </div>
            <input type="range" min={1} max={n} value={r} onChange={(e) => setR(Number(e.target.value))} className="w-full" />
          </div>
        </div>

        {/* Drawn SVG Safe Vaults */}
        <svg viewBox="0 0 660 155" className="w-full h-auto max-w-[660px] mx-auto block" fill="none">
          {Array.from({ length: n }).map((_, idx) => {
            const spacing = 620 / n;
            const cx = 20 + spacing * idx + spacing / 2;
            const inWrite = idx < w;
            const inRead = idx >= n - r;
            const overlap = inWrite && inRead;
            const bodyFill = overlap ? '#fef5f4' : inWrite ? '#fef9e7' : inRead ? '#eef7ee' : '#f1f5f9';
            const bodyStroke = overlap ? '#e74c3c' : inWrite ? '#d97706' : inRead ? '#45670d' : '#94a3b8';

            return (
              <g key={idx} transform={`translate(${cx - 46}, 20)`} stroke="#2c3e50" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                {/* Vault Safe Box */}
                <rect x="6" y="14" width="80" height="82" rx="8" fill={bodyFill} stroke={bodyStroke} strokeWidth={overlap ? 3 : 2.3} />
                {/* Vault Safe Dial */}
                <circle cx="34" cy="48" r="12" fill="#ffffff" />
                <circle cx="34" cy="48" r="4" fill={bodyStroke} stroke="none" />
                {/* Handle */}
                <line x1="56" y1="44" x2="72" y2="44" strokeWidth="3" />
                {/* Feet */}
                <rect x="16" y="96" width="12" height="8" rx="2" fill="#cbd5e1" />
                <rect x="64" y="96" width="12" height="8" rx="2" fill="#cbd5e1" />
                {/* Top W / R badges */}
                {inWrite && (
                  <g>
                    <rect x="2" y="-2" width="40" height="19" rx="9" fill="#e74c3c" stroke="#2c3e50" strokeWidth="1.6" />
                    <text x="22" y="11" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontFamily="monospace" fontWeight="700" stroke="none">
                      W:v2
                    </text>
                  </g>
                )}
                {inRead && (
                  <g>
                    <rect x="50" y="-2" width="40" height="19" rx="9" fill="#45670d" stroke="#2c3e50" strokeWidth="1.6" />
                    <text x="70" y="11" textAnchor="middle" fill="#ffffff" fontSize="9.5" fontFamily="monospace" fontWeight="700" stroke="none">
                      ĐỌC
                    </text>
                  </g>
                )}
                {/* Label */}
                <text x="46" y="84" textAnchor="middle" fill="#2c3e50" fontSize="10.5" fontWeight="700" stroke="none">
                  {overlap ? '★ GIAO NHAU' : inWrite ? 'Bản v2' : 'Bản v1 cũ'}
                </text>
                <text x="46" y="124" textAnchor="middle" fill="#7f8c8d" fontSize="11" fontFamily="monospace" fontWeight="700" stroke="none">
                  Vault {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 7 — Interactive 64-Bit Twitter Snowflake Anatomy Inspector              */
/* -------------------------------------------------------------------------- */
export const Ch7SnowflakeAnatomy: React.FC = () => {
  const [seq, setSeq] = useState(0);
  const [dc, setDc] = useState(5);
  const [machine, setMachine] = useState(12);
  const [selectedPart, setSelectedPart] = useState<'sign' | 'ts' | 'dc' | 'mac' | 'seq'>('ts');
  const [msOffset, setMsOffset] = useState(419825104210);

  const snowflakeId = useMemo(() => {
    const id = (BigInt(msOffset) << 22n) | (BigInt(dc) << 17n) | (BigInt(machine) << 12n) | BigInt(seq);
    return id.toString();
  }, [msOffset, dc, machine, seq]);

  const segments = [
    { id: 'sign' as const, label: 'Sign', bits: '1b', width: 'w-[7%]', bg: '#dfe7ef', text: '#2c3e50', val: '0', desc: 'Luôn bằng 0 để đảm bảo ID là số nguyên dương 64-bit.' },
    { id: 'ts' as const, label: 'Timestamp', bits: '41b', width: 'w-[44%]', bg: '#e74c3c', text: '#ffffff', val: `${msOffset} ms`, desc: 'Số millisecond kể từ Epoch (~69 năm). Đặt ở đầu giúp ID tự tăng dần theo thời gian!' },
    { id: 'dc' as const, label: 'DC', bits: '5b', width: 'w-[14%]', bg: '#f6c667', text: '#2c3e50', val: `${dc}`, desc: 'Datacenter ID (0–31): phân biệt tối đa 32 trung tâm dữ liệu.' },
    { id: 'mac' as const, label: 'Node', bits: '5b', width: 'w-[14%]', bg: '#2c3e50', text: '#ffffff', val: `${machine}`, desc: 'Machine ID (0–31): 32 máy chủ trong mỗi Datacenter (tổng 1,024 node).' },
    { id: 'seq' as const, label: 'Seq', bits: '12b', width: 'w-[21%]', bg: '#a8e6cf', text: '#2c3e50', val: `${seq}`, desc: 'Sequence (0–4,095): tăng +1 mỗi ID trong cùng 1 ms → 4,096 ID/ms/máy!' },
  ];
  const activeSeg = segments.find((s) => s.id === selectedPart)!;

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Giải phẫu thẻ ID 64-bit Twitter Snowflake
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { setSeq((s) => (s + 1) % 4096); setSelectedPart('seq'); }}
              className="px-2.5 py-1 rounded bg-[#45670d] hover:bg-[#3a570b] text-white text-[11px] font-bold"
            >
              + Sinh ID cùng 1 ms
            </button>
            <button
              type="button"
              onClick={() => { setMsOffset((m) => m + 1); setSeq(0); setSelectedPart('ts'); }}
              className="px-2.5 py-1 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-[11px] font-bold"
            >
              + Qua ms kế tiếp
            </button>
          </div>
        </>
      }
      caption="Bấm từng mảnh ghép bit để xem vai trò — không cần máy chủ trung tâm mà vẫn sinh được tới 4 triệu ID/giây/máy."
    >
      <div className="space-y-3">
        <div className="p-2.5 rounded bg-[#fafafa] border border-[#eeeeee] flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs text-[#7f8c8d]">Snowflake 64-bit ID:</span>
          <span className="font-mono text-base font-bold text-[#212529] tabular-nums">{snowflakeId}</span>
        </div>

        <div className="flex w-full gap-1.5">
          {segments.map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => setSelectedPart(seg.id)}
              style={{ backgroundColor: seg.bg, color: seg.text }}
              className={`${seg.width} py-3 px-1 rounded border-2 border-[#2c3e50] text-center transition-transform ${
                selectedPart === seg.id ? '-translate-y-0.5 shadow-sm' : 'opacity-85 hover:opacity-100'
              }`}
            >
              <div className="font-mono text-[11px] font-bold leading-tight">{seg.bits}</div>
              <div className="text-[10.5px] font-bold truncate">{seg.label}</div>
            </button>
          ))}
        </div>

        <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="text-[#444444]">
            <strong className="text-[#212529]">
              {activeSeg.label} ({activeSeg.bits}) = <code>{activeSeg.val}</code>:
            </strong>{' '}
            {activeSeg.desc}
          </div>
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <button type="button" onClick={() => setDc((d) => (d + 1) % 32)} className="px-2 py-0.5 rounded border border-[#d0d5da] bg-white text-[#212529] font-bold">
              DC: {dc}
            </button>
            <button type="button" onClick={() => setMachine((m) => (m + 1) % 32)} className="px-2 py-0.5 rounded border border-[#d0d5da] bg-white text-[#212529] font-bold">
              Node: {machine}
            </button>
          </div>
        </div>
      </div>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 9 — Web Crawler URL Frontier (Front Priority + Back Politeness)         */
/* -------------------------------------------------------------------------- */
export const Ch9FrontierVisual: React.FC = () => {
  const [step, setStep] = useState(0);
  const hosts = [
    { domain: 'wikipedia.org', priority: 'Front Q1 (Cao)', urls: ['/wiki/System', '/wiki/Hash', '/wiki/Cache'] },
    { domain: 'news.ycombinator', priority: 'Front Q2 (Vừa)', urls: ['/newest', '/ask', '/show'] },
    { domain: 'small-blog.dev', priority: 'Front Q3 (Thấp)', urls: ['/post-1', '/post-2', '/about'] },
  ];
  const activeUrlIdx = step % 3;

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: URL Frontier (Front Priority + Back Politeness)
          </span>
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="px-2.5 py-1 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-[11px] font-bold"
          >
            Cho 3 Workers tải lượt tiếp →
          </button>
        </>
      }
      caption="Mỗi Worker chỉ tải tuần tự từ đúng 1 Back Queue theo tên miền và nghỉ delay giữa các lượt — đảm bảo lịch sự (Politeness), không làm sập web mục tiêu."
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {hosts.map((h, i) => (
          <div key={h.domain} className="p-3 rounded border-2 border-[#2c3e50] bg-[#fafafa] space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-mono font-bold text-[#2c3e50]">Back Q{i + 1}: {h.domain}</span>
              <span className="text-[10px] text-[#e74c3c] font-bold">{h.priority}</span>
            </div>
            <div className="space-y-1.5 font-mono text-[11px]">
              {h.urls.map((u, idx) => {
                const isCrawling = idx === activeUrlIdx;
                const isDone = idx < activeUrlIdx;
                return (
                  <div
                    key={u}
                    className={`px-2.5 py-1.5 rounded border flex items-center justify-between ${
                      isCrawling
                        ? 'bg-[#fef5f4] border-[#e74c3c] text-[#e74c3c] font-bold'
                        : isDone
                        ? 'bg-[#eef7ee] border-[#45670d]/40 text-[#45670d] line-through'
                        : 'bg-white border-[#e5e5e5] text-[#7f8c8d]'
                    }`}
                  >
                    <span>{u}</span>
                    <span>{isCrawling ? `🕷 W${i + 1}` : isDone ? '✓' : '⏳'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 10 — Illustrated SVG Notification Multi-Channel Queue Isolation         */
/* -------------------------------------------------------------------------- */
export const Ch10ChannelIsolationVisual: React.FC = () => {
  const [smsDown, setSmsDown] = useState(false);

  const lanes = [
    { y: 38, q: 'iOS Queue', target: 'APNS (iOS)', rate: '120/s', down: false },
    { y: 92, q: 'Android Q', target: 'FCM (Android)', rate: '145/s', down: false },
    { y: 146, q: 'SMS Queue', target: 'Twilio SMS', rate: smsDown ? 'RETRY!' : '35/s', down: smsDown },
    { y: 200, q: 'Email Q', target: 'SendGrid', rate: '80/s', down: false },
  ];

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Cô lập lỗi bằng Hàng đợi riêng cho từng kênh
          </span>
          <button
            type="button"
            onClick={() => setSmsDown((v) => !v)}
            className={`px-3 py-1 rounded text-xs font-bold text-white ${
              smsDown ? 'bg-[#45670d] hover:bg-[#3a570b]' : 'bg-[#e74c3c] hover:bg-[#d63d2d]'
            }`}
          >
            {smsDown ? '↺ Khôi phục nhà mạng SMS' : '⚡ Thử làm sập SMS (Twilio)'}
          </button>
        </>
      }
      caption={
        smsDown
          ? 'Nhà mạng SMS gặp sự cố nhưng 3 băng chuyền iOS, Android và Email vẫn gửi thông suốt 100%; tin SMS lỗi tự chuyển sang Retry Queue.'
          : 'Tách 4 hàng đợi riêng biệt giúp lỗi ở 1 bên thứ ba không bao giờ gây tắc nghẽn dây chuyền sang các kênh khác.'
      }
    >
      <svg viewBox="0 0 680 236" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* Left: Central Notification Server */}
        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="20" y="64" width="128" height="108" rx="10" fill="#e74c3c" />
          <rect x="32" y="76" width="104" height="58" rx="6" fill="#ffffff" />
          {/* Bell icon */}
          <path d="M84 86 C74 86 70 94 70 104 L66 116 L102 116 L98 104 C98 94 94 86 84 86 Z" fill="#f6c667" />
          <path d="M78 118 A6 6 0 0 0 90 118" />
          <text x="84" y="156" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="700" stroke="none">
            Notification
          </text>
          <text x="84" y="168" textAnchor="middle" fill="#fef5f4" fontSize="10" stroke="none">
            Servers
          </text>
        </g>

        {/* 4 Parallel Queues + Workers + Providers */}
        {lanes.map((lane) => (
          <g key={lane.q}>
            {/* Fanout line */}
            <path
              d={`M152 118 Q186 118 214 ${lane.y}`}
              stroke={lane.down ? '#e74c3c' : '#2c3e50'}
              strokeWidth="2.2"
              className="rg-flow-dash"
            />
            {/* Queue Pipe */}
            <rect
              x="220"
              y={lane.y - 18}
              width="148"
              height="36"
              rx="6"
              fill={lane.down ? '#fef5f4' : '#f8f9fa'}
              stroke={lane.down ? '#e74c3c' : '#2c3e50'}
              strokeWidth="2.2"
            />
            <text x="294" y={lane.y + 4} textAnchor="middle" fill={lane.down ? '#e74c3c' : '#2c3e50'} fontSize="11" fontFamily="monospace" fontWeight="700">
              {lane.q}
            </text>

            {/* Arrow Queue -> Provider */}
            {lane.down ? (
              <>
                <path d={`M374 ${lane.y} L462 ${lane.y}`} stroke="#e74c3c" strokeWidth="2.2" strokeDasharray="4 4" />
                <circle cx="420" cy={lane.y} r="10" fill="#e74c3c" stroke="#2c3e50" strokeWidth="1.8" />
                <path d={`M416 ${lane.y - 4} L424 ${lane.y + 4} M424 ${lane.y - 4} L416 ${lane.y + 4}`} stroke="#ffffff" strokeWidth="2.2" />
              </>
            ) : (
              <>
                <path d={`M374 ${lane.y} L466 ${lane.y}`} stroke="#45670d" strokeWidth="2.4" className="rg-flow-dash" />
                <path d={`M458 ${lane.y - 6} L468 ${lane.y} L458 ${lane.y + 6}`} stroke="#45670d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}

            {/* Provider Box */}
            <rect
              x="474"
              y={lane.y - 18}
              width="184"
              height="36"
              rx="6"
              fill={lane.down ? '#f1f5f9' : '#eef7ee'}
              stroke={lane.down ? '#e74c3c' : '#45670d'}
              strokeWidth="2.2"
            />
            <text x="488" y={lane.y + 4} fill="#2c3e50" fontSize="11" fontWeight="700">
              {lane.target}
            </text>
            <text
              x="646"
              y={lane.y + 4}
              textAnchor="end"
              fill={lane.down ? '#e74c3c' : '#45670d'}
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="700"
            >
              {lane.down ? '✕ RETRY Q' : `✓ ${lane.rate}`}
            </text>
          </g>
        ))}
      </svg>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 11 — Illustrated SVG News Feed Push vs Celebrity Pull (Hybrid)          */
/* -------------------------------------------------------------------------- */
export const Ch11FanoutHybridVisual: React.FC = () => {
  const [posterType, setPosterType] = useState<'normal' | 'celebrity'>('normal');
  const isCeleb = posterType === 'celebrity';

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: News Feed Fanout Hybrid (Push vs Pull)
          </span>
          <div className="inline-flex rounded border border-[#e5e5e5] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setPosterType('normal')}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${!isCeleb ? 'bg-[#45670d] text-white' : 'text-[#7f8c8d]'}`}
            >
              User thường (200 bạn)
            </button>
            <button
              type="button"
              onClick={() => setPosterType('celebrity')}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${isCeleb ? 'bg-[#e74c3c] text-white' : 'text-[#7f8c8d]'}`}
            >
              ★ Celebrity (50M fan)
            </button>
          </div>
        </>
      }
      caption={
        isCeleb
          ? 'Fanout on Read (PULL): Chỉ ghi 1 lần vào Post Cache của Celebrity — khi fan mở app mới trộn (merge) vào bảng tin để tránh 50 triệu lệnh ghi!'
          : 'Fanout on Write (PUSH): Đẩy sẵn post_id vào News Feed Cache của 200 bạn bè ngay lúc đăng → bạn bè mở app đọc tức thì trong ~5 ms.'
      }
    >
      <svg viewBox="0 0 680 210" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* Left: Poster Character */}
        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {isCeleb && (
            <polygon points="82,22 87,34 100,34 90,42 93,54 82,47 71,54 74,42 64,34 77,34" fill="#f6c667" />
          )}
          <circle cx="82" cy="78" r="18" fill="#ffffff" />
          <circle cx="76" cy="75" r="1.8" fill="#2c3e50" stroke="none" />
          <circle cx="88" cy="75" r="1.8" fill="#2c3e50" stroke="none" />
          <path d="M76 84 Q82 89 88 84" strokeWidth="2" />
          <path d="M60 144 L66 102 Q82 96 98 102 L104 144 Z" fill={isCeleb ? '#f6c667' : '#a8e6cf'} />
        </g>
        <text x="82" y="168" textAnchor="middle" fill="#2c3e50" fontSize="12" fontWeight="700">
          {isCeleb ? 'Celebrity' : 'User thường'}
        </text>
        <text x="82" y="184" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace">
          {isCeleb ? '50,000,000 fans' : '200 bạn bè'}
        </text>

        {/* Center: Fanout Engine / Post Cache */}
        <path d="M116 110 L236 110" stroke={isCeleb ? '#e74c3c' : '#45670d'} strokeWidth="2.5" className="rg-flow-dash" />
        <path d="M228 104 L238 110 L228 116" stroke={isCeleb ? '#e74c3c' : '#45670d'} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />

        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="246" y="54" width="174" height="112" rx="10" fill={isCeleb ? '#fef5f4' : '#eef7ee'} stroke={isCeleb ? '#e74c3c' : '#45670d'} strokeWidth="2.6" />
          <text x="333" y="84" textAnchor="middle" fill={isCeleb ? '#e74c3c' : '#45670d'} fontSize="11.5" fontFamily="monospace" fontWeight="700" stroke="none">
            {isCeleb ? 'PULL ON READ' : 'PUSH ON WRITE'}
          </text>
          <text x="333" y="110" textAnchor="middle" fill="#2c3e50" fontSize="13" fontWeight="700" stroke="none">
            {isCeleb ? '1 lệnh ghi Redis' : '200 lệnh ghi Redis'}
          </text>
          <text x="333" y="134" textAnchor="middle" fill="#7f8c8d" fontSize="10.5" fontFamily="monospace" stroke="none">
            {isCeleb ? 'Tránh 50M ghi!' : 'Đọc sẵn ~5 ms'}
          </text>
        </g>

        {/* Arrows Center <-> Friends Phones */}
        {[46, 108, 170].map((y, idx) => (
          <g key={y}>
            {isCeleb ? (
              <>
                <path d={`M528 ${y} Q476 ${y} 426 110`} stroke="#e74c3c" strokeWidth="2.3" className="rg-flow-dash" />
                <text x="476" y={y - 6} textAnchor="middle" fill="#e74c3c" fontSize="9.5" fontFamily="monospace" fontWeight="700">
                  {idx === 0 ? '← Kéo khi mở app' : ''}
                </text>
              </>
            ) : (
              <>
                <path d={`M424 110 Q476 ${y} 524 ${y}`} stroke="#45670d" strokeWidth="2.3" className="rg-flow-dash" />
                <path d={`M517 ${y - 5} L526 ${y} L517 ${y + 5}`} stroke="#45670d" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
            <rect x="534" y={y - 20} width="122" height="40" rx="6" fill="#dfe7ef" stroke="#2c3e50" strokeWidth="2.2" />
            <text x="595" y={y + 4} textAnchor="middle" fill="#2c3e50" fontSize="11" fontWeight="700">
              {isCeleb ? `Fan #${idx + 1} (Merge)` : `Feed Bạn #${idx + 1}`}
            </text>
          </g>
        ))}
      </svg>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 12 — Illustrated SVG Chat Protocols (Polling vs Long Polling vs WS)     */
/* -------------------------------------------------------------------------- */
export const Ch12ChatProtocolsVisual: React.FC = () => {
  const [proto, setProto] = useState<'polling' | 'long' | 'ws'>('ws');

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Polling vs Long Polling vs WebSocket
          </span>
          <div className="inline-flex rounded border border-[#e5e5e5] bg-white p-0.5 text-xs">
            {(
              [
                { id: 'polling', label: 'HTTP Polling' },
                { id: 'long', label: 'Long Polling' },
                { id: 'ws', label: 'WebSocket ✓' },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProto(p.id)}
                className={`px-2.5 py-0.5 rounded-sm font-bold ${
                  proto === p.id ? 'bg-[#e74c3c] text-white' : 'text-[#7f8c8d]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </>
      }
      caption={
        proto === 'ws'
          ? 'WebSocket: Mở 1 đường ống TCP 2 chiều bền vững (< 15 ms), gửi/nhận tin nhắn tức thì kèm nhịp tim Heartbeat mỗi 5 giây.'
          : proto === 'polling'
          ? 'HTTP Polling: Client cứ mỗi 2s lại hỏi "Có tin mới không?" — 95% số lượt trả về rỗng, cực kỳ lãng phí CPU & băng thông.'
          : 'Long Polling: Giữ kết nối mở đến khi có tin rồi đóng và mở lại — tốt hơn Polling nhưng vẫn nhiều overhead hơn WebSocket.'
      }
    >
      <svg viewBox="0 0 680 190" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* Left: User A */}
        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="76" cy="64" r="16" fill="#ffffff" />
          <circle cx="71" cy="62" r="1.5" fill="#2c3e50" stroke="none" />
          <circle cx="81" cy="62" r="1.5" fill="#2c3e50" stroke="none" />
          <path d="M71 69 Q76 73 81 69" strokeWidth="1.8" />
          <path d="M56 128 L62 86 Q76 80 90 86 L96 128 Z" fill="#a8e6cf" />
          <text x="76" y="152" textAnchor="middle" fill="#2c3e50" fontSize="12" fontWeight="700" stroke="none">
            Client (App)
          </text>
        </g>

        {/* Right: Chat Server */}
        <g transform="translate(544, 42)" stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="0" y="0" width="104" height="92" rx="8" fill="#dfe7ef" />
          <rect x="14" y="16" width="76" height="16" rx="3" fill="#ffffff" />
          <rect x="14" y="40" width="76" height="16" rx="3" fill="#ffffff" />
          <circle cx="24" cy="24" r="2.6" fill="#45670d" stroke="none" />
          <circle cx="24" cy="48" r="2.6" fill="#e74c3c" stroke="none" />
          <text x="52" y="79" textAnchor="middle" fill="#2c3e50" fontSize="11.5" fontWeight="700" stroke="none">
            Chat Server
          </text>
        </g>

        {/* Center Visual based on Protocol */}
        {proto === 'ws' && (
          <g>
            {/* Open Coral Two-Way Tunnel */}
            <rect x="128" y="64" width="398" height="48" rx="24" fill="#fef5f4" stroke="#e74c3c" strokeWidth="3" />
            <path d="M150 80 L504 80" stroke="#45670d" strokeWidth="2.6" className="rg-flow-dash" />
            <path d="M504 96 L150 96" stroke="#e74c3c" strokeWidth="2.6" className="rg-flow-dash" />
            {/* Chat bubbles flowing inside */}
            <rect x="200" y="70" width="54" height="18" rx="9" fill="#a8e6cf" stroke="#2c3e50" strokeWidth="1.8" />
            <rect x="380" y="88" width="54" height="18" rx="9" fill="#f6c667" stroke="#2c3e50" strokeWidth="1.8" />
            <text x="327" y="44" textAnchor="middle" fill="#45670d" fontSize="11.5" fontFamily="monospace" fontWeight="700">
              FULL-DUPLEX TCP · 2 CHIỀU (&lt; 15 ms) + HEARTBEAT 5s
            </text>
          </g>
        )}

        {proto === 'polling' && (
          <g>
            {[54, 88, 122].map((y, idx) => (
              <g key={y}>
                <path d={`M130 ${y} L530 ${y}`} stroke="#e74c3c" strokeWidth="2" strokeDasharray="5 4" />
                <rect x="242" y={y - 11} width="176" height="22" rx="11" fill="#fef5f4" stroke="#e74c3c" strokeWidth="1.6" />
                <text x="330" y={y + 3} textAnchor="middle" fill="#e74c3c" fontSize="10" fontFamily="monospace" fontWeight="700">
                  {idx === 2 ? 'Lần 3: Có tin mới!' : `Lần ${idx + 1}: Có tin chưa? → Rỗng!`}
                </text>
              </g>
            ))}
            <text x="330" y="28" textAnchor="middle" fill="#e74c3c" fontSize="11" fontFamily="monospace" fontWeight="700">
              ✕ 30 REQUESTS/PHÚT (29 RESPONSE RỖNG!)
            </text>
          </g>
        )}

        {proto === 'long' && (
          <g>
            <path d="M130 78 L530 78" stroke="#d97706" strokeWidth="2.6" className="rg-flow-dash" />
            <rect x="214" y="58" width="232" height="40" rx="8" fill="#fef9e7" stroke="#d97706" strokeWidth="2.2" />
            <text x="330" y="75" textAnchor="middle" fill="#b45309" fontSize="11" fontFamily="monospace" fontWeight="700">
              ⏳ Giữ HTTP mở đợi có tin...
            </text>
            <text x="330" y="91" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace">
              Nhận xong → Đóng → Mở lại (~120ms)
            </text>
          </g>
        )}
      </svg>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 13 — Illustrated SVG Trie Tree + Precomputed Top-K Card                 */
/* -------------------------------------------------------------------------- */
const TRIE_DICTIONARY: Record<string, { query: string; freq: number }[]> = {
  b: [
    { query: 'best', freq: 35 },
    { query: 'beer', freq: 29 },
    { query: 'bet', freq: 20 },
    { query: 'book', freq: 18 },
  ],
  be: [
    { query: 'best', freq: 35 },
    { query: 'beer', freq: 29 },
    { query: 'bet', freq: 20 },
    { query: 'bee', freq: 12 },
  ],
  bes: [
    { query: 'best', freq: 35 },
    { query: 'best system design book', freq: 21 },
    { query: 'best coffee near me', freq: 15 },
  ],
  t: [
    { query: 'twitter', freq: 48 },
    { query: 'tree', freq: 26 },
    { query: 'try', freq: 22 },
    { query: 'trie', freq: 19 },
  ],
  tr: [
    { query: 'tree', freq: 26 },
    { query: 'try', freq: 22 },
    { query: 'trie', freq: 19 },
  ],
  tri: [
    { query: 'trie', freq: 19 },
    { query: 'trie autocomplete', freq: 13 },
    { query: 'trip advisor', freq: 9 },
  ],
};

export const Ch13TrieTopKVisual: React.FC = () => {
  const [prefix, setPrefix] = useState<'b' | 'be' | 'bes' | 't' | 'tr' | 'tri'>('be');
  const topK = TRIE_DICTIONARY[prefix];
  const onPath = (node: string) => node === 'root' || prefix.startsWith(node);

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Cây Trie + Lưu sẵn Top-K tại mỗi Node (O(1))
          </span>
          <div className="flex flex-wrap gap-1 font-mono text-xs">
            {(['b', 'be', 'bes', 't', 'tr', 'tri'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPrefix(p)}
                className={`px-2 py-0.5 rounded font-bold ${
                  prefix === p ? 'bg-[#e74c3c] text-white' : 'bg-white border border-[#e5e5e5] text-[#444444]'
                }`}
              >
                "{p}"
              </button>
            ))}
          </div>
        </>
      }
      caption={
        <>
          Khi gõ <code>"{prefix}"</code>, hệ thống đi đúng {prefix.length} bước trên cây Trie và lấy ngay danh sách Top-K đã cache sẵn tại node đỏ — tốc độ <strong>O(1)</strong> (&lt; 100 ms)!
        </>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Left: Real Drawn SVG Trie Tree */}
        <svg viewBox="0 0 340 215" className="md:col-span-6 w-full h-auto" fill="none">
          {/* Edges */}
          {[
            ['root', 'b', 170, 26, 95, 76],
            ['root', 't', 170, 26, 245, 76],
            ['b', 'be', 95, 76, 95, 130],
            ['be', 'bes', 95, 130, 95, 184],
            ['t', 'tr', 245, 76, 245, 130],
            ['tr', 'tri', 245, 130, 245, 184],
          ].map(([from, to, x1, y1, x2, y2]) => {
            const active = onPath(from as string) && onPath(to as string);
            return (
              <line
                key={`${from}-${to}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={active ? '#e74c3c' : '#cbd5e1'}
                strokeWidth={active ? 3 : 2}
              />
            );
          })}

          {/* Nodes */}
          {[
            { id: 'root', x: 170, y: 26 },
            { id: 'b', x: 95, y: 76 },
            { id: 'be', x: 95, y: 130 },
            { id: 'bes', x: 95, y: 184 },
            { id: 't', x: 245, y: 76 },
            { id: 'tr', x: 245, y: 130 },
            { id: 'tri', x: 245, y: 184 },
          ].map((n) => {
            const isTarget = n.id === prefix;
            const active = onPath(n.id);
            return (
              <g
                key={n.id}
                onClick={() => n.id !== 'root' && setPrefix(n.id as typeof prefix)}
                className={n.id !== 'root' ? 'cursor-pointer' : undefined}
              >
                <circle
                  cx={n.x}
                  cy={n.y}
                  r={isTarget ? 21 : 18}
                  fill={isTarget ? '#e74c3c' : active ? '#fef5f4' : '#f1f5f9'}
                  stroke={active ? '#e74c3c' : '#2c3e50'}
                  strokeWidth={isTarget ? 3 : 2.2}
                />
                <text
                  x={n.x}
                  y={n.y + 4}
                  textAnchor="middle"
                  fill={isTarget ? '#ffffff' : '#2c3e50'}
                  fontSize="11"
                  fontFamily="monospace"
                  fontWeight="700"
                >
                  {n.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Right: Dropdown Top-K Card */}
        <div className="md:col-span-6 p-3.5 rounded border-2 border-[#2c3e50] bg-[#fafafa] space-y-2">
          <div className="flex items-center justify-between text-xs font-mono font-bold text-[#e74c3c]">
            <span>CACHED TOP-K TẠI NODE "{prefix}"</span>
            <span className="text-[#45670d]">O(1)</span>
          </div>
          {topK.map((item, i) => (
            <div
              key={item.query}
              className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded bg-white border border-[#e5e5e5]"
            >
              <span>
                <span className="font-mono text-[#999999] mr-2">#{i + 1}</span>
                <strong className="text-[#e74c3c]">{prefix}</strong>
                <span className="text-[#212529]">{item.query.slice(prefix.length)}</span>
              </span>
              <span className="font-mono text-[11px] text-[#45670d] font-bold tabular-nums">
                {item.freq}M
              </span>
            </div>
          ))}
        </div>
      </div>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 14 — YouTube DAG Parallel Transcoding & CDN Cost Optimization           */
/* -------------------------------------------------------------------------- */
export const Ch14DagCdnVisual: React.FC = () => {
  const [cdnMode, setCdnMode] = useState<'all' | 'smart'>('smart');

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Chiến lược phân tầng chi phí CDN (YouTube)
          </span>
          <div className="inline-flex rounded border border-[#e5e5e5] bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setCdnMode('all')}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${cdnMode === 'all' ? 'bg-[#e74c3c] text-white' : 'text-[#7f8c8d]'}`}
            >
              Cache 100% lên CDN
            </button>
            <button
              type="button"
              onClick={() => setCdnMode('smart')}
              className={`px-2.5 py-0.5 rounded-sm font-bold ${cdnMode === 'smart' ? 'bg-[#45670d] text-white' : 'text-[#7f8c8d]'}`}
            >
              Chỉ cache 20% Video Hot ✓
            </button>
          </div>
        </>
      }
      caption="80% lượt xem YouTube tập trung vào 20% video phổ biến — chỉ đẩy video hot lên CDN giúp cắt tới ~76% chi phí băng thông CloudFront mỗi ngày."
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
          {[
            { name: 'Video 360p/1080p', worker: 'GOP Song song', bg: '#eef7ee' },
            { name: 'Audio AAC/Opus', worker: 'Tách luồng âm thanh', bg: '#fef9e7' },
            { name: 'Thumbnail Gen', worker: 'Trích khung hình bìa', bg: '#dfe7ef' },
            { name: 'Watermark & DRM', worker: 'Bảo vệ bản quyền', bg: '#fef5f4' },
          ].map((task) => (
            <div key={task.name} style={{ backgroundColor: task.bg }} className="p-2.5 rounded border-2 border-[#2c3e50]">
              <div className="font-bold text-[#2c3e50]">{task.name}</div>
              <div className="text-[11px] text-[#555555] mt-0.5">{task.worker}</div>
            </div>
          ))}
        </div>

        <div className="p-3 rounded border border-[#eeeeee] bg-[#fafafa] flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-[#444444]">
            <strong className="text-[#212529]">
              {cdnMode === 'all'
                ? 'Đẩy toàn bộ video (kể cả video 2 lượt xem) lên CDN toàn cầu'
                : 'Video Hot → CDN gần nhà | Video ít xem → Origin + Encode on-demand'}
            </strong>
          </div>
          <div
            className={`font-mono text-base font-bold px-3 py-1 rounded border tabular-nums ${
              cdnMode === 'all'
                ? 'bg-[#fef5f4] border-[#e74c3c] text-[#e74c3c]'
                : 'bg-[#eef7ee] border-[#45670d] text-[#45670d]'
            }`}
          >
            {cdnMode === 'all' ? '~$500,000 / ngày' : '~$120,000 / ngày (-76%)'}
          </div>
        </div>
      </div>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 15 — Illustrated SVG Google Drive 4MB Block Chunking & Delta Sync       */
/* -------------------------------------------------------------------------- */
export const Ch15DeltaSyncVisual: React.FC = () => {
  const [modifiedBlocks, setModifiedBlocks] = useState<number[]>([2]);

  const toggleBlock = (idx: number) => {
    setModifiedBlocks((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const totalMB = 20;
  const uploadMB = modifiedBlocks.length * 4;
  const savedPct = Math.round(((totalMB - uploadMB) / totalMB) * 100);
  const hashes = ['a9f3', '4c12', '8e7b', 'd04a', '3f91'];

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Minh họa tương tác: Cắt khối 4 MB &amp; Delta Sync (bấm vào các Block bên dưới!)
          </span>
          <span className="font-mono text-xs font-bold text-[#45670d] tabular-nums">
            Tải lên {uploadMB}/{totalMB} MB (Tiết kiệm {savedPct}%!)
          </span>
        </>
      }
      caption="Bấm vào từng khối 4 MB để giả lập sửa 1 đoạn trong file 20 MB — Block Server chỉ đẩy đúng những khối thay đổi mã băm SHA-256 lên Cloud Storage."
    >
      <svg viewBox="0 0 680 225" className="w-full h-auto max-w-[680px] mx-auto block" fill="none">
        {/* Top Cloud Storage Vault */}
        <g stroke="#2c3e50" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M262 74 H418 A28 28 0 0 0 418 22 A42 42 0 0 0 338 10 A32 32 0 0 0 262 74 Z" fill="#dfe7ef" />
          <text x="340" y="54" textAnchor="middle" fill="#2c3e50" fontSize="12" fontWeight="700" stroke="none">
            Cloud Storage (S3)
          </text>
        </g>

        {/* 5 Interactive 4MB Puzzle Blocks */}
        {[0, 1, 2, 3, 4].map((idx) => {
          const x = 44 + idx * 124;
          const cx = x + 48;
          const dirty = modifiedBlocks.includes(idx);

          return (
            <g key={idx}>
              {/* Animated upload dashed arc for modified blocks ONLY */}
              {dirty && (
                <>
                  <path
                    d={`M${cx} 126 Q${cx} 96 340 78`}
                    stroke="#e74c3c"
                    strokeWidth="2.6"
                    className="rg-flow-dash"
                  />
                </>
              )}

              {/* Clickable Block Box */}
              <g
                onClick={() => toggleBlock(idx)}
                className="cursor-pointer"
                transform={`translate(${x}, ${dirty ? 128 : 138})`}
                stroke="#2c3e50"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect
                  x="0"
                  y="0"
                  width="96"
                  height="72"
                  rx="8"
                  fill={dirty ? '#fef5f4' : '#eef7ee'}
                  stroke={dirty ? '#e74c3c' : '#2c3e50'}
                  strokeWidth={dirty ? 3 : 2.2}
                />
                <text x="48" y="24" textAnchor="middle" fill="#2c3e50" fontSize="12" fontWeight="700" stroke="none">
                  Block {idx + 1}
                </text>
                <text x="48" y="42" textAnchor="middle" fill="#7f8c8d" fontSize="10" fontFamily="monospace" stroke="none">
                  4MB · #{hashes[idx]}
                </text>
                <text
                  x="48"
                  y="60"
                  textAnchor="middle"
                  fill={dirty ? '#e74c3c' : '#45670d'}
                  fontSize="10.5"
                  fontFamily="monospace"
                  fontWeight="700"
                  stroke="none"
                >
                  {dirty ? '↑ UPLOAD' : '✓ SKIP'}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </RgPlate>
  );
};

/* -------------------------------------------------------------------------- */
/* CH 16 — Real-World Company Architecture Mapping Explorer                   */
/* -------------------------------------------------------------------------- */
const COMPANY_CASES = [
  {
    name: 'Netflix',
    scale: '260M+ Subscribers',
    blocks: ['Ch 1: Multi-DC & Auto-Scaling', 'Ch 14: Open Connect CDN', 'Ch 6: Cassandra KV'],
    lesson: 'Đặt server CDN trực tiếp tại nhà mạng ISP (Open Connect) giúp giảm nghẽn Internet và cắt giảm mạnh chi phí truyền video.',
  },
  {
    name: 'Discord',
    scale: 'Hàng nghìn tỷ tin nhắn',
    blocks: ['Ch 5: Consistent Hashing', 'Ch 6: Cassandra → ScyllaDB', 'Ch 12: Stateful WebSocket'],
    lesson: 'Di chuyển từ MongoDB → Cassandra → ScyllaDB và dùng Rust Request Coalescing để triệt tiêu độ trễ Garbage Collection.',
  },
  {
    name: 'Stripe',
    scale: 'Hàng triệu giao dịch/giờ',
    blocks: ['Ch 4: Token Bucket Rate Limiter', 'Ch 7: Idempotency Keys', 'Ch 1: Zero-Downtime Sharding'],
    lesson: 'Bắt buộc dùng Idempotency Key cho mọi API thanh toán để retry mạng không bao giờ trừ tiền khách 2 lần.',
  },
  {
    name: 'Instagram',
    scale: '2B+ MAU',
    blocks: ['Ch 7: Custom 64-bit Sharded ID', 'Ch 11: Hybrid News Feed', 'Ch 1: Memcache + CDN'],
    lesson: 'Nhúng trực tiếp Shard ID vào 64-bit Unique ID để tra cứu đúng PostgreSQL shard mà không cần bảng ánh xạ trung gian.',
  },
];

export const Ch16StudyMatrixVisual: React.FC = () => {
  const [selected, setSelected] = useState(0);
  const active = COMPANY_CASES[selected];

  return (
    <RgPlate
      controls={
        <>
          <span className="text-xs font-bold text-[#2c3e50]">
            Khám phá: Các công ty tỷ người dùng ghép những chương nào trong sách?
          </span>
          <div className="flex flex-wrap gap-1">
            {COMPANY_CASES.map((c, idx) => (
              <button
                key={c.name}
                type="button"
                onClick={() => setSelected(idx)}
                className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                  selected === idx ? 'bg-[#e74c3c] text-white' : 'bg-white border border-[#e5e5e5] text-[#444444]'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </>
      }
      caption="Mọi kiến trúc tỷ người dùng ngoài đời thực đều được ghép từ đúng các khối xây dựng cơ bản bạn vừa học trong 15 chương đầu."
    >
      <div className="space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-base text-[#212529]">{active.name}</strong>
          <span className="font-mono text-[11px] text-[#e74c3c] font-bold">{active.scale}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {active.blocks.map((b) => (
            <span key={b} className="px-2.5 py-1 rounded bg-[#fafafa] border-2 border-[#2c3e50] font-mono text-[11px] font-bold text-[#2c3e50]">
              {b}
            </span>
          ))}
        </div>
        <blockquote className="border-l-[3px] border-dotted border-[#e74c3c] pl-4 py-1 text-[13.5px] text-[#444444]">
          <strong className="text-[#45670d]">Bài học thực chiến:</strong> {active.lesson}
        </blockquote>
      </div>
    </RgPlate>
  );
};
