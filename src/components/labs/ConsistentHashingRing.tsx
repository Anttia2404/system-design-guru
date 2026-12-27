import React, { useMemo, useRef, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';

interface RingNode {
  id: string;
  label: string;
  color: string;
}

// Distinct semantic server palette: Blue, Orange, Green, Purple, Coral, Teal, Sky, Amber
const NODE_COLORS = [
  '#2563EB', // Cobalt Blue
  '#EA580C', // Orange
  '#16A34A', // Emerald Green
  '#7C3AED', // Purple
  '#E11D48', // Coral Rose
  '#0D9488', // Teal
  '#0284C7', // Sky Blue
  '#CA8A04', // Warm Gold
];

const DEFAULT_KEYS = [
  'user:1001',
  'user:2048',
  'order:991',
  'session:abc',
  'video:yt82',
  'tweet:7741',
  'url:zn9edcu',
  'chat:room42',
  'img:avatar9',
  'cart:item3',
  'feed:k920',
  'doc:drive7',
];

function hashToAngle(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  return (unsigned % 36000) / 100;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export const ConsistentHashingRing: React.FC = () => {
  const [nodes, setNodes] = useState<RingNode[]>([
    { id: 'S0', label: 'Server 0', color: NODE_COLORS[0] },
    { id: 'S1', label: 'Server 1', color: NODE_COLORS[1] },
    { id: 'S2', label: 'Server 2', color: NODE_COLORS[2] },
  ]);
  const [vnodesPerServer, setVnodesPerServer] = useState(3);
  const [keys, setKeys] = useState<string[]>(DEFAULT_KEYS);
  const [newKeyInput, setNewKeyInput] = useState('');
  const [lastMovedKeys, setLastMovedKeys] = useState<string[]>([]);
  const nextNodeNum = useRef(3);

  const computeAssignments = (
    targetNodes: RingNode[],
    vnodes: number,
    targetKeys: string[]
  ) => {
    const virtualPoints: { id: string; nodeId: string; color: string; angle: number }[] = [];
    for (const node of targetNodes) {
      for (let v = 0; v < vnodes; v++) {
        virtualPoints.push({
          id: `${node.id}#${v}`,
          nodeId: node.id,
          color: node.color,
          angle: hashToAngle(`${node.id}-vnode-${v}-salt`),
        });
      }
    }
    virtualPoints.sort((a, b) => a.angle - b.angle);

    const keyMap: Record<
      string,
      { angle: number; assignedNodeId: string; targetAngle: number; color: string }
    > = {};

    for (const k of targetKeys) {
      const kAngle = hashToAngle(k);
      if (virtualPoints.length === 0) continue;
      const found =
        virtualPoints.find((vp) => vp.angle >= kAngle) ?? virtualPoints[0];
      keyMap[k] = {
        angle: kAngle,
        assignedNodeId: found.nodeId,
        targetAngle: found.angle,
        color: found.color,
      };
    }

    return { virtualPoints, keyMap };
  };

  const { virtualPoints, keyMap } = useMemo(
    () => computeAssignments(nodes, vnodesPerServer, keys),
    [nodes, vnodesPerServer, keys]
  );

  const trackMovementAndUpdate = (nextNodes: RingNode[], nextVnodes: number) => {
    const nextResult = computeAssignments(nextNodes, nextVnodes, keys);
    const moved: string[] = [];
    for (const k of keys) {
      const before = keyMap[k]?.assignedNodeId;
      const after = nextResult.keyMap[k]?.assignedNodeId;
      if (before && after && before !== after) moved.push(k);
    }
    setLastMovedKeys(moved);
    setNodes(nextNodes);
    setVnodesPerServer(nextVnodes);
  };

  const handleAddNode = () => {
    if (nodes.length >= 8) return;
    const idx = nextNodeNum.current++;
    const newNode: RingNode = {
      id: `S${idx}`,
      label: `Server ${idx}`,
      color: NODE_COLORS[idx % NODE_COLORS.length],
    };
    trackMovementAndUpdate([...nodes, newNode], vnodesPerServer);
  };

  const handleRemoveNode = (nodeId: string) => {
    if (nodes.length <= 1) return;
    trackMovementAndUpdate(
      nodes.filter((n) => n.id !== nodeId),
      vnodesPerServer
    );
  };

  const handleAddKey = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newKeyInput.trim();
    if (!trimmed || keys.includes(trimmed)) return;
    setKeys((prev) => [...prev, trimmed]);
    setNewKeyInput('');
  };

  const distribution = useMemo(() => {
    const counts: Record<string, number> = {};
    nodes.forEach((n) => (counts[n.id] = 0));
    Object.values(keyMap).forEach((entry) => {
      counts[entry.assignedNodeId] = (counts[entry.assignedNodeId] || 0) + 1;
    });
    const vals = Object.values(counts);
    const mean = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    const variance = vals.length
      ? vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / vals.length
      : 0;
    return { counts, stdDev: Math.sqrt(variance) };
  }, [nodes, keyMap]);

  const cx = 190;
  const cy = 190;
  const ringR = 132;
  const keyR = 100;

  return (
    <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:border-[#e74c3c]/30">
            LAB 05
          </span>
          <span className="text-[15px] font-bold text-[#212529] dark:text-white">
            Consistent Hashing Ring
          </span>
          <span className="hidden sm:inline font-mono text-[11px] text-[#7f8c8d] tabular-nums">
            {nodes.length} nodes × {vnodesPerServer} vnodes = {virtualPoints.length} points
          </span>
        </div>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 font-mono text-[11px] text-[#7f8c8d] tabular-nums">
            <span>VNODES: {vnodesPerServer}</span>
            <input
              type="range"
              min={1}
              max={16}
              value={vnodesPerServer}
              onChange={(e) => trackMovementAndUpdate(nodes, Number(e.target.value))}
              className="w-24"
            />
          </label>
          <button
            type="button"
            onClick={handleAddNode}
            disabled={nodes.length >= 8}
            className="h-7 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white disabled:opacity-35 text-xs font-bold inline-flex items-center gap-1 transition-colors duration-150"
          >
            <Plus className="w-3.5 h-3.5" /> Add Node
          </button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#eeeeee] dark:divide-[#34383f]">
        {/* SVG Ring */}
        <div className="lg:col-span-6 p-5 flex flex-col items-center justify-center bg-white dark:bg-[#202327]">
          <svg viewBox="0 0 380 380" className="w-full max-w-[360px] h-auto select-none">
            <circle
              cx={cx}
              cy={cy}
              r={ringR}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-[#d0d5da] dark:text-[#495057]"
            />
            <circle
              cx={cx}
              cy={cy}
              r={keyR}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="3 4"
              className="text-[#e5e5e5] dark:text-[#34383f]"
            />
            <text
              x={cx}
              y={cy - ringR - 20}
              textAnchor="middle"
              className="fill-[#7f8c8d] text-[10px] font-mono"
            >
              0 / 2^160 (clockwise)
            </text>

            <text
              x={cx}
              y={cy - 4}
              textAnchor="middle"
              className="fill-[#212529] dark:fill-white text-xs font-mono font-bold"
            >
              σ = {distribution.stdDev.toFixed(2)} keys
            </text>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              className="fill-[#7f8c8d] text-[10px] font-mono"
            >
              {keys.length} keys mapped
            </text>

            {keys.map((k) => {
              const info = keyMap[k];
              if (!info) return null;
              const kp = polarToCartesian(cx, cy, keyR, info.angle);
              const tp = polarToCartesian(cx, cy, ringR, info.targetAngle);
              const moved = lastMovedKeys.includes(k);
              return (
                <g key={k}>
                  <line
                    x1={kp.x}
                    y1={kp.y}
                    x2={tp.x}
                    y2={tp.y}
                    stroke={info.color}
                    strokeWidth={moved ? 2 : 1.1}
                    strokeOpacity={moved ? 0.9 : 0.38}
                    strokeDasharray={moved ? undefined : '2 2'}
                  />
                  <circle
                    cx={kp.x}
                    cy={kp.y}
                    r={moved ? 5.5 : 4.2}
                    fill={info.color}
                    stroke={moved ? '#FFFFFF' : 'none'}
                    strokeWidth={moved ? 1.5 : 0}
                  >
                    <title>{`${k} (${info.angle.toFixed(1)}°) → ${info.assignedNodeId}`}</title>
                  </circle>
                </g>
              );
            })}

            {virtualPoints.map((vp, idx) => {
              const pos = polarToCartesian(cx, cy, ringR, vp.angle);
              const prevAngle = idx > 0 ? virtualPoints[idx - 1].angle : -999;
              const isCrowded = Math.abs(vp.angle - prevAngle) < 18;
              const labelPos = polarToCartesian(cx, cy, isCrowded ? ringR + 28 : ringR + 16, vp.angle);
              return (
                <g key={vp.id}>
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={6.5}
                    fill={vp.color}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  >
                    <title>{`${vp.id} (${vp.angle.toFixed(1)}°)`}</title>
                  </circle>
                  {virtualPoints.length <= 24 && (
                    <text
                      x={labelPos.x}
                      y={labelPos.y + 3}
                      textAnchor="middle"
                      className="fill-[#444444] dark:fill-[#ced4da] text-[9px] font-mono font-bold"
                    >
                      {vp.id}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Metrics & Node Distribution */}
        <div className="lg:col-span-6 flex flex-col divide-y divide-[#eeeeee] dark:divide-[#34383f]">
          <div className="p-4 bg-[#fef5f4] dark:bg-[#3a2424]/40 border-l-[3px] border-l-[#e74c3c]">
            <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#e74c3c]">
                Keys Redistributed (Last Change)
              </span>
              <span className="font-bold text-[#e74c3c]">
                {lastMovedKeys.length} / {keys.length} (
                {Math.round((lastMovedKeys.length / Math.max(1, keys.length)) * 100)}%)
              </span>
            </div>
            <p className="text-xs text-[#444444] dark:text-[#ced4da] mt-1 font-mono truncate">
              {lastMovedKeys.length > 0
                ? lastMovedKeys.join(', ')
                : 'Thêm hoặc xóa server để quan sát số key tối thiểu (~k/n) di chuyển.'}
            </p>
          </div>

          <div className="p-4 flex-1 space-y-2.5">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#999999]">
              Physical Server Distribution
            </div>
            <div className="divide-y divide-[#eeeeee] dark:divide-[#34383f] border-t border-b border-[#eeeeee] dark:border-[#34383f]">
              {nodes.map((node) => {
                const count = distribution.counts[node.id] || 0;
                const pct = Math.round((count / Math.max(1, keys.length)) * 100);
                return (
                  <div key={node.id} className="py-2.5 flex items-center gap-3">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: node.color }}
                    />
                    <span className="font-mono text-xs font-bold text-[#212529] dark:text-white w-16">
                      {node.label}
                    </span>
                    <div className="flex-1 h-2 rounded-full bg-[#eeeeee] dark:bg-[#34383f] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-200"
                        style={{ width: `${pct}%`, backgroundColor: node.color }}
                      />
                    </div>
                    <span className="font-mono text-xs text-[#444444] dark:text-[#ced4da] w-16 text-right tabular-nums">
                      {count} ({pct}%)
                    </span>
                    <button
                      type="button"
                      disabled={nodes.length <= 1}
                      onClick={() => handleRemoveNode(node.id)}
                      title="Remove server"
                      className="p-1 rounded text-[#999999] hover:text-[#e74c3c] disabled:opacity-25 transition-colors duration-150"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleAddKey} className="p-3.5 flex gap-2 bg-[#fafafa] dark:bg-[#1e2125]">
            <input
              type="text"
              value={newKeyInput}
              onChange={(e) => setNewKeyInput(e.target.value)}
              placeholder="Thêm key (vd: invoice:5501)..."
              className="flex-1 h-8 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] font-mono text-xs text-[#212529] dark:text-white placeholder:text-[#999999] focus:outline-none focus:border-[#e74c3c]"
            />
            <button
              type="submit"
              className="h-8 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white text-xs font-bold transition-colors duration-150"
            >
              Add Key
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
