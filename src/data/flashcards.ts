import { Flashcard } from '../types';

export const FLASHCARDS: Flashcard[] = [
  {
    id: 'fc-ch1-1',
    chapterId: 1,
    category: 'scenario',
    question: 'Làm sao xử lý Celebrity Problem (Hotspot Key) trong Database Sharding?',
    answer:
      'Tài khoản quá nổi tiếng (vd: Katy Perry, Justin Bieber) nằm chung 1 shard sẽ làm quá tải đọc trên shard đó. Giải pháp: Cấp một shard riêng biệt cho từng celebrity lớn, hoặc chia nhỏ thêm shard chứa họ (sub-sharding) kết hợp tầng cache mạnh ở phía trước.',
    keyTakeaway: 'Cấp riêng shard cho Celebrity hoặc sub-sharding + caching.',
    quizOptions: [
      'Cấp shard riêng cho từng celebrity hoặc chia nhỏ thêm shard đó',
      'Chuyển toàn bộ hệ thống về 1 Single Server có CPU mạnh hơn',
      'Tắt cơ chế caching để mọi truy vấn đọc trực tiếp từ Master',
      'Dùng Sticky Session trên Load Balancer',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch1-2',
    chapterId: 1,
    category: 'concept',
    question: 'Tại sao Stateless Web Tier vượt trội hơn Stateful (Sticky Sessions) khi mở rộng?',
    answer:
      'Stateful buộc Load Balancer định tuyến mọi request của 1 user về đúng 1 server → rất khó thêm/bớt server và khi server chết user mất session. Stateless lưu session vào Shared Store (Redis/Memcached/NoSQL) giúp mọi web server xử lý được mọi request và hỗ trợ auto-scaling mượt mà.',
    keyTakeaway: 'Tách session ra Shared Data Store để web tier hoàn toàn stateless.',
    quizOptions: [
      'Vì lưu session trong Shared Store giúp auto-scaling và failover đơn giản',
      'Vì Stateless không cần Load Balancer',
      'Vì Stateless loại bỏ hoàn toàn nhu cầu dùng Database',
      'Vì Sticky Session không hỗ trợ HTTPS',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch1-3',
    chapterId: 1,
    category: 'concept',
    question: '3 vấn đề cốt lõi cần chú ý khi triển khai tầng Cache (Cache Tier) là gì?',
    answer:
      '1) Data Consistency (đồng bộ giữa DB và Cache không nằm trong 1 transaction); 2) Single Point of Failure (phải triển khai cụm cache nhiều DC và dự phòng dư RAM); 3) Expiration Policy & Eviction Policy (chọn TTL hợp lý và chính sách đuổi key như LRU/LFU/FIFO).',
    keyTakeaway: 'Consistency, SPOF/Overprovision RAM, và TTL + LRU Eviction.',
  },
  {
    id: 'fc-ch2-1',
    chapterId: 2,
    category: 'estimation',
    question: 'Hệ thống cam kết SLA 99.99% (Four nines) cho phép tối đa bao nhiêu thời gian Downtime mỗi năm?',
    answer:
      '99.99% tương ứng tối đa 8.64 giây downtime/ngày và 52.60 phút downtime/năm. (Mốc nhớ nhanh: 99% = 3.65 ngày; 99.9% = 8.77 giờ; 99.99% = 52.6 phút; 99.999% = 5.26 phút).',
    keyTakeaway: '99.99% = 52.60 phút / năm (8.64 giây / ngày).',
    quizOptions: ['8.77 giờ / năm', '52.60 phút / năm', '5.26 phút / năm', '3.65 ngày / năm'],
    correctOptionIndex: 1,
  },
  {
    id: 'fc-ch2-2',
    chapterId: 2,
    category: 'estimation',
    question: 'Theo bảng Latency của Dr. Jeff Dean, Main Memory Reference nhanh hơn Disk Seek khoảng bao nhiêu lần?',
    answer:
      'Main memory reference tốn ~100 ns, trong khi Disk seek tốn ~10 ms (10,000,000 ns) → RAM nhanh hơn Disk seek khoảng 100,000 lần. Vì vậy luôn ưu tiên cache RAM và tránh disk seek tối đa.',
    keyTakeaway: 'Main Memory = 100 ns vs Disk Seek = 10 ms (~100,000x nhanh hơn).',
    quizOptions: ['Khoảng 10 lần', 'Khoảng 100 lần', 'Khoảng 1,000 lần', 'Khoảng 100,000 lần'],
    correctOptionIndex: 3,
  },
  {
    id: 'fc-ch2-3',
    chapterId: 2,
    category: 'estimation',
    question: 'Giá trị xấp xỉ của 2^30, 2^40 và 2^50 tương ứng với những đơn vị lưu trữ nào?',
    answer: '2^30 ≈ 1 Billion (1 GB), 2^40 ≈ 1 Trillion (1 TB), 2^50 ≈ 1 Quadrillion (1 PB). Ngoài ra 2^10 = 1 KB, 2^20 = 1 MB.',
    keyTakeaway: '10→KB, 20→MB, 30→GB, 40→TB, 50→PB.',
  },
  {
    id: 'fc-ch3-1',
    chapterId: 3,
    category: 'concept',
    question: 'Phân bổ thời gian chuẩn cho 4 bước trong buổi phỏng vấn System Design 45 phút là gì?',
    answer:
      'Step 1 (Understand Scope): 3–10 phút; Step 2 (High-Level Design & Buy-in): 10–15 phút; Step 3 (Design Deep Dive): 10–25 phút; Step 4 (Wrap Up): 3–5 phút.',
    keyTakeaway: '3-10m Scope → 10-15m High-Level → 10-25m Deep Dive → 3-5m Wrap Up.',
    quizOptions: [
      '3-10m Scope, 10-15m High-Level, 10-25m Deep Dive, 3-5m Wrap Up',
      '20m Scope, 15m High-Level, 5m Deep Dive, 5m Wrap Up',
      '1m Scope, 5m High-Level, 38m Deep Dive, 1m Wrap Up',
      '15m Code, 15m DB Schema, 15m UI Design',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch4-1',
    chapterId: 4,
    category: 'scenario',
    question: 'Làm thế nào xử lý Race Condition khi nhiều Rate Limiter server cùng cập nhật counter trên Redis?',
    answer:
      'Không dùng Lock vì làm giảm hiệu năng nghiêm trọng. Hai giải pháp chuẩn trong sách: (1) Redis Lua Script — toàn bộ thao tác đọc, kiểm tra và tăng counter chạy nguyên tử (atomic) trên Redis; hoặc (2) Redis Sorted Sets kết hợp atomic commands.',
    keyTakeaway: 'Dùng Redis Lua Script (atomic) hoặc Sorted Set thay vì Lock.',
    quizOptions: [
      'Dùng Redis Lua Script thực thi nguyên tử hoặc Redis Sorted Sets',
      'Dùng Pessimistic Lock trên toàn bộ Database MySQL',
      'Chuyển Rate Limiter xuống phía trình duyệt Client',
      'Lưu counter trên biến toàn cục của từng Web Server',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch4-2',
    chapterId: 4,
    category: 'tradeoff',
    question: 'Nhược điểm lớn nhất của thuật toán Fixed Window Counter trong Rate Limiting là gì?',
    answer:
      'Lỗi Edge Spike (tăng đột biến tại ranh giới cửa sổ): Nếu giới hạn 5 req/phút, client có thể gửi 5 req lúc 0:59 và 5 req nữa lúc 1:01 → tổng cộng 10 req trong vòng 2 giây, gấp đôi ngưỡng cho phép.',
    keyTakeaway: 'Edge Spike: có thể lọt gấp đôi lưu lượng quanh ranh giới 2 cửa sổ.',
    quizOptions: [
      'Tốn bộ nhớ nhất trong tất cả các thuật toán',
      'Cho phép lưu lượng tăng gấp đôi quanh ranh giới chuyển cửa sổ',
      'Không thể triển khai trên Redis',
      'Bắt buộc phải có FIFO queue lớn',
    ],
    correctOptionIndex: 1,
  },
  {
    id: 'fc-ch4-3',
    chapterId: 4,
    category: 'concept',
    question: 'Ba HTTP Response Headers tiêu chuẩn nên trả về khi Rate Limiter hoạt động là gì?',
    answer:
      '1) `X-Ratelimit-Remaining`: Số request còn lại trong cửa sổ; 2) `X-Ratelimit-Limit`: Tổng số request được phép mỗi cửa sổ; 3) `X-Ratelimit-Retry-After`: Số giây cần đợi trước khi thử lại (trả kèm HTTP 429 Too Many Requests).',
    keyTakeaway: 'HTTP 429 + Remaining, Limit, Retry-After headers.',
  },
  {
    id: 'fc-ch5-1',
    chapterId: 5,
    category: 'concept',
    question: 'Virtual Nodes giải quyết 2 vấn đề gì trong thuật toán Consistent Hashing?',
    answer:
      '1) Kích thước phân vùng không đều giữa các server trên vòng tròn khi thêm/xóa node; 2) Phân bố key không đồng đều gây hotspot. Dùng 100–200 virtual nodes/server giảm độ lệch chuẩn xuống còn 5%–10% (đổi lại tốn thêm RAM lưu metadata vòng tròn).',
    keyTakeaway: 'Cân bằng phân vùng & giảm standard deviation khi thêm/xóa node.',
    quizOptions: [
      'Cân bằng kích thước phân vùng và phân bố key đồng đều trên Hash Ring',
      'Giảm dung lượng RAM lưu trữ xuống 0 byte',
      'Thay thế hoàn toàn hàm băm SHA-1',
      'Loại bỏ nhu cầu sao lưu dữ liệu (Replication)',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch6-1',
    chapterId: 6,
    category: 'tradeoff',
    question: 'Trong Quorum Consensus (N, W, R), điều kiện nào đảm bảo Strong Consistency và ý nghĩa từng cấu hình cực đoan?',
    answer:
      'Điều kiện `W + R > N` đảm bảo tập node đọc và tập node ghi luôn giao nhau ít nhất 1 node giữ bản mới nhất. `R = 1, W = N` tối ưu đọc siêu nhanh; `W = 1, R = N` tối ưu ghi siêu nhanh.',
    keyTakeaway: 'W + R > N → Strong Consistency; R=1 tối ưu đọc; W=1 tối ưu ghi.',
    quizOptions: ['W + R > N', 'W + R < N', 'W × R = N', 'W = R = 1 luôn đảm bảo Strong Consistency'],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch6-2',
    chapterId: 6,
    category: 'concept',
    question: 'Phân biệt Hinted Handoff và Merkle Tree khi xử lý lỗi trong Key-Value Store phân tán?',
    answer:
      'Hinted Handoff xử lý lỗi TẠM THỜI (temporary failure) cùng Sloppy Quorum: node khỏe tạm giữ dữ liệu ghi thay và đẩy trả khi node lỗi sống lại. Merkle Tree (Anti-entropy) xử lý lỗi VĨNH VIỄN (permanent failure): so sánh hash theo cây để chỉ đồng bộ đúng các bucket dữ liệu bị lệch.',
    keyTakeaway: 'Hinted Handoff = Temporary failure; Merkle Tree = Permanent failure sync.',
  },
  {
    id: 'fc-ch7-1',
    chapterId: 7,
    category: 'concept',
    question: 'Phân bổ chính xác 64 bits của Twitter Snowflake ID và giới hạn thông lượng trên mỗi máy là bao nhiêu?',
    answer:
      '1 bit Sign (luôn 0) + 41 bit Timestamp (ms, dùng được ~69 năm) + 5 bit Datacenter ID (32 DC) + 5 bit Machine ID (32 máy/DC) + 12 bit Sequence (4,096 ID/ms/máy ≈ 4 triệu ID/giây/máy).',
    keyTakeaway: '1 + 41 + 5 + 5 + 12 = 64 bits; tối đa 4,096 ID/ms/máy.',
    quizOptions: [
      '1 sign + 41 timestamp + 5 datacenter + 5 machine + 12 sequence',
      '1 sign + 32 timestamp + 15 datacenter + 16 sequence',
      '8 sign + 32 timestamp + 12 machine + 12 sequence',
      '64 bit ngẫu nhiên hoàn toàn như UUID',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch8-1',
    chapterId: 8,
    category: 'tradeoff',
    question: 'Khi nào chọn HTTP 301 Redirect thay vì HTTP 302 Redirect cho URL Shortener?',
    answer:
      'Chọn 301 (Permanent) khi ưu tiên GIẢM TẢI SERVER vì trình duyệt cache lại kết quả và các lần click sau đi thẳng tới longURL mà không gọi về URL Shortener. Chọn 302 (Temporary) khi cần CLICK ANALYTICS (đo đếm lượt click, nguồn truy cập) vì mọi request đều đi qua server.',
    keyTakeaway: '301 = giảm tải server (browser cache); 302 = chính xác analytics.',
    quizOptions: [
      'Chọn 301 để giảm tải server (browser cache); chọn 302 để theo dõi analytics',
      'Chọn 301 để theo dõi analytics chính xác từng lượt click',
      '301 chỉ dùng cho HTTP, 302 chỉ dùng cho HTTPS',
      '301 và 302 hoạt động hoàn toàn giống hệt nhau ở trình duyệt',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch8-2',
    chapterId: 8,
    category: 'estimation',
    question: 'Tại sao hệ thống TinyURL với 365 tỷ URL trong 10 năm chọn độ dài Short Key là 7 ký tự Base 62?',
    answer:
      'Bộ ký tự Base 62 gồm [0-9, a-z, A-Z] (62 ký tự). Với n = 6, 62^6 ≈ 56.8 tỷ (không đủ cho 365 tỷ). Với n = 7, 62^7 ≈ 3.52 nghìn tỷ > 365 tỷ → 7 là độ dài ngắn nhất thỏa mãn.',
    keyTakeaway: '62^6 ≈ 56.8B < 365B < 62^7 ≈ 3.52 Trillion → chọn 7 ký tự.',
    quizOptions: [
      'Vì 62^7 ≈ 3.52 nghìn tỷ, là số nhỏ nhất lớn hơn 365 tỷ',
      'Vì HTTP giới hạn URL tối đa 7 ký tự',
      'Vì hàm MD5 trả về đúng 7 ký tự',
      'Vì 2^7 = 128 đủ lưu 365 tỷ URL',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch8-3',
    chapterId: 8,
    category: 'tradeoff',
    question: 'So sánh nhanh Hash + Collision Resolution vs Base 62 Conversion trong URL Shortener?',
    answer:
      'Hash + Collision có độ dài cố định 7 ký tự, khó đoán, không cần Unique ID generator nhưng phải xử lý đụng độ (dùng Bloom Filter giảm hit DB). Base 62 + Unique ID không bao giờ collision nhưng độ dài tăng theo ID, cần Unique ID Generator và dễ đoán nếu ID tăng tuần tự đơn giản.',
    keyTakeaway: 'Base 62 = zero collision + cần ID gen; Hash = fixed length + cần xử lý collision.',
  },
  {
    id: 'fc-ch9-1',
    chapterId: 9,
    category: 'concept',
    question: 'URL Frontier trong Web Crawler tách thành Front Queues và Back Queues để giải quyết 2 bài toán gì?',
    answer:
      'Front Queues giải quyết **Priority** (ưu tiên tải trang có PageRank cao/cập nhật thường xuyên). Back Queues giải quyết **Politeness** (mỗi host được định tuyến vào 1 queue riêng và mỗi worker chỉ xử lý 1 queue có delay để không làm sập website mục tiêu).',
    keyTakeaway: 'Front Queues = Priority; Back Queues = Politeness theo host.',
    quizOptions: [
      'Front Queues xử lý Priority; Back Queues xử lý Politeness theo từng host',
      'Front Queues lưu HTML; Back Queues lưu ảnh PNG',
      'Front Queues giải mã DNS; Back Queues chạy JavaScript',
      'Cả hai đều giống nhau, chỉ dùng để tăng dung lượng lưu trữ',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch10-1',
    chapterId: 10,
    category: 'scenario',
    question: 'Tại sao Notification System nên dùng Message Queue riêng cho từng kênh (iOS, Android, SMS, Email) thay vì 1 Queue chung?',
    answer:
      'Để cô lập lỗi (Fault Isolation) và scale độc lập: nếu nhà cung cấp SMS gặp sự cố hoặc chậm đột xuất, chỉ SMS Queue bị ùn ứ mà không ảnh hưởng tới độ trễ của Push Notification iOS/Android.',
    keyTakeaway: 'Fault isolation và scale worker độc lập theo đặc thù từng kênh.',
  },
  {
    id: 'fc-ch11-1',
    chapterId: 11,
    category: 'scenario',
    question: 'Làm sao xử lý Celebrity Problem trong Fanout của News Feed System?',
    answer:
      'Dùng mô hình **Hybrid**: Áp dụng Fanout on Write (Push) cho đa số người dùng thường để đọc feed cực nhanh; áp dụng Fanout on Read (Pull) cho các Celebrity có hàng triệu followers (không đẩy bài của họ vào cache hàng triệu người), sau đó trộn (merge) bài của celebrity vào feed lúc người dùng đọc.',
    keyTakeaway: 'Hybrid Fanout = Push cho user thường + Pull cho Celebrities.',
    quizOptions: [
      'Hybrid Model: Fanout on Write cho user thường, Fanout on Read cho Celebrities',
      'Giới hạn Celebrity chỉ được có tối đa 100 người theo dõi',
      'Dùng Fanout on Write tuần tự trên 1 server duy nhất',
      'Tắt hoàn toàn News Feed Cache',
    ],
    correctOptionIndex: 0,
  },
  {
    id: 'fc-ch12-1',
    chapterId: 12,
    category: 'concept',
    question: 'Trong Chat System, tại sao Presence Server không đánh dấu user Offline ngay khi mất kết nối 1–2 giây?',
    answer:
      'Người dùng di động thường xuyên vào thang máy hoặc chuyển mạng (Wi-Fi ↔ 4G) gây rớt kết nối thoáng qua. Dùng cơ chế **Heartbeat**: client gửi heartbeat mỗi 5 giây; nếu sau ngưỡng 30 giây không nhận được heartbeat thì mới chuyển trạng thái sang Offline.',
    keyTakeaway: 'Heartbeat định kỳ (5s) + timeout (30s) chống nhấp nháy trạng thái.',
  },
  {
    id: 'fc-ch13-1',
    chapterId: 13,
    category: 'concept',
    question: 'Làm thế nào giảm độ phức tạp truy vấn Top 5 gợi ý trên Trie xuống O(1) trong Search Autocomplete?',
    answer:
      '1) Giới hạn độ dài prefix tìm kiếm (ví dụ tối đa 50 ký tự); 2) Lưu cache sẵn danh sách Top 5 câu truy vấn phổ biến ngay tại mỗi node của Trie (đánh đổi thêm RAM để đạt latency < 100ms).',
    keyTakeaway: 'Giới hạn độ dài prefix + cache sẵn Top-K tại từng node của Trie.',
  },
  {
    id: 'fc-ch14-1',
    chapterId: 14,
    category: 'scenario',
    question: 'Nêu 3 chiến lược chính giúp tối ưu chi phí CDN khổng lồ cho hệ thống như YouTube?',
    answer:
      '1) Chỉ phục vụ các video phổ biến từ CDN, video ít lượt xem (long-tail) phục vụ trực tiếp từ origin storage; 2) Encode on-demand cho video ít xem thay vì tạo sẵn mọi độ phân giải; 3) Cache theo vùng địa lý (video nội địa chỉ lưu CDN vùng đó) hoặc hợp tác đặt máy chủ tại ISP (IXP).',
    keyTakeaway: 'Chỉ CDN cho video hot, encode on-demand video đuôi dài, cache theo vùng.',
  },
  {
    id: 'fc-ch15-1',
    chapterId: 15,
    category: 'concept',
    question: 'Tại sao Google Drive chia file lớn thành nhiều block nhỏ (Chunking 4 MB) trước khi đồng bộ?',
    answer:
      '1) Hỗ trợ Delta Sync — khi sửa 1 phần nhỏ của file chỉ cần tải lên đúng block thay đổi, tiết kiệm băng thông; 2) Hỗ trợ Resumable Upload khi rớt mạng; 3) Hỗ trợ Deduplication theo hash block (tránh lưu trùng lặp dữ liệu giống nhau).',
    keyTakeaway: 'Delta Sync, Resumable Upload, và Block Deduplication.',
  },
];
