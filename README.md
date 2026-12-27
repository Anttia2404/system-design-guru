# System Design Guru (Alex Xu — 2nd Edition)

Ứng dụng web học tập & luyện phỏng vấn System Design chạy **100% local (offline-first)** lấy cảm hứng từ phong cách sách minh họa **Refactoring.Guru**, dựa trên cuốn *"System Design Interview: An Insider's Guide (2nd Edition)"* của Alex Xu.

## Tính năng nổi bật

- **16 chương đầy đủ (3 Phần):** Chia rõ theo đúng quy trình 4 bước phỏng vấn (*Scope → High-Level → Deep Dive → Wrap Up*), kèm ví dụ đời thường, tranh minh họa riêng cho từng chương, sơ đồ kiến trúc Mermaid.js và bảng so sánh Trade-offs.
- **22 minh họa tương tác SVG trực quan ngay trong bài học:** Load Balancer & Failover, Cache-Aside & CDN, Database Sharding, Quorum Consensus (`W+R>N`), Snowflake 64-bit, URL Frontier, Notification Queue Isolation, News Feed Fanout Hybrid, Chat WebSocket vs Polling, Trie + Top-K, YouTube DAG & CDN Cost, Google Drive 4MB Delta Sync...
- **5 Phòng Lab mô phỏng chuyên sâu:**
  1. Zero-to-Millions 10-Stage Architecture Stepper (Ch 1)
  2. Back-of-the-Envelope Calculator + Power of 2 / Latency / SLA Tables (Ch 2)
  3. Rate Limiter Playground — Token Bucket & Fixed Window (Ch 4)
  4. Consistent Hashing Ring + Virtual Nodes (Ch 5)
  5. Snowflake 64-bit Inspector (Ch 7)
- **Chế độ Mock Interview 45 phút (Ch 3):** Đồng hồ 4 chặng, checklist, gợi ý từ sách và lưu lịch sử tự chấm điểm.
- **Flashcards & Quick Quiz:** Ôn tập chủ động 24+ câu hỏi tình huống, lọc theo chương hoặc trạng thái *Cần ôn lại*.
- **AI Study Coach (Ollama Streaming):** Phân tích tiến độ Dashboard, chấm điểm Mock Interview 4 bước + hỏi vặn Follow-up, và AI Tutor Drawer theo ngữ cảnh từng chương & ghi chú Markdown cá nhân.
- **Offline-first & Backup JSON:** Tự động lưu mọi tiến độ, ghi chú Markdown, bookmark vào `localStorage` + Export/Import JSON.

## Chạy trên máy cục bộ

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173`.

## Build bản Production

```bash
npm run build
npm run preview
```
