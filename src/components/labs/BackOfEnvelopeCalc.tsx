import React, { useMemo, useState } from 'react';

interface Preset {
  label: string;
  dauMillion: number;
  reqPerUserDay: number;
  payloadKB: number;
  mediaRatioPct: number;
  readToWriteMultiplier: number;
  note: string;
}

const PRESETS: Preset[] = [
  {
    label: 'Twitter (Ch 02)',
    dauMillion: 150,
    reqPerUserDay: 2,
    payloadKB: 1024,
    mediaRatioPct: 10,
    readToWriteMultiplier: 1,
    note: '300M MAU × 50% = 150M DAU, 2 tweets/day, 10% media (1 MB) → ~3,500 QPS, Peak ~7,000 QPS, 30 TB/day, ~55 PB / 5 yrs.',
  },
  {
    label: 'TinyURL (Ch 08)',
    dauMillion: 100,
    reqPerUserDay: 1,
    payloadKB: 0.1,
    mediaRatioPct: 100,
    readToWriteMultiplier: 10,
    note: '100M writes/day → 1,160 Write QPS, 11,600 Read QPS (10:1), 100 bytes/URL.',
  },
  {
    label: 'Crawler (Ch 09)',
    dauMillion: 33.33,
    reqPerUserDay: 1,
    payloadKB: 500,
    mediaRatioPct: 100,
    readToWriteMultiplier: 1,
    note: '1B pages/month (~33.3M/day), 500 KB/page → ~400 QPS, Peak 800 QPS, 30 PB / 5 yrs.',
  },
];

const POWER_OF_TWO = [
  { power: '2^10', approx: '1 Thousand (10^3)', full: '1 Kilobyte', short: '1 KB' },
  { power: '2^20', approx: '1 Million (10^6)', full: '1 Megabyte', short: '1 MB' },
  { power: '2^30', approx: '1 Billion (10^9)', full: '1 Gigabyte', short: '1 GB' },
  { power: '2^40', approx: '1 Trillion (10^12)', full: '1 Terabyte', short: '1 TB' },
  { power: '2^50', approx: '1 Quadrillion (10^15)', full: '1 Petabyte', short: '1 PB' },
];

const LATENCY_NUMBERS = [
  { op: 'L1 cache reference', time: '0.5 ns', ns: 0.5, tier: 'CPU' },
  { op: 'Branch mispredict', time: '5 ns', ns: 5, tier: 'CPU' },
  { op: 'L2 cache reference', time: '7 ns', ns: 7, tier: 'CPU' },
  { op: 'Mutex lock / unlock', time: '100 ns', ns: 100, tier: 'RAM' },
  { op: 'Main memory reference', time: '100 ns', ns: 100, tier: 'RAM' },
  { op: 'Compress 1K bytes with Zippy', time: '10 µs', ns: 10_000, tier: 'CPU' },
  { op: 'Send 2K bytes over 1 Gbps network', time: '20 µs', ns: 20_000, tier: 'NET' },
  { op: 'Read 1 MB sequentially from memory', time: '250 µs', ns: 250_000, tier: 'RAM' },
  { op: 'Round trip within same datacenter', time: '500 µs', ns: 500_000, tier: 'NET' },
  { op: 'Disk seek', time: '10 ms', ns: 10_000_000, tier: 'DISK' },
  { op: 'Read 1 MB sequentially from network', time: '10 ms', ns: 10_000_000, tier: 'NET' },
  { op: 'Read 1 MB sequentially from disk', time: '30 ms', ns: 30_000_000, tier: 'DISK' },
  { op: 'Send packet CA → Netherlands → CA', time: '150 ms', ns: 150_000_000, tier: 'WAN' },
];

const SLA_TABLE = [
  { nines: '99%', day: '14.40 min', year: '3.65 days', note: 'Internal tools' },
  { nines: '99.9%', day: '1.44 min', year: '8.77 hours', note: 'Standard Cloud SLA (AWS/GCP/Azure)' },
  { nines: '99.99%', day: '8.64 sec', year: '52.60 min', note: 'High-availability commercial APIs' },
  { nines: '99.999%', day: '864.00 ms', year: '5.26 min', note: 'Mission-critical payments / banking' },
  { nines: '99.9999%', day: '86.40 ms', year: '31.56 sec', note: 'Core global infrastructure' },
];

function formatBytes(bytes: number): string {
  if (!isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB'];
  let val = bytes;
  let i = 0;
  while (val >= 1000 && i < units.length - 1) {
    val /= 1000;
    i++;
  }
  return `${val >= 100 ? val.toFixed(0) : val >= 10 ? val.toFixed(1) : val.toFixed(2)} ${units[i]}`;
}

function formatNum(n: number): string {
  if (!isFinite(n)) return '0';
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  return n >= 100 ? Math.round(n).toLocaleString('en-US') : n.toFixed(1);
}

export const BackOfEnvelopeCalc: React.FC = () => {
  const [dauMillion, setDauMillion] = useState(150);
  const [reqPerUserDay, setReqPerUserDay] = useState(2);
  const [payloadKB, setPayloadKB] = useState(1024);
  const [storedFractionPct, setStoredFractionPct] = useState(10);
  const [readMultiplier, setReadMultiplier] = useState(1);
  const [activeRefTab, setActiveRefTab] = useState<'latency' | 'power' | 'sla'>('latency');
  const [activePresetNote, setActivePresetNote] = useState<string>(PRESETS[0].note);

  const applyPreset = (p: Preset) => {
    setDauMillion(p.dauMillion);
    setReqPerUserDay(p.reqPerUserDay);
    setPayloadKB(p.payloadKB);
    setStoredFractionPct(p.mediaRatioPct);
    setReadMultiplier(p.readToWriteMultiplier);
    setActivePresetNote(p.note);
  };

  const results = useMemo(() => {
    const dau = dauMillion * 1_000_000;
    const dailyRequests = dau * reqPerUserDay;
    const qps = dailyRequests / 86_400;
    const peakQps = qps * 2;
    const readQps = qps * readMultiplier;

    const bytesPerItem = payloadKB * 1000;
    const storagePerDayBytes = dailyRequests * (storedFractionPct / 100) * bytesPerItem;
    const storage5YearsBytes = storagePerDayBytes * 365 * 5;
    const cache20PctBytes = storagePerDayBytes * 0.2;
    const bandwidthBytesPerSec = qps * (storedFractionPct / 100) * bytesPerItem;

    return {
      qps,
      peakQps,
      readQps,
      storagePerDayBytes,
      storage5YearsBytes,
      cache20PctBytes,
      bandwidthBytesPerSec,
    };
  }, [dauMillion, reqPerUserDay, payloadKB, storedFractionPct, readMultiplier]);

  return (
    <div className="space-y-6">
      <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:border-[#e74c3c]/30">
              LAB 02
            </span>
            <span className="text-[15px] font-bold text-[#212529] dark:text-white">
              Back-of-the-Envelope Estimator
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#999999] mr-1">
              Presets:
            </span>
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="h-7 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#e74c3c] hover:text-[#e74c3c] text-xs font-bold text-[#444444] dark:text-[#d8dce0] transition-colors duration-150"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 border-b border-[#eeeeee] dark:border-[#34383f]">
          {[
            { label: 'DAU (Millions)', value: dauMillion, step: 1, min: 0.01, onChange: (v: number) => setDauMillion(Math.max(0, v)) },
            { label: 'Req / User / Day', value: reqPerUserDay, step: 1, min: 0.1, onChange: (v: number) => setReqPerUserDay(Math.max(0, v)) },
            { label: 'Payload (KB)', value: payloadKB, step: 10, min: 0.01, onChange: (v: number) => setPayloadKB(Math.max(0, v)) },
            { label: 'Stored Ratio (%)', value: storedFractionPct, step: 5, min: 1, max: 100, onChange: (v: number) => setStoredFractionPct(Math.min(100, Math.max(1, v))) },
            { label: 'Read : Write (x)', value: readMultiplier, step: 1, min: 1, onChange: (v: number) => setReadMultiplier(Math.max(1, v)) },
          ].map((field) => (
            <div key={field.label}>
              <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d] mb-1.5">
                {field.label}
              </label>
              <input
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={field.value}
                onChange={(e) => {
                  field.onChange(Number(e.target.value));
                  setActivePresetNote('');
                }}
                className="w-full h-9 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] font-mono text-sm font-bold text-[#212529] dark:text-white tabular-nums focus:outline-none focus:border-[#e74c3c]"
              />
            </div>
          ))}
        </div>

        {/* Output Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-6 divide-y lg:divide-y-0 divide-x divide-[#eeeeee] dark:divide-[#34383f] bg-white dark:bg-[#25282c]">
          {[
            { label: 'Average QPS', value: formatNum(results.qps), sub: 'req / sec', accent: 'text-[#212529] dark:text-white' },
            { label: 'Peak QPS (2x)', value: formatNum(results.peakQps), sub: `Read ${formatNum(results.readQps)}/s`, accent: 'text-[#e74c3c]' },
            { label: 'Storage / Day', value: formatBytes(results.storagePerDayBytes), sub: 'daily write', accent: 'text-[#45670d] dark:text-emerald-400' },
            { label: 'Storage / 5 Yr', value: formatBytes(results.storage5YearsBytes), sub: '× 365 × 5', accent: 'text-[#b45309] dark:text-amber-400' },
            { label: 'Cache (20%)', value: formatBytes(results.cache20PctBytes), sub: '80/20 rule', accent: 'text-[#d12345] dark:text-rose-400' },
            { label: 'Bandwidth', value: `${formatBytes(results.bandwidthBytesPerSec)}/s`, sub: 'avg ingress', accent: 'text-[#212529] dark:text-white' },
          ].map((m) => (
            <div key={m.label} className="p-4">
              <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#999999]">
                {m.label}
              </div>
              <div className={`text-lg font-bold font-mono mt-1 tabular-nums ${m.accent}`}>
                {m.value}
              </div>
              <div className="font-mono text-[11px] text-[#7f8c8d] mt-0.5 tabular-nums">
                {m.sub}
              </div>
            </div>
          ))}
        </div>

        {activePresetNote && (
          <div className="px-4 py-2.5 border-t border-[#eeeeee] dark:border-[#34383f] bg-[#fef5f4] dark:bg-[#3a2424]/40 text-xs text-[#444444] dark:text-[#ced4da]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e74c3c] mr-2">
              BOOK REF
            </span>
            {activePresetNote}
          </div>
        )}
      </div>

      {/* Reference Tables */}
      <div className="space-y-3">
        <div className="flex items-center gap-6 border-b border-[#eeeeee] dark:border-[#34383f]">
          {(
            [
              { id: 'latency', label: 'Latency Numbers (Table 2-2)' },
              { id: 'power', label: 'Power of 2 (Table 2-1)' },
              { id: 'sla', label: 'SLA Nines (Table 2-3)' },
            ] as const
          ).map((tab) => {
            const active = activeRefTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveRefTab(tab.id)}
                className={`relative pb-2.5 text-xs font-bold transition-colors duration-150 ${
                  active
                    ? 'text-[#e74c3c]'
                    : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
                }`}
              >
                {tab.label}
                {active && (
                  <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-[#e74c3c]" />
                )}
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto border border-[#eeeeee] dark:border-[#34383f] rounded bg-white dark:bg-[#25282c]">
          {activeRefTab === 'latency' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fafafa] dark:bg-[#1e2125] border-b border-[#eeeeee] dark:border-[#34383f]">
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Operation</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d] w-28">Time</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d] w-48">Log Scale</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d] w-16 text-right">Tier</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee] dark:divide-[#34383f] text-[13px]">
                {LATENCY_NUMBERS.map((row) => {
                  const logPct = Math.max(4, Math.min(100, ((Math.log10(row.ns) + 0.5) / 9) * 100));
                  const barColor =
                    row.ns <= 100
                      ? 'bg-[#45670d] dark:bg-emerald-500'
                      : row.ns <= 500_000
                      ? 'bg-[#2c3e50] dark:bg-[#9aa3ad]'
                      : row.ns <= 30_000_000
                      ? 'bg-[#f39c12]'
                      : 'bg-[#e74c3c]';
                  return (
                    <tr key={row.op} className="even:bg-[#fafafa] dark:even:bg-[#1e2125]/60">
                      <td className="py-2.5 px-3.5 text-[#212529] dark:text-white">{row.op}</td>
                      <td className="py-2.5 px-3.5 font-mono text-xs font-bold text-[#e74c3c] tabular-nums">{row.time}</td>
                      <td className="py-2.5 px-3.5">
                        <div className="h-2 w-full bg-[#eeeeee] dark:bg-[#34383f] rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${logPct}%` }} />
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-[#7f8c8d] text-right">{row.tier}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {activeRefTab === 'power' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fafafa] dark:bg-[#1e2125] border-b border-[#eeeeee] dark:border-[#34383f]">
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Power</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Approximate Value</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Full Name</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d] text-right">Short</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee] dark:divide-[#34383f] text-[13px]">
                {POWER_OF_TWO.map((r) => (
                  <tr key={r.power} className="even:bg-[#fafafa] dark:even:bg-[#1e2125]/60">
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#e74c3c] tabular-nums">{r.power}</td>
                    <td className="py-2.5 px-3.5 text-[#444444] dark:text-[#ced4da]">{r.approx}</td>
                    <td className="py-2.5 px-3.5 text-[#444444] dark:text-[#ced4da]">{r.full}</td>
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#212529] dark:text-white text-right">{r.short}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeRefTab === 'sla' && (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#fafafa] dark:bg-[#1e2125] border-b border-[#eeeeee] dark:border-[#34383f]">
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">SLA</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Downtime / Day</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Downtime / Year</th>
                  <th className="py-2.5 px-3.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">Typical Use Case</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eeeeee] dark:divide-[#34383f] text-[13px]">
                {SLA_TABLE.map((r) => (
                  <tr key={r.nines} className="even:bg-[#fafafa] dark:even:bg-[#1e2125]/60">
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#45670d] dark:text-emerald-400 tabular-nums">{r.nines}</td>
                    <td className="py-2.5 px-3.5 font-mono text-xs text-[#444444] dark:text-[#ced4da] tabular-nums">{r.day}</td>
                    <td className="py-2.5 px-3.5 font-mono text-xs font-bold text-[#212529] dark:text-white tabular-nums">{r.year}</td>
                    <td className="py-2.5 px-3.5 text-xs text-[#7f8c8d]">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
