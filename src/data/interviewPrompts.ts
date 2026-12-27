import { MockInterviewPrompt } from '../types';

export const INTERVIEW_PROMPTS: MockInterviewPrompt[] = [
  {
    chapterId: 4,
    title: 'Design a Rate Limiter',
    promptStatement:
      'Hãy thiết kế một hệ thống Rate Limiter phân tán cho nền tảng API thương mại phục vụ hàng triệu người dùng mỗi ngày.',
    step1Checklist: [
      'Xác định vị trí: Client-side hay Server-side / API Gateway?',
      'Tiêu chí throttle: theo IP, User ID, API endpoint hay linh hoạt theo rules?',
      'Quy mô hệ thống (startup hay big tech) và có chạy trong môi trường phân tán không?',
      'Rate Limiter là service độc lập hay nhúng trong application code?',
      'Có cần thông báo cho user khi bị throttle (HTTP 429 + Headers) không?',
    ],
    step1Hints: [
      'Server-side tại API Gateway middleware là phương án ưu tiên.',
      'Yêu cầu phi chức năng: Low latency, ít RAM, Distributed, Fault-tolerant (không làm sập hệ thống chính nếu gặp lỗi).',
    ],
    step2Prompt:
      'Đề xuất vị trí đặt Rate Limiter, chọn 1–2 thuật toán phù hợp (Token Bucket / Sliding Window Counter) và vẽ luồng xử lý request đi qua Redis.',
    step2Hints: [
      'So sánh nhanh Token Bucket (cho phép burst, AWS/Stripe) vs Leaking Bucket (outflow đều, Shopify) vs Sliding Window Counter (Cloudflare).',
      'Dùng Redis in-memory với lệnh `INCR` và `EXPIRE` thay vì DB ổ cứng.',
    ],
    step3FocusAreas: [
      'Cách tải và cache cấu hình Rules (Workers kéo rules từ disk vào cache).',
      'Xử lý Race Condition trong môi trường đồng thời cao (Redis Lua Script / Sorted Set).',
      'Đồng bộ trạng thái giữa nhiều Rate Limiter instances (Centralized Redis).',
      'HTTP 429 Headers (`X-Ratelimit-Remaining`, `Limit`, `Retry-After`) & Message Queue fallback.',
    ],
    step3Hints: [
      'Tránh đề xuất Distributed Lock cho mỗi request vì gây bottleneck latency; dùng Redis Lua Script để thực thi nguyên tử.',
    ],
    step4Checklist: [
      'Nêu các điểm nghẽn (Redis cluster sharding, Multi-DC latency).',
      'Thảo luận Hard vs Soft Rate Limiting & Layer 7 vs Layer 3 (`iptables`).',
      'Chiến lược Monitoring để tinh chỉnh thuật toán/rules theo traffic thực tế.',
      'Best practices phía Client (caching, exponential backoff retry).',
    ],
    step4Hints: [
      'Ghi điểm bằng cách nhắc Monitoring: nếu thấy nhiều traffic hợp lệ bị drop khi Flash Sale, có thể chuyển sang Token Bucket hoặc nới ngưỡng.',
    ],
    sampleMermaid: `flowchart LR
    C["Client"] --> GW["API Gateway / Rate Limiter"]
    GW <-->|"Lua Script"| RD["Redis Cluster"]
    RC["Rules Cache"] --> GW
    GW -->|"200 OK"| API["Backend APIs"]
    GW -->|"429"| REJ["Throttled Response"]`,
  },
  {
    chapterId: 5,
    title: 'Design Consistent Hashing',
    promptStatement:
      'Thiết kế cơ chế phân phối key đều lên cụm N cache server sao cho khi thêm hoặc mất server, lượng dữ liệu phải di chuyển là nhỏ nhất.',
    step1Checklist: [
      'Xác định bài toán: Cache cluster / Sharded DB có bao nhiêu server? Tần suất thêm/xóa node?',
      'Hỏi xem cấu hình phần cứng các server có đồng nhất hay không (heterogeneous servers)?',
      'Xác nhận mục tiêu tối đa phần trăm key dịch chuyển (k/n).',
    ],
    step1Hints: [
      'Chứng minh nhanh tại sao `hash(key) % N` thất bại khi N thay đổi (gây cache miss storm ~80-90%).',
    ],
    step2Prompt:
      'Thiết kế Hash Ring (SHA-1: 0..2^160-1), cách đặt server/key lên vòng tròn và luật tìm kiếm chiều kim đồng hồ.',
    step2Hints: [
      'Dùng mảng có thứ tự (sorted array / BST) lưu vị trí hash của các node để tra cứu bằng Binary Search O(log N).',
    ],
    step3FocusAreas: [
      'Giải quyết phân vùng không đều và hotspot bằng Virtual Nodes (100–200 vnodes/server).',
      'Xác định chính xác dải key bị ảnh hưởng khi thêm hoặc xóa 1 server.',
      'Hỗ trợ server cấu hình khác nhau (gán số lượng vnodes tỷ lệ với sức mạnh máy).',
    ],
    step3Hints: [
      'Nhấn mạnh Trade-off của số lượng Virtual Nodes: nhiều vnodes → phân bố đều hơn (giảm std dev xuống 5-10%) nhưng tốn RAM và chậm hơn khi cập nhật ring.',
    ],
    step4Checklist: [
      'Đánh giá độ phức tạp tìm kiếm O(log(M*V)) và chi phí lưu trữ metadata.',
      'Kể tên các hệ thống thực tế ứng dụng: DynamoDB, Cassandra, Discord, Akamai CDN.',
      'Xử lý Hot Key cực đoan (kết hợp local cache / key splitting).',
    ],
    step4Hints: [
      'Consistent Hashing phân tán key đều nhưng không tự động giải quyết 1 single key bị truy cập triệu lần/s (vẫn cần replication hoặc local cache).',
    ],
    sampleMermaid: `flowchart LR
    K["hash(key)"] -->|"Binary Search Clockwise"| VN["Virtual Node (s1_42)"]
    VN --> S1["Physical Server 1"]`,
  },
  {
    chapterId: 6,
    title: 'Design a Key-Value Store',
    promptStatement:
      'Hãy thiết kế một cơ sở dữ liệu Key-Value phân tán có tính sẵn sàng cao và tự động mở rộng (tương tự Amazon Dynamo / Cassandra).',
    step1Checklist: [
      'Kích thước trung bình của cặp Key-Value? (< 10 KB)',
      'Yêu cầu tổng dung lượng lưu trữ lớn hay nhỏ? Có tự động scale không?',
      'Ưu tiên Consistency (CP) hay Availability (AP) hay cho phép tùy chỉnh (Tunable)?',
      'Độ trễ mong muốn cho put(key, val) và get(key)?',
    ],
    step1Hints: [
      'Làm rõ ngay CAP Theorem: vì Network Partition luôn có thể xảy ra, cần thống nhất mức độ nhất quán chấp nhận được.',
    ],
    step2Prompt:
      'Vẽ kiến trúc phân tán gồm Consistent Hashing Ring, Data Replication (N bản sao đa DC) và Coordinator Node.',
    step2Hints: [
      'Chọn N node vật lý phân biệt (bỏ qua virtual node trùng server vật lý) và ưu tiên khác Data Center.',
    ],
    step3FocusAreas: [
      'Quorum Consensus (W + R > N) và đánh đổi Latency vs Consistency.',
      'Versioning & Conflict Resolution bằng Vector Clocks.',
      'Failure Detection (Gossip Protocol) + Temporary Failure (Hinted Handoff) + Permanent Failure (Merkle Tree).',
      'Storage Engine nội bộ: Commit Log → MemTable → SSTable + Bloom Filter.',
    ],
    step3Hints: [
      'Mô tả rõ Write Path append-only cực nhanh (LSM-Tree) và Read Path dùng Bloom Filter để không phải mở mọi SSTable.',
    ],
    step4Checklist: [
      'Tóm tắt bản đồ "Vấn đề → Kỹ thuật giải quyết".',
      'Nêu vấn đề Compaction của SSTable và kiểm soát kích thước Vector Clocks.',
      'Monitoring node health, replication lag và disk I/O.',
    ],
    step4Hints: [
      'Vector Clocks có thể phình to nếu nhiều server ghi liên tục → cắt bớt các cặp cũ nhất khi vượt ngưỡng (thực tế Dynamo dùng).',
    ],
    sampleMermaid: `flowchart LR
    C["Client"] --> COORD["Coordinator Node"]
    COORD -->|"Write Quorum W"| N1["Replica 1 (DC-A)"]
    COORD -->|"Write Quorum W"| N2["Replica 2 (DC-B)"]
    COORD -->|"Async"| N3["Replica 3 (DC-C)"]`,
  },
  {
    chapterId: 7,
    title: 'Design a Unique ID Generator',
    promptStatement:
      'Thiết kế một hệ thống sinh Unique ID trong môi trường phân tán đáp ứng tối thiểu 10,000 ID/giây, gọn trong 64-bit và sắp xếp được theo thời gian.',
    step1Checklist: [
      'ID chỉ gồm chữ số hay có cả chữ cái?',
      'Độ dài tối đa của ID? (64-bit)',
      'ID có cần tăng dần theo thời gian (sortable by time) không?',
      'Thông lượng yêu cầu (IDs/second)? (10,000/s)',
    ],
    step1Hints: [
      'Chốt đủ 5 tiêu chí: Unique, Numerical only, 64-bit, Ordered by date, >= 10,000 ID/s.',
    ],
    step2Prompt:
      'Đánh giá nhanh 4 giải pháp (Multi-master, UUID, Ticket Server, Snowflake) và giải thích tại sao chọn Snowflake.',
    step2Hints: [
      'UUID dài 128-bit và không sort được; Ticket Server bị SPOF; Multi-master khó scale đa DC.',
    ],
    step3FocusAreas: [
      'Giải phẫu 64-bit: 1 sign + 41 timestamp + 5 datacenter + 5 machine + 12 sequence.',
      'Tính tuổi thọ 41-bit timestamp (~69 năm từ custom epoch) và thông lượng 12-bit sequence (4,096 ID/ms/máy).',
      'Cách xử lý Clock Synchronization & Clock Rollback (NTP).',
    ],
    step3Hints: [
      'Nếu đồng hồ bị lùi vài ms do NTP, có thể đợi đến khi đồng hồ vượt timestamp cũ hoặc báo lỗi/dùng backup machine ID.',
    ],
    step4Checklist: [
      'Thảo luận khả năng tùy biến phân bổ bit theo đặc thù nghiệp vụ.',
      'High Availability cho ID Generator service & Monitoring clock drift.',
    ],
    step4Hints: [
      'Ứng dụng cần sống > 69 năm và ít đồng thời có thể chuyển bớt bit từ sequence sang timestamp.',
    ],
    sampleMermaid: `flowchart LR
    S["Sign (1b)"] --> T["Timestamp (41b)"] --> DC["DC (5b)"] --> M["Machine (5b)"] --> SEQ["Seq (12b)"]`,
  },
  {
    chapterId: 8,
    title: 'Design a URL Shortener',
    promptStatement:
      'Hãy thiết kế dịch vụ rút gọn URL giống TinyURL hỗ trợ 100 triệu URL mới mỗi ngày và tỷ lệ Đọc:Ghi là 10:1.',
    step1Checklist: [
      'Traffic ước tính (100M writes/day, read:write = 10:1)?',
      'Độ dài tối đa và bộ ký tự cho phép ([0-9, a-z, A-Z])?',
      'Short URL có được cập nhật, xóa hay hết hạn (TTL) không?',
      'Có yêu cầu Click Analytics hay không? (quyết định 301 vs 302)',
    ],
    step1Hints: [
      'Write QPS ≈ 1,160/s; Read QPS ≈ 11,600/s; 10 năm = 365 tỷ records → cần 62^7 ≈ 3.52 nghìn tỷ (7 ký tự).',
    ],
    step2Prompt:
      'Thiết kế 2 REST API (`POST /api/v1/data/shorten` và `GET /api/v1/:shortUrl`), chọn 301 vs 302 và vẽ sơ đồ tổng quan.',
    step2Hints: [
      'Phân tích rõ trade-off 301 (browser cache, giảm tải server) vs 302 (luôn đi qua server, đo được analytics).',
    ],
    step3FocusAreas: [
      'Data model (`id`, `shortURL`, `longURL`) và chứng minh độ dài 7 ký tự Base 62.',
      'So sánh Hash + Collision Resolution (CRC32/MD5 + Bloom Filter) vs Base 62 + Unique ID Generator.',
      'Luồng URL Shortening chi tiết (kiểm tra trùng longURL, sinh ID, Base 62, lưu DB).',
      'Luồng URL Redirecting với Cache-Aside (Redis/Memcached).',
    ],
    step3Hints: [
      'Đừng quên nhắc vấn đề bảo mật nếu dùng Base 62 với ID tăng tuần tự dễ đoán!',
    ],
    step4Checklist: [
      'Thêm Rate Limiter bảo vệ API tạo URL khỏi spam.',
      'Web tier stateless scaling + DB Replication/Sharding.',
      'Analytics pipeline (Kafka) và cơ chế dọn dẹp URL hết hạn.',
    ],
    step4Hints: [
      'Liên hệ sang Chương 4 (Rate Limiter) và Chương 7 (Snowflake ID Generator) để thể hiện kiến thức hệ thống kết nối.',
    ],
    sampleMermaid: `flowchart LR
    U["User"] --> LB["Load Balancer"] --> WS["Web Servers"]
    WS <--> C["Redis Cache"]
    WS --> UID["Unique ID Gen"]
    WS --> DB["Sharded DB"]`,
  },
  {
    chapterId: 9,
    title: 'Design a Web Crawler',
    promptStatement:
      'Thiết kế một Web Crawler phân tán cho công cụ tìm kiếm có khả năng tải 1 tỷ trang HTML mỗi tháng và lưu trữ trong 5 năm.',
    step1Checklist: [
      'Mục đích chính (Search indexing, archiving, data mining)?',
      'Số lượng trang tải mỗi tháng (1B pages/month) & loại nội dung (HTML only)?',
      'Có cần kiểm tra trang chỉnh sửa/mới và bỏ qua nội dung trùng lặp không?',
      'Thời gian lưu trữ dữ liệu (5 năm)?',
    ],
    step1Hints: [
      '400 QPS trung bình, 800 Peak QPS; 500 KB/trang → 500 TB/tháng → 30 PB trong 5 năm.',
    ],
    step2Prompt:
      'Vẽ quy trình 9 thành phần: Seed URLs → URL Frontier → Downloader (+DNS) → Parser → Content Seen → Storage → Extractor → Filter → URL Seen.',
    step2Hints: [
      'Tách Parser ra khỏi Downloader để không block tiến trình tải mạng.',
    ],
    step3FocusAreas: [
      'URL Frontier: Front Queues (Priority) + Back Queues (Politeness theo host).',
      'Local DNS Cache để khử bottleneck DNS lookup đồng bộ.',
      'Bloom Filter cho URL Seen và Hash so sánh cho Content Seen (29% trùng lặp).',
      'Xử lý Spider Traps, Robots.txt và Checkpointing chống crash.',
    ],
    step3Hints: [
      'Giải thích rõ tại sao dùng BFS thay vì DFS và cách Queue Router đảm bảo mỗi host chỉ bị 1 worker tải tại 1 thời điểm.',
    ],
    step4Checklist: [
      'Dynamic JS rendering (headless browser) cho SPA.',
      'Anti-spam & Duplicate detection nâng cao, Horizontal scaling, Monitoring crawl throughput.',
    ],
    step4Hints: [
      'Đề cập Extensibility: kiến trúc module giúp cắm thêm PNG Downloader hoặc Web Monitor dễ dàng.',
    ],
    sampleMermaid: `flowchart LR
    UF["URL Frontier"] --> DL["HTML Downloader"] --> P["Parser"] --> CS["Content Storage"]
    P --> EXT["URL Extractor"] --> BF["Bloom Filter (URL Seen)"] --> UF`,
  },
  {
    chapterId: 10,
    title: 'Design a Notification System',
    promptStatement:
      'Thiết kế hệ thống gửi thông báo đa kênh (iOS Push, Android Push, SMS, Email) quy mô 16 triệu thông báo/ngày.',
    step1Checklist: [
      'Các kênh hỗ trợ (Push iOS/Android, SMS, Email)?',
      'Yêu cầu thời gian thực (soft real-time) hay strict real-time?',
      'Thiết bị hỗ trợ và khả năng người dùng opt-out thông báo?',
      'Lưu lượng dự kiến mỗi kênh mỗi ngày?',
    ],
    step1Hints: [
      '10M mobile push + 1M SMS + 5M Email mỗi ngày; Soft real-time; hỗ trợ opt-out.',
    ],
    step2Prompt:
      'Vẽ kiến trúc từ Services → Notification Servers (+Cache/DB) → Message Queues riêng từng kênh → Workers → Third-Party Providers.',
    step2Hints: [
      'Mỗi kênh 1 Queue riêng để cô lập lỗi khi 1 nhà cung cấp bên thứ ba bị chậm/sập.',
    ],
    step3FocusAreas: [
      'Độ tin cậy (Notification Log DB + Retry Queue với Exponential Backoff).',
      'Chống gửi trùng (Deduplication theo `event_id` trên mô hình At-least-once).',
      'Notification Templates, User Opt-out Settings & Frequency Rate Limiting.',
      'Security (`appKey`/`appSecret`) & Event Analytics Tracking.',
    ],
    step3Hints: [
      'Nói rõ trong hệ phân tán không thể đạt Exactly-once tuyệt đối → dùng At-least-once + Deduplication.',
    ],
    step4Checklist: [
      'Monitoring Queue depth và tỷ lệ gửi thất bại theo từng provider.',
      'Failover sang provider dự phòng (vd Twilio lỗi → chuyển Nexmo).',
    ],
    step4Hints: [
      'Thiết kế lớp adapter cho bên thứ ba để dễ hoán đổi nhà cung cấp theo từng quốc gia.',
    ],
    sampleMermaid: `flowchart LR
    S["Services"] --> NS["Notification Servers"]
    NS --> Q1["Push Queue"] --> W1["Workers"] --> APNS["APNS / FCM"]
    NS --> Q2["SMS/Email Queue"] --> W2["Workers"] --> EXT["Twilio / SendGrid"]`,
  },
  {
    chapterId: 11,
    title: 'Design a News Feed System',
    promptStatement:
      'Thiết kế hệ thống Bảng tin (News Feed) cho mạng xã hội có 10 triệu DAU hỗ trợ đăng bài và xem bài viết bạn bè.',
    step1Checklist: [
      'Mobile app, Web hay cả hai? Tính năng cốt lõi (Publish & Read Feed)?',
      'Thứ tự sắp xếp (reverse chronological hay ranking)?',
      'Số lượng bạn tối đa mỗi user (5,000)? Traffic (10M DAU)?',
      'Bài đăng có chứa ảnh và video không?',
    ],
    step1Hints: [
      'Chốt 2 luồng tách biệt: Feed Publishing (`POST /v1/me/feed`) và News Feed Retrieval (`GET /v1/me/feed`).',
    ],
    step2Prompt:
      'Vẽ cả 2 luồng Publishing (Post Service + Fanout Service + Notification) và Retrieval (News Feed Service + Cache + CDN).',
    step2Hints: [
      'News Feed Cache chỉ lưu danh sách `<post_id, user_id>` để cực kỳ tiết kiệm RAM.',
    ],
    step3FocusAreas: [
      'Fanout on Write (Push) vs Fanout on Read (Pull) vs Hybrid Model.',
      'Giải quyết Celebrity Problem (Hotkey) và user không hoạt động.',
      'Kiến trúc 5-Layer Cache (News Feed, Content, Social Graph, Action, Counters).',
    ],
    step3Hints: [
      'Nhấn mạnh Hybrid Model: Push cho user thường, Pull cho Celebrities rồi merge lúc user đọc feed.',
    ],
    step4Checklist: [
      'Database Sharding (User/Post) và giữ Web Tier stateless.',
      'Monitoring QPS đỉnh, Fanout lag và Feed refresh latency.',
    ],
    step4Hints: [
      'Giới hạn độ dài danh sách post_id lưu trong News Feed Cache (ví dụ 200-500 bài mới nhất).',
    ],
    sampleMermaid: `flowchart LR
    P["Post Service"] --> FO["Fanout Workers (Hybrid)"] --> NFC["News Feed Cache"]
    NFS["News Feed Service"] --> NFC
    NFS --> CC["Content & User Cache"]`,
  },
  {
    chapterId: 12,
    title: 'Design a Chat System',
    promptStatement:
      'Thiết kế ứng dụng nhắn tin thời gian thực hỗ trợ chat 1-1 và chat nhóm (<= 100 người) cho 50 triệu DAU.',
    step1Checklist: [
      '1-on-1 hay Group chat? Giới hạn kích thước nhóm (100 người)?',
      '50M DAU? Hỗ trợ đa thiết bị và lưu lịch sử tin nhắn vĩnh viễn?',
      'Có tính năng Online Presence và Push Notification khi offline không?',
    ],
    step1Hints: [
      'Xác nhận rõ ứng dụng cần đồng bộ nhiều thiết bị (Mobile + Laptop) để thiết kế `cur_max_message_id`.',
    ],
    step2Prompt:
      'So sánh Polling / Long Polling / WebSocket; vẽ kiến trúc kết hợp Stateless HTTP + Stateful WebSocket Chat Servers + Service Discovery.',
    step2Hints: [
      'Dùng RDBMS cho User/Friend và Key-Value Store (HBase/Cassandra) cho lịch sử chat khổng lồ.',
    ],
    step3FocusAreas: [
      'Service Discovery (ZooKeeper) chọn Chat Server tối ưu.',
      'Luồng tin nhắn 1-1, Multi-device Sync (`cur_max_message_id`) và Message ID ordering.',
      'Group Chat Fanout (Message Sync Queue cho mỗi thành viên với nhóm nhỏ).',
      'Presence Server & Heartbeat (5s ping, 30s timeout) chống nhấp nháy trạng thái.',
    ],
    step3Hints: [
      'Phân biệt Pub-Sub trạng thái online cho danh sách bạn nhỏ vs fetch on-demand cho nhóm cực lớn.',
    ],
    step4Checklist: [
      'Hỗ trợ gửi Media (nén + S3 + thumbnail) & End-to-End Encryption.',
      'Caching phía client, xử lý reconnect khi rớt mạng và lỗi Chat Server.',
    ],
    step4Hints: [
      'Nếu một Chat Server chết, Service Discovery phân bổ lại kết nối mới cho clients khi reconnect.',
    ],
    sampleMermaid: `flowchart LR
    C1["User A"] <-->|"WS"| CS1["Chat Server 1"]
    CS1 --> MSQ["Message Sync Queue"] --> KV["HBase KV Store"]
    MSQ --> CS2["Chat Server 2"] <-->|"WS"| C2["User B"]`,
  },
  {
    chapterId: 13,
    title: 'Design a Search Autocomplete System',
    promptStatement:
      'Thiết kế tính năng Search Autocomplete (Typeahead) trả về Top 5 gợi ý trong < 100ms cho 10 triệu DAU.',
    step1Checklist: [
      'Khớp theo prefix đầu câu hay giữa câu? (Prefix đầu câu)',
      'Số lượng gợi ý trả về (Top 5) & tiêu chí sắp xếp (tần suất lịch sử)?',
      'Độ trễ mục tiêu (< 100ms)? Hỗ trợ spell check hoặc đa ngôn ngữ không?',
    ],
    step1Hints: [
      '10M DAU × 10 searches × ~20 chars → ~24,000 QPS, Peak ~48,000 QPS.',
    ],
    step2Prompt:
      'Tách Data Gathering Service (offline) và Query Service (online) sử dụng cấu trúc dữ liệu Trie.',
    step2Hints: [
      'Giải thích tại sao SQL `LIKE "prefix%"` không thể chịu nổi 48,000 QPS.',
    ],
    step3FocusAreas: [
      'Tối ưu Trie: giới hạn độ dài prefix + Cache sẵn Top 5 tại mỗi node (đọc O(1)).',
      'Pipeline Offline: Analytics Logs → MapReduce Aggregators → Workers → Trie DB → Trie Cache.',
      'Frontend optimizations (AJAX, Browser Cache, Debounce, Sampling) & Filter Layer.',
      'Smart Sharding (Shard Map Manager) thay vì chia cứng theo chữ cái a-z.',
    ],
    step3Hints: [
      'Đặt Filter Layer trước Trie Cache giúp chặn ngay truy vấn nhạy cảm mà không phải chờ rebuild Trie.',
    ],
    step4Checklist: [
      'Hỗ trợ đa ngôn ngữ (Unicode), gợi ý theo quốc gia + CDN.',
      'Xử lý Trending Queries thời gian thực (Kafka + Streaming).',
    ],
    step4Hints: [
      'Để hỗ trợ sự kiện nóng tức thì, cần kết hợp streaming pipeline cộng trọng số cao cho truy vấn mới nhất.',
    ],
    sampleMermaid: `flowchart LR
    LOGS["Query Logs"] --> MR["Aggregators"] --> TDB["Trie DB"] -.-> TC["Trie Cache (Top-5/Node)"]
    U["User"] --> API["Query API"] --> F["Filter"] --> TC`,
  },
  {
    chapterId: 14,
    title: 'Design YouTube',
    promptStatement:
      'Thiết kế nền tảng chia sẻ và phát video trực tuyến (YouTube) phục vụ 5 triệu DAU với trọng tâm là Transcoding và tối ưu chi phí CDN.',
    step1Checklist: [
      'Tính năng cốt lõi (Upload nhanh + Streaming mượt nhiều độ phân giải)?',
      'Thiết bị hỗ trợ (Mobile, Web, Smart TV)? Độ phân giải & giới hạn dung lượng file?',
      'Yêu cầu mã hóa/bảo mật bản quyền và ngân sách hạ tầng CDN?',
    ],
    step1Hints: [
      'Ước lượng chi phí CDN ~500,000 USD/ngày cho 5M DAU → nhấn mạnh tối ưu CDN là trọng tâm sống còn.',
    ],
    step2Prompt:
      'Vẽ 2 luồng độc lập: Video Uploading Flow (S3 → Transcoding → CDN + Metadata DB) và Video Streaming Flow (Client ↔ CDN qua HLS/DASH).',
    step2Hints: [
      'Tách Metadata update chạy song song với quá trình upload và transcoding.',
    ],
    step3FocusAreas: [
      'Kiến trúc DAG Transcoding (Preprocessor chia GOP → Scheduler → Resource Manager → Task Workers).',
      'Tối ưu tốc độ (Resumable GOP parallel upload, Edge upload centers, Message Queue decoupling).',
      'Tối ưu bảo mật (Pre-signed URL, DRM, AES Encryption, Watermark).',
      'Tối ưu chi phí CDN (chỉ CDN cho video hot, encode on-demand video ít xem, cache theo vùng, IXP).',
    ],
    step3Hints: [
      'Pre-signed URL giúp upload thẳng lên S3 mà không làm nghẽn băng thông của API Servers.',
    ],
    step4Checklist: [
      'Thảo luận mở rộng sang Live Streaming (độ trễ thấp, khác biệt về song song hóa).',
      'Video Takedown (quét vi phạm/bản quyền) & Error Handling (retryable vs non-retryable).',
    ],
    step4Hints: [
      'Phân loại lỗi transcode rõ ràng: lỗi tạm thời thì retry có giới hạn; lỗi định dạng hỏng thì trả lỗi cụ thể cho creator.',
    ],
    sampleMermaid: `flowchart LR
    U["Creator"] -->|"Pre-signed URL"| S3["Original S3"] --> DAG["DAG Transcoding"] --> CDN["CDN (HLS/DASH)"] --> V["Viewers"]`,
  },
  {
    chapterId: 15,
    title: 'Design Google Drive',
    promptStatement:
      'Thiết kế hệ thống lưu trữ và đồng bộ tập tin đám mây (Google Drive / Dropbox) cho 50 triệu user (10M DAU, 10 GB/user).',
    step1Checklist: [
      'Tính năng cốt lõi (Upload/Download, Sync đa thiết bị, Revision history, Share, Offline)?',
      'Kích thước file tối đa (10 GB)? Tổng dung lượng (500 PB)?',
      'Yêu cầu độ tin cậy dữ liệu (không mất file) & tính nhất quán Metadata?',
    ],
    step1Hints: [
      'Upload QPS ~240, Peak ~480; Strong consistency bắt buộc cho Metadata DB.',
    ],
    step2Prompt:
      'Vẽ kiến trúc tách biệt Block Servers (Chunking → S3), API Servers (Metadata DB + Cache) và Notification Service (Long Polling).',
    step2Hints: [
      'Giải thích tại sao chọn Long Polling thay vì WebSocket cho thông báo đồng bộ file.',
    ],
    step3FocusAreas: [
      'Block Chunking (4 MB), Delta Sync, Compression, Encryption và Block Deduplication.',
      'Strong Consistency cho Metadata DB (Relational ACID + Sync Cache invalidation).',
      'Xử lý Sync Conflicts khi 2 user cùng sửa 1 file.',
      'Tiết kiệm chi phí lưu trữ bằng Cold Storage (S3 Glacier) & giới hạn revisions.',
    ],
    step3Hints: [
      'Client nội bộ cần 4 thành phần: Watcher, Chunker, Indexer, và Internal Metadata DB + Offline Queue.',
    ],
    step4Checklist: [
      'Xử lý lỗi (Failure Handling) cho từng thành phần từ LB đến S3 & Metadata DB.',
      'Trade-off upload thẳng Cloud Storage từ Client vs qua Block Servers.',
    ],
    step4Hints: [
      'Đề cập cơ chế Multi-region replication trên S3 để đảm bảo durability 99.999999999% (11 nines).',
    ],
    sampleMermaid: `flowchart LR
    C1["Client A"] --> BS["Block Servers (4MB Chunks)"] --> S3["Cloud Storage (S3/Glacier)"]
    C1 --> API["API Servers"] --> MDB["Metadata DB (ACID)"]
    API --> NS["Notification (Long Polling)"] --> C2["Client B"]`,
  },
];
