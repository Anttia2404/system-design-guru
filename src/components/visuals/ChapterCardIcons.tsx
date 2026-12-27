import React from 'react';

export interface ChapterIllustrationMeta {
  src: string;
  alt: string;
  caption: string;
}

/**
 * Bespoke Refactoring.Guru-style flat-vector editorial illustrations stored locally in public/illustrations/.
 */
export const CHAPTER_ILLUSTRATIONS: Record<number, ChapterIllustrationMeta> = {
  1: {
    src: '/illustrations/ch01.jpg',
    alt: 'Minh họa mở rộng hệ thống từ 1 server lên hàng triệu người dùng',
    caption:
      'Load Balancer phân luồng khách sang các quầy Web Server, kèm quầy Cache siêu tốc và cụm Database phía sau.',
  },
  2: {
    src: '/illustrations/ch02.jpg',
    alt: 'Minh họa ước lượng nhanh trên mặt sau phong bì',
    caption:
      'Ước lượng nhanh QPS, bộ nhớ và dung lượng lưu trữ ngay trên mặt sau phong bì trước khi vẽ kiến trúc chi tiết.',
  },
  3: {
    src: '/illustrations/ch03.jpg',
    alt: 'Minh họa quy trình phỏng vấn System Design 4 bước trong 45 phút',
    caption:
      'Phối hợp cùng interviewer trên bảng trắng theo 4 bước trong 45 phút: Scope → High-Level → Deep Dive → Wrap Up.',
  },
  4: {
    src: '/illustrations/ch04.jpg',
    alt: 'Minh họa thuật toán Token Bucket của Rate Limiter',
    caption:
      'Người dùng có token đi qua cổng trơn tru, còn làn sóng request vượt ngưỡng bị Rate Limiter chặn lại (HTTP 429).',
  },
  5: {
    src: '/illustrations/ch05.jpg',
    alt: 'Minh họa vòng Consistent Hashing Ring khi thêm server mới',
    caption:
      'Consistent Hashing Ring: khi thêm một server mới (màu đỏ), chỉ một phần nhỏ key kế cận cần di chuyển theo chiều kim đồng hồ.',
  },
  6: {
    src: '/illustrations/ch06.jpg',
    alt: 'Minh họa kho Key-Value phân tán và Quorum Replication',
    caption:
      'Coordinator sao chép dữ liệu tới 3 tủ lưu trữ (N=3): chỉ cần W=2 tủ xác nhận thành công dù tủ thứ 3 đang bảo trì.',
  },
  7: {
    src: '/illustrations/ch07.jpg',
    alt: 'Minh họa máy dập ID 64-bit Twitter Snowflake',
    caption:
      'Twitter Snowflake ghép 4 cụm bit (Thời gian + Datacenter + Machine + Sequence) thành ID 64-bit duy nhất tăng dần theo thời gian.',
  },
  8: {
    src: '/illustrations/ch08.jpg',
    alt: 'Minh họa bộ rút gọn đường dẫn URL Shortener',
    caption:
      'Biến dải URL dài thành một thẻ mã ngắn gọn (Base 62) gắn biển chỉ hướng chuyển tiếp nhanh về trang gốc.',
  },
  9: {
    src: '/illustrations/ch09.jpg',
    alt: 'Minh họa Web Crawler lịch sự với URL Frontier và đồng hồ cát',
    caption:
      'Web Crawler duyệt web theo hàng đợi URL Frontier, luôn chờ đồng hồ cát Politeness trước khi ghé lại cùng một tên miền.',
  },
  10: {
    src: '/illustrations/ch10.jpg',
    alt: 'Minh họa hệ thống Thông báo đa kênh tách hàng đợi riêng',
    caption:
      'Tách riêng hàng đợi (Queue) cho iOS Push, Android/SMS và Email giúp cô lập lỗi nhà cung cấp và scale độc lập.',
  },
  11: {
    src: '/illustrations/ch11.jpg',
    alt: 'Minh họa hệ thống News Feed Fanout on Write và Celebrity Pull',
    caption:
      'Đẩy sẵn bài viết vào bảng tin bạn bè (Fanout on Write), còn tài khoản Celebrity dùng cơ chế kéo khi đọc để tránh nghẽn.',
  },
  12: {
    src: '/illustrations/ch12.jpg',
    alt: 'Minh họa hệ thống Chat thời gian thực qua đường ống WebSocket 2 chiều',
    caption:
      'Kết nối WebSocket 2 chiều mở sẵn qua Stateful Chat Server kèm tín hiệu nhịp tim (Heartbeat) theo dõi trạng thái Online/Offline.',
  },
  13: {
    src: '/illustrations/ch13.jpg',
    alt: 'Minh họa cây Trie và danh sách gợi ý Top-5 Search Autocomplete',
    caption:
      'Cây Trie lưu sẵn Top-5 từ khóa phổ biến tại từng node giúp trả kết quả gợi ý tìm kiếm tức thì trong O(1).',
  },
  14: {
    src: '/illustrations/ch14.svg',
    alt: 'Minh họa nền tảng YouTube với DAG Transcoding song song và CDN',
    caption:
      'Video gốc được chia nhỏ qua máy xử lý DAG song song (Video, Audio, Thumbnail) rồi phát thích ứng từ mạng lưới CDN đến mọi thiết bị.',
  },
  15: {
    src: '/illustrations/ch15.svg',
    alt: 'Minh họa Google Drive cắt khối 4MB và Delta Sync',
    caption:
      'Chia file thành các khối 4 MB và chỉ tải lên đúng khối vừa thay đổi (Delta Sync) rồi đồng bộ xuống toàn bộ thiết bị khác.',
  },
  16: {
    src: '/illustrations/ch16.jpg',
    alt: 'Minh họa tổng kết hành trình làm chủ kiến trúc System Design',
    caption:
      'Từ 15 khối kiến trúc nền tảng, mở rộng tầm nhìn sang các hệ thống tỷ người dùng ngoài đời thực của Netflix, Discord, Stripe và Meta.',
  },
};

interface ChapterCardIconProps {
  chapterId: number;
  className?: string;
  variant?: 'card' | 'sidebar';
}

/**
 * Displays the bespoke Refactoring.Guru-style editorial illustration when available,
 * falling back to clean grey (#555) + coral red (#e74c3c) line-art SVG icons.
 */
export const ChapterCardIcon: React.FC<ChapterCardIconProps> = ({
  chapterId,
  className = 'w-[96px] h-[82px]',
  variant = 'card',
}) => {
  const illustration = CHAPTER_ILLUSTRATIONS[chapterId];
  if (illustration) {
    return (
      <div
        className={
          variant === 'sidebar'
            ? 'w-full h-[112px] flex items-center justify-center rounded bg-white p-1.5 overflow-hidden'
            : 'w-full h-[116px] flex items-center justify-center rounded bg-white dark:p-1.5 overflow-hidden'
        }
      >
        <img
          src={illustration.src}
          alt={illustration.alt}
          loading="lazy"
          className="max-w-full max-h-full object-contain"
        />
      </div>
    );
  }

  const stroke = 'currentColor';
  const accent = '#e74c3c';
  const softFill = 'rgba(231, 76, 60, 0.11)';

  const renderSvg = () => {
    switch (chapterId) {
    case 1: // Scale Zero to Millions — Growing Server Pyramid
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="42" y="10" width="26" height="16" rx="2" fill={softFill} stroke={accent} strokeWidth="2" />
          <circle cx="49" cy="18" r="2" fill={accent} />
          <line x1="55" y1="26" x2="31" y2="42" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 2" />
          <line x1="55" y1="26" x2="79" y2="42" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 2" />
          <rect x="16" y="42" width="30" height="16" rx="2" stroke={stroke} strokeWidth="1.8" />
          <rect x="64" y="42" width="30" height="16" rx="2" stroke={stroke} strokeWidth="1.8" />
          <ellipse cx="31" cy="74" rx="14" ry="5" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <ellipse cx="79" cy="74" rx="14" ry="5" stroke={stroke} strokeWidth="1.8" />
          <line x1="31" y1="58" x2="31" y2="69" stroke={stroke} strokeWidth="1.5" />
          <line x1="79" y1="58" x2="79" y2="69" stroke={stroke} strokeWidth="1.5" />
        </svg>
      );
    case 2: // Back-of-the-Envelope — Envelope + Math
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="14" y="18" width="82" height="54" rx="3" stroke={stroke} strokeWidth="2" />
          <path d="M14 20 L55 48 L96 20" stroke={stroke} strokeWidth="1.6" opacity="0.45" />
          <rect x="26" y="44" width="58" height="20" rx="2" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <text x="55" y="58" textAnchor="middle" fill={accent} fontSize="11" fontFamily="monospace" fontWeight="700">
            2^30 = 1GB
          </text>
        </svg>
      );
    case 3: // 4-Step Framework — 4 Milestones Checklist
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <line x1="16" y1="46" x2="94" y2="46" stroke={stroke} strokeWidth="2" opacity="0.35" />
          {[22, 44, 66, 88].map((cx, i) => (
            <g key={cx}>
              <circle
                cx={cx}
                cy="46"
                r="10"
                fill={i === 2 ? softFill : '#ffffff'}
                stroke={i === 2 ? accent : stroke}
                strokeWidth="2"
              />
              <text
                x={cx}
                y="50"
                textAnchor="middle"
                fill={i === 2 ? accent : stroke}
                fontSize="10"
                fontFamily="monospace"
                fontWeight="700"
              >
                {i + 1}
              </text>
            </g>
          ))}
          <text x="55" y="22" textAnchor="middle" fill={accent} fontSize="10" fontFamily="monospace" fontWeight="700">
            45 MIN
          </text>
        </svg>
      );
    case 4: // Rate Limiter — Token Bucket
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <path d="M30 22 L37 72 L73 72 L80 22" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="48" cy="60" r="6" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <circle cx="62" cy="60" r="6" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <circle cx="55" cy="46" r="6" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <line x1="55" y1="8" x2="55" y2="28" stroke={accent} strokeWidth="2" strokeDasharray="3 2" />
          <path d="M50 24 L55 30 L60 24" stroke={accent} strokeWidth="1.8" />
          <text x="90" y="54" textAnchor="middle" fill={accent} fontSize="9" fontFamily="monospace" fontWeight="700">
            429
          </text>
        </svg>
      );
    case 5: // Consistent Hashing — Hash Ring
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <circle cx="55" cy="45" r="30" stroke={stroke} strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="55" cy="15" r="6" fill={accent} />
          <circle cx="82" cy="58" r="6" fill={softFill} stroke={accent} strokeWidth="2" />
          <circle cx="28" cy="58" r="6" fill="#ffffff" stroke={stroke} strokeWidth="2" />
          <circle cx="75" cy="24" r="3.5" fill={stroke} />
          <path d="M63 16 A30 30 0 0 1 78 27" stroke={accent} strokeWidth="2" />
        </svg>
      );
    case 6: // Key-Value Store — Replicated Vault Nodes
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="20" y="16" width="28" height="22" rx="3" fill={softFill} stroke={accent} strokeWidth="2" />
          <rect x="62" y="16" width="28" height="22" rx="3" stroke={stroke} strokeWidth="1.8" />
          <rect x="41" y="52" width="28" height="22" rx="3" stroke={stroke} strokeWidth="1.8" />
          <line x1="48" y1="27" x2="62" y2="27" stroke={stroke} strokeWidth="1.6" />
          <line x1="34" y1="38" x2="48" y2="52" stroke={accent} strokeWidth="1.6" />
          <line x1="76" y1="38" x2="62" y2="52" stroke={stroke} strokeWidth="1.6" />
          <text x="34" y="30" textAnchor="middle" fill={accent} fontSize="9" fontFamily="monospace" fontWeight="700">
            K:V
          </text>
        </svg>
      );
    case 7: // Unique ID — Snowflake 64-bit Strip
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="10" y="32" width="10" height="24" rx="2" stroke={stroke} strokeWidth="1.6" />
          <rect x="23" y="32" width="38" height="24" rx="2" fill={softFill} stroke={accent} strokeWidth="2" />
          <rect x="64" y="32" width="14" height="24" rx="2" stroke={stroke} strokeWidth="1.6" />
          <rect x="81" y="32" width="19" height="24" rx="2" stroke={accent} strokeWidth="1.8" />
          <text x="42" y="47" textAnchor="middle" fill={accent} fontSize="9" fontFamily="monospace" fontWeight="700">
            41b
          </text>
          <text x="90" y="47" textAnchor="middle" fill={accent} fontSize="9" fontFamily="monospace" fontWeight="700">
            12b
          </text>
          <text x="55" y="72" textAnchor="middle" fill={stroke} fontSize="9" fontFamily="monospace">
            64-BIT ID
          </text>
        </svg>
      );
    case 8: // URL Shortener — Scissors / Short Link
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="12" y="22" width="86" height="16" rx="8" stroke={stroke} strokeWidth="1.8" strokeDasharray="4 2" />
          <path d="M55 38 L55 52" stroke={accent} strokeWidth="2" />
          <path d="M50 48 L55 53 L60 48" stroke={accent} strokeWidth="1.8" />
          <rect x="28" y="54" width="54" height="20" rx="10" fill={softFill} stroke={accent} strokeWidth="2" />
          <text x="55" y="67" textAnchor="middle" fill={accent} fontSize="10" fontFamily="monospace" fontWeight="700">
            /zn9edcu
          </text>
        </svg>
      );
    case 9: // Web Crawler — Spider / Graph Web
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <circle cx="55" cy="45" r="11" fill={softFill} stroke={accent} strokeWidth="2" />
          <circle cx="22" cy="22" r="5" stroke={stroke} strokeWidth="1.8" />
          <circle cx="88" cy="22" r="5" stroke={stroke} strokeWidth="1.8" />
          <circle cx="22" cy="68" r="5" stroke={stroke} strokeWidth="1.8" />
          <circle cx="88" cy="68" r="5" stroke={stroke} strokeWidth="1.8" />
          <line x1="27" y1="26" x2="46" y2="38" stroke={stroke} strokeWidth="1.6" />
          <line x1="83" y1="26" x2="64" y2="38" stroke={stroke} strokeWidth="1.6" />
          <line x1="27" y1="64" x2="46" y2="52" stroke={stroke} strokeWidth="1.6" />
          <line x1="83" y1="64" x2="64" y2="52" stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    case 10: // Notification System — Bell + Channels
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <path d="M55 18 C43 18 37 28 37 40 L33 56 L77 56 L73 40 C73 28 67 18 55 18 Z" fill={softFill} stroke={accent} strokeWidth="2" />
          <path d="M48 58 A7 7 0 0 0 62 58" stroke={accent} strokeWidth="2" />
          <circle cx="80" cy="24" r="6" fill={accent} />
          <line x1="22" y1="36" x2="29" y2="36" stroke={stroke} strokeWidth="1.8" />
          <line x1="81" y1="38" x2="88" y2="38" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 11: // News Feed — Fanout Cards
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="22" y="14" width="66" height="16" rx="2" fill={softFill} stroke={accent} strokeWidth="2" />
          <rect x="22" y="37" width="66" height="16" rx="2" stroke={stroke} strokeWidth="1.8" />
          <rect x="22" y="60" width="66" height="16" rx="2" stroke={stroke} strokeWidth="1.8" opacity="0.65" />
          <line x1="30" y1="22" x2="64" y2="22" stroke={accent} strokeWidth="2" />
          <line x1="30" y1="45" x2="72" y2="45" stroke={stroke} strokeWidth="1.8" />
        </svg>
      );
    case 12: // Chat System — Dual WebSocket Bubbles
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="14" y="18" width="48" height="26" rx="6" stroke={stroke} strokeWidth="2" />
          <rect x="48" y="46" width="48" height="26" rx="6" fill={softFill} stroke={accent} strokeWidth="2" />
          <line x1="24" y1="31" x2="50" y2="31" stroke={stroke} strokeWidth="1.8" />
          <line x1="58" y1="59" x2="84" y2="59" stroke={accent} strokeWidth="1.8" />
        </svg>
      );
    case 13: // Search Autocomplete — Trie Branches
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <circle cx="55" cy="18" r="8" fill={softFill} stroke={accent} strokeWidth="2" />
          <circle cx="30" cy="48" r="7" stroke={stroke} strokeWidth="1.8" />
          <circle cx="80" cy="48" r="7" stroke={stroke} strokeWidth="1.8" />
          <circle cx="20" cy="74" r="6" stroke={stroke} strokeWidth="1.6" />
          <circle cx="42" cy="74" r="6" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <line x1="50" y1="25" x2="34" y2="42" stroke={stroke} strokeWidth="1.6" />
          <line x1="60" y1="25" x2="76" y2="42" stroke={stroke} strokeWidth="1.6" />
          <line x1="27" y1="54" x2="22" y2="68" stroke={stroke} strokeWidth="1.6" />
          <line x1="33" y1="54" x2="40" y2="68" stroke={accent} strokeWidth="1.8" />
        </svg>
      );
    case 14: // YouTube — Video Play & Stream
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <rect x="16" y="18" width="78" height="50" rx="8" fill={softFill} stroke={accent} strokeWidth="2" />
          <polygon points="48,32 48,54 68,43" fill={accent} />
          <line x1="24" y1="76" x2="86" y2="76" stroke={stroke} strokeWidth="2" />
          <circle cx="46" cy="76" r="3.5" fill={accent} />
        </svg>
      );
    case 15: // Google Drive — Cloud & Chunk Blocks
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <path d="M32 54 H80 A12 12 0 0 0 80 30 A18 18 0 0 0 46 24 A14 14 0 0 0 32 54 Z" stroke={stroke} strokeWidth="2" />
          <rect x="30" y="62" width="14" height="12" rx="2" fill={softFill} stroke={accent} strokeWidth="1.8" />
          <rect x="48" y="62" width="14" height="12" rx="2" stroke={stroke} strokeWidth="1.6" />
          <rect x="66" y="62" width="14" height="12" rx="2" stroke={stroke} strokeWidth="1.6" />
        </svg>
      );
    default: // Ch 16 — Open Book
      return (
        <svg viewBox="0 0 110 90" className={className} fill="none">
          <path d="M55 24 C45 18 24 18 16 24 L16 68 C24 62 45 62 55 68 Z" stroke={stroke} strokeWidth="2" />
          <path d="M55 24 C65 18 86 18 94 24 L94 68 C86 62 65 62 55 68 Z" fill={softFill} stroke={accent} strokeWidth="2" />
          <line x1="64" y1="36" x2="84" y2="36" stroke={accent} strokeWidth="1.6" />
          <line x1="64" y1="46" x2="84" y2="46" stroke={accent} strokeWidth="1.6" />
        </svg>
      );
    }
  };

  return (
    <div
      className={
        variant === 'sidebar'
          ? 'w-full h-[90px] flex items-center justify-center'
          : 'w-full h-[116px] flex items-center justify-center'
      }
    >
      {renderSvg()}
    </div>
  );
};
