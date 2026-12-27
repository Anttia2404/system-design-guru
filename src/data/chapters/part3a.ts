import { Chapter } from '../../types';

export const PART3A_CHAPTERS: Chapter[] = [
  {
    id: 8,
    slug: 'design-a-url-shortener',
    partId: 'part-3',
    title: 'Design a URL Shortener',
    subtitle: 'Base 62 Conversion vs Hash + Collision, HTTP 301 vs 302, Bloom Filter',
    vietnameseTitle: 'Thiết kế hệ thống Rút gọn URL (TinyURL)',
    detailed: true,
    estimatedMinutes: 35,
    tags: ['URL Shortener', 'Base 62', 'HTTP 301 vs 302', 'Hash Collision', 'Bloom Filter', 'Caching'],
    interviewEligible: true,
    overview:
      'Bài phỏng vấn kinh điển nhất trong sách: tạo link rút gọn 7 ký tự cho 100 triệu URL/ngày (`62^7 ≈ 3.5 nghìn tỷ`), chọn đúng 301 vs 302 và làm chủ phép đổi cơ số Base 62.',
    beginnerAnalogy: {
      title: 'Danh bạ điện thoại lưu số dài thành 1 phím gọi nhanh',
      story:
        'Thay vì nhớ đường link dài ngoằng `systeminterview.com/q=chatsystem&v=3...`, ta gán cho nó mã biển số ngắn 7 ký tự `zn9edcu`. Khi ai đó bấm vào link ngắn, hệ thống tra trong sổ (Cache/DB) rồi chuyển hướng trình duyệt sang trang gốc.',
      mapping: [
        { realWorld: 'Biển số xe 7 ký tự kết hợp số + chữ', systemDesign: 'Base 62 [0-9, a-z, A-Z] với 62^7 ≈ 3.52 nghìn tỷ mã' },
        { realWorld: 'Chuyển nhà hẳn vs tạm trú', systemDesign: 'HTTP 301 (Permanent) vs HTTP 302 (Temporary)' },
        { realWorld: 'Sổ ghi nhanh các số hay gọi trên bàn', systemDesign: 'Redis Cache `<shortURL, longURL>` cho read-heavy 10:1' },
      ],
    },
    keyConcepts: [
      {
        term: '301 Permanent vs 302 Temporary Redirect',
        explanation:
          '301 cho phép trình duyệt cache, giảm tối đa tải server. 302 buộc mọi lượt click đi qua URL Shortener server, cần thiết nếu muốn tracking analytics chính xác.',
      },
      {
        term: 'Độ dài 7 ký tự Base 62 (62^7)',
        explanation:
          'Bộ ký tự [0-9, a-z, A-Z] có 62 ký tự. Với 365 tỷ URL trong 10 năm, tìm n nhỏ nhất sao cho 62^n >= 365 tỷ → n = 7 (62^7 ≈ 3.52 nghìn tỷ).',
      },
      {
        term: 'Hash + Collision Resolution',
        explanation:
          'Dùng CRC32/MD5/SHA-1 lấy 7 ký tự đầu; nếu trùng trong DB thì nối thêm chuỗi định sẵn rồi hash lại. Dùng Bloom Filter để giảm truy vấn DB kiểm tra trùng.',
      },
      {
        term: 'Base 62 Conversion + Unique ID Generator',
        explanation:
          'Sinh ID duy nhất (Snowflake/Chương 7) rồi chuyển cơ số 10 sang cơ số 62 (vd: 11157 → 2TX; 2009215674938 → zn9edcu). Không bao giờ xảy ra collision!',
      },
      {
        term: 'Cache-Aside cho luồng Redirect (Read-Heavy 10:1)',
        explanation:
          'Lưu cặp `<shortURL, longURL>` trong Redis/Memcached để phục vụ phần lớn lưu lượng đọc ở mức sub-millisecond.',
      },
    ],
    steps: {
      step1: {
        summary:
          'Chốt bài toán TinyURL (100 triệu link mới/ngày, tỷ lệ Đọc:Ghi = 10:1) và chứng minh cần đúng 7 ký tự Base 62.',
        bullets: [
          '**Write QPS:** 100M URL/ngày ÷ 86,400s ≈ **1,160 writes/sec**.',
          '**Read QPS (10:1):** `1,160 × 10 = 11,600 reads/sec` (Read-heavy → bắt buộc có Cache).',
          '**10 năm lưu trữ:** `100M × 365 × 10 = 365 tỷ URL` → cần `62^n >= 365 tỷ` → chọn **n = 7** (`62^7 ≈ 3.52 nghìn tỷ`).',
        ],
        metrics: [
          { label: 'Write QPS', value: '1,160 / s', detail: '100 triệu URL / ngày' },
          { label: 'Read QPS (10:1)', value: '11,600 / s', detail: 'Read-heavy workload' },
          { label: 'Records (10 yrs)', value: '365 Billion', detail: 'Cần 62^n >= 365B' },
          { label: 'Short Key', value: '7 chars', detail: '62^7 ≈ 3.52 Trillion' },
        ],
      },
      step2: {
        summary:
          'Chỉ cần 2 REST API (`POST /shorten` và `GET /:shortUrl`) và quyết định then chốt giữa HTTP 301 vs 302.',
        visualId: 'ch8-301-vs-302',
        bullets: [
          '**`POST /api/v1/data/shorten`:** Nhận `{ longUrl }` → trả về `shortURL`.',
          '**`GET /api/v1/:shortUrl`:** Tra cứu `longURL` và trả header `Location` kèm mã `301` hoặc `302`.',
          '**Chọn 301 hay 302?** Cần giảm tải server chọn **301** (trình duyệt cache); cần đo đếm click analytics chọn **302** (mọi click đều đi qua server).',
        ],
        codeOrApi: `POST /api/v1/data/shorten   -> { "shortUrl": "https://tinyurl.com/zn9edcu" }
GET  /api/v1/zn9edcu        -> HTTP/1.1 301/302  Location: https://...`,
      },
      step3: {
        summary:
          'So sánh 2 cách tạo mã ngắn: Base 62 Conversion (tương tác ngay bên dưới!) vs Hash + Collision Resolution.',
        visualId: 'ch8-base62-stepper',
        inlineDiagram: {
          title: 'Luồng URL Redirecting với Load Balancer & Cache Layer',
          mermaid: `flowchart LR
    U["User Clicks Short URL"] --> LB["Load Balancer"] --> WS["Web Servers"]
    WS -->|"1. Lookup"| CACHE["Redis Cache"]
    CACHE -.->|"Hit"| WS
    WS -->|"2. Miss"| DB["Database (Read Replicas)"] -.-> WS
    WS -->|"301 / 302 Location"| U`,
        },
        bullets: [
          '**Data Model:** Bảng DB 3 cột đơn giản: `id (PK)`, `shortURL (indexed)`, `longURL`.',
          '**Cách 1 — Hash + Collision:** Dùng MD5/SHA-1 lấy 7 ký tự đầu. Nếu trùng trong DB thì nối chuỗi định sẵn rồi băm lại; dùng **Bloom Filter** để kiểm tra trùng siêu nhanh.',
          '**Cách 2 — Base 62 + Unique ID (Chọn trong sách):** Sinh ID duy nhất bằng **Snowflake (Ch 7)** rồi đổi sang Base 62 → **không bao giờ trùng (0 collision)**.',
        ],
        callouts: [
          {
            type: 'warning',
            title: 'Lưu ý bảo mật với Base 62',
            content:
              'Nếu ID tăng tuần tự đơn giản (1001, 1002...), kẻ xấu có thể đoán trước short URL kế tiếp. Nên dùng Snowflake ID hoặc xáo trộn nhẹ ID trước khi đổi Base 62.',
          },
        ],
      },
      step4: {
        summary:
          'Các chủ đề mở rộng ghi điểm ở bước Wrap Up (kèm sơ đồ vòng lặp Hash + Collision).',
        visualId: 'ch8-hash-collision',
        bullets: [
          '**Rate Limiter (Ch 4):** Chặn bot spam gọi `POST /shorten` tạo hàng triệu link rác.',
          '**Web & DB Scaling:** Web tier Stateless auto-scale; DB dùng Master-Slave Replication + Sharding.',
          '**Analytics & Expiration:** Đẩy click event (khi dùng 302) qua Kafka sang Analytics; thêm cron job dọn link hết hạn (TTL).',
        ],
      },
    },
    diagrams: [],
    tradeoffs: [
      {
        title: 'So sánh Hash + Collision Resolution vs Base 62 Conversion (Table 8-3)',
        columns: ['Tiêu chí', 'Hash + Collision Resolution', 'Base 62 Conversion'],
        rows: [
          {
            aspect: 'Độ dài Short URL',
            optionA: 'Cố định (luôn đúng 7 ký tự).',
            optionB: 'Không cố định, tăng dần khi giá trị ID lớn lên.',
          },
          {
            aspect: 'Phụ thuộc Unique ID Generator',
            optionA: 'Không cần bộ sinh ID phân tán.',
            optionB: 'Bắt buộc có Distributed Unique ID Generator.',
          },
          {
            aspect: 'Nguy cơ Collision',
            optionA: 'Có thể xảy ra collision, cần xử lý đệ quy + Bloom Filter.',
            optionB: 'Không bao giờ xảy ra vì ID là duy nhất.',
          },
          {
            aspect: 'Tính dự đoán (Security)',
            optionA: 'Khó đoán short URL tiếp theo.',
            optionB: 'Dễ đoán nếu ID tăng tuần tự đơn giản.',
          },
        ],
      },
      {
        title: 'HTTP 301 Redirect vs HTTP 302 Redirect',
        columns: ['Tiêu chí', '301 (Permanently Moved)', '302 (Temporarily Moved)'],
        rows: [
          {
            aspect: 'Browser Caching',
            optionA: 'Trình duyệt cache kết quả, lần sau bỏ qua URL Shortener.',
            optionB: 'Trình duyệt luôn gọi lại URL Shortener cho mỗi lượt click.',
          },
          {
            aspect: 'Tải lên Server',
            optionA: 'Rất thấp (chỉ request đầu tiên đi qua server).',
            optionB: 'Cao hơn (mọi request đều chạm server/cache).',
          },
          {
            aspect: 'Phù hợp nhất khi',
            optionA: 'Ưu tiên giảm tải hạ tầng & tối ưu chi phí.',
            optionB: 'Ưu tiên Click Analytics (đếm click, theo dõi nguồn truy cập).',
          },
        ],
      },
    ],
  },

  {
    id: 9,
    slug: 'design-a-web-crawler',
    partId: 'part-3',
    title: 'Design a Web Crawler',
    subtitle: 'URL Frontier (Front/Back Queues), Politeness, Priority, DNS Cache, Spider Traps',
    vietnameseTitle: 'Thiết kế hệ thống thu thập dữ liệu Web (Web Crawler)',
    detailed: false,
    estimatedMinutes: 30,
    tags: ['Web Crawler', 'URL Frontier', 'Politeness', 'Bloom Filter', 'Robots.txt', 'Spider Traps'],
    interviewEligible: true,
    overview:
      'Thiết kế trình thu thập dữ liệu web (như Googlebot) tải 1 tỷ trang HTML/tháng (~400 QPS, 30 PB / 5 năm) đảm bảo 4 đặc tính: Scalability, Robustness, Politeness và Extensibility.',
    beginnerAnalogy: {
      title: 'Đội thủ thư đi chụp ảnh toàn bộ sách trên thế giới',
      story:
        'Họ bắt đầu từ vài cuốn sách gốc (Seed URLs), ghi lại các sách được trích dẫn vào danh sách chờ (URL Frontier), ưu tiên sách nổi tiếng trước (Front Queue), nhưng mỗi thư viện chỉ gõ cửa từ tốn từng lượt một để không làm sập cửa (Politeness Back Queue).',
      mapping: [
        { realWorld: 'Danh sách sách ưu tiên đọc trước', systemDesign: 'Front Queues (Priority theo PageRank)' },
        { realWorld: 'Gõ cửa từng thư viện có khoảng nghỉ', systemDesign: 'Back Queues (Politeness theo từng Host)' },
        { realWorld: 'Sổ đánh dấu sách đã chụp rồi', systemDesign: 'URL Seen (Bloom Filter) & Content Seen (Hash)' },
      ],
    },
    keyConcepts: [
      { term: 'URL Frontier (Front & Back Queues)', explanation: 'Front queues quản lý Priority (ưu tiên trang quan trọng); Back queues quản lý Politeness (mỗi host 1 queue + mapping table).' },
      { term: 'Politeness & Robots.txt', explanation: 'Không gửi nhiều request song song vào cùng 1 host; tôn trọng `robots.txt` và thêm delay giữa các lần tải.' },
      { term: 'Content Seen & URL Seen', explanation: '29% trang web bị trùng nội dung → so sánh hash nội dung (Content Seen) và dùng Bloom Filter (URL Seen) tránh lặp vô hạn.' },
      { term: 'Spider Traps & Robustness', explanation: 'URL dài vô tận hoặc vòng lặp động (calendar traps) → đặt giới hạn độ dài URL, timeout, và consistent hashing cho downloader.' },
    ],
    steps: {
      step1: {
        summary: 'Thu thập 1 tỷ trang HTML/tháng cho Search Engine Indexing, lưu trữ 5 năm (~30 PB), bỏ qua nội dung trùng lặp.',
        bullets: [
          'Average QPS ≈ 400 trang/giây; Peak QPS ≈ 800 trang/giây.',
          'Dung lượng trung bình 500 KB/trang → 500 TB/tháng → 30 PB cho 5 năm.',
          '4 trụ cột chất lượng: Scalability, Robustness, Politeness, Extensibility.',
        ],
      },
      step2: {
        summary: 'Workflow 9 thành phần: Seed URLs → URL Frontier → HTML Downloader (+DNS Resolver) → Content Parser → Content Seen → Storage → URL Extractor → URL Filter → URL Seen.',
        bullets: [
          'Tách biệt Content Parser khỏi HTML Downloader để không làm chậm tiến trình tải mạng.',
          'Chọn Seed URLs theo địa lý (locality) hoặc chủ đề (topics) để chia nhỏ không gian web.',
          'Dùng BFS (Breadth-First Search) thay vì DFS để tránh lún sâu vào 1 website duy nhất.',
        ],
      },
      step3: {
        summary: 'Deep Dive vào URL Frontier (Politeness + Priority + Freshness), Local DNS Cache và Spider Traps.',
        visualId: 'ch9-frontier-queues',
        bullets: [
          'Politeness: Queue router phân loại URL cùng host vào cùng 1 Back Queue; mỗi Worker Thread chỉ đọc 1 Back Queue tại 1 thời điểm và đợi khoảng delay.',
          'Priority: Prioritizer chấm điểm trang (PageRank, traffic, update freq) rồi đẩy vào Front Queues theo mức ưu tiên; Queue Selector lấy từ queue ưu tiên cao với xác suất cao hơn.',
          'Performance: Xây dựng Local DNS Cache cập nhật bằng cron job vì DNS lookup đồng bộ (10–200ms) là nút thắt lớn.',
          'Robustness: Xử lý Spider traps, dữ liệu lỗi, server không phản hồi, và lưu trạng thái crawl xuống disk định kỳ (checkpointing).',
        ],
      },
      step4: {
        summary: 'Wrap up: Server-side rendering (Dynamic JS pages), Anti-spam filtering, Database replication/sharding, Horizontal scaling & Analytics.',
        bullets: [
          'Hỗ trợ render JS (headless browser) cho SPA hiện đại.',
          'Mở rộng Module (Extension modules) để hỗ trợ thêm PNG Downloader, Web Monitor dễ dàng.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch9-crawler',
        title: 'Kiến trúc tổng quan Web Crawler & URL Frontier',
        mermaid: `flowchart LR
    SEED["Seed URLs"] --> UF["URL Frontier<br/>(Front Priority + Back Politeness)"]
    UF --> DL["HTML Downloader"]
    DNS["Local DNS Cache"] <--> DL
    DL --> PARSE["Content Parser"]
    PARSE --> CSEEN{"Content Seen?"}
    CSEEN -->|"No"| CSTORE["Content Storage (30 PB)"]
    PARSE --> EXT["URL Extractor & Filter"]
    EXT --> USEEN{"URL Seen?<br/>(Bloom Filter)"}
    USEEN -->|"No"| UF`,
      },
    ],
    tradeoffs: [
      {
        title: 'DFS vs BFS trong Web Crawling',
        columns: ['Tiêu chí', 'DFS (Depth-First)', 'BFS (Breadth-First)'],
        rows: [
          { aspect: 'Nguy cơ kẹt vòng lặp sâu', optionA: 'Rất cao (dễ mắc Spider Trap trên 1 domain).', optionB: 'Thấp hơn, duyệt đều theo tầng.' },
          { aspect: 'Politeness với từng Host', optionA: 'Dễ spam 1 host liên tục.', optionB: 'Kết hợp Back Queues theo host đảm bảo lịch sự.' },
        ],
      },
    ],
  },

  {
    id: 10,
    slug: 'design-a-notification-system',
    partId: 'part-3',
    title: 'Design a Notification System',
    subtitle: 'APNS / FCM / SMS / Email, Message Queues, Deduplication, Retry & Rate Limiting',
    vietnameseTitle: 'Thiết kế hệ thống Thông báo đa kênh (Notification System)',
    detailed: false,
    estimatedMinutes: 30,
    tags: ['Notification', 'APNS', 'FCM', 'Message Queue', 'Retry', 'Deduplication'],
    interviewEligible: true,
    overview:
      'Xây dựng hạ tầng gửi hàng chục triệu thông báo mỗi ngày qua iOS Push (APNS), Android Push (FCM), SMS và Email — không mất tin, không gửi trùng và cô lập lỗi giữa các kênh.',
    beginnerAnalogy: {
      title: 'Trung tâm bưu điện chia riêng 4 làn giao hàng',
      story:
        'Thư thường, chuyển phát nhanh, bưu phẩm quốc tế và điện tín được chia ra 4 băng chuyền riêng biệt (Queues). Nếu xe giao SMS bị kẹt đường, băng chuyền giao Push Notification vẫn chạy bon bon không hề bị nghẽn.',
      mapping: [
        { realWorld: '4 băng chuyền riêng từng loại thư', systemDesign: 'Message Queue riêng cho iOS, Android, SMS, Email' },
        { realWorld: 'Sổ ký nhận + giao lại khi vắng nhà', systemDesign: 'Notification Log DB + Retry Queue (Backoff)' },
        { realWorld: 'Kiểm tra mã vận đơn tránh gửi 2 lần', systemDesign: 'Deduplication theo event_id' },
      ],
    },
    keyConcepts: [
      { term: 'Multi-channel Third-party Services', explanation: 'APNS (iOS), FCM (Android), Twilio/Nexmo (SMS), SendGrid/Mailchimp (Email) — thiết kế pluggable để dễ thay đổi nhà cung cấp theo khu vực.' },
      { term: 'Per-channel Message Queues', explanation: 'Mỗi kênh (iOS, Android, SMS, Email) có Message Queue riêng để lỗi ở nhà cung cấp SMS không làm tắc Push Notification.' },
      { term: 'Notification Log & Retry', explanation: 'Lưu trạng thái mọi thông báo vào Notification Log DB; worker lỗi sẽ đẩy vào Retry Queue với Exponential Backoff và cảnh báo dev nếu retry quá ngưỡng.' },
      { term: 'Deduplication & Rate Limiting', explanation: 'Kiểm tra `event_id` đã xử lý chưa để tránh gửi trùng (At-least-once delivery), và giới hạn tần suất để không làm phiền người dùng.' },
    ],
    steps: {
      step1: {
        summary: 'Hỗ trợ 10M Mobile Push, 1M SMS, 5M Email mỗi ngày; soft real-time; hỗ trợ opt-out theo cài đặt từng user.',
        bullets: [
          'Hỗ trợ cả trigger từ ứng dụng khách lẫn lịch định kỳ (scheduled) từ server.',
          'User có thể tắt từng loại thông báo (Notification Settings).',
        ],
      },
      step2: {
        summary: 'Tách biệt Notification Servers, Cache/DB, Message Queues theo từng kênh và nhóm Workers tương ứng.',
        visualId: 'ch10-channel-isolation',
        bullets: [
          'Notification Servers nhận API request, kiểm tra xác thực/rate limit, lấy metadata user từ Cache/DB, rồi đẩy event vào Queue tương ứng.',
          'Workers tiêu thụ từ từng Queue, dựng nội dung từ Notification Templates và gọi API bên thứ ba (APNS, FCM, Twilio, SendGrid).',
        ],
      },
      step3: {
        summary: 'Deep Dive: Reliability (không mất tin), Deduplication, Templates, Opt-out Settings, Rate Limiting, Security và Analytics.',
        bullets: [
          'Prevent Data Loss: Persist notification vào Notification Log DB và triển khai cơ chế Retry.',
          'Exactly-once rất khó trong hệ phân tán → chấp nhận At-least-once kết hợp Deduplication bằng `event_id` trên worker.',
          'Security: Dùng `appKey` và `appSecret` xác thực mọi request gửi thông báo để tránh bị lạm dụng spam.',
          'Event Tracking: Theo dõi các trạng thái Start → Pending → Sent → Delivered → Clicked / Unsubscribed.',
        ],
      },
      step4: {
        summary: 'Tổng kết kiến trúc hoàn chỉnh với Monitoring, Rate Limiting, Retry Queue và Analytics Service.',
        bullets: [
          'Đảm bảo queue size luôn được monitor; nếu hàng đợi tăng đột biến cần auto-scale thêm workers ngay lập tức.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch10-notif',
        title: 'Kiến trúc Hệ thống Thông báo phân tách hàng đợi theo kênh',
        mermaid: `flowchart LR
    SVC["Microservices / Cron"] --> NS["Notification Servers<br/>(Auth, Rate Limit, Validate)"]
    NS <--> CDB["Cache & User/Settings DB"]
    NS --> Q1["iOS Queue"] --> W1["Workers"] --> APNS["APNS"]
    NS --> Q2["Android Queue"] --> W2["Workers"] --> FCM["FCM"]
    NS --> Q3["SMS Queue"] --> W3["Workers"] --> SMS["Twilio / SMS"]
    NS --> Q4["Email Queue"] --> W4["Workers"] --> MAIL["SendGrid / Email"]
    W1 & W2 & W3 & W4 --> NLOG["Notification Log + Retry Queue"]`,
      },
    ],
    tradeoffs: [
      {
        title: '1 Queue dùng chung vs Queue riêng theo từng kênh',
        columns: ['Tiêu chí', 'Single Shared Queue', 'Separate Queues per Channel'],
        rows: [
          { aspect: 'Cô lập lỗi (Fault Isolation)', optionA: 'SMS provider chậm sẽ làm nghẽn toàn bộ Push iOS/Android.', optionB: 'Lỗi kênh nào chỉ ảnh hưởng kênh đó.' },
          { aspect: 'Mở rộng độc lập', optionA: 'Khó scale worker riêng theo đặc thù từng kênh.', optionB: 'Scale độc lập số worker theo lưu lượng từng kênh.' },
        ],
      },
    ],
  },

  {
    id: 11,
    slug: 'design-a-news-feed-system',
    partId: 'part-3',
    title: 'Design a News Feed System',
    subtitle: 'Fanout on Write (Push) vs Fanout on Read (Pull), Hybrid Approach, 5-Layer Cache',
    vietnameseTitle: 'Thiết kế hệ thống Bảng tin (News Feed)',
    detailed: false,
    estimatedMinutes: 30,
    tags: ['News Feed', 'Fanout', 'Celebrity Problem', 'Redis Cache', 'Graph DB'],
    interviewEligible: true,
    overview:
      'Thiết kế luồng đăng bài và đọc bảng tin cho 10 triệu DAU. Trọng tâm là chọn chiến lược **Fanout Hybrid (Push + Pull)** để vừa đọc siêu nhanh vừa không gãy khi người nổi tiếng đăng bài.',
    beginnerAnalogy: {
      title: 'Phát báo tận nhà vs Ra sạp tự mua',
      story:
        'Với người bình thường có 200 bạn bè, đăng bài xong hệ thống nhét sẵn vào hòm thư từng người bạn (Push — mở ra đọc ngay!). Nhưng với Taylor Swift có 50 triệu fan, không thể nhét 50 triệu hòm thư một lúc → ai mở app mới đi lấy bài của cô ấy trộn vào (Pull).',
      mapping: [
        { realWorld: 'Phát báo sẵn vào hòm thư bạn bè', systemDesign: 'Fanout on Write (Push) cho user thường' },
        { realWorld: 'Fan mở app mới lấy bài của Idol', systemDesign: 'Fanout on Read (Pull) cho Celebrities' },
        { realWorld: 'Hòm thư chỉ ghi số trang, không chứa nguyên tờ báo', systemDesign: 'News Feed Cache chỉ lưu `<post_id, user_id>`' },
      ],
    },
    keyConcepts: [
      { term: 'Fanout on Write (Push Model)', explanation: 'Tính sẵn news feed và đẩy `post_id` vào cache của toàn bộ bạn bè ngay khi đăng bài. Đọc siêu nhanh nhưng gặp Hotkey Problem với người nổi tiếng (hàng triệu followers).' },
      { term: 'Fanout on Read (Pull Model)', explanation: 'Chỉ tổng hợp feed khi user mở app. Giải quyết triệt để Hotkey và không tốn tài nguyên cho user ít online, nhưng độ trễ đọc (read latency) cao.' },
      { term: 'Hybrid Model', explanation: 'Push cho đa số user thường; Pull cho các tài khoản Celebrity có hàng triệu followers, sau đó trộn kết quả khi user đọc feed.' },
      { term: '5-Layer Cache Architecture', explanation: 'News Feed Cache (chỉ lưu cặp `<post_id, user_id>`), Content Cache (hot/normal), Social Graph Cache, Action Cache (like/reply), Counters Cache.' },
    ],
    steps: {
      step1: {
        summary: '10M DAU, hỗ trợ Mobile + Web, tối đa 5,000 bạn/user, hiển thị theo thứ tự thời gian ngược, hỗ trợ text + ảnh + video.',
        bullets: [
          'Hai luồng chính: `POST /v1/me/feed` (đăng bài) và `GET /v1/me/feed` (lấy bảng tin).',
        ],
      },
      step2: {
        summary: 'Tách rõ 2 đường đi: Feed Publishing Flow (Post Service → Fanout Service → News Feed Cache) và Feed Retrieval Flow (News Feed Service → Cache Hydrating → Client).',
        bullets: [
          'News Feed Cache chỉ lưu ID (`<post_id, user_id>`) để tiết kiệm RAM; khi user đọc mới "hydrate" nội dung bài viết và thông tin user từ Content/User Cache.',
          'Ảnh/video lưu trên Object Storage và phân phát trực tiếp qua CDN.',
        ],
      },
      step3: {
        summary: 'Deep Dive vào Fanout Service (Message Queue + Fanout Workers + Graph DB), giải quyết Hotkey bằng Hybrid model và Cache 5 lớp.',
        visualId: 'ch11-fanout-hybrid',
        bullets: [
          'Dùng Consistent Hashing để phân bổ tải đều cho Fanout Workers.',
          'Giới hạn kích thước danh sách feed trong Cache (ví dụ chỉ giữ vài trăm `post_id` gần nhất vì user hiếm khi cuộn sâu hàng nghìn bài).',
        ],
      },
      step4: {
        summary: 'Wrap up: Sharding DB (User/Post), giữ Web Tier stateless, monitoring QPS & Feed refresh latency.',
        bullets: [
          'Theo dõi chỉ số quan trọng: QPS đỉnh khi sự kiện lớn, tỷ lệ Cache Hit Ratio, độ trễ đồng bộ Fanout.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch11-feed',
        title: 'Luồng Feed Publishing & News Feed Retrieval',
        mermaid: `flowchart LR
    U["User Post"] --> LB["Load Balancer"] --> WS["Web Servers (Auth / Rate Limit)"]
    WS --> PS["Post Service"] --> PDB["Post DB & Cache"]
    WS --> FO["Fanout Service"] --> GDB["Graph DB (Friends)"]
    FO --> MQ["Message Queue"] --> FW["Fanout Workers"]
    FW --> NFC["News Feed Cache (<post_id, user_id>)"]
    READ["User Reads Feed"] --> NFS["News Feed Service"]
    NFS --> NFC
    NFS --> PDB`,
      },
    ],
    tradeoffs: [
      {
        title: 'Fanout on Write (Push) vs Fanout on Read (Pull)',
        columns: ['Tiêu chí', 'Fanout on Write (Push)', 'Fanout on Read (Pull)'],
        rows: [
          { aspect: 'Tốc độ đọc News Feed', optionA: 'Cực nhanh (feed đã tính sẵn trong Cache).', optionB: 'Chậm hơn (phải tổng hợp lúc đọc).' },
          { aspect: 'Celebrity / Hotkey Problem', optionA: 'Rất nặng (đẩy tới hàng triệu followers).', optionB: 'Không bị ảnh hưởng.' },
          { aspect: 'User ít hoạt động (Inactive)', optionA: 'Lãng phí CPU/RAM tính feed cho người không online.', optionB: 'Không tốn tài nguyên cho user không online.' },
          { aspect: 'Giải pháp tối ưu', optionA: 'Kết hợp Hybrid: Push cho user thường.', optionB: 'Pull cho Celebrities rồi merge khi đọc.' },
        ],
      },
    ],
  },
];
