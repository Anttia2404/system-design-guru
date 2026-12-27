import { Chapter } from '../../types';

export const PART3B_CHAPTERS: Chapter[] = [
  {
    id: 12,
    slug: 'design-a-chat-system',
    partId: 'part-3',
    title: 'Design a Chat System',
    subtitle: 'Polling / Long Polling / WebSocket, Service Discovery, Key-Value Store, Heartbeat Presence',
    vietnameseTitle: 'Thiết kế hệ thống Nhắn tin thời gian thực (Chat System)',
    detailed: false,
    estimatedMinutes: 35,
    tags: ['Chat System', 'WebSocket', 'Service Discovery', 'HBase', 'Heartbeat', 'Presence'],
    interviewEligible: true,
    overview:
      'Thiết kế ứng dụng nhắn tin 1-1 và nhóm nhỏ (<= 100 người) cho 50 triệu DAU — kết hợp HTTP Stateless (đăng nhập, profile) và WebSocket Stateful (nhắn tin tức thì).',
    beginnerAnalogy: {
      title: 'Gọi điện thoại giữ máy (WebSocket) vs Gửi thư hỏi thăm liên tục (Polling)',
      story:
        'Polling giống như cứ 5 giây lại gọi hỏi "Có tin nhắn mới chưa?" cực tốn công. WebSocket mở sẵn 1 đường dây điện thoại 2 chiều để ai nói là bên kia nghe ngay tức thì; kèm nhịp tim (Heartbeat) mỗi 5 giây báo hiệu còn online.',
      mapping: [
        { realWorld: 'Đường dây điện thoại 2 chiều mở sẵn', systemDesign: 'WebSocket kết nối tới Stateful Chat Server' },
        { realWorld: 'Tổng đài chỉ đường đến phòng chat gần nhất', systemDesign: 'Service Discovery (ZooKeeper)' },
        { realWorld: 'Đèn xanh tắt sau 30 giây không thấy tín hiệu', systemDesign: 'Presence Server + Heartbeat (5s/30s)' },
      ],
    },
    keyConcepts: [
      { term: 'WebSocket (Full-Duplex)', explanation: 'Khởi tạo bằng HTTP handshake rồi nâng cấp lên kết nối TCP hai chiều bền vững; vượt trội Polling và Long Polling về latency và overhead.' },
      { term: 'Service Discovery (Apache ZooKeeper)', explanation: 'Chọn Chat Server tối ưu (theo vị trí địa lý, dung lượng tải) để client mở kết nối WebSocket.' },
      { term: 'Key-Value Store cho Chat History (HBase / Cassandra)', explanation: 'Lượng dữ liệu tin nhắn cực lớn (~60 tỷ tin/ngày), chủ yếu truy cập tin gần nhất và hỗ trợ tìm kiếm ngẫu nhiên — Key-Value tối ưu ghi và scale ngang tốt hơn RDBMS.' },
      { term: 'Presence Server & Heartbeat', explanation: 'Client gửi heartbeat định kỳ (vd 5s); nếu sau 30s không nhận được heartbeat mới đánh dấu Offline để tránh nhấp nháy trạng thái khi mạng chập chờn.' },
    ],
    steps: {
      step1: {
        summary: '50M DAU, hỗ trợ 1-on-1 và Group Chat (tối đa 100 người), độ dài tin < 100,000 ký tự, lưu lịch sử mãi mãi, đồng bộ đa thiết bị, hiển thị trạng thái Online/Offline.',
        bullets: [
          'Hỗ trợ Push Notification khi người nhận đang offline.',
        ],
      },
      step2: {
        summary: 'Phân tách 3 nhóm dịch vụ: Stateless Services (HTTP), Stateful Chat Services (WebSocket), và Third-Party Integration (Push Notification).',
        visualId: 'ch12-chat-protocols',
        bullets: [
          'Database kép: RDBMS (MySQL) cho dữ liệu cấu trúc (user profile, friend list); Key-Value Store (HBase/Cassandra) cho lịch sử chat khổng lồ.',
          'Sinh `message_id` tăng dần cục bộ trong từng cuộc hội thoại (local sequence number generator) hoặc Snowflake để sắp xếp thứ tự tin nhắn chuẩn xác.',
        ],
      },
      step3: {
        summary: 'Deep Dive: Service Discovery, luồng 1-on-1, đồng bộ đa thiết bị (`cur_max_message_id`), Group Chat Fanout, và Presence Fanout.',
        bullets: [
          '1-on-1 flow: User A → Chat Server 1 → ID Generator → Message Sync Queue → KV Store → nếu User B online chuyển tới Chat Server 2 → User B; nếu offline gọi Push Notification.',
          'Multi-device Sync: Mỗi thiết bị lưu `cur_max_message_id`; khi kết nối lại sẽ lấy toàn bộ tin có ID lớn hơn mốc này từ KV Store.',
          'Group Chat (nhỏ): Sao chép tin vào Message Sync Queue của từng thành viên (đơn giản hóa sync đa thiết bị). Với nhóm cực lớn cần đổi sang 1 queue chung cho nhóm.',
          'Online Presence Fanout: Dùng Pub-Sub (mỗi cặp bạn bè có kênh nhỏ); với nhóm cực lớn chỉ fetch trạng thái online khi user mở danh sách thành viên.',
        ],
      },
      step4: {
        summary: 'Wrap up: Hỗ trợ Media (nén, cloud storage, thumbnail), End-to-End Encryption, Caching phía Client, tối ưu Load time, và Retry/Queueing khi server lỗi.',
        bullets: [
          'Xử lý mất kết nối mạng bằng exponential backoff reconnect và đệm tin gửi thất bại ở client.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch12-chat',
        title: 'Kiến trúc lai Stateless + Stateful WebSocket cho Hệ thống Chat',
        mermaid: `flowchart TB
    C["Clients (Mobile / Web)"] -->|"HTTP"| LB["Load Balancer"]
    LB --> SD["Service Discovery (ZooKeeper)"]
    LB --> AUTH["Auth / Profile Services"]
    C <-->|"WebSocket"| CS1["Chat Server 1 (Stateful)"]
    C <-->|"WebSocket"| CS2["Chat Server 2 (Stateful)"]
    CS1 & CS2 <--> MSQ["Message Sync Queue"]
    CS1 & CS2 --> KV["Key-Value Store (HBase)"]
    CS1 & CS2 --> PN["Push Notification (APNS/FCM)"]
    C <-->|"Heartbeat"| PRES["Presence Servers"]`,
      },
    ],
    tradeoffs: [
      {
        title: 'Polling vs Long Polling vs WebSocket',
        columns: ['Tiêu chí', 'HTTP Polling', 'Long Polling', 'WebSocket'],
        rows: [
          { aspect: 'Hiệu quả tài nguyên', optionA: 'Lãng phí lớn (nhiều response rỗng).', optionB: 'Tốt hơn polling nhưng vẫn tạo kết nối lặp lại.', optionC: 'Tối ưu nhất (1 kết nối TCP hai chiều bền vững).' },
          { aspect: 'Độ trễ (Latency)', optionA: 'Cao (phụ thuộc chu kỳ poll).', optionB: 'Thấp.', optionC: 'Cực thấp (real-time push 2 chiều).' },
        ],
      },
    ],
  },

  {
    id: 13,
    slug: 'design-a-search-autocomplete-system',
    partId: 'part-3',
    title: 'Design a Search Autocomplete System',
    subtitle: 'Trie + Precomputed Top-K Cache, Data Gathering Pipeline, Shard Map Manager',
    vietnameseTitle: 'Thiết kế hệ thống Gợi ý Tìm kiếm (Search Autocomplete)',
    detailed: false,
    estimatedMinutes: 30,
    tags: ['Autocomplete', 'Trie', 'Top-K', 'MapReduce', 'Sharding', 'CDN'],
    interviewEligible: true,
    overview:
      'Thiết kế tính năng gợi ý tìm kiếm (Google Typeahead) trả về Top 5 câu phổ biến nhất trong < 100ms cho 10 triệu DAU (~48,000 Peak QPS) bằng cây Trie có cache sẵn Top-K.',
    beginnerAnalogy: {
      title: 'Từ điển gắn sẵn 5 tờ giấy nhớ ở đầu mỗi chữ cái',
      story:
        'Thay vì mỗi lần gõ chữ "be" phải lật hết 10,000 trang tìm từ nào hay dùng nhất, ta ghi sẵn Top 5 từ phổ biến nhất (`best`, `beer`, `bet`...) ngay trên trang chữ "be" để mở ra thấy liền trong O(1)!',
      mapping: [
        { realWorld: 'Cây mục lục theo từng chữ cái', systemDesign: 'Cấu trúc dữ liệu Trie (Prefix Tree) trên RAM' },
        { realWorld: '5 từ hay dùng dán sẵn tại mỗi mục', systemDesign: 'Cache Top-K tại mỗi node Trie (đọc O(1))' },
        { realWorld: 'Định kỳ hàng tuần mới thống kê lại', systemDesign: 'Offline Data Gathering (MapReduce → Trie DB)' },
      ],
    },
    keyConcepts: [
      { term: 'Trie + Cached Top-K at Every Node', explanation: 'Lưu sẵn Top 5 truy vấn phổ biến ngay tại mỗi node của Trie để giảm độ phức tạp truy vấn xuống O(1) thay vì duyệt toàn bộ cây con.' },
      { term: 'Offline Data Gathering Pipeline', explanation: 'Không cập nhật Trie trực tiếp theo mỗi truy vấn (làm chậm đọc). Thu thập Analytics Logs → MapReduce Aggregators (hàng tuần) → Workers dựng Trie mới → Lưu Trie DB & nạp vào Trie Cache.' },
      { term: 'Frontend Optimizations', explanation: 'AJAX requests, Browser Caching (`Cache-Control`), Debouncing, và Data Sampling (chỉ log 1/N truy vấn khi lưu lượng quá lớn).' },
      { term: 'Smart Sharding (Shard Map Manager)', explanation: 'Không shard đơn giản theo chữ cái đầu (`a-z`) vì phân bố không đều (`s` nhiều hơn `x`). Phân tích lịch sử để gom nhóm cân bằng (vd Shard 1: `a-d`, Shard 2: `e-g`...).' },
    ],
    steps: {
      step1: {
        summary: '10M DAU, 10 tìm kiếm/ngày, trả về Top 5 câu truy vấn theo tần suất lịch sử, tốc độ phản hồi < 100ms, khớp từ đầu câu (prefix matching).',
        bullets: [
          'Ước lượng: ~24,000 QPS trung bình; ~48,000 Peak QPS; ~0.4 GB dữ liệu mới mỗi ngày.',
        ],
      },
      step2: {
        summary: 'Tách làm 2 dịch vụ độc lập: Data Gathering Service (xây dựng & tổng hợp tần suất offline) và Query Service (phục vụ đọc siêu nhanh từ Trie Cache).',
        bullets: [
          'Cơ sở dữ liệu SQL `LIKE "prefix%"` quá chậm ở quy mô lớn → chuyển sang cấu trúc **Trie (Prefix Tree)** lưu trên RAM.',
        ],
      },
      step3: {
        summary: 'Deep Dive vào tối ưu Trie (giới hạn độ dài prefix <= 50, cache Top-K tại mỗi node), luồng cập nhật không downtime, Filter Layer và Sharding.',
        visualId: 'ch13-trie-topk',
        bullets: [
          'Update Trie không gián đoạn: Dựng phiên bản Trie mới định kỳ từ Aggregated Data rồi thay thế snapshot cũ.',
          'Filter Layer: Đặt bộ lọc trước Trie Cache để gỡ bỏ nội dung độc hại, vi phạm pháp luật, bạo lực mà không cần đợi rebuild Trie.',
          'Storage: Serialize Trie thành Document Store (MongoDB) hoặc Key-Value Store (mỗi prefix là 1 key, value là Top 5 queries).',
        ],
      },
      step4: {
        summary: 'Wrap up: Hỗ trợ đa ngôn ngữ (Unicode), gợi ý theo từng quốc gia (Trie riêng mỗi vùng + CDN), và xu hướng thời gian thực (Trending Queries).',
        bullets: [
          'Với Trending Queries (sự kiện nóng tức thì): kết hợp streaming pipeline (Kafka + Spark Streaming/Flink) và trọng số thời gian gần đây cao hơn.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch13-autocomplete',
        title: 'Hai luồng Data Gathering (Offline) & Query Service (Online)',
        mermaid: `flowchart TB
    subgraph Offline["Data Gathering Service (Offline)"]
      LOG["Analytics Logs"] --> AGG["Aggregators (MapReduce)"]
      AGG --> WK["Workers (Build Trie)"]
      WK --> TDB["Trie DB (Snapshot)"]
    end
    subgraph Online["Query Service (< 100ms)"]
      U["User Typing"] --> LB["Load Balancer"] --> API["API Servers"]
      API --> FILTER["Filter Layer"]
      FILTER --> TC["Trie Cache (RAM + Top-5/Node)"]
      TDB -.->|"Periodic Sync"| TC
    end`,
      },
    ],
    tradeoffs: [
      {
        title: 'Trie cơ bản vs Trie + Cached Top-K tại mỗi node',
        columns: ['Tiêu chí', 'Basic Trie', 'Trie + Top-K Cached per Node'],
        rows: [
          { aspect: 'Độ phức tạp thời gian đọc', optionA: 'O(p) + O(c) + O(c log c) (chậm khi cây lớn).', optionB: 'O(1) sau khi giới hạn độ dài prefix.' },
          { aspect: 'Bộ nhớ tiêu thụ', optionA: 'Tiết kiệm RAM.', optionB: 'Tốn thêm RAM lưu Top-K, đổi lấy latency < 100ms.' },
        ],
      },
    ],
  },

  {
    id: 14,
    slug: 'design-youtube',
    partId: 'part-3',
    title: 'Design YouTube',
    subtitle: 'Upload vs Streaming Flow, DAG Video Transcoding, Pre-signed URL, CDN Cost Optimization',
    vietnameseTitle: 'Thiết kế nền tảng Video Streaming (YouTube)',
    detailed: false,
    estimatedMinutes: 35,
    tags: ['YouTube', 'Video Streaming', 'DAG Transcoding', 'HLS / DASH', 'CDN', 'Pre-signed URL'],
    interviewEligible: true,
    overview:
      'Thiết kế nền tảng video 5 triệu DAU — tách riêng luồng Upload (Pre-signed URL + DAG Transcoding) và luồng Streaming (CDN + HLS/DASH) cùng chiến lược cắt giảm chi phí CDN.',
    beginnerAnalogy: {
      title: 'Xưởng cắt phim song song & mạng lưới rạp chiếu gần nhà',
      story:
        'Video dài 1 tiếng được cắt thành nhiều đoạn nhỏ (GOP) cho 10 thợ xử lý cùng lúc thành các bản 360p/720p/1080p (DAG Transcoding). Phim bom tấn được gửi sẵn ra mọi rạp gần nhà (CDN), còn phim ít người xem giữ tại kho gốc cho tiết kiệm tiền.',
      mapping: [
        { realWorld: 'Vé gửi thẳng hàng vào kho không qua quầy lễ tân', systemDesign: 'Pre-signed URL upload thẳng lên S3' },
        { realWorld: 'Cắt video ra nhiều đoạn cho nhiều máy làm song song', systemDesign: 'DAG Transcoding Pipeline (GOP splitting)' },
        { realWorld: 'Chỉ đưa phim hot ra rạp gần nhà', systemDesign: 'Tối ưu chi phí CDN (chỉ cache video phổ biến)' },
      ],
    },
    keyConcepts: [
      { term: 'Video Transcoding (Encoding)', explanation: 'Chuyển video gốc sang nhiều định dạng (MP4, HLS) và nhiều độ phân giải (360p, 720p, 1080p, 4K) để thích ứng thiết bị và băng thông (Adaptive Bitrate Streaming).' },
      { term: 'DAG (Directed Acyclic Graph) Pipeline', explanation: 'Chia nhỏ video theo GOP (Group of Pictures) rồi chạy song song các tác vụ: Inspection, Audio Encoding, Video Encoding, Thumbnail, Watermark rồi ghép lại (Merger).' },
      { term: 'Streaming Protocols (MPEG-DASH / Apple HLS)', explanation: 'Phát trực tiếp từng phân đoạn nhỏ từ CDN thay vì tải toàn bộ file video.' },
      { term: 'Pre-signed URL', explanation: 'Cấp URL có chữ ký tạm thời để client tải video thẳng lên Object Storage (S3), tránh dồn băng thông lớn qua API Servers.' },
    ],
    steps: {
      step1: {
        summary: '5M DAU, hỗ trợ Upload nhanh và xem mượt trên đa thiết bị, hỗ trợ đổi chất lượng video, tối ưu chi phí hạ tầng CDN.',
        bullets: [
          'Ước lượng lưu trữ mới: ~150 TB/ngày. Chi phí CDN (CloudFront ~$0.02/GB) cho 5M × 5 × 1GB ≈ $500,000/ngày → tối ưu CDN là sống còn.',
        ],
      },
      step2: {
        summary: 'Tách rõ 2 luồng: Video Uploading Flow (Original Storage → Transcoding Servers → Transcoded Storage → CDN) và Video Streaming Flow (Client ↔ CDN).',
        bullets: [
          'Cập nhật Metadata DB và Metadata Cache song song với quá trình upload/transcode.',
          'Completion Queue + Completion Handler cập nhật trạng thái video sẵn sàng sau khi transcode xong.',
        ],
      },
      step3: {
        summary: 'Deep Dive: Kiến trúc Transcoding dạng DAG (Preprocessor, DAG Scheduler, Resource Manager, Task Workers), tối ưu tốc độ, bảo mật và chi phí CDN.',
        visualId: 'ch14-dag-cdn',
        bullets: [
          'Tối ưu tốc độ: Chia nhỏ GOP tải song song (Resumable upload), đặt upload centers gần user, tách rời từng bước qua Message Queues.',
          'Tối ưu bảo mật: Pre-signed Upload URL, DRM (FairPlay/Widevine/PlayReady), AES Encryption, Visual Watermarking.',
          'Tối ưu chi phí CDN: Chỉ đẩy các video phổ biến lên CDN (video ít lượt xem phục vụ từ origin); chỉ encode trước cho video hot, encode on-demand cho video đuôi dài; cache video theo vùng địa lý; hợp tác đặt server trực tiếp tại ISP (IXP).',
        ],
      },
      step4: {
        summary: 'Wrap up: Live Streaming (latency thấp hơn, ít cần song song hóa dài), Video Takedown (quét bản quyền/vi phạm) và Horizontal Scaling cho API/DB.',
        bullets: [
          'Xử lý lỗi chịu đựng (Error Handling): Retry với lỗi phục hồi được (transcode fail); trả lỗi rõ ràng với lỗi không thể phục hồi (video hỏng định dạng).',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch14-youtube',
        title: 'Luồng Upload, DAG Transcoding & Phân phối CDN của YouTube',
        mermaid: `flowchart LR
    U["Creator Upload"] -->|"Pre-signed URL"| ORIG["Original Storage (S3)"]
    ORIG --> PRE["Preprocessor (Split GOP)"]
    PRE --> DAG["DAG Transcoding Workers<br/>(Video / Audio / Thumbnail)"]
    DAG --> TRAN["Transcoded Storage"]
    TRAN --> CDN["CDN Edge Servers"]
    CDN -->|"HLS / DASH Stream"| VIEW["Viewers"]
    DAG --> CQ["Completion Queue"] --> META["Metadata DB & Cache"]`,
      },
    ],
    tradeoffs: [
      {
        title: 'Tối ưu Chi phí CDN: Phục vụ tất cả qua CDN vs Chọn lọc theo độ phổ biến',
        columns: ['Tiêu chí', 'Đẩy toàn bộ lên CDN', 'Phân tầng theo độ phổ biến (Long-tail Optimization)'],
        rows: [
          { aspect: 'Chi phí vận hành', optionA: 'Cực kỳ tốn kém (hàng trăm nghìn USD/ngày).', optionB: 'Giảm mạnh chi phí vì 80% lượt xem tập trung vào video hot.' },
          { aspect: 'Độ trễ video ít xem', optionA: 'Nhanh đồng đều.', optionB: 'Hơi chậm hơn chút ở lần phát đầu nhưng chấp nhận được.' },
        ],
      },
    ],
  },

  {
    id: 15,
    slug: 'design-google-drive',
    partId: 'part-3',
    title: 'Design Google Drive',
    subtitle: 'Block Chunking, Delta Sync, Metadata DB (ACID), Notification Service, Cold Storage',
    vietnameseTitle: 'Thiết kế hệ thống Lưu trữ Đám mây (Google Drive)',
    detailed: false,
    estimatedMinutes: 35,
    tags: ['Google Drive', 'Chunking', 'Delta Sync', 'Deduplication', 'Long Polling', 'Cold Storage'],
    interviewEligible: true,
    overview:
      'Thiết kế dịch vụ lưu trữ & đồng bộ file đám mây (50M users, 500 PB) — chia file thành khối 4 MB (Chunking), chỉ đồng bộ phần thay đổi (Delta Sync) và đảm bảo Metadata nhất quán tuyệt đối.',
    beginnerAnalogy: {
      title: 'Quyển sách tháo rời từng trang để chỉ in lại đúng trang bị sửa',
      story:
        'Nếu sửa 1 dòng trong file 100 MB, không ai tải lại cả 100 MB! Hệ thống cắt file thành 25 khối nhỏ (4 MB/khối), tính mã vân tay (hash) từng khối, và chỉ gửi đúng 1 khối vừa sửa lên đám mây.',
      mapping: [
        { realWorld: 'Cắt file thành từng mảnh 4 MB độc lập', systemDesign: 'Block Servers & Chunking + Delta Sync' },
        { realWorld: 'Mảnh giống hệt nhau chỉ lưu 1 bản', systemDesign: 'Block Deduplication theo SHA-256 hash' },
        { realWorld: 'Sách cũ lâu không đọc đem cất kho lạnh giá rẻ', systemDesign: 'Cold Storage (Amazon S3 Glacier)' },
      ],
    },
    keyConcepts: [
      { term: 'Block Servers & Chunking (4 MB)', explanation: 'Chia file lớn thành các khối (blocks) cố định (vd 4 MB), nén và mã hóa từng khối trước khi tải lên S3. Hỗ trợ resumable upload và chỉ tải các khối thay đổi (Delta Sync).' },
      { term: 'Deduplication theo Hash', explanation: 'Tính hash (SHA-256) của từng block; nếu block giống hệt đã tồn tại trên storage thì không cần upload/lưu lại.' },
      { term: 'Strong Consistency cho Metadata DB', explanation: 'Mọi thiết bị của 1 user phải thấy cùng danh sách file/version → dùng Relational DB hỗ trợ ACID và cơ chế Sync Cache invalidation chặt chẽ.' },
      { term: 'Notification Service (Long Polling)', explanation: 'Thông báo thay đổi file đến các thiết bị khác dùng Long Polling (phù hợp vì giao tiếp 1 chiều từ server, tần suất thấp hơn chat).' },
    ],
    steps: {
      step1: {
        summary: '50M users, 10M DAU, 10 GB/user, kích thước file tối đa 10 GB, hỗ trợ Add/Download/Sync/Revision History/Share và thông báo thay đổi.',
        bullets: [
          'Ước lượng: ~240 QPS upload, Peak ~480 QPS; tổng không gian lưu trữ 500 PB.',
          'Yêu cầu sống còn: Độ tin cậy dữ liệu tuyệt đối (không bao giờ mất file), tốc độ sync nhanh, tiết kiệm băng thông.',
        ],
      },
      step2: {
        summary: 'Tách biệt Block Servers (xử lý chunking, nén, mã hóa file lên S3) khỏi API Servers (xử lý metadata, auth, sharing) và Notification Service.',
        bullets: [
          '3 API cốt lõi: Simple Upload (file nhỏ), Resumable Upload (file lớn), Download File, và Get File Revisions.',
          'Client có thành phần cục bộ: Internal Metadata DB, Watcher (theo dõi thư mục), Chunker, và Indexer.',
        ],
      },
      step3: {
        summary: 'Deep Dive: Block Chunking & Delta Sync, Strong Consistency cho Metadata, xử lý Upload/Download Flow, Sync Conflicts và Cold Storage.',
        visualId: 'ch15-delta-sync',
        bullets: [
          'Sync Conflict: Hai user sửa cùng 1 file đồng thời → người ghi trước thắng; người ghi sau nhận thông báo conflict kèm cả 2 bản sao để tự gộp (merge) hoặc ghi đè.',
          'Tiết kiệm chi phí lưu trữ: Deduplication các block trùng, giới hạn số lượng version lưu giữ, và chuyển dữ liệu lâu không truy cập sang **Cold Storage** (ví dụ Amazon S3 Glacier).',
          'Offline Backup Queue: Khi thiết bị mất mạng, mọi thay đổi lưu vào hàng đợi cục bộ và tự động đồng bộ ngay khi có kết nối lại.',
        ],
      },
      step4: {
        summary: 'Wrap up: Thử thách xử lý lỗi từng thành phần (LB, Block Server, S3, Metadata DB, Notification Service) và phương án upload thẳng lên Cloud Storage không qua Block Server.',
        bullets: [
          'Cân nhắc trade-off giữa xử lý chunking/encryption ở Client (giảm tải server nhưng phụ thuộc đa nền tảng iOS/Android/Web) so với Block Server.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch15-gdrive',
        title: 'Kiến trúc Đồng bộ File & Block Storage của Google Drive',
        mermaid: `flowchart LR
    C1["Client A (Watcher + Chunker)"] -->|"Upload Blocks"| BS["Block Servers<br/>(Compress / Encrypt / Hash)"]
    BS --> S3["Cloud Storage (S3 + Cold Glacier)"]
    C1 -->|"Metadata Update"| API["API Servers"]
    API --> MDB["Metadata DB (ACID / Sharded)"]
    API --> NS["Notification Service<br/>(Long Polling)"]
    NS -->|"File Changed Event"| C2["Client B"]
    C2 -->|"Download Delta Blocks"| S3`,
      },
    ],
    tradeoffs: [
      {
        title: 'Long Polling vs WebSocket cho Notification Service của Google Drive',
        columns: ['Tiêu chí', 'Long Polling (Được chọn)', 'WebSocket'],
        rows: [
          { aspect: 'Đặc thù giao tiếp', optionA: 'Server báo thay đổi file cho client (chủ yếu 1 chiều, tần suất thưa).', optionB: 'Tối ưu cho giao tiếp 2 chiều liên tục tần suất cao như Chat.' },
          { aspect: 'Độ phức tạp hạ tầng', optionA: 'Đơn giản hơn, tận dụng hạ tầng HTTP chuẩn.', optionB: 'Cần duy trì kết nối stateful nặng hơn.' },
        ],
      },
    ],
  },

  {
    id: 16,
    slug: 'the-learning-continues',
    partId: 'part-3',
    title: 'The Learning Continues',
    subtitle: 'Real-World Architecture Case Studies, Engineering Blogs & Reference Papers',
    vietnameseTitle: 'Tiếp tục hành trình — Tài liệu & Case Studies mở rộng',
    detailed: false,
    estimatedMinutes: 20,
    tags: ['Case Studies', 'Engineering Blogs', 'Whitepapers', 'Real-World Architectures'],
    interviewEligible: false,
    overview:
      'Kho tổng hợp các bài kiến trúc thực tế từ Facebook, Netflix, Uber, Discord, Stripe và lộ trình luyện tập chủ động để chinh phục vòng phỏng vấn System Design.',
    beginnerAnalogy: {
      title: 'Đọc bản thiết kế công trình thật sau khi học xong lý thuyết',
      story:
        '15 chương trước cho bạn bộ dụng cụ chuẩn (LB, Cache, Sharding, Queue, Consistent Hashing). Chương 16 là lúc xem các kỹ sư Facebook, Netflix, Discord ghép chính những món đó để vận hành hàng tỷ người dùng ngoài đời thực.',
      mapping: [
        { realWorld: 'Lý thuyết nền tảng 15 chương', systemDesign: 'Bộ Building Blocks chuẩn phỏng vấn' },
        { realWorld: 'Công trình thực tế tỷ người dùng', systemDesign: 'Engineering Blogs (Netflix, Discord, Uber, Meta)' },
        { realWorld: 'Diễn tập trước khi thi thật', systemDesign: 'Mock Interview 45p + AI Grader trong ứng dụng này' },
      ],
    },
    keyConcepts: [
      { term: 'Real-World Architecture Study', explanation: 'Đọc blog kỹ thuật chính thức giúp bạn thấy cách các nguyên lý trong sách (Sharding, Cache, Kafka, Consistent Hashing) tiến hóa dưới áp lực hàng tỷ người dùng.' },
      { term: 'Foundational Distributed Papers', explanation: 'Amazon Dynamo, Google Bigtable, MapReduce, GFS, Raft Consensus — nền tảng học thuật đằng sau các hệ thống hiện đại.' },
      { term: 'Luyện tập chủ động (Active Recall)', explanation: 'Đặt đồng hồ 45 phút, tự vẽ kiến trúc từ giấy trắng, phân tích trade-off thành tiếng rồi đối chiếu lại với thiết kế chuẩn.' },
    ],
    steps: {
      step1: {
        summary: 'Nhóm Case Studies mạng xã hội & nội dung quy mô tỷ người dùng.',
        visualId: 'ch16-study-matrix',
        bullets: [
          'Facebook: Timeline architecture, Scaling Memcache at Facebook, TAO (Distributed Data Store for the Social Graph).',
          'Twitter: Timelines at scale, Snowflake ID, Manhattan Distributed KV Store.',
          'Instagram: Sharding & IDs at Instagram (PostgreSQL + PL/PGSQL), Scaling to millions of users.',
          'Pinterest: Sharding Pinterest (MySQL), PinLater async job execution.',
        ],
      },
      step2: {
        summary: 'Nhóm Case Studies Streaming, Giao tiếp thời gian thực & Hạ tầng đám mây.',
        bullets: [
          'Netflix: Open Connect CDN, Multi-region Active-Active architecture, Chaos Monkey & Resilience engineering.',
          'YouTube: Vitess (horizontal scaling MySQL cluster).',
          'Discord: How Discord Stores Billions/Trillions of Messages (MongoDB → Cassandra → ScyllaDB).',
          'Slack & WhatsApp: Real-time messaging architecture, Erlang/BEAM concurrency at WhatsApp.',
        ],
      },
      step3: {
        summary: 'Nhóm Case Studies Giao dịch, Bản đồ, Thương mại điện tử & Thanh toán.',
        bullets: [
          'Uber: Scaling geospatial indexing (H3 / Quadtree), Schemaless datastore, Ringpop.',
          'Airbnb: Payments architecture (Idempotency, Double-entry ledger), Service-Oriented Architecture migration.',
          'Stripe: API Rate Limiting, Idempotency keys, Zero-downtime database migrations.',
          'Amazon: Dynamo paper (Highly Available Key-Value Store), Prime Day scaling lessons.',
        ],
      },
      step4: {
        summary: 'Lộ trình ôn luyện trước ngày phỏng vấn thực chiến.',
        bullets: [
          'Tuần 1: Nắm chắc Phần 1 (Ch 1–3) và thực hành thuần thục Back-of-the-Envelope Estimation.',
          'Tuần 2: Làm chủ 4 khối xây dựng phân tán Phần 2 (Rate Limiter, Consistent Hashing, KV Store, Snowflake).',
          'Tuần 3–4: Luyện 1 đề Mock Interview 45 phút mỗi ngày (Ch 8–15) bằng chế độ Mock Interview ngay trong ứng dụng này.',
        ],
      },
    },
    diagrams: [
      {
        id: 'ch16-roadmap',
        title: 'Lộ trình làm chủ System Design Interview',
        mermaid: `flowchart LR
    P1["Phần 1: Foundations<br/>(Ch 1-3)"] --> P2["Phần 2: Building Blocks<br/>(Ch 4-7)"]
    P2 --> P3["Phần 3: Real-World Systems<br/>(Ch 8-15)"]
    P3 --> MOCK["45-Min Mock Interviews<br/>& Flashcards"]
    MOCK --> REAL["Real-World Engineering Blogs<br/>& Whitepapers"]`,
      },
    ],
    tradeoffs: [
      {
        title: 'Phương pháp học thụ động vs Học chủ động (Active Practice)',
        columns: ['Khía cạnh', 'Đọc lướt thụ động', 'Thực hành chủ động với Studio này'],
        rows: [
          { aspect: 'Khả năng nhớ trade-offs', optionA: 'Dễ quên khi vào phòng phỏng vấn áp lực cao.', optionB: 'Ghi nhớ sâu nhờ Flashcards + Interactive Labs.' },
          { aspect: 'Quản lý thời gian 45 phút', optionA: 'Thường bị lố giờ ở Step 1-2, không kịp Deep Dive.', optionB: 'Luyện đúng đồng hồ 4 mốc của Ch 3, tự chấm điểm & rút kinh nghiệm.' },
        ],
      },
    ],
  },
];
