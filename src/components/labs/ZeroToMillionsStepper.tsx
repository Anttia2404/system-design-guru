import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { MermaidDiagram } from '../common/MermaidDiagram';

interface ScaleStage {
  step: number;
  title: string;
  usersScale: string;
  addedComponent: string;
  bottleneckSolved: string;
  nextBottleneck: string;
  highlights: string[];
  mermaid: string;
}

const STAGES: ScaleStage[] = [
  {
    step: 1,
    title: 'Single Server Setup',
    usersScale: '1 – 1,000 users',
    addedComponent: 'Web App + DB + Cache trên 1 máy chủ',
    bottleneckSolved: 'Khởi chạy MVP nhanh nhất, chi phí tối thiểu.',
    nextBottleneck: 'Web app và Database tranh giành CPU/RAM trên cùng 1 máy; không thể scale riêng biệt.',
    highlights: [
      'User truy cập domain → DNS trả IP → gửi HTTP request trực tiếp vào 1 máy chủ.',
      'Phù hợp giai đoạn kiểm chứng sản phẩm ban đầu.',
    ],
    mermaid: `flowchart LR
    U["User Browser / Mobile"] --> DNS["DNS"]
    U -->|"HTTP"| S["Single Server<br/>(Web App + DB + Cache)"]`,
  },
  {
    step: 2,
    title: 'Separate Web Tier & Data Tier',
    usersScale: '1,000 – 10,000 users',
    addedComponent: 'Dedicated Database Server (SQL/NoSQL)',
    bottleneckSolved: 'Giải phóng tài nguyên tranh chấp giữa tầng xử lý logic (CPU-bound) và tầng lưu trữ (I/O-bound).',
    nextBottleneck: 'Web Server đơn lẻ là Single Point of Failure (SPOF) và không chịu nổi lượng kết nối đồng thời lớn.',
    highlights: [
      'Hai tầng có thể nâng cấp phần cứng (Vertical Scaling) độc lập.',
      'Chọn Relational DB (PostgreSQL/MySQL) mặc định, hoặc NoSQL khi cần cực thấp latency / dữ liệu phi cấu trúc.',
    ],
    mermaid: `flowchart LR
    U["Users"] --> WS["Web / Mobile Server"]
    WS <-->|"SQL / NoSQL"| DB["Database Server"]`,
  },
  {
    step: 3,
    title: 'Load Balancer & Web Cluster',
    usersScale: '10,000 – 100,000 users',
    addedComponent: 'Load Balancer + Multiple Web Servers (Private IP)',
    bottleneckSolved: 'Loại bỏ SPOF ở Web Tier; cho phép mở rộng ngang (Horizontal Scaling) và tự động Failover.',
    nextBottleneck: 'Database vẫn là 1 máy duy nhất → SPOF và quá tải lượng truy vấn ĐỌC (Read-heavy).',
    highlights: [
      'Người dùng chỉ thấy Public IP của Load Balancer; web servers giao tiếp nội bộ qua Private IP bảo mật hơn.',
      'Nếu Server 1 sập, LB tự chuyển toàn bộ traffic sang Server 2.',
    ],
    mermaid: `flowchart LR
    U["Users"] --> LB["Load Balancer (Public IP)"]
    LB -->|"Private IP"| W1["Web Server 1"]
    LB -->|"Private IP"| W2["Web Server 2"]
    W1 & W2 --> DB["Single Database"]`,
  },
  {
    step: 4,
    title: 'Database Master-Slave Replication',
    usersScale: '100,000 – 500,000 users',
    addedComponent: 'Master DB (Write) + Slave DBs (Read)',
    bottleneckSolved: 'Tăng thông lượng đọc song song (vì đa số app có Read >> Write) và sao lưu dữ liệu chống mất mát.',
    nextBottleneck: 'Đọc lặp đi lặp lại dữ liệu nóng từ ổ đĩa DB vẫn tốn độ trễ hàng chục ms và gây nặng tải cho Slaves.',
    highlights: [
      'Master nhận INSERT/UPDATE/DELETE; Slaves nhận SELECT.',
      'Nếu Master sập, một Slave sẽ được promote lên làm Master mới.',
    ],
    mermaid: `flowchart LR
    LB["Load Balancer"] --> WS["Web Servers"]
    WS -->|"Writes"| M["Master DB"]
    WS -->|"Reads"| S1["Slave DB 1"]
    WS -->|"Reads"| S2["Slave DB 2"]
    M -->|"Replication"| S1
    M -->|"Replication"| S2`,
  },
  {
    step: 5,
    title: 'Cache Tier (Cache-Aside)',
    usersScale: '500,000 – 1M users',
    addedComponent: 'In-Memory Cache (Redis / Memcached)',
    bottleneckSolved: 'Giảm 80–95% tải đọc xuống Database và hạ độ trễ phản hồi từ ms xuống microsecond.',
    nextBottleneck: 'Tài nguyên tĩnh (ảnh, video, JS, CSS) vẫn đi từ máy chủ gốc khiến người dùng ở xa tải chậm.',
    highlights: [
      'Chiến lược Cache-Aside: Đọc Cache trước; nếu Miss thì đọc DB rồi ghi lại vào Cache kèm TTL.',
      'Chú ý chọn chính sách Eviction (LRU phổ biến nhất) và tránh Cache Stampede.',
    ],
    mermaid: `flowchart LR
    WS["Web Servers"] -->|"1. Check Cache"| C["Cache Tier (Redis)"]
    WS -->|"2. Miss -> Read"| S["DB Slaves"]
    WS -->|"Write"| M["DB Master"]
    M -->|"Sync"| S`,
  },
  {
    step: 6,
    title: 'CDN (Content Delivery Network)',
    usersScale: '1M – 2M users',
    addedComponent: 'Global CDN Edge Servers',
    bottleneckSolved: 'Giảm mạnh độ trễ tải ảnh/video/JS/CSS cho người dùng toàn cầu và cắt băng thông cho Origin Server.',
    nextBottleneck: 'Session lưu trên từng Web Server (Sticky Sessions) cản trở Auto-Scaling và gây mất đăng nhập khi server hỏng.',
    highlights: [
      'CDN cache static assets ở edge server gần user nhất theo HTTP header Cache-Control (TTL).',
      'Chỉ trả tiền theo dung lượng băng thông truyền tải thực tế.',
    ],
    mermaid: `flowchart TB
    U["Global Users"] -->|"Static Assets"| CDN["CDN Edge Servers"]
    U -->|"API / Dynamic"| LB["Load Balancer"]
    LB --> WS["Web Servers"]
    WS --> C["Cache"] & DB["Master / Slave DB"]`,
  },
  {
    step: 7,
    title: 'Stateless Web Tier (Shared Session)',
    usersScale: '2M – 5M users',
    addedComponent: 'Shared Session Store (Redis / NoSQL)',
    bottleneckSolved: 'Loại bỏ Sticky Sessions; bất kỳ Web Server nào cũng phục vụ được mọi user và hỗ trợ Auto-Scaling linh hoạt.',
    nextBottleneck: 'Toàn bộ hệ thống nằm ở 1 Data Center duy nhất → độ trễ cao cho user ở châu lục khác và rủi ro sập vùng.',
    highlights: [
      'Tách toàn bộ trạng thái đăng nhập (session) ra khỏi bộ nhớ Web Server.',
      'Tự động thêm/bớt Web Server theo lưu lượng đỉnh/đáy trong ngày.',
    ],
    mermaid: `flowchart LR
    U["Users"] --> LB["Load Balancer"]
    LB --> WS["Auto-Scaling Stateless Web Tier"]
    WS --> SESS["Shared Session Store (NoSQL/Redis)"]
    WS --> CACHE["Cache"] & DB["DB Cluster"]`,
  },
  {
    step: 8,
    title: 'Multi-Data Center (GeoDNS)',
    usersScale: '5M – 10M users',
    addedComponent: 'GeoDNS + Multi-Region Data Centers',
    bottleneckSolved: 'Định tuyến user về DC gần nhất (US-East vs US-West), đạt High Availability kể cả khi 1 trung tâm dữ liệu gặp thảm họa.',
    nextBottleneck: 'Các tác vụ xử lý nặng (nén ảnh, gửi email, xuất báo cáo) chạy đồng bộ làm nghẽn Web Server khi traffic tăng vọt.',
    highlights: [
      'GeoDNS tự động chuyển hướng 100% traffic sang DC khỏe nếu 1 DC bị sự cố.',
      'Giải quyết 3 bài toán: Traffic redirection, Cross-DC Data Replication, và Automated Multi-DC Deployment.',
    ],
    mermaid: `flowchart TB
    U["Global Users"] --> GDNS["GeoDNS"]
    GDNS -->|"US-East"| DC1["DC 1: LB -> Web -> Cache/DB"]
    GDNS -->|"US-West"| DC2["DC 2: LB -> Web -> Cache/DB"]
    DC1 <-->|"Async Data Sync"| DC2`,
  },
  {
    step: 9,
    title: 'Message Queue & Async Workers',
    usersScale: '10M – 30M users',
    addedComponent: 'Message Queue (Kafka/SQS) + Worker Pool',
    bottleneckSolved: 'Tách rời (Decouple) Producer và Consumer; Web Server trả phản hồi tức thì còn tác vụ nặng được Worker xử lý bất đồng bộ.',
    nextBottleneck: 'Master Database đơn lẻ không thể chứa nổi hàng trăm TB dữ liệu hoặc chịu nổi hàng chục nghìn Write QPS.',
    highlights: [
      'Web Server đẩy job vào Queue và trả về ngay; Worker tự scale theo độ dài hàng đợi.',
      'Bổ sung hệ thống Logging tập trung, Metrics (Host / Aggregated / Business) và CI/CD Automation.',
    ],
    mermaid: `flowchart LR
    WS["Web Servers (Producer)"] --> MQ["Message Queue"]
    MQ --> W1["Worker 1"]
    MQ --> W2["Worker 2"]
    W1 & W2 --> DB["Database & Storage"]
    WS -.-> MON["Logging & Metrics"]`,
  },
  {
    step: 10,
    title: 'Database Sharding (Horizontal Partitioning)',
    usersScale: '50M+ users',
    addedComponent: 'Sharded DB Cluster (Consistent Hashing)',
    bottleneckSolved: 'Chia nhỏ cơ sở dữ liệu thành nhiều shard độc lập để scale vô hạn dung lượng lưu trữ và thông lượng Ghi (Write QPS).',
    nextBottleneck: 'Quản trị độ phức tạp của Sharding: Resharding (Consistent Hashing), Celebrity Problem (Hotspot Key), và Denormalization.',
    highlights: [
      'Chọn Shard Key cẩn thận (user_id % N hoặc Consistent Hashing) để phân bố dữ liệu đều.',
      'Cấp shard riêng cho các Celebrity lớn và denormalize bảng để tránh JOIN xuyên shard.',
    ],
    mermaid: `flowchart TB
    WS["Stateless Web Tier + Cache + CDN"] --> R["Shard Router (Consistent Hashing)"]
    R --> SH0["Shard 0 (Users A-G)"]
    R --> SH1["Shard 1 (Users H-N)"]
    R --> SH2["Shard 2 (Users O-Z)"]
    R --> SHC["Dedicated Celebrity Shard"]`,
  },
];

interface ZeroToMillionsStepperProps {
  theme: 'light' | 'dark';
}

export const ZeroToMillionsStepper: React.FC<ZeroToMillionsStepperProps> = ({ theme }) => {
  const [stageIdx, setStageIdx] = useState(0);
  const current = STAGES[stageIdx];

  return (
    <div className="space-y-5">
      <div className="rounded border border-[#eeeeee] dark:border-[#34383f] bg-white dark:bg-[#25282c] overflow-hidden">
        {/* Editorial Refactoring.Guru Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-[#eeeeee] dark:border-[#34383f] bg-[#fafafa] dark:bg-[#1e2125]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#fef5f4] text-[#e74c3c] border border-[#f5c6c1] dark:bg-[#e74c3c]/15 dark:border-[#e74c3c]/30 tabular-nums">
              STAGE {String(current.step).padStart(2, '0')}/10
            </span>
            <span className="text-[15px] font-bold text-[#212529] dark:text-white truncate">
              {current.title}
            </span>
            <span className="hidden sm:inline font-mono text-[11px] text-[#7f8c8d] border border-[#e5e5e5] dark:border-[#34383f] px-2 py-0.5 rounded bg-white dark:bg-[#25282c] tabular-nums">
              {current.usersScale}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={stageIdx === 0}
              onClick={() => setStageIdx((i) => Math.max(0, i - 1))}
              className="h-7 px-2.5 rounded border border-[#e5e5e5] dark:border-[#34383f] bg-white dark:bg-[#25282c] hover:border-[#ea6153] disabled:opacity-35 text-xs font-bold text-[#444444] dark:text-[#d8dce0] inline-flex items-center gap-1 transition-colors duration-150"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Trước
            </button>
            <button
              type="button"
              disabled={stageIdx === STAGES.length - 1}
              onClick={() => setStageIdx((i) => Math.min(STAGES.length - 1, i + 1))}
              className="h-7 px-3 rounded bg-[#e74c3c] hover:bg-[#d63d2d] text-white disabled:opacity-35 text-xs font-bold inline-flex items-center gap-1 transition-colors duration-150"
            >
              Tiếp <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Stepper Bar */}
        <div className="px-4 py-3.5 border-b border-[#eeeeee] dark:border-[#34383f] space-y-2.5">
          <input
            type="range"
            min={0}
            max={STAGES.length - 1}
            value={stageIdx}
            onChange={(e) => setStageIdx(Number(e.target.value))}
            className="w-full cursor-pointer"
          />
          <div className="grid grid-cols-10 gap-1">
            {STAGES.map((st, idx) => (
              <button
                key={st.step}
                type="button"
                onClick={() => setStageIdx(idx)}
                title={st.title}
                className={`h-7 rounded font-mono text-[11px] tabular-nums transition-colors duration-150 ${
                  idx === stageIdx
                    ? 'bg-[#e74c3c] text-white font-bold'
                    : idx < stageIdx
                    ? 'bg-[#fef5f4] dark:bg-[#e74c3c]/15 text-[#e74c3c] border border-[#f5c6c1] dark:border-[#e74c3c]/30 font-bold'
                    : 'bg-[#fafafa] dark:bg-[#1e2125] border border-[#eeeeee] dark:border-[#34383f] text-[#7f8c8d] hover:border-[#ea6153]'
                }`}
              >
                {String(st.step).padStart(2, '0')}
              </button>
            ))}
          </div>
          <div className="text-xs text-[#7f8c8d] dark:text-[#9aa3ad]">
            Thành phần vừa thêm:{' '}
            <span className="font-mono font-bold text-[#e74c3c]">
              {current.addedComponent}
            </span>
          </div>
        </div>

        {/* Bottleneck Delta Callouts */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#eeeeee] dark:divide-[#34383f]">
          <div className="p-4 bg-[#f7fbf4] dark:bg-[#233126]/60 border-l-[3px] border-l-[#45670d]">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#45670d] dark:text-emerald-400 mb-1">
              ✓ Nút thắt đã giải quyết
            </div>
            <p className="text-[14px] leading-relaxed text-[#444444] dark:text-[#ced4da]">
              {current.bottleneckSolved}
            </p>
          </div>
          <div className="p-4 bg-[#fef9f0] dark:bg-[#352e21]/60 border-l-[3px] border-l-[#f39c12]">
            <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#b45309] dark:text-amber-400 mb-1">
              → Nút thắt tiếp theo xuất hiện
            </div>
            <p className="text-[14px] leading-relaxed text-[#444444] dark:text-[#ced4da]">
              {current.nextBottleneck}
            </p>
          </div>
        </div>
      </div>

      <MermaidDiagram
        chart={current.mermaid}
        title={`Stage ${String(current.step).padStart(2, '0')} — ${current.title}`}
        theme={theme}
        minHeight={260}
      />

      <div className="pt-1 space-y-2">
        <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#999999]">
          Ghi chú kiến trúc ở giai đoạn này
        </div>
        <ul className="space-y-1.5 text-[14.5px] text-[#444444] dark:text-[#ced4da]">
          {current.highlights.map((h, i) => (
            <li key={i} className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#e74c3c] mt-2 shrink-0" />
              <span>{h}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
