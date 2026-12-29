import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw, Zap, Square } from 'lucide-react';
import { LiveTelemetryChart } from '../common/LiveTelemetryChart';

type Algo = 'token_bucket' | 'fixed_window';

interface RequestLog {
  id: number;
  time: string;
  status: 200 | 429;
  remaining: number;
  limit: number;
  retryAfter: number;
  algo: Algo;
}

export const RateLimiterPlayground: React.FC = () => {
  const [algo, setAlgo] = useState<Algo>('token_bucket');
  const [bucketCapacity, setBucketCapacity] = useState(5);
  const [refillRate, setRefillRate] = useState(1);
  const [tokens, setTokens] = useState(5);

  const [windowSeconds, setWindowSeconds] = useState(6);
  const [windowLimit, setWindowLimit] = useState(5);
  const [windowCount, setWindowCount] = useState(0);
  const [windowTimeLeft, setWindowTimeLeft] = useState(6);

  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [stats, setStats] = useState({ allowed: 0, blocked: 0 });
  const [autoTraffic, setAutoTraffic] = useState(false);
  const [okHistory, setOkHistory] = useState<number[]>(() => Array(20).fill(0));
  const [dropHistory, setDropHistory] = useState<number[]>(() => Array(20).fill(0));
  const [tokenHistory, setTokenHistory] = useState<number[]>(() => Array(20).fill(5));
  const tickCountsRef = useRef({ ok: 0, drop: 0 });
  const tokensRef = useRef(tokens);
  tokensRef.current = tokens;
  const reqIdRef = useRef(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setTokens((prev) => Math.min(bucketCapacity, Number((prev + refillRate * 0.25).toFixed(2))));
    }, 250);
    return () => clearInterval(interval);
  }, [bucketCapacity, refillRate]);

  useEffect(() => {
    const interval = setInterval(() => {
      setWindowTimeLeft((prev) => {
        if (prev <= 0.1) {
          setWindowCount(0);
          return windowSeconds;
        }
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [windowSeconds]);

  const sendRequests = (count: number) => {
    const nowStr = new Date().toLocaleTimeString('vi-VN', { hour12: false });
    const newLogs: RequestLog[] = [];
    let allowedDelta = 0;
    let blockedDelta = 0;

    if (algo === 'token_bucket') {
      let currentTokens = tokens;
      for (let i = 0; i < count; i++) {
        const id = reqIdRef.current++;
        if (currentTokens >= 1) {
          currentTokens = Number((currentTokens - 1).toFixed(2));
          allowedDelta++;
          newLogs.push({ id, time: nowStr, status: 200, remaining: Math.floor(currentTokens), limit: bucketCapacity, retryAfter: 0, algo });
        } else {
          blockedDelta++;
          const waitSec = Math.ceil((1 - currentTokens) / Math.max(0.1, refillRate));
          newLogs.push({ id, time: nowStr, status: 429, remaining: 0, limit: bucketCapacity, retryAfter: waitSec, algo });
        }
      }
      setTokens(currentTokens);
    } else {
      let currentCount = windowCount;
      for (let i = 0; i < count; i++) {
        const id = reqIdRef.current++;
        if (currentCount < windowLimit) {
          currentCount++;
          allowedDelta++;
          newLogs.push({ id, time: nowStr, status: 200, remaining: windowLimit - currentCount, limit: windowLimit, retryAfter: 0, algo });
        } else {
          blockedDelta++;
          newLogs.push({ id, time: nowStr, status: 429, remaining: 0, limit: windowLimit, retryAfter: Math.ceil(windowTimeLeft), algo });
        }
      }
      setWindowCount(currentCount);
    }

    tickCountsRef.current.ok += allowedDelta;
    tickCountsRef.current.drop += blockedDelta;
    setStats((s) => ({ allowed: s.allowed + allowedDelta, blocked: s.blocked + blockedDelta }));
    setLogs((prev) => [...newLogs.reverse(), ...prev].slice(0, 24));
  };

  const sendRequestsRef = useRef(sendRequests);
  sendRequestsRef.current = sendRequests;

  // Live telemetry sampling every 900ms
  useEffect(() => {
    const timer = window.setInterval(() => {
      const { ok, drop } = tickCountsRef.current;
      tickCountsRef.current = { ok: 0, drop: 0 };
      setOkHistory((prev) => [...prev.slice(1), ok]);
      setDropHistory((prev) => [...prev.slice(1), drop]);
      setTokenHistory((prev) => [...prev.slice(1), Number(tokensRef.current.toFixed(1))]);
    }, 900);
    return () => window.clearInterval(timer);
  }, []);

  // Optional auto traffic burst generator
  useEffect(() => {
    if (!autoTraffic) return;
    const timer = window.setInterval(() => {
      const burst = Math.random() > 0.6 ? 3 : 1;
      sendRequestsRef.current(burst);
    }, 650);
    return () => window.clearInterval(timer);
  }, [autoTraffic]);

  const handleReset = () => {
    setAutoTraffic(false);
    setTokens(bucketCapacity);
    setWindowCount(0);
    setWindowTimeLeft(windowSeconds);
    setLogs([]);
    setStats({ allowed: 0, blocked: 0 });
    tickCountsRef.current = { ok: 0, drop: 0 };
    setOkHistory(Array(20).fill(0));
    setDropHistory(Array(20).fill(0));
    setTokenHistory(Array(20).fill(bucketCapacity));
  };

  const latestLog = logs[0];

  return (
    <div className="space-y-5">
      <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:border-[#e74c3c]/30">
              LAB 04
            </span>
            <div className="inline-flex rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAlgo('token_bucket')}
                className={`px-2.5 py-1 rounded-sm font-bold transition-colors duration-150 ${
                  algo === 'token_bucket'
                    ? 'bg-[#e74c3c] text-white'
                    : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
                }`}
              >
                Token Bucket
              </button>
              <button
                type="button"
                onClick={() => setAlgo('fixed_window')}
                className={`px-2.5 py-1 rounded-sm font-bold transition-colors duration-150 ${
                  algo === 'fixed_window'
                    ? 'bg-[#e74c3c] text-white'
                    : 'text-[#7f8c8d] hover:text-[#212529] dark:hover:text-white'
                }`}
              >
                Fixed Window
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => sendRequests(1)}
              className="h-7 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold transition-colors duration-150"
            >
              Send 1 Req
            </button>
            <button
              type="button"
              onClick={() => sendRequests(5)}
              className="h-7 px-3 rounded bg-[#d12345] hover:bg-[#b81d3b] text-white text-xs font-bold transition-colors duration-150"
            >
              Send Burst (+5)
            </button>
            <button
              type="button"
              onClick={() => setAutoTraffic((v) => !v)}
              className={`h-7 px-2.5 rounded text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                autoTraffic
                  ? 'bg-[#212529] text-white'
                  : 'bg-[#fef9e7] text-[#b45309] border border-[#fde68a] hover:border-[#d97706]'
              }`}
              title="Bật/tắt giả lập bão traffic liên tục để xem biểu đồ 200 vs 429"
            >
              {autoTraffic ? <Square className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
              {autoTraffic ? 'Dừng bão' : 'Bão Traffic'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              title="Reset"
              className="h-7 w-7 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#e74c3c] flex items-center justify-center text-[#7f8c8d]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Main Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#eeeeee] dark:divide-[#34383f]">
          <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-5">
            {algo === 'token_bucket' ? (
              <>
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                    <span className="text-[#212529] dark:text-white font-bold">
                      Bucket: {Math.floor(tokens)} / {bucketCapacity} tokens
                    </span>
                    <span className="text-[#45670d] dark:text-emerald-400 font-bold">
                      +{refillRate} token/s
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 min-h-[60px] p-3 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] items-center">
                    {Array.from({ length: bucketCapacity }).map((_, idx) => {
                      const filled = idx < Math.floor(tokens);
                      return (
                        <div
                          key={idx}
                          className={`w-8 h-8 rounded flex items-center justify-center font-mono text-xs font-bold transition-colors duration-150 ${
                            filled
                              ? 'bg-[#f6c667]/30 dark:bg-[#f6c667]/20 border border-[#d97706] text-[#b45309] dark:text-amber-300'
                              : 'border border-dashed border-[#d0d5da] dark:border-[#3f444d] text-[#999999]'
                          }`}
                        >
                          {filled ? 'T' : '·'}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#eeeeee] dark:border-[#34383f]">
                  <div>
                    <label className="flex justify-between font-mono text-[11px] text-[#7f8c8d] mb-1 tabular-nums">
                      <span>CAPACITY</span>
                      <span className="text-[#212529] dark:text-white font-bold">{bucketCapacity}</span>
                    </label>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={bucketCapacity}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setBucketCapacity(v);
                        setTokens((t) => Math.min(t, v));
                      }}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="flex justify-between font-mono text-[11px] text-[#7f8c8d] mb-1 tabular-nums">
                      <span>REFILL RATE</span>
                      <span className="text-[#212529] dark:text-white font-bold">{refillRate}/s</span>
                    </label>
                    <input
                      type="range"
                      min={0.5}
                      max={4}
                      step={0.5}
                      value={refillRate}
                      onChange={(e) => setRefillRate(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
                    <span className="text-[#212529] dark:text-white font-bold">
                      Counter: {windowCount} / {windowLimit} req
                    </span>
                    <span className="text-[#b45309] dark:text-amber-400 font-bold">
                      Resets in {windowTimeLeft.toFixed(1)}s
                    </span>
                  </div>

                  <div className="p-3.5 rounded border border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125] space-y-3">
                    <div>
                      <div className="flex justify-between font-mono text-[10px] uppercase text-[#7f8c8d] mb-1 tabular-nums">
                        <span>Window Elapsed</span>
                        <span>{windowTimeLeft.toFixed(1)}s / {windowSeconds}s</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-[#eeeeee] dark:bg-[#34383f] overflow-hidden">
                        <div
                          className="h-full bg-[#f39c12] transition-all duration-100"
                          style={{ width: `${(windowTimeLeft / windowSeconds) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between font-mono text-[10px] uppercase text-[#7f8c8d] mb-1 tabular-nums">
                        <span>Quota Used</span>
                        <span>{windowCount} / {windowLimit}</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#eeeeee] dark:bg-[#34383f] overflow-hidden">
                        <div
                          className={`h-full transition-all duration-150 ${
                            windowCount >= windowLimit ? 'bg-[#e74c3c]' : 'bg-[#45670d] dark:bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, (windowCount / windowLimit) * 100)}%` }}
                        />
                      </div>
                    </div>

                    <blockquote className="rg-blockquote text-[11px]">
                      Edge Spike test: bấm <strong>Send Burst (+5)</strong> lúc cửa sổ còn &lt; 1s rồi bấm tiếp ngay sau reset để thấy 2× lưu lượng lọt qua.
                    </blockquote>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-3 border-t border-[#eeeeee] dark:border-[#34383f]">
                  <div>
                    <label className="flex justify-between font-mono text-[11px] text-[#7f8c8d] mb-1 tabular-nums">
                      <span>MAX REQ / WINDOW</span>
                      <span className="text-[#212529] dark:text-white font-bold">{windowLimit}</span>
                    </label>
                    <input
                      type="range"
                      min={2}
                      max={12}
                      value={windowLimit}
                      onChange={(e) => setWindowLimit(Number(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <label className="flex justify-between font-mono text-[11px] text-[#7f8c8d] mb-1 tabular-nums">
                      <span>WINDOW SIZE</span>
                      <span className="text-[#212529] dark:text-white font-bold">{windowSeconds}s</span>
                    </label>
                    <input
                      type="range"
                      min={3}
                      max={15}
                      value={windowSeconds}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setWindowSeconds(v);
                        setWindowTimeLeft(v);
                        setWindowCount(0);
                      }}
                      className="w-full"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Right: 200 OK vs 429 Throttled Inspector */}
          <div className="lg:col-span-5 flex flex-col divide-y divide-[#eeeeee] dark:divide-[#34383f]">
            <div className="grid grid-cols-2 divide-x divide-[#eeeeee] dark:divide-[#34383f]">
              <div className="p-4 bg-[#f7fbf4] dark:bg-[#233126]/50">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#45670d] dark:text-emerald-400">
                  200 OK Allowed
                </div>
                <div className="text-2xl font-bold font-mono text-[#45670d] dark:text-emerald-400 mt-1 tabular-nums">
                  {stats.allowed}
                </div>
              </div>
              <div className="p-4 bg-[#fef5f4] dark:bg-[#3a2424]/50">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#aa0000] dark:text-red-400">
                  429 Too Many Req
                </div>
                <div className="text-2xl font-bold font-mono text-[#e74c3c] mt-1 tabular-nums">
                  {stats.blocked}
                </div>
              </div>
            </div>

            <div className="flex-1 p-4 bg-[#fafafa] dark:bg-[#1e2125] font-mono text-xs flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#999999] mb-2">
                  HTTP Response Headers
                </div>
                {latestLog ? (
                  <div className="space-y-1 tabular-nums">
                    <div
                      className={`font-bold ${
                        latestLog.status === 200
                          ? 'text-[#45670d] dark:text-emerald-400'
                          : 'text-[#e74c3c]'
                      }`}
                    >
                      HTTP/1.1 {latestLog.status}{' '}
                      {latestLog.status === 200 ? 'OK' : 'Too Many Requests'}
                    </div>
                    <div className="text-[#7f8c8d]">
                      X-Ratelimit-Limit:{' '}
                      <span className="text-[#212529] dark:text-white">{latestLog.limit}</span>
                    </div>
                    <div className="text-[#7f8c8d]">
                      X-Ratelimit-Remaining:{' '}
                      <span className="text-[#212529] dark:text-white">{latestLog.remaining}</span>
                    </div>
                    {latestLog.status === 429 && (
                      <div className="text-[#b45309] dark:text-amber-400 font-bold">
                        X-Ratelimit-Retry-After: {latestLog.retryAfter}s
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[#7f8c8d]">
                    Bấm &ldquo;Send 1 Req&rdquo; hoặc &ldquo;Send Burst (+5)&rdquo; để quan sát 200 OK vs 429 Throttled.
                  </p>
                )}
              </div>

              <div className="text-[10px] text-[#999999] mt-4 pt-2 border-t border-[#eeeeee] dark:border-[#34383f]">
                Production: Redis Lua Script (atomic) + INCR/EXPIRE
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Throughput & Token Bucket Chart */}
      <LiveTelemetryChart
        title="Biểu đồ lưu lượng thời gian thực (200 OK vs 429 Throttled)"
        subtitle="Bấm 'Bão Traffic' để xem thuật toán chặn tải đột biến trực tiếp"
        maxY={Math.max(bucketCapacity, 8)}
        series={[
          { id: 'ok', label: '200 OK/s', color: '#45670d', values: okHistory },
          { id: 'drop', label: '429 Blocked/s', color: '#e74c3c', values: dropHistory },
          { id: 'tok', label: 'Tokens', color: '#d97706', values: tokenHistory },
        ]}
      />

      {/* Request Log */}
      <div className="space-y-2">
        <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#999999] tabular-nums">
          Request Log ({logs.length})
        </div>
        {logs.length === 0 ? (
          <div className="border border-[#eeeeee] dark:border-[#34383f] rounded py-6 text-center text-xs text-[#7f8c8d]">
            Chưa có request nào được gửi.
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {logs.map((log) => (
              <span
                key={log.id}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-mono text-[11px] tabular-nums ${
                  log.status === 200
                    ? 'bg-[#f7fbf4] dark:bg-[#233126] border-[#45670d]/30 text-[#45670d] dark:text-emerald-400'
                    : 'bg-[#fef5f4] dark:bg-[#3a2424] border-[#e74c3c]/30 text-[#e74c3c]'
                }`}
              >
                <span>#{log.id}</span>
                <span className="font-bold">{log.status}</span>
                <span className="opacity-75">rem:{log.remaining}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
