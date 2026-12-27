import React, { useRef, useState } from 'react';
import { Copy, Check } from 'lucide-react';

const TWITTER_EPOCH = 1288834974657n;

interface GeneratedSnowflake {
  id: bigint;
  binary: string;
  signBits: string;
  timestampBits: string;
  datacenterBits: string;
  machineBits: string;
  sequenceBits: string;
  timestampOffsetMs: bigint;
  utcIso: string;
  datacenterId: number;
  machineId: number;
  sequence: number;
}

function buildSnowflake(
  timestampMs: bigint,
  datacenterId: number,
  machineId: number,
  sequence: number
): GeneratedSnowflake {
  const offset = timestampMs > TWITTER_EPOCH ? timestampMs - TWITTER_EPOCH : 0n;
  const id =
    (offset << 22n) |
    (BigInt(datacenterId & 0x1f) << 17n) |
    (BigInt(machineId & 0x1f) << 12n) |
    BigInt(sequence & 0xfff);

  const binary = id.toString(2).padStart(64, '0');
  return {
    id,
    binary,
    signBits: binary.slice(0, 1),
    timestampBits: binary.slice(1, 42),
    datacenterBits: binary.slice(42, 47),
    machineBits: binary.slice(47, 52),
    sequenceBits: binary.slice(52, 64),
    timestampOffsetMs: offset,
    utcIso: new Date(Number(TWITTER_EPOCH + offset)).toISOString(),
    datacenterId,
    machineId,
    sequence,
  };
}

export const SnowflakeInspector: React.FC = () => {
  const [datacenterId, setDatacenterId] = useState(5);
  const [machineId, setMachineId] = useState(12);
  const [history, setHistory] = useState<GeneratedSnowflake[]>(() => [
    buildSnowflake(BigInt(Date.now()), 5, 12, 0),
  ]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  const lastMsRef = useRef<bigint>(0n);
  const seqRef = useRef<number>(0);

  const generateIds = (count: number, forceSameMs = false) => {
    const baseMs = BigInt(Date.now());
    const created: GeneratedSnowflake[] = [];

    for (let i = 0; i < count; i++) {
      const nowMs = forceSameMs ? baseMs : BigInt(Date.now());
      if (nowMs === lastMsRef.current) {
        seqRef.current = (seqRef.current + 1) & 0xfff;
      } else {
        lastMsRef.current = nowMs;
        seqRef.current = 0;
      }
      created.push(buildSnowflake(nowMs, datacenterId, machineId, seqRef.current));
    }

    setHistory((prev) => [...created.reverse(), ...prev].slice(0, 12));
    setSelectedIdx(0);
  };

  const active = history[selectedIdx] ?? history[0];

  const handleCopy = async () => {
    if (!active) return;
    try {
      await navigator.clipboard.writeText(active.id.toString());
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:border-[#e74c3c]/30">
              LAB 07
            </span>
            <span className="text-[15px] font-bold text-[#212529] dark:text-white">
              Snowflake 64-bit Inspector
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => generateIds(1, false)}
              className="h-7 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold transition-colors duration-150"
            >
              Generate 1 ID
            </button>
            <button
              type="button"
              onClick={() => generateIds(5, true)}
              className="h-7 px-3 rounded bg-[#d12345] hover:bg-[#b81d3b] text-white text-xs font-bold transition-colors duration-150"
            >
              Burst +5 (same ms)
            </button>
          </div>
        </div>

        {/* Sliders Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#eeeeee] dark:divide-[#34383f] border-b border-[#eeeeee] dark:border-[#34383f]">
          <div className="px-4 py-3">
            <label className="flex justify-between font-mono text-[11px] text-[#7f8c8d] mb-1 tabular-nums">
              <span>DATACENTER ID (5 bits: 0–31)</span>
              <span className="text-[#45670d] dark:text-emerald-400 font-bold">
                {datacenterId} ({datacenterId.toString(2).padStart(5, '0')})
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={31}
              value={datacenterId}
              onChange={(e) => setDatacenterId(Number(e.target.value))}
              className="w-full"
            />
          </div>
          <div className="px-4 py-3">
            <label className="flex justify-between font-mono text-[11px] text-[#7f8c8d] mb-1 tabular-nums">
              <span>MACHINE ID (5 bits: 0–31)</span>
              <span className="text-[#b45309] dark:text-amber-400 font-bold">
                {machineId} ({machineId.toString(2).padStart(5, '0')})
              </span>
            </label>
            <input
              type="range"
              min={0}
              max={31}
              value={machineId}
              onChange={(e) => setMachineId(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>

        {/* 64-bit Visual Datasheet */}
        {active && (
          <div className="p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#999999]">
                  64-bit Unsigned Decimal ID
                </div>
                <div className="text-2xl font-bold font-mono text-[#e74c3c] mt-0.5 tabular-nums break-all">
                  {active.id.toString()}
                </div>
              </div>
              <button
                type="button"
                onClick={handleCopy}
                className="h-7 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#e74c3c] text-xs font-bold text-[#444444] dark:text-[#d8dce0] inline-flex items-center gap-1.5 transition-colors duration-150"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-[#45670d] dark:text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {/* 5 Distinct Editorial Bit Clusters */}
            <div className="flex flex-wrap gap-2 font-mono text-xs tabular-nums">
              <div className="px-3 py-2 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
                <div className="text-[9px] font-bold uppercase tracking-wider text-[#7f8c8d] mb-1">
                  Sign · 1b
                </div>
                <div className="font-bold text-[#212529] dark:text-white">{active.signBits}</div>
              </div>

              <div className="px-3 py-2 rounded border border-[#f5c6c1] dark:border-[#e74c3c]/40 bg-[#fef5f4] dark:bg-[#3a2424]">
                <div className="text-[9px] font-bold uppercase tracking-wider text-[#e74c3c] mb-1">
                  Timestamp Offset · 41b
                </div>
                <div className="font-bold text-[#212529] dark:text-white tracking-wider break-all">
                  {active.timestampBits}
                </div>
              </div>

              <div className="px-3 py-2 rounded border border-[#45670d]/40 bg-[#f7fbf4] dark:bg-[#233126]">
                <div className="text-[9px] font-bold uppercase tracking-wider text-[#45670d] dark:text-emerald-400 mb-1">
                  Datacenter · 5b
                </div>
                <div className="font-bold text-[#212529] dark:text-white tracking-wider">
                  {active.datacenterBits}
                </div>
              </div>

              <div className="px-3 py-2 rounded border border-[#f39c12]/50 bg-[#fef9f0] dark:bg-[#352e21]">
                <div className="text-[9px] font-bold uppercase tracking-wider text-[#b45309] dark:text-amber-400 mb-1">
                  Machine · 5b
                </div>
                <div className="font-bold text-[#212529] dark:text-white tracking-wider">
                  {active.machineBits}
                </div>
              </div>

              <div className="px-3 py-2 rounded border border-[#2c3e50]/40 dark:border-[#8b949e]/40 bg-[#f1f3f5] dark:bg-[#2d3138]">
                <div className="text-[9px] font-bold uppercase tracking-wider text-[#2c3e50] dark:text-[#ced4da] mb-1">
                  Sequence · 12b
                </div>
                <div className="font-bold text-[#212529] dark:text-white tracking-wider">
                  {active.sequenceBits}
                </div>
              </div>
            </div>

            {/* 5-Column Matching Legend & Decoded Values */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[#eeeeee] dark:border-[#34383f] rounded divide-y sm:divide-y-0 sm:divide-x divide-[#eeeeee] dark:divide-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] overflow-hidden">
              <div className="p-3 border-t-[3px] border-t-[#999999]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#7f8c8d]">
                  1 · Sign (1b)
                </div>
                <div className="font-mono text-base font-bold text-[#212529] dark:text-white mt-1">
                  0
                </div>
                <div className="text-[11px] text-[#7f8c8d] mt-0.5">
                  Luôn dương (reserved)
                </div>
              </div>

              <div className="p-3 border-t-[3px] border-t-[#e74c3c]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#e74c3c]">
                  2 · Timestamp (41b)
                </div>
                <div className="font-mono text-[11px] font-bold text-[#212529] dark:text-white mt-1 tabular-nums break-all">
                  {active.utcIso}
                </div>
                <div className="font-mono text-[10px] text-[#7f8c8d] mt-0.5 tabular-nums">
                  ~69 năm từ Epoch
                </div>
              </div>

              <div className="p-3 border-t-[3px] border-t-[#45670d]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#45670d] dark:text-emerald-400">
                  3 · Datacenter (5b)
                </div>
                <div className="font-mono text-base font-bold text-[#212529] dark:text-white mt-1 tabular-nums">
                  {active.datacenterId}
                </div>
                <div className="text-[11px] text-[#7f8c8d] mt-0.5">
                  Tối đa 32 DC (2^5)
                </div>
              </div>

              <div className="p-3 border-t-[3px] border-t-[#f39c12]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#b45309] dark:text-amber-400">
                  4 · Machine (5b)
                </div>
                <div className="font-mono text-base font-bold text-[#212529] dark:text-white mt-1 tabular-nums">
                  {active.machineId}
                </div>
                <div className="text-[11px] text-[#7f8c8d] mt-0.5">
                  32 máy / DC (2^5)
                </div>
              </div>

              <div className="p-3 border-t-[3px] border-t-[#2c3e50] dark:border-t-[#9aa3ad]">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#2c3e50] dark:text-[#ced4da]">
                  5 · Sequence (12b)
                </div>
                <div className="font-mono text-base font-bold text-[#212529] dark:text-white mt-1 tabular-nums">
                  {active.sequence}
                </div>
                <div className="text-[11px] text-[#7f8c8d] mt-0.5">
                  4,096 ID / ms / máy
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* History Index */}
      <div className="space-y-2">
        <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#999999]">
          Generated IDs (Click to inspect)
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {history.map((item, idx) => (
            <button
              key={`${item.id.toString()}-${idx}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`text-left px-3 py-2 rounded border font-mono text-xs tabular-nums transition-colors duration-150 ${
                idx === selectedIdx
                  ? 'border-[#e74c3c] bg-[#fef5f4] dark:bg-[#e74c3c]/15 text-[#e74c3c]'
                  : 'border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] text-[#444444] dark:text-[#ced4da] hover:border-[#ea6153]'
              }`}
            >
              <div className="font-bold truncate">{item.id.toString()}</div>
              <div className="text-[10px] text-[#7f8c8d] mt-0.5">
                DC:{item.datacenterId} · M:{item.machineId} · SEQ:{item.sequence}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
