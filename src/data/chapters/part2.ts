import { Chapter } from '../../types';

export const PART2_CHAPTERS: Chapter[] = [
  {
    id: 4,
    slug: 'design-a-rate-limiter',
    partId: 'part-2',
    title: 'Design a Rate Limiter',
    subtitle: 'Token Bucket, Leaking Bucket, Fixed/Sliding Window, Redis Lua/Sorted Set',
    vietnameseTitle: 'Thiết kế hệ thống Giới hạn Tốc độ (Rate Limiter)',
    detailed: true,
    estimatedMinutes: 35,
    tags: ['Rate Limiter', 'API Gateway', 'Token Bucket', 'Redis', 'HTTP 429', 'Lua Script'],
    linkedLab: 'rate-limiter',
    interviewEligible: true,
    overview:
      'Rate Limiter là "người gác cổng" kiểm soát số lượng request gửi vào hệ thống nhằm chống tấn công DoS, tiết kiệm chi phí hạ tầng/API và ngăn server bị quá tải.',
    beginnerAnalogy: {
      title: 'Cổng soát vé tự động ở công viên giải trí',
      story:
        'Công viên chỉ cho tối đa 5 người vào trò chơi mỗi phút để đảm bảo an toàn. Nếu 1 nhóm 10 người chạy ùa tới cùng lúc, 5 người đầu được vào (`200 OK`), 5 người sau nhận biển "Vui lòng đợi 30 giây" (`429 Too Many Requests`).',
      mapping: [
        { realWorld: 'Cổng soát vé đặt ngay lối vào', systemDesign: 'API Gateway Middleware (Server-side)' },
        { realWorld: 'Thẻ vé phát đều mỗi phút', systemDesign: 'Token Bucket / Redis Counter' },
        { realWorld: 'Biển báo "Quá đông, thử lại sau 30s"', systemDesign: 'HTTP 429 + X-Ratelimit-Retry-After' },
      ],
    },
    keyConcepts: [
      {
        term: 'API Gateway Middleware',
        explanation:
          'Vị trí lý tưởng để đặt Rate Limiter ở tầng server-side (hỗ trợ sẵn SSL termination, Auth, IP whitelisting) thay vì client-side vốn dễ bị giả mạo.',
      },
      {
        term: 'Token Bucket',
        explanation:
          'Xô chứa tối đa N token được nạp đều theo tỷ lệ cố định. Mỗi request tiêu 1 token. Cho phép burst traffic, tiết kiệm bộ nhớ, được Amazon và Stripe sử dụng.',
      },
      {
        term: 'Leaking Bucket',
        explanation:
          'Hàng đợi FIFO xả request ra với tốc độ cố định (outflow rate). Ổn định lưu lượng đầu ra (Shopify dùng), nhưng burst traffic có thể làm nghẽn request mới.',
      },
      {
        term: 'Fixed Window Counter',
        explanation:
          'Chia thời gian thành các cửa sổ cố định và đếm số request. Rất đơn giản nhưng dính lỗi Edge Spike (2x lưu lượng quanh ranh giới 2 cửa sổ).',
      },
      {
        term: 'Sliding Window Log & Counter',
        explanation:
          'Log lưu timestamp từng request (rất chính xác nhưng tốn RAM); Counter kết hợp trọng số 2 cửa sổ liền kề để vừa mượt vừa tiết kiệm RAM (Cloudflare dùng).',
      },
      {
        term: 'HTTP 429 & Response Headers',
        explanation:
          'Trả mã 429 Too Many Requests kèm `X-Ratelimit-Remaining`, `X-Ratelimit-Limit`, và `X-Ratelimit-Retry-After` để client tự điều tiết.',
      },
      {
        term: 'Race Condition trong môi trường phân tán',
        explanation:
          'Hai request đồng thời đọc cùng counter = 3 và đều ghi 4. Khắc phục triệt để bằng Redis Lua Script (atomic execution) hoặc Redis Sorted Sets.',
      },
    ],
    steps: {
      step1: {
        summary:
          'Chốt vị trí đặt Rate Limiter ở Server-side (API Gateway) thay vì Client-side vốn rất dễ bị kẻ xấu qua mặt.',
        bullets: [
          '**Vị trí đặt:** Đặt tại **API Gateway Middleware** (dùng chung với Auth, SSL) thay vì code client.',
          '**Tiêu chí chặn linh hoạt:** Theo IP, User ID, hoặc từng API endpoint (vd: 2 bài post/giây, 5 tin marketing/ngày).',
          '**Yêu cầu phi chức năng:** Độ trễ siêu thấp, tốn ít RAM, chạy được trên nhiều server (distributed) và chịu lỗi tốt.',
        ],
        callouts: [
          {
            type: 'info',
            title: '3 vị trí có thể đặt Rate Limiter',
            content:
              '1) Client-side (dễ bị fake). 2) Trong code Backend. 3) API Gateway Middleware (Kong, Envoy, AWS API Gateway) — lựa chọn chuẩn nhất cho microservices.',
          },
        ],
      },
      step2: {
        summary:
          'Hiểu nhanh 5 thuật toán cốt lõi qua hình minh họa trực quan bên dưới và cách lưu counter siêu tốc trên Redis.',
        visualId: 'ch4-five-algos',
        bullets: [
          '**Lưu counter ở đâu?** Phải lưu trên **Redis (RAM)** chứ không lưu Database ổ đĩa. Dùng 2 lệnh cực nhanh: `INCR` (tăng đếm) và `EXPIRE` (tự xóa khi hết cửa sổ).',
          '**Thử tay ngay:** Chuyển sang tab **`Interactive Lab`** ở trên để tự bấm gửi Burst request và xem Token Bucket vs Fixed Window chặn `429` trực tiếp!',
        ],
        codeOrApi: `# HTTP Response Headers chuẩn khi vượt ngưỡng
HTTP/1.1 429 Too Many Requests
X-Ratelimit-Remaining: 0
X-Ratelimit-Limit: 5
X-Ratelimit-Retry-After: 42`,
      },
      step3: {
        summary:
          'Giải quyết 2 bài toán hóc búa nhất khi chạy nhiều server: Race Condition (Redis Lua) và Đồng bộ hóa (Centralized Redis).',
        visualId: 'ch4-race-condition',
        inlineDiagram: {
          title: 'Kiến trúc chi tiết Rate Limiter phân tán với Redis & Rules Cache',
          mermaid: `flowchart LR
    C["Client"] --> RL["Rate Limiter Middleware"]
    RULES["Rules Storage (DB)"] --> WK["Workers"] --> RC["Rules Cache"] --> RL
    RL <-->|"Lua Script"| REDIS["Centralized Redis Cluster"]
    RL -->|"Allowed (200)"| API["API Servers"]
    RL -->|"Throttled (429)"| DROP["Return HTTP 429"]
    RL -.->|"Optional Defer"| MQ["Message Queue"]`,
        },
        bullets: [
          '**Quản lý Rules:** File luật lưu trên DB/Disk → Background Workers nạp định kỳ vào Rules Cache trong RAM.',
          '**Đồng bộ nhiều server:** Mọi Rate Limiter instance cùng đọc/ghi vào một **Centralized Redis Cluster** thay vì giữ bộ đếm riêng.',
          '**Chống Race Condition:** Không dùng Lock vì làm nghẽn hệ thống → dùng **Redis Lua Script** (thực thi nguyên tử) hoặc **Redis Sorted Sets**.',
        ],
        callouts: [
          {
            type: 'warning',
            title: 'Red Flag: Đừng đề xuất Lock!',
            content:
              'Đặt Distributed Lock cho từng HTTP request sẽ phá hủy độ trễ. Luôn đề xuất Redis Lua Script (atomic execution) khi interviewer hỏi về Race Condition.',
          },
        ],
      },
      step4: {
        summary:
          'Các điểm mở rộng ăn điểm ở bước Wrap Up.',
        bullets: [
          '**Hard vs Soft Rate Limiting:** Hard chặn tuyệt đối; Soft cho phép lố nhẹ trong thời gian ngắn.',
          '**Layer 7 vs Layer 3:** Ngoài HTTP (Layer 7), có thể chặn sớm ở tầng IP (Layer 3) bằng `iptables`.',
          '**Best practices phía Client:** Cache dữ liệu phía client và dùng **Exponential Backoff** khi gặp mã `429`.',
        ],
      },
    },
    diagrams: [],
    tradeoffs: [
      {
        title: 'So sánh 5 thuật toán Rate Limiting cốt lõi',
        columns: ['Thuật toán', 'Ưu điểm chính', 'Nhược điểm / Lưu ý', 'Ứng dụng thực tế'],
        rows: [
          {
            aspect: 'Token Bucket',
            optionA: 'Dễ triển khai, tốn ít RAM, cho phép burst traffic ngắn hạn.',
            optionB: 'Khó tinh chỉnh đồng thời 2 tham số bucket size & refill rate.',
            optionC: 'Amazon AWS, Stripe',
          },
          {
            aspect: 'Leaking Bucket',
            optionA: 'Bộ nhớ cố định theo queue size; tốc độ đầu ra mượt và ổn định.',
            optionB: 'Burst traffic làm đầy queue bởi request cũ, gây drop request mới.',
            optionC: 'Shopify',
          },
          {
            aspect: 'Fixed Window Counter',
            optionA: 'Đơn giản, ít RAM, dễ hiểu.',
            optionB: 'Dính lỗi Spike 2x lưu lượng tại ranh giới chuyển cửa sổ.',
            optionC: 'API nội bộ đơn giản',
          },
          {
            aspect: 'Sliding Window Log',
            optionA: 'Cực kỳ chính xác ở bất kỳ cửa sổ trượt nào.',
            optionB: 'Tốn rất nhiều bộ nhớ vì phải lưu timestamp cả request bị reject.',
            optionC: 'Hệ thống yêu cầu chính xác tuyệt đối',
          },
          {
            aspect: 'Sliding Window Counter',
            optionA: 'Làm mượt spike, tiết kiệm RAM, sai số cực nhỏ (~0.003%).',
            optionB: 'Chỉ là xấp xỉ dựa trên giả định phân bố đều ở cửa sổ trước.',
            optionC: 'Cloudflare',
          },
        ],
      },
    ],
  },

  {
    id: 5,
    slug: 'design-consistent-hashing',
    partId: 'part-2',
    title: 'Design Consistent Hashing',
    subtitle: 'Hash Ring, Virtual Nodes, Minimal Key Redistribution',
    vietnameseTitle: 'Thiết kế thuật toán Consistent Hashing',
    detailed: false,
    estimatedMinutes: 25,
    tags: ['Consistent Hashing', 'Hash Ring', 'Virtual Nodes', 'Sharding', 'Load Balancing'],
    linkedLab: 'consistent-hashing',
    interviewEligible: true,
    overview:
      'Khi dùng `hash(key) % N`, chỉ cần thêm hoặc mất 1 server sẽ khiến 80–90% key đổi chỗ gây bão truy vấn DB. Consistent Hashing đặt cả Server và Key lên 1 vòng tròn để chỉ di chuyển một phần rất nhỏ (`k / n`).',
    beginnerAnalogy: {
      title: 'Bàn tiệc hình tròn giống mặt đồng hồ',
      story:
        'Đặt 3 nhân viên phục vụ ở vị trí 12h, 4h, 8h quanh 1 bàn tròn. Mỗi khách ngồi xuống sẽ gọi nhân viên đầu tiên theo chiều kim đồng hồ. Nếu có thêm 1 nhân viên đứng ở vị trí 2h, chỉ những khách ngồi giữa 12h và 2h đổi người phục vụ — cả bàn còn lại giữ nguyên!',
      mapping: [
        { realWorld: 'Mặt đồng hồ 12 giờ', systemDesign: 'Hash Ring (SHA-1: 0 → 2^160 - 1)' },
        { realWorld: 'Nhân viên chia nhau đứng nhiều điểm', systemDesign: 'Virtual Nodes giúp chia tải đều' },
        { realWorld: 'Khách gọi người gần nhất chiều kim đồng hồ', systemDesign: 'Key tra cứu clockwise đến Server gần nhất' },
      ],
    },
    keyConcepts: [
      {
        term: 'Rehashing Problem (hash(key) % N)',
        explanation: 'Thay đổi N làm xáo trộn ~80-90% ánh xạ key, gây bão truy vấn vào DB.',
      },
      {
        term: 'Hash Ring (SHA-1: 0 đến 2^160 - 1)',
        explanation: 'Ánh xạ server (theo IP/name) và key lên cùng một không gian vòng tròn; key đi theo chiều kim đồng hồ đến server gần nhất.',
      },
      {
        term: 'Virtual Nodes (Replicas)',
        explanation: 'Mỗi server vật lý sở hữu nhiều điểm ảo trên vòng tròn giúp phân bố dữ liệu đồng đều và giảm độ lệch chuẩn (standard deviation).',
      },
      {
        term: 'Phạm vi key bị ảnh hưởng',
        explanation: 'Khi thêm/xóa 1 server, chỉ các key nằm trong đoạn ngược chiều kim đồng hồ giữa node đó và node liền trước cần di chuyển.',
      },
    ],
    steps: {
      step1: {
        summary: 'Bài toán phân phối request/data đều lên N server và hạn chế tối đa di chuyển dữ liệu khi thêm/bớt server.',
        bullets: [
          'Cần hỗ trợ horizontal scaling (thêm server khi tải tăng, gỡ bỏ khi server gặp sự cố).',
          'Giảm thiểu số key phải remap khi topology thay đổi (mục tiêu lý thuyết: chỉ k/n key bị di chuyển).',
          'Tránh phân mảnh không đều (non-uniform partition) và Hotspot Key.',
        ],
      },
      step2: {
        summary: 'Xây dựng Hash Space hình vòng tròn (Hash Ring) và luật tra cứu theo chiều kim đồng hồ.',
        visualId: 'ch5-modulo-vs-ring',
        bullets: [
          'Dùng hàm băm SHA-1 tạo không gian từ `0` đến `2^160 - 1`, nối hai đầu thành vòng tròn.',
          'Băm địa chỉ IP hoặc tên Server để đặt các node lên vòng tròn.',
          'Băm Key cần lưu/tìm để đặt lên vòng tròn, sau đó đi theo chiều kim đồng hồ (clockwise) gặp Server đầu tiên thì lưu ở đó.',
        ],
      },
      step3: {
        summary: 'Khắc phục 2 vấn đề của Hash Ring cơ bản bằng Virtual Nodes và đánh đổi độ phức tạp.',
        bullets: [
          'Vấn đề 1 — Kích thước phân vùng không đều khi thêm/xóa server (một server có thể gánh cung tròn rất lớn).',
          'Vấn đề 2 — Phân bố key không đồng đều trên vòng tròn gây hotspot.',
          'Giải pháp Virtual Nodes: Mỗi server vật lý đại diện bởi nhiều virtual node (vd `s0_0, s0_1, ..., s0_100`). Với 100–200 virtual nodes, độ lệch chuẩn giảm xuống ~5%–10%.',
          'Trade-off: Tăng số lượng virtual nodes giúp phân bố đều hơn nhưng tốn nhiều bộ nhớ lưu metadata vòng tròn hơn.',
        ],
      },
      step4: {
        summary: 'Ứng dụng thực tế của Consistent Hashing trong các hệ thống công nghiệp.',
        bullets: [
          'Amazon DynamoDB (phân vùng dữ liệu), Apache Cassandra (phân vùng dữ liệu giữa các node trong cluster).',
          'Discord Chat Application, Akamai CDN, Maglev Network Load Balancer (Google).',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch5-ring',
        title: 'Consistent Hashing Ring & Định tuyến chiều kim đồng hồ',
        mermaid: `flowchart LR
    K0["Key 0 (hash)"] -->|"Clockwise"| S0["Server 0 (s0_0, s0_1...)"]
    K1["Key 1 (hash)"] -->|"Clockwise"| S1["Server 1 (s1_0, s1_1...)"]
    K2["Key 2 (hash)"] -->|"Clockwise"| S2["Server 2 (s2_0, s2_1...)"]
    S0 -.->|"Ring Wrap"| S1
    S1 -.->|"Ring Wrap"| S2
    S2 -.->|"Ring Wrap"| S0`,
      },
    ],
    tradeoffs: [
      {
        title: 'Modulo Hashing vs Consistent Hashing + Virtual Nodes',
        columns: ['Tiêu chí', 'Modulo (hash(k) % N)', 'Consistent Hashing + VNodes'],
        rows: [
          {
            aspect: 'Khi thêm/xóa 1 server',
            optionA: 'Gần như toàn bộ key đổi vị trí (Cache miss storm).',
            optionB: 'Chỉ ~k/n key nằm liền kề phải di chuyển.',
          },
          {
            aspect: 'Độ đồng đều phân tải',
            optionA: 'Đều nếu hash tốt nhưng cứng nhắc với N.',
            optionB: 'Rất đều khi dùng 100–200 Virtual Nodes / server.',
          },
          {
            aspect: 'Hỗ trợ phần cứng không đồng nhất',
            optionA: 'Khó điều chỉnh trọng số server.',
            optionB: 'Dễ dàng: server mạnh gán nhiều Virtual Nodes hơn.',
          },
        ],
      },
    ],
  },

  {
    id: 6,
    slug: 'design-a-key-value-store',
    partId: 'part-2',
    title: 'Design a Key-Value Store',
    subtitle: 'CAP Theorem, Quorum (W+R>N), Vector Clocks, Gossip, Merkle Tree, LSM/SSTable',
    vietnameseTitle: 'Thiết kế hệ thống lưu trữ Key-Value phân tán',
    detailed: false,
    estimatedMinutes: 35,
    tags: ['Key-Value Store', 'CAP Theorem', 'Quorum', 'Vector Clocks', 'Gossip', 'SSTable', 'Merkle Tree'],
    interviewEligible: true,
    overview:
      'Thiết kế cơ sở dữ liệu Key-Value phân tán như Amazon Dynamo / Cassandra — nơi hội tụ đủ bộ công cụ của hệ phân tán: CAP Theorem, Quorum, Vector Clocks, Gossip, Merkle Tree và LSM-Tree.',
    beginnerAnalogy: {
      title: 'Hệ thống tủ giữ đồ đa chi nhánh có sao lưu & sổ đối chiếu',
      story:
        'Để không bao giờ mất đồ khi 1 chi nhánh cúp điện, mỗi món đồ được sao chép vào 3 chi nhánh (N=3). Gửi thành công ở 2 nơi (W=2) và khi lấy hỏi 2 nơi (R=2) thì chắc chắn gặp bản mới nhất (W+R > N).',
      mapping: [
        { realWorld: 'Ghi vào sổ tay trước rồi mới cất kho', systemDesign: 'Commit Log + MemTable → SSTable' },
        { realWorld: 'Nhân viên gọi điện hỏi thăm nhau định kỳ', systemDesign: 'Gossip Protocol phát hiện node chết' },
        { realWorld: 'Gửi nhờ tủ hàng xóm lúc tủ mình sửa', systemDesign: 'Hinted Handoff xử lý lỗi tạm thời' },
      ],
    },
    keyConcepts: [
      {
        term: 'CAP Theorem',
        explanation: 'Khi xảy ra Network Partition (P) — điều không thể tránh trong hệ phân tán — chỉ được chọn Consistency (CP) hoặc Availability (AP).',
      },
      {
        term: 'Quorum Consensus (N, W, R)',
        explanation: 'N là số bản sao; W là write quorum; R là read quorum. Khi W + R > N đảm bảo Strong Consistency (ít nhất 1 node giao nhau giữ bản mới nhất).',
      },
      {
        term: 'Vector Clocks',
        explanation: 'Cặp `[server, version]` gắn vào dữ liệu để phát hiện xung đột phiên bản (conflict) và giao client giải quyết (reconcile).',
      },
      {
        term: 'Gossip Protocol',
        explanation: 'Giao thức phi tập trung phát hiện node chết bằng cách trao đổi heartbeat counter định kỳ với các node ngẫu nhiên.',
      },
      {
        term: 'Hinted Handoff & Merkle Tree',
        explanation: 'Hinted Handoff xử lý lỗi tạm thời (Sloppy Quorum); Merkle Tree (hash tree) so sánh nhanh dữ liệu lệch để đồng bộ khi lỗi vĩnh viễn.',
      },
      {
        term: 'Commit Log + MemTable + SSTable + Bloom Filter',
        explanation: 'Đường ghi append-only cực nhanh (LSM-tree), flush xuống đĩa thành SSTable bất biến, dùng Bloom Filter tăng tốc đường đọc.',
      },
    ],
    steps: {
      step1: {
        summary: 'Xác định kích thước cặp key-value nhỏ (< 10 KB), hỗ trợ lưu trữ cực lớn, high availability, tự động scale và có thể tùy chỉnh mức độ nhất quán (tunable consistency).',
        bullets: [
          'Hai thao tác chính: `put(key, value)` và `get(key)`.',
          'Độ trễ thấp, khả năng chịu lỗi tự động khi node hỏng.',
          'Có thể đánh đổi giữa Consistency và Latency thông qua cấu hình W, R, N.',
        ],
      },
      step2: {
        summary: 'Kiến trúc phân tán dựa trên Consistent Hashing Ring để phân mảnh (Data Partition) và sao lưu (Data Replication).',
        bullets: [
          'Phân mảnh dữ liệu bằng Consistent Hashing + Virtual Nodes.',
          'Replication: Lưu dữ liệu tại N máy chủ vật lý đầu tiên theo chiều kim đồng hồ (chọn các node ở các Data Center khác nhau để chống thảm họa vùng).',
          'Coordinator node đứng ra điều phối request đọc/ghi giữa client và N replica nodes.',
        ],
      },
      step3: {
        summary: 'Đi sâu vào Quorum, Versioning (Vector Clocks), Failure Handling và Write/Read Path nội bộ của 1 node.',
        visualId: 'ch6-quorum-simulator',
        bullets: [
          'Quorum Tuning: `R = 1, W = N` tối ưu đọc cực nhanh; `W = 1, R = N` tối ưu ghi cực nhanh; `W + R > N` đạt strong consistency; `W + R <= N` không đảm bảo strong consistency.',
          'Failure Detection: Dùng Gossip Protocol thay vì all-to-all multicasting. Mỗi node giữ danh sách heartbeat; nếu quá ngưỡng không tăng và nhiều node xác nhận → đánh dấu node chết.',
          'Temporary Failure: Sloppy Quorum + Hinted Handoff (node khỏe tạm nhận ghi thay và đẩy lại khi node cũ phục hồi).',
          'Permanent Failure: Anti-Entropy dùng Merkle Tree so sánh hash từ root xuống lá để chỉ truyền đúng bucket dữ liệu bị lệch.',
          'Write Path (Cassandra style): Ghi vào Commit Log (disk append-only) → ghi vào MemTable (RAM) → khi đầy flush thành SSTable (disk). Read Path: kiểm tra MemTable → dùng Bloom Filter xác định SSTable chứa key → trả kết quả.',
        ],
      },
      step4: {
        summary: 'Bảng tóm tắt kỹ thuật cho từng bài toán cốt lõi của Key-Value Store.',
        bullets: [
          'Lưu trữ dữ liệu lớn → Consistent Hashing.',
          'High Availability đọc/ghi → Data Replication + Multi-DC + Vector Clocks.',
          'Xử lý lỗi tạm thời → Sloppy Quorum & Hinted Handoff.',
          'Phục hồi lỗi vĩnh viễn → Merkle Tree Anti-Entropy.',
          'Phát hiện lỗi phi tập trung → Gossip Protocol.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch6-write-path',
        title: 'Write Path & Read Path bên trong một Storage Node (LSM-Tree)',
        mermaid: `flowchart LR
    W["Write Request"] --> CL["1. Append Commit Log (Disk)"]
    W --> MT["2. Write MemTable (RAM)"]
    MT -->|"When Full (Flush)"| SST["3. SSTables (Immutable Disk)"]
    R["Read Request"] --> MT
    R -.->|"Not in RAM"| BF["Bloom Filter"]
    BF --> SST`,
      },
    ],
    tradeoffs: [
      {
        title: 'CAP Theorem: CP vs AP Systems',
        columns: ['Tiêu chí', 'CP System (Consistency + Partition Tolerance)', 'AP System (Availability + Partition Tolerance)'],
        rows: [
          {
            aspect: 'Hành vi khi đứt mạng (Partition)',
            optionA: 'Chặn thao tác ghi để tránh dữ liệu không nhất quán.',
            optionB: 'Vẫn tiếp tục nhận đọc/ghi dù dữ liệu có thể tạm cũ (stale).',
          },
          {
            aspect: 'Ví dụ thực tế',
            optionA: 'Hệ thống ngân hàng, ZooKeeper, etcd, HBase.',
            optionB: 'DynamoDB, Cassandra, CouchDB, Shopping Cart.',
          },
        ],
      },
    ],
  },

  {
    id: 7,
    slug: 'design-a-unique-id-generator',
    partId: 'part-2',
    title: 'Design a Unique ID Generator',
    subtitle: 'Multi-Master, UUID, Ticket Server, Twitter Snowflake 64-bit',
    vietnameseTitle: 'Thiết kế bộ sinh Unique ID phân tán',
    detailed: false,
    estimatedMinutes: 20,
    tags: ['Unique ID', 'Snowflake', '64-bit', 'UUID', 'Distributed Systems', 'NTP'],
    linkedLab: 'snowflake',
    interviewEligible: true,
    overview:
      'Khi có nhiều server chạy song song, không thể dùng `auto_increment` của 1 DB đơn lẻ. Twitter Snowflake chia số nguyên 64-bit thành 5 cụm ý nghĩa để mỗi máy tự sinh tới 4,096 ID/ms mà không cần hỏi nhau.',
    beginnerAnalogy: {
      title: 'Số Căn Cước Công Dân (CCCD) 12 chữ số',
      story:
        'Mỗi số CCCD không cần 1 máy duy nhất cấp cho cả nước vì nó ghép từ các cụm cố định: Mã tỉnh + Giới tính/Năm sinh + Số thứ tự ngẫu nhiên. Twitter Snowflake cũng ghép: Thời gian (41b) + Mã Trung tâm (5b) + Mã Máy (5b) + Số đếm trong 1ms (12b).',
      mapping: [
        { realWorld: 'Năm sinh trên CCCD', systemDesign: 'Timestamp 41 bits (tự sắp xếp theo thời gian)' },
        { realWorld: 'Mã tỉnh / thành phố', systemDesign: 'Datacenter ID (5b) + Machine ID (5b)' },
        { realWorld: 'Số thứ tự trong ngày', systemDesign: 'Sequence 12 bits (4,096 ID / ms / máy)' },
      ],
    },
    keyConcepts: [
      {
        term: 'Twitter Snowflake (64-bit)',
        explanation: '1 bit sign (0) + 41 bit timestamp (ms, dùng được ~69 năm) + 5 bit datacenter ID (32 DC) + 5 bit machine ID (32 máy/DC) + 12 bit sequence (4,096 ID/ms/máy).',
      },
      {
        term: 'Multi-Master Auto-Increment',
        explanation: 'Mỗi DB tăng theo bước nhảy k (số server). Khó scale khi thêm/bớt DB và không tăng dần theo thời gian giữa các server.',
      },
      {
        term: 'UUID (128-bit)',
        explanation: 'Sinh độc lập không cần đồng bộ, xác suất trùng cực thấp. Nhưng dài 128-bit, không thuần số, không sắp xếp theo thời gian.',
      },
      {
        term: 'Ticket Server (Flickr)',
        explanation: 'Dùng một DB tập trung chuyên phát `auto_increment`. Đơn giản cho quy mô vừa nhưng tạo Single Point of Failure.',
      },
    ],
    steps: {
      step1: {
        summary: 'Chốt 5 yêu cầu bắt buộc cho bộ sinh ID phân tán.',
        bullets: [
          'ID phải duy nhất (unique) trên toàn hệ thống.',
          'Chỉ chứa chữ số (numerical values only).',
          'Vừa vặn trong kiểu dữ liệu 64-bit.',
          'Sắp xếp được theo thứ tự thời gian (ordered by date/time).',
          'Thông lượng tối thiểu: sinh được 10,000 ID mỗi giây.',
        ],
      },
      step2: {
        summary: 'Đánh giá 4 hướng tiếp cận: Multi-master, UUID, Ticket Server, và Twitter Snowflake.',
        bullets: [
          'Multi-master replication: Khó mở rộng đa DC, ID không đồng bộ thứ tự thời gian giữa các node.',
          'UUID: 128-bit (vượt giới hạn 64-bit), chứa ký tự hex, không sắp xếp theo thời gian (gây phân mảnh B-Tree index trong DB).',
          'Ticket Server: Tạo SPOF; nếu nhân bản nhiều Ticket Server lại gặp bài toán đồng bộ.',
          'Twitter Snowflake: Đáp ứng trọn vẹn cả 5 yêu cầu — chia cấu trúc 64-bit thành các cụm ý nghĩa độc lập.',
        ],
      },
      step3: {
        summary: 'Giải phẫu cấu trúc 64-bit của Twitter Snowflake và tính toán dung lượng từng cụm bit.',
        visualId: 'ch7-snowflake-anatomy',
        bullets: [
          'Sign bit (1 bit): Luôn là `0` để đảm bảo ID là số nguyên dương (dự phòng tương lai).',
          'Timestamp (41 bits): Số millisecond tính từ mốc Epoch tùy chọn (vd Twitter epoch `1288834974657`). Tối đa `2^41 - 1` ms ≈ **69 năm**.',
          'Datacenter ID (5 bits): Hỗ trợ `2^5 = 32` trung tâm dữ liệu.',
          'Machine ID (5 bits): Hỗ trợ `2^5 = 32` máy chủ trong mỗi trung tâm dữ liệu (tổng 1,024 node).',
          'Sequence number (12 bits): Tăng thêm 1 cho mỗi ID sinh trong cùng 1 ms trên cùng 1 máy, reset về 0 ở ms kế tiếp → tối đa `2^12 = 4,096` ID / ms / máy (~4 triệu ID/giây/máy).',
        ],
        codeOrApi: `| 0 (1b) | Timestamp in ms (41 bits) | DC (5b) | Machine (5b) | Sequence (12b) |
  Sign     ~69 years from Epoch        0..31      0..31         0..4095 / ms`,
      },
      step4: {
        summary: 'Những điểm nâng cao ở phần Wrap Up.',
        bullets: [
          'Clock Synchronization (NTP): Các máy chủ có thể bị lệch đồng hồ (clock drift) hoặc đồng hồ lùi lại → dùng NTP và cơ chế chờ/từ chối sinh ID nếu phát hiện clock rollback.',
          'Tùy biến phân bổ bit: Ứng dụng ít đồng thời nhưng sống lâu có thể giảm sequence bits để tăng timestamp bits.',
          'High Availability: Bộ sinh ID là dịch vụ mission-critical nên phải chạy phân tán đa node không có SPOF.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch7-snowflake',
        title: 'Cấu trúc 64-bit của Twitter Snowflake ID',
        mermaid: `flowchart LR
    B1["Sign Bit<br/>1 bit (0)"] --> B2["Timestamp<br/>41 bits (~69 yrs)"]
    B2 --> B3["Datacenter ID<br/>5 bits (0-31)"]
    B3 --> B4["Machine ID<br/>5 bits (0-31)"]
    B4 --> B5["Sequence<br/>12 bits (0-4095/ms)"]`,
      },
    ],
    tradeoffs: [
      {
        title: 'So sánh 4 phương pháp sinh Unique ID',
        columns: ['Phương pháp', 'Ưu điểm', 'Nhược điểm'],
        rows: [
          { aspect: 'Multi-Master', optionA: 'Dùng sẵn auto_increment của DB.', optionB: 'Khó scale đa DC, không chuẩn thứ tự thời gian.' },
          { aspect: 'UUID (128-bit)', optionA: 'Không cần đồng bộ giữa các máy, cực dễ tạo.', optionB: '128-bit, không phải số, không sort theo thời gian.' },
          { aspect: 'Ticket Server', optionA: 'ID thuần số, dễ triển khai cho app nhỏ/vừa.', optionB: 'Single Point of Failure.' },
          { aspect: 'Twitter Snowflake', optionA: '64-bit, thuần số, sort theo thời gian, throughput cực cao.', optionB: 'Phụ thuộc đồng bộ đồng hồ (NTP / clock drift).' },
        ],
      },
    ],
  },
];
