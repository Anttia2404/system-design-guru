import { Chapter } from '../../types';

export const PART1_CHAPTERS: Chapter[] = [
  {
    id: 1,
    slug: 'scale-from-zero-to-millions',
    partId: 'part-1',
    title: 'Scale From Zero to Millions of Users',
    subtitle: 'Single server → LB → Replication → Cache → CDN → Stateless → Multi-DC → Queue → Sharding',
    vietnameseTitle: 'Mở rộng hệ thống từ 0 lên hàng triệu người dùng',
    detailed: true,
    estimatedMinutes: 35,
    tags: ['Scalability', 'Load Balancer', 'Caching', 'CDN', 'Sharding', 'Replication', 'Message Queue'],
    linkedLab: 'zero-to-millions',
    interviewEligible: false,
    overview:
      'Học cách nâng cấp một trang web từ 1 máy chủ nhỏ cho vài trăm người lên hệ thống phục vụ hàng chục triệu người dùng. Thay vì nhồi nhét mọi thứ ngay từ đầu, ta chỉ thêm từng thành phần khi xuất hiện điểm nghẽn (bottleneck) thực sự.',
    beginnerAnalogy: {
      title: 'Mở rộng một quán phở từ 1 đầu bếp thành chuỗi nhà hàng toàn quốc',
      story:
        'Ban đầu chỉ có 1 người vừa nấu vừa bưng bê (Single Server). Khách đông lên thì tách bếp và phục vụ (Web/DB), thêm lễ tân chia bàn (Load Balancer), chuẩn bị sẵn món bán chạy ngay quầy (Cache), mở chi nhánh gần nhà khách (CDN), và có phiếu order dán bếp khi giờ cao điểm (Message Queue).',
      mapping: [
        { realWorld: 'Lễ tân xếp bàn cho khách', systemDesign: 'Load Balancer chia traffic đều cho Web Servers' },
        { realWorld: 'Món bán chạy để sẵn ngay quầy', systemDesign: 'Cache (Redis) giữ dữ liệu nóng trên RAM' },
        { realWorld: 'Cửa hàng tiện lợi ngay đầu ngõ', systemDesign: 'CDN phân phát ảnh/video từ server gần user nhất' },
      ],
    },
    keyConcepts: [
      {
        term: 'Vertical vs Horizontal Scaling',
        explanation:
          'Scale up (tăng CPU/RAM cho 1 máy) có giới hạn phần cứng và tạo Single Point of Failure. Scale out (thêm nhiều máy chủ) là bắt buộc cho hệ thống lớn.',
      },
      {
        term: 'Load Balancer & Private IP',
        explanation:
          'Phân phối traffic đều giữa các web server qua private IP nội bộ, loại bỏ SPOF ở web tier và hỗ trợ auto-failover.',
      },
      {
        term: 'Master-Slave Database Replication',
        explanation:
          'Master xử lý Write (INSERT/UPDATE/DELETE), Slaves xử lý Read (SELECT). Phù hợp vì đa số ứng dụng có tỷ lệ Read >> Write.',
      },
      {
        term: 'Cache Tier (Read-through / Cache-aside)',
        explanation:
          'Lưu dữ liệu hay đọc trong RAM (Redis/Memcached) để giảm tải DB và giảm latency từ ms xuống microsecond.',
      },
      {
        term: 'CDN (Content Delivery Network)',
        explanation:
          'Mạng lưới máy chủ biên phân tán địa lý để phân phát tài nguyên tĩnh (ảnh, video, JS, CSS) từ điểm gần người dùng nhất.',
      },
      {
        term: 'Stateless Web Tier',
        explanation:
          'Tách session/state khỏi web server sang shared storage (Redis, Memcached, NoSQL) để bất kỳ server nào cũng xử lý được mọi request và auto-scale dễ dàng.',
      },
      {
        term: 'Message Queue',
        explanation:
          'Bộ đệm bất đồng bộ giúp tách biệt (decouple) Producer và Consumer; từng tầng có thể scale độc lập khi tải tăng đột biến.',
      },
      {
        term: 'Database Sharding (Horizontal Partitioning)',
        explanation:
          'Chia dữ liệu lớn thành các shard độc lập theo shard key (vd: user_id % N) khi 1 DB server không còn chứa nổi hoặc chịu nổi write load.',
      },
    ],
    steps: {
      step1: {
        summary:
          'Khởi điểm với 1 máy chủ duy nhất, sau đó tách riêng Web và Database rồi gắn thêm Load Balancer để chống sập web.',
        visualId: 'ch1-failover',
        bullets: [
          '**Single Server:** Web App + Database chạy chung 1 máy. Dễ làm MVP nhưng 1 máy chết là sập toàn bộ.',
          '**Tách Web & Database:** Tách riêng để tầng xử lý (CPU) và tầng lưu trữ (ổ đĩa) nâng cấp độc lập.',
          '**Vertical vs Horizontal Scaling:** Tăng cấu hình 1 máy (Vertical) sớm chạm trần phần cứng → phải thêm nhiều máy (Horizontal).',
          '**Load Balancer:** Người dùng chỉ gọi vào 1 Public IP của LB; web servers ẩn sau Private IP và tự chuyển tải khi 1 máy hỏng.',
        ],
        callouts: [
          {
            type: 'info',
            title: 'Nguyên tắc vàng khi mở rộng',
            content:
              'Không tối ưu sớm (premature optimization). Chỉ thêm thành phần mới (LB, Cache, CDN, Queue, Sharding) khi hệ thống thực sự xuất hiện điểm nghẽn.',
          },
        ],
      },
      step2: {
        summary:
          'Tăng tốc độ đọc (Read >> Write) bằng 3 lớp: DB Master-Slave Replication, Cache trên RAM và CDN toàn cầu.',
        visualId: 'ch1-cache-cdn',
        inlineDiagram: {
          title: 'Luồng đọc/ghi với Master-Slave Replication & Cache-Aside',
          mermaid: `flowchart LR
    WS["Web Server"] -->|"1. Check Cache"| C["Cache (Redis)"]
    C -.->|"Cache Hit"| WS
    WS -->|"2. Cache Miss (Read)"| S1["DB Slave 1"]
    WS -->|"2. Cache Miss (Read)"| S2["DB Slave 2"]
    WS -->|"Write"| M["DB Master"]
    M -->|"Replication"| S1
    M -->|"Replication"| S2`,
        },
        bullets: [
          '**Master-Slave Replication:** Master chỉ lo Ghi (`INSERT/UPDATE/DELETE`), nhiều Slaves lo Đọc (`SELECT`). Nếu Master hỏng, 1 Slave được đôn lên thay.',
          '**Cache-Aside (Redis/Memcached):** Hỏi RAM trước (~0.5ms), không có mới xuống đĩa DB (~30ms). Giảm 80–95% tải cho Database.',
          '**CDN (Content Delivery Network):** Lưu sẵn ảnh, video, JS/CSS ở các máy chủ biên gần người dùng nhất để tải siêu nhanh.',
          '**Stateless Web Tier:** Chuyển session đăng nhập ra Shared Redis thay vì giữ trên từng Web Server để thêm/bớt server tự do.',
        ],
        metrics: [
          { label: 'Web Tier', value: 'Stateless', detail: 'Session lưu ở Shared Redis' },
          { label: 'Read Scaling', value: 'Cache + CDN', detail: 'Giảm 80-95% tải đọc DB' },
          { label: 'Failover', value: 'Multi-AZ / DC', detail: 'Không có điểm lỗi đơn (SPOF)' },
        ],
      },
      step3: {
        summary:
          'Vượt mốc hàng chục triệu người dùng bằng Multi-Data Center, Message Queue bất đồng bộ và Database Sharding.',
        visualId: 'ch1-stateless-sharding',
        inlineDiagram: {
          title: 'Kiến trúc hoàn chỉnh phục vụ hàng triệu người dùng (Final Stage)',
          caption: 'Hội tụ đủ GeoDNS, CDN, Load Balancer, Stateless Web Tier, Cache, Message Queue & Sharded DB.',
          mermaid: `flowchart TB
    U["Users (Web / Mobile)"] --> DNS["GeoDNS"]
    U --> CDN["CDN (Static Assets)"]
    DNS --> LB["Load Balancer"]
    LB --> W1["Web Server 1"]
    LB --> W2["Web Server 2"]
    W1 & W2 --> CACHE["Cache Cluster (Redis)"]
    W1 & W2 --> MQ["Message Queue"]
    W1 & W2 --> DBM["Sharded DB Cluster"]
    MQ --> WK["Async Workers"] --> DBM`,
        },
        bullets: [
          '**Multi-Data Center (GeoDNS):** Tự động dẫn người dùng Châu Á về DC gần nhất, Mỹ về US-East; sập 1 vùng vẫn chạy bình thường.',
          '**Message Queue (Kafka/SQS):** Web Server nhận ảnh xong đẩy job vào Queue và trả phản hồi ngay; Workers xử lý nén/crop bất đồng bộ phía sau.',
          '**Database Sharding:** Khi 1 DB không chứa nổi dữ liệu, chia ngang thành nhiều DB nhỏ theo `shard key` (vd `user_id % 4`).',
          '**3 bài toán khó của Sharding:** (1) Thêm/bớt shard → dùng **Consistent Hashing**; (2) **Celebrity Problem** (người nổi tiếng làm nóng 1 shard) → tách shard riêng; (3) Mất JOIN xuyên DB → chấp nhận **Denormalize**.',
        ],
        callouts: [
          {
            type: 'warning',
            title: '3 lỗi kinh điển với Cache cần tránh',
            content:
              '1) Dữ liệu lệch giữa DB và Cache; 2) Cache Stampede (key hot hết hạn đồng thời gây bão query vào DB); 3) SPOF ở Cache (cần chạy cụm nhiều node & dư RAM).',
          },
        ],
      },
      step4: {
        summary:
          'Tóm gọn 6 nguyên tắc vàng cần nhớ sau Chương 1 (và thử kéo thanh trượt ở tab Interactive Lab ngay trên!).',
        bullets: [
          '**Giữ Web Tier Stateless** để dễ dàng nhân bản tự động (Auto-scaling).',
          '**Dự phòng ở mọi tầng** để triệt tiêu Single Point of Failure (SPOF).',
          '**Cache nhiều nhất có thể** (Browser → CDN → Redis → Read Replicas).',
          '**Tách tác vụ nặng qua Message Queue** để API luôn phản hồi nhanh.',
          '**Sharding DB khi chạm trần** và bổ sung **Logging / Metrics / CI-CD** để vận hành an toàn.',
        ],
      },
    },
    diagrams: [],
    tradeoffs: [
      {
        title: 'SQL (Relational) vs NoSQL Database',
        columns: ['Tiêu chí', 'Relational DB (MySQL, PostgreSQL)', 'NoSQL (Cassandra, DynamoDB, MongoDB)'],
        rows: [
          {
            aspect: 'Mô hình dữ liệu',
            optionA: 'Bảng, hàng, cột có schema chặt chẽ; mạnh về JOIN.',
            optionB: 'Key-Value, Document, Column-Family, Graph; schema linh hoạt.',
          },
          {
            aspect: 'Tính nhất quán & Giao dịch',
            optionA: 'ACID mạnh mẽ, đảm bảo toàn vẹn dữ liệu giao dịch.',
            optionB: 'Thường ưu tiên Eventual Consistency (BASE) để đạt high availability.',
          },
          {
            aspect: 'Khả năng mở rộng (Scaling)',
            optionA: 'Dễ scale up; scale out (sharding) phức tạp, mất JOIN xuyên shard.',
            optionB: 'Thiết kế sẵn cho horizontal scaling và phân mảnh tự động.',
          },
          {
            aspect: 'Khi nào nên chọn',
            optionA: 'Mặc định cho hầu hết ứng dụng, hệ thống tài chính, dữ liệu có quan hệ chặt.',
            optionB: 'Super-low latency, dữ liệu phi cấu trúc, lưu trữ khổng lồ, chỉ serialize/deserialize.',
          },
        ],
      },
      {
        title: 'Stateful vs Stateless Web Architecture',
        columns: ['Tiêu chí', 'Stateful (Sticky Sessions)', 'Stateless (Shared Store)'],
        rows: [
          {
            aspect: 'Lưu trữ Session',
            optionA: 'Lưu trực tiếp trong bộ nhớ của từng Web Server.',
            optionB: 'Lưu tập trung trong Redis / Memcached / NoSQL.',
          },
          {
            aspect: 'Load Balancing',
            optionA: 'Mọi request của 1 user phải định tuyến về đúng 1 server.',
            optionB: 'Bất kỳ server nào cũng xử lý được mọi request.',
          },
          {
            aspect: 'Auto-scaling & Failover',
            optionA: 'Rất khó thêm/bớt server; server chết sẽ mất session của user.',
            optionB: 'Đơn giản, chịu lỗi cao, auto-scale mượt theo lưu lượng.',
          },
        ],
      },
    ],
  },

  {
    id: 2,
    slug: 'back-of-the-envelope-estimation',
    partId: 'part-1',
    title: 'Back-of-the-Envelope Estimation',
    subtitle: 'Power of 2, Latency Numbers, Availability SLAs, QPS & Storage Estimation',
    vietnameseTitle: 'Ước lượng nhanh tài nguyên hệ thống',
    detailed: true,
    estimatedMinutes: 25,
    tags: ['Estimation', 'QPS', 'Storage', 'Latency', 'SLA', 'Power of 2'],
    linkedLab: 'back-of-envelope',
    interviewEligible: false,
    overview:
      'Ước lượng nhanh (nhẩm trên mặt sau phong bì) giúp bạn biết ngay hệ thống cần 1 máy chủ hay 100 máy chủ, tốn vài GB hay hàng chục PB lưu trữ trước khi bắt tay vào thiết kế.',
    beginnerAnalogy: {
      title: 'Ước lượng chuẩn bị tiệc cưới trước khi đặt nhà hàng',
      story:
        'Bạn không cần biết chính xác từng hạt gạo, chỉ cần nhẩm: 500 khách × 10 người/bàn = 50 bàn, dự phòng giờ cao điểm thêm 20%. Trong System Design cũng vậy: chỉ cần làm tròn bậc độ lớn (KB/MB/GB/TB/PB) và ghi rõ giả định.',
      mapping: [
        { realWorld: 'Số khách mời tham dự', systemDesign: 'DAU (Daily Active Users)' },
        { realWorld: 'Số đĩa thức ăn ra mỗi phút giờ cao điểm', systemDesign: 'Average QPS & Peak QPS (×2)' },
        { realWorld: 'Kích thước kho trữ nguyên liệu cả năm', systemDesign: 'Storage Requirement (1 ngày / 5 năm)' },
      ],
    },
    keyConcepts: [
      {
        term: 'Power of 2 (Lũy thừa của 2)',
        explanation:
          '2^10 ≈ 1 Thousand (1 KB), 2^20 ≈ 1 Million (1 MB), 2^30 ≈ 1 Billion (1 GB), 2^40 ≈ 1 Trillion (1 TB), 2^50 ≈ 1 Quadrillion (1 PB).',
      },
      {
        term: 'Jeff Dean Latency Numbers',
        explanation:
          'RAM nhanh gấp ~100,000 lần Disk seek (100 ns vs 10 ms). Gửi gói tin xuyên lục địa CA → Netherlands → CA tốn ~150 ms.',
      },
      {
        term: 'High Availability & The Nines (SLA)',
        explanation:
          '99% downtime 3.65 ngày/năm; 99.9% downtime 8.77 giờ/năm; 99.99% downtime 52.6 phút/năm; 99.999% downtime 5.26 phút/năm.',
      },
      {
        term: 'QPS & Peak QPS',
        explanation:
          'QPS = (DAU × actions/day) / 86,400 (thường làm tròn thành 10^5 khi nhẩm). Peak QPS thường ước lượng bằng 2× đến 3× Average QPS.',
      },
      {
        term: 'Quy tắc 80/20 cho Cache',
        explanation:
          '20% dữ liệu nóng (hot data) tạo ra 80% lượng đọc. Thường chỉ cần cache khoảng 20% lượng traffic đọc mỗi ngày.',
      },
    ],
    steps: {
      step1: {
        summary:
          'Nắm độ chênh lệch tốc độ giữa RAM, Ổ cứng và Mạng Internet — chỉ cần nhìn biểu đồ quy đổi sang thời gian đời thực bên dưới là nhớ ngay!',
        visualId: 'ch2-latency-scale',
        bullets: [
          '**Power of 2 (Nhớ bậc 10):** `2^10 = 1 KB`, `2^20 = 1 MB`, `2^30 = 1 GB`, `2^40 = 1 TB`, `2^50 = 1 PB`.',
          '**1 ngày có 86,400 giây:** Khi nhẩm nhanh trong phòng phỏng vấn, cứ làm tròn thành **`100,000` giây (`10^5`)** để chia cực nhanh.',
          '**5 quy luật từ bảng Latency:** (1) RAM rất nhanh, đĩa rất chậm; (2) Tránh disk seek; (3) Nén dữ liệu trước khi gửi qua mạng; (4) Truyền xuyên lục địa tốn ~150ms.',
        ],
        metrics: [
          { label: '1 ngày (giây)', value: '86,400 s', detail: 'Nhẩm nhanh ≈ 10^5 s' },
          { label: 'Main Memory', value: '100 ns', detail: 'Nhanh gấp 100,000x đĩa' },
          { label: 'Same DC RTT', value: '500 µs', detail: '0.5 ms cùng trung tâm' },
          { label: 'Cross-Continent', value: '150 ms', detail: 'CA ↔ Netherlands' },
        ],
      },
      step2: {
        summary:
          'Hiểu chuẩn SLA (số lượng số 9) — thêm một số 9 là thời gian được phép sập giảm đi 10 lần và chi phí hạ tầng tăng vọt.',
        visualId: 'ch2-sla-twitter',
        bullets: [
          '**99% (Two nines):** Cho phép sập 3.65 ngày/năm (14.4 phút/ngày).',
          '**99.9% (Three nines):** Cho phép sập 8.77 giờ/năm — mức sàn phổ biến của AWS/GCP/Azure.',
          '**99.99% (Four nines):** Chỉ được sập 52.6 phút/năm (8.64 giây/ngày).',
          '**99.999% (Five nines):** Chỉ 5.26 phút/năm — tiêu chuẩn hệ thống ngân hàng, thanh toán.',
        ],
        callouts: [
          {
            type: 'tip',
            title: 'Mẹo phỏng vấn về SLA',
            content:
              'Đừng mặc định thiết kế 99.999% cho mọi bài toán vì rất tốn kém. Hãy hỏi interviewer mức độ sẵn sàng mong muốn ở Step 1.',
          },
        ],
      },
      step3: {
        summary:
          'Thực hành bài mẫu Twitter (trang 39 sách Alex Xu) — bạn có thể tự đổi số liệu ngay ở tab Interactive Lab phía trên!',
        inlineDiagram: {
          title: 'Luồng tính nhanh Twitter QPS & Media Storage (5 năm)',
          mermaid: `flowchart LR
    A["300M MAU × 50%<br/>= 150M DAU"] --> B["× 2 tweets/ngày<br/>= 300M tweets/ngày"]
    B --> C["÷ 86,400 s<br/>≈ 3,500 QPS (Peak 7,000)"]
    B --> D["10% có Media 1 MB<br/>= 30 TB / ngày"]
    D --> E["× 365 × 5 năm<br/>≈ 55 PB Storage"]`,
        },
        bullets: [
          '**Giả định:** 300M MAU, 50% dùng hàng ngày (`DAU = 150M`), mỗi người đăng 2 tweets/ngày, 10% tweet có ảnh/video 1 MB, lưu 5 năm.',
          '**Average QPS:** `150M × 2 / 86,400 ≈ 3,500 QPS` → **Peak QPS (×2) ≈ 7,000 QPS**.',
          '**Storage:** `150M × 2 × 10% × 1 MB = 30 TB/ngày` → 5 năm: `30 TB × 365 × 5 ≈ 55 PB`.',
        ],
        codeOrApi: `DAU           = 300M * 50% = 150,000,000
Tweets QPS    = 150M * 2 / 86,400         ≈ 3,500 QPS
Peak QPS      = 2 * QPS                   ≈ 7,000 QPS
Media / day   = 150M * 2 * 10% * 1 MB     = 30 TB / day
Media / 5 yrs = 30 TB * 365 * 5           ≈ 55 PB`,
      },
      step4: {
        summary:
          '4 mẹo giúp bạn tính toán tự tin mà không bị rối trong phòng phỏng vấn.',
        bullets: [
          '**Làm tròn mạnh tay:** `99,987 / 9.1` cứ viết thành `100,000 / 10 = 10,000`.',
          '**Viết rõ giả định:** Ghi `DAU = 10M, 10% media` lên bảng để interviewer cùng đồng thuận.',
          '**Luôn kèm đơn vị:** Ghi rõ `5 MB` hay `5 TB` để tránh lệch 1,000 lần.',
          '**5 con số hay hỏi nhất:** QPS, Peak QPS, Storage 1 ngày/5 năm, Bandwidth và Cache 20%.',
        ],
      },
    },
    diagrams: [],
    tradeoffs: [
      {
        title: 'Bảng tra cứu nhanh Power of 2 (Table 2-1)',
        columns: ['Lũy thừa (Power)', 'Giá trị xấp xỉ', 'Đơn vị đầy đủ & Viết tắt'],
        rows: [
          { aspect: '2^10', optionA: '1 Thousand (10^3)', optionB: '1 Kilobyte (1 KB)' },
          { aspect: '2^20', optionA: '1 Million (10^6)', optionB: '1 Megabyte (1 MB)' },
          { aspect: '2^30', optionA: '1 Billion (10^9)', optionB: '1 Gigabyte (1 GB)' },
          { aspect: '2^40', optionA: '1 Trillion (10^12)', optionB: '1 Terabyte (1 TB)' },
          { aspect: '2^50', optionA: '1 Quadrillion (10^15)', optionB: '1 Petabyte (1 PB)' },
        ],
      },
      {
        title: 'Bảng SLA High Availability (Table 2-3)',
        columns: ['Availability %', 'Downtime / ngày', 'Downtime / năm'],
        rows: [
          { aspect: '99%', optionA: '14.40 phút', optionB: '3.65 ngày' },
          { aspect: '99.9%', optionA: '1.44 phút', optionB: '8.77 giờ' },
          { aspect: '99.99%', optionA: '8.64 giây', optionB: '52.60 phút' },
          { aspect: '99.999%', optionA: '864.00 ms', optionB: '5.26 phút' },
          { aspect: '99.9999%', optionA: '86.40 ms', optionB: '31.56 giây' },
        ],
      },
    ],
  },

  {
    id: 3,
    slug: 'framework-for-system-design-interviews',
    partId: 'part-1',
    title: 'A Framework for System Design Interviews',
    subtitle: '4-Step Process (45–60 min): Scope → High-Level → Deep Dive → Wrap Up',
    vietnameseTitle: 'Khung quy trình 4 bước cho phỏng vấn System Design',
    detailed: true,
    estimatedMinutes: 25,
    tags: ['Interview Framework', '4-Step Process', 'Communication', 'Time Management'],
    interviewEligible: false,
    overview:
      'Phỏng vấn System Design không có 1 đáp án duy nhất — đó là buổi cộng tác 45 phút giữa 2 kỹ sư. Làm đúng quy trình 4 bước giúp bạn không bao giờ bị lạc hướng hay hết giờ.',
    beginnerAnalogy: {
      title: 'Kiến trúc sư thiết kế nhà cho khách hàng',
      story:
        'Không kiến trúc sư nào nghe câu "Thiết kế cho tôi 1 căn nhà" rồi lao vào vẽ hệ thống ống nước ngay. Họ luôn hỏi ngân sách/số phòng (Step 1), vẽ mặt bằng tổng thể cho khách gật đầu (Step 2), đi sâu vào kết cấu móng/điện (Step 3), rồi bàn kế hoạch bảo trì (Step 4).',
      mapping: [
        { realWorld: 'Hỏi số tầng, ngân sách, diện tích', systemDesign: 'Step 1: Hỏi tính năng, DAU, độ trễ' },
        { realWorld: 'Bản vẽ mặt bằng tổng thể', systemDesign: 'Step 2: High-Level Architecture + API' },
        { realWorld: 'Tính chịu lực móng & điện nước', systemDesign: 'Step 3: Deep Dive nút thắt & Trade-offs' },
      ],
    },
    keyConcepts: [
      {
        term: 'Red Flags interviewer tìm kiếm',
        explanation:
          'Lao ngay vào thiết kế mà không hỏi yêu cầu, thiết kế quá phức tạp (over-engineering), bảo thủ (stubbornness), hoặc im lặng suy nghĩ một mình.',
      },
      {
        term: 'Step 1 — Understand Scope (3–10 phút)',
        explanation:
          'Làm chậm lại, đặt câu hỏi làm rõ tính năng cụ thể, số lượng user, quy mô tăng trưởng, tech stack hiện có và các dịch vụ sẵn dùng.',
      },
      {
        term: 'Step 2 — High-Level Design (10–15 phút)',
        explanation:
          'Đưa ra bản thiết kế tổng thể (blueprint), thống nhất API/Data flow, vẽ sơ đồ khối chính, ước lượng sơ bộ và xin ý kiến đồng thuận (buy-in) từ interviewer.',
      },
      {
        term: 'Step 3 — Design Deep Dive (10–25 phút)',
        explanation:
          'Tập trung giải quyết các thành phần khó nhất hoặc nút thắt cổ chai lớn nhất theo định hướng của interviewer thay vì lan man chi tiết vụn vặt.',
      },
      {
        term: 'Step 4 — Wrap Up (3–5 phút)',
        explanation:
          'Chủ động nêu bottlenecks còn lại, đề xuất cải tiến, xử lý lỗi (error cases), monitoring/metrics, vận hành rollout và mở rộng quy mô tiếp theo.',
      },
    ],
    steps: {
      step1: {
        summary:
          'Step 1 (3–10 phút): Chậm lại, đặt câu hỏi thu hẹp phạm vi thay vì lao vào vẽ ngay.',
        visualId: 'ch3-timeline-dialogue',
        bullets: [
          '**5 câu hỏi vàng luôn dùng được:** (1) Xây tính năng gì? (2) Bao nhiêu DAU? (3) Tốc độ tăng trưởng? (4) Tech stack sẵn có? (5) Dịch vụ nào tái sử dụng được?',
          '**Ghi rõ Functional & Non-Functional** lên bảng để cả hai cùng nhìn về một hướng.',
        ],
        callouts: [
          {
            type: 'warning',
            title: 'Red Flag lớn nhất ở Step 1',
            content:
              'Vừa nghe đề "Thiết kế YouTube" đã lao ngay vào vẽ Kafka, Kubernetes mà không hỏi 1 câu làm rõ nào!',
          },
        ],
      },
      step2: {
        summary:
          'Step 2 (10–15 phút): Vẽ bản thiết kế tổng thể (Blueprint), chốt API & xin đồng thuận (Buy-in).',
        bullets: [
          '**Vẽ khung tổng thể trước:** Clients → LB → Web/API → Cache → DB → Queue/CDN.',
          '**Walk through 1–2 luồng chính:** Chỉ tay đi qua luồng Ghi và luồng Đọc để phát hiện sớm lỗ hổng.',
          '**Hỏi xác nhận (Buy-in):** "Bản tổng quan này ổn chưa? Bạn muốn mình đi sâu vào phần nào trước?"',
        ],
      },
      step3: {
        summary:
          'Step 3 (10–25 phút): Đào sâu đúng 2–3 thành phần khó nhất và luôn trình bày Trade-offs.',
        bullets: [
          '**Đúng trọng tâm từng đề:** URL Shortener → Hash/Base 62; Chat → WebSocket & Presence; News Feed → Fanout.',
          '**Luôn so sánh ít nhất 2 phương án:** Không có giải pháp hoàn hảo, chỉ có sự đánh đổi phù hợp yêu cầu.',
          '**Tránh lan man chi tiết nhỏ:** Đừng dành 15 phút nói về thuật toán ML ranking khi đề hỏi kiến trúc hệ thống.',
        ],
      },
      step4: {
        summary:
          'Step 4 (3–5 phút): Kết thúc với góc nhìn vận hành thực tế (Bottlenecks, Monitoring, Error Cases).',
        bullets: [
          '**Chủ động chỉ ra điểm nghẽn còn lại** (không bao giờ nói "thiết kế của tôi đã hoàn hảo").',
          '**Error cases:** Server chết, đứt mạng, cache hỏng xử lý ra sao?',
          '**Vận hành & Scale 10x:** Theo dõi metrics nào? Traffic tăng 10 lần thì thành phần nào gãy trước?',
        ],
        metrics: [
          { label: 'Step 1: Scope', value: '3 – 10p', detail: 'Hỏi & chốt phạm vi' },
          { label: 'Step 2: High-Level', value: '10 – 15p', detail: 'Blueprint & Buy-in' },
          { label: 'Step 3: Deep Dive', value: '10 – 25p', detail: 'Nút thắt & Trade-offs' },
          { label: 'Step 4: Wrap Up', value: '3 – 5p', detail: 'Ops, Lỗi & Scale 10x' },
        ],
      },
    },
    diagrams: [],
    tradeoffs: [
      {
        title: 'Checklist Do’s và Don’ts trong phòng phỏng vấn (Alex Xu)',
        columns: ['Giai đoạn / Hành vi', 'Nên làm (Do’s)', 'Tuyệt đối tránh (Don’ts)'],
        rows: [
          {
            aspect: 'Khi nhận đề bài',
            optionA: 'Hỏi làm rõ yêu cầu, xác nhận giả định, chốt scope.',
            optionB: 'Lao vào vẽ kiến trúc ngay mà không hỏi bất kỳ câu nào.',
          },
          {
            aspect: 'Cách tiếp cận giải pháp',
            optionA: 'Đề xuất nhiều phương án, phân tích trade-off rõ ràng.',
            optionB: 'Bám cứng 1 giải pháp duy nhất hoặc cố học thuộc khuôn mẫu.',
          },
          {
            aspect: 'Giao tiếp với Interviewer',
            optionA: 'Think out loud, hỏi phản hồi thường xuyên, xem như đồng nghiệp.',
            optionB: 'Im lặng suy nghĩ quá lâu hoặc phớt lờ gợi ý của interviewer.',
          },
          {
            aspect: 'Mức độ chi tiết',
            optionA: 'Thiết kế thành phần trọng yếu trước, đi sâu theo ưu tiên.',
            optionB: 'Sa đà chi tiết nhỏ ngay từ đầu trước khi có bức tranh tổng thể.',
          },
        ],
      },
    ],
  },
];
