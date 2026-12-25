import type {SitePageId} from '../utils/siteRoutes';

export interface PolicySection {
  id: string;
  index: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface SitePageDefinition {
  id: SitePageId;
  kicker: string;
  title: string;
  summary: string;
  updatedAt: string;
  sections: PolicySection[];
  highlights?: Array<{label: string; value: string}>;
  dmcaTemplate?: string;
}

export interface CatalogSummaryStats {
  totalGames: number;
  localGames: number;
  externalGames: number;
}

export const SITE_CONTACT_EMAIL = 'gamevotrivn@gmail.com';
export const DMCA_CONTACT_EMAIL = 'gamevotrivn@gmail.com';

export function getSitePageDefinition(
  pageId: SitePageId,
  stats: CatalogSummaryStats,
): SitePageDefinition {
  const updatedAt = '23/12/2026';

  switch (pageId) {
    case 'about':
      return {
        id: 'about',
        kicker: 'Thông tin nền tảng',
        title: 'Giới thiệu về Game Vô Tri',
        summary:
          'Game Vô Tri là thư viện mini-game chơi ngay trên trình duyệt, tập hợp các trò chơi ASMR, phản xạ, trí tuệ, may rủi, 2–4 người chơi và các trò giải trí nhẹ nhàng giúp xả stress nhanh mà không cần cài đặt hay tạo tài khoản.',
        updatedAt,
        highlights: [
          {label: 'Tổng số trò chơi', value: `${stats.totalGames} trò`},
          {label: 'Mini-game nội bộ', value: `${stats.localGames} trò`},
          {label: 'Game web ngoài tuyển chọn', value: `${stats.externalGames} trò`},
          {label: 'Âm thanh ASMR thu âm thực', value: '62 tệp âm thanh'},
        ],
        sections: [
          {
            id: 'muc-tieu',
            index: '01',
            heading: 'Mục tiêu xây dựng',
            paragraphs: [
              'Trang web ra đời với một ý tưởng đơn giản: khi bạn có vài phút nghỉ ngơi giữa giờ học hoặc giờ làm, bạn có thể mở trình duyệt và chơi ngay một trò vui nhộn mà không gặp tường đăng nhập, cửa sổ quảng cáo che màn hình hay yêu cầu tải ứng dụng nặng.',
              'Mọi mini-game nội bộ đều được thiết kế theo hướng phản hồi tức thì, điều khiển đơn giản bằng chuột, bàn phím hoặc thao tác chạm trên điện thoại.',
            ],
          },
          {
            id: 'trai-nghiem-asmr-va-nhung',
            index: '02',
            heading: 'Trải nghiệm ASMR và khung chơi game nhúng',
            paragraphs: [
              'Nhóm trò chơi ASMR sử dụng nguồn âm thanh thu âm thực theo giấy phép mở (CC0, CC BY 4.0 và Pixabay) kết hợp xử lý Web Audio API để giảm độ trễ khi bóp, gõ, cắt hoặc tương tác vật thể.',
              'Đối với các trò chơi nhúng từ website bên ngoài, sân khấu chơi hỗ trợ căn giữa màn hình, đổi tỉ lệ khung hình (Tự động, 16:9, 4:3, 9:16, 1:1, Đầy khung), phóng to/thu nhỏ và lưu cấu hình riêng cho từng trò ngay trên trình duyệt của bạn.',
            ],
          },
          {
            id: 'luu-tru-cuc-bo',
            index: '03',
            heading: 'Lưu điểm số và quyền riêng tư mặc định',
            paragraphs: [
              'Kỷ lục điểm cao, số lượt chơi, danh sách yêu thích, trạng thái tắt tiếng và cấu hình khung hình đều được lưu trực tiếp trong localStorage trên thiết bị của bạn.',
              'Bạn có thể đặt lại toàn bộ dữ liệu đã lưu bất kỳ lúc nào bằng nút "Đặt lại kỷ lục đã lưu" ở cuối trang.',
            ],
          },
          {
            id: 'nguon-dong-gop',
            index: '04',
            heading: 'Nguồn mở và ghi nhận tác giả',
            paragraphs: [
              'Bên cạnh các mini-game do Game Vô Tri phát triển, trang web tuyển chọn thêm các trò chơi HTML5 mã nguồn mở và các gói âm thanh tự do từ cộng đồng:',
            ],
            bullets: [
              'Kho trò chơi mã nguồn mở: github.com/leereilly/games và github.com/CoolDude2349/Offline-HTML-Games-Pack.',
              'Game nhúng chia sẻ trực tiếp từ trang gốc: y8.com (không sao chép hay lưu trữ lại tệp nguồn của bên thứ ba).',
              'Thư viện âm thanh ASMR: Rez SFX, free-sfx-library, Mechvibes và Moodist.',
            ],
          },
        ],
      };

    case 'privacy':
      return {
        id: 'privacy',
        kicker: 'Quyền riêng tư',
        title: 'Chính Sách Bảo Mật',
        summary:
          'Game Vô Tri hoạt động theo nguyên tắc tối thiểu hóa dữ liệu: không yêu cầu đăng ký tài khoản, không thu thập hồ sơ cá nhân và lưu trữ tiến trình chơi ngay trên trình duyệt của bạn.',
        updatedAt,
        sections: [
          {
            id: 'thong-tin-khong-thu-thap',
            index: '01',
            heading: 'Dữ liệu chúng tôi không thu thập',
            paragraphs: [
              'Bạn có thể truy cập và chơi toàn bộ trò chơi trên Game Vô Tri mà không cần cung cấp họ tên, địa chỉ email, số điện thoại, mật khẩu hay thông tin thanh toán.',
              'Chúng tôi không bán, trao đổi hoặc chia sẻ thông tin nhận dạng cá nhân của người dùng cho bất kỳ bên môi giới dữ liệu nào.',
            ],
          },
          {
            id: 'du-lieu-luu-tren-trinh-duyet',
            index: '02',
            heading: 'Dữ liệu lưu cục bộ trên trình duyệt (LocalStorage)',
            paragraphs: [
              'Để giữ lại trải nghiệm chơi giữa các lần mở trang, trình duyệt của bạn chỉ lưu các thông số kỹ thuật sau ở bộ nhớ cục bộ:',
            ],
            bullets: [
              'Điểm kỷ lục cao nhất và số lượt đã chơi cho từng mini-game (khóa lưu: game_vo_tri_progress_v1).',
              'Danh sách trò chơi bạn đánh dấu Yêu thích, tùy chọn tắt/bật âm thanh và cấu hình vòng quay may mắn.',
              'Tùy chỉnh tỉ lệ khung hình, mức thu phóng và căn giữa cho từng game nhúng (khóa lưu: game-vo-tri-embed-frame-v1).',
            ],
          },
          {
            id: 'noi-dung-nhung-ben-thu-ba',
            index: '03',
            heading: 'Trò chơi nhúng và liên kết bên thứ ba',
            paragraphs: [
              'Khi bạn mở một trò chơi thuộc nguồn web ngoài (chẳng hạn từ y8.com), trình duyệt sẽ tải trực tiếp khung nhúng từ máy chủ của nhà cung cấp gốc. Thẻ nhúng được thiết lập thuộc tính referrerPolicy="no-referrer" và sandbox nhằm giới hạn quyền truy cập vào trang chủ của chúng tôi.',
              'Các trang web bên ngoài có thể tự sử dụng cookie hoặc bộ nhớ trình duyệt theo chính sách bảo mật riêng của họ. Nếu bạn muốn tránh mọi tương tác nhúng, bạn có thể lọc và chơi riêng các mini-game nội bộ.',
            ],
          },
          {
            id: 'kiem-soat-va-xoa-du-lieu',
            index: '04',
            heading: 'Quyền kiểm soát và xóa dữ liệu của bạn',
            paragraphs: [
              'Bạn toàn quyền xóa mọi kỷ lục và danh sách yêu thích đã lưu bằng cách nhấn "Đặt lại kỷ lục đã lưu" ở chân trang hoặc xóa dữ liệu trang web trong cài đặt trình duyệt.',
              `Mọi thắc mắc liên quan đến quyền riêng tư có thể gửi về địa chỉ ${SITE_CONTACT_EMAIL}.`,
            ],
          },
        ],
      };

    case 'terms':
      return {
        id: 'terms',
        kicker: 'Thỏa thuận sử dụng',
        title: 'Điều khoản dịch vụ',
        summary:
          'Bằng việc truy cập và sử dụng Game Vô Tri, bạn đồng ý tuân thủ các nguyên tắc sử dụng hợp lý, tôn trọng quyền sở hữu trí tuệ và các giới hạn trách nhiệm nêu dưới đây.',
        updatedAt,
        sections: [
          {
            id: 'pham-vi-dich-vu',
            index: '01',
            heading: 'Phạm vi sử dụng miễn phí',
            paragraphs: [
              'Game Vô Tri cung cấp nền tảng giải trí trình duyệt miễn phí cho mục đích cá nhân, học tập và thư giãn phi thương mại.',
              'Chúng tôi có quyền cập nhật, bổ sung, tạm ẩn hoặc gỡ bỏ bất kỳ trò chơi nào trong danh mục mà không cần thông báo trước nếu trò chơi bị lỗi kỹ thuật hoặc ngừng hoạt động từ phía nguồn gốc.',
            ],
          },
          {
            id: 'hanh-vi-bi-cam',
            index: '02',
            heading: 'Các hành vi không được phép',
            paragraphs: [
              'Khi sử dụng trang web, bạn cam kết không thực hiện các hành vi gây ảnh hưởng tới hệ thống hoặc cộng đồng:',
            ],
            bullets: [
              'Sử dụng công cụ tự động cào dữ liệu hàng loạt, tấn công từ chối dịch vụ hoặc khai thác lỗ hổng hạ tầng.',
              'Xóa bỏ ghi nhận tác giả, giấy phép mã nguồn mở hoặc phát tán lại tài nguyên với thông tin sai lệch.',
              'Lợi dụng trang web để chèn mã độc, lừa đảo hoặc thực hiện hành vi vi phạm pháp luật hiện hành.',
            ],
          },
          {
            id: 'tro-choi-ben-thu-ba',
            index: '03',
            heading: 'Tài nguyên của bên thứ ba',
            paragraphs: [
              'Đối với các trò chơi nhúng từ website bên ngoài hoặc liên kết mở tab mới, mọi nội dung, cơ chế chơi, quảng cáo trong game (nếu có) và tính ổn định thuộc quyền quản lý và trách nhiệm của đơn vị xuất bản gốc.',
              'Game Vô Tri không bảo đảm các trò chơi bên ngoài luôn khả dụng trên mọi mạng hoặc trình duyệt có chính sách chặn khung nhúng.',
            ],
          },
          {
            id: 'gioi-han-trach-nhiem',
            index: '04',
            heading: 'Tuyên bố miễn trừ và giới hạn trách nhiệm',
            paragraphs: [
              'Dịch vụ được cung cấp theo nguyên trạng ("nguyên bản") và khả năng sẵn sàng thực tế. Chúng tôi không chịu trách nhiệm đối với việc mất điểm số lưu cục bộ do bạn xóa bộ nhớ trình duyệt, đổi thiết bị hoặc lỗi phần mềm từ trình duyệt.',
              'Hãy nghỉ ngơi hợp lý khi chơi các trò chơi phản xạ có hiệu ứng chuyển động nhanh.',
            ],
          },
        ],
      };

    case 'dmca':
      return {
        id: 'dmca',
        kicker: 'Sở hữu trí tuệ',
        title: 'Bản quyền và DMCA',
        summary:
          'Game Vô Tri tôn trọng quyền sở hữu trí tuệ của các nhà phát triển, họa sĩ và nhà xuất bản. Chúng tôi thiết lập quy trình tiếp nhận và gỡ bỏ nhanh đối với mọi khiếu nại bản quyền hợp lệ.',
        updatedAt,
        dmcaTemplate: `Tiêu đề: Yêu cầu gỡ bỏ nội dung bản quyền (DMCA) - Game Vô Tri

1. Chủ sở hữu bản quyền / Người được ủy quyền: [Họ tên hoặc Tên công ty]
2. Thông tin liên hệ (Email / SĐT): [Email phản hồi]
3. Tên trò chơi hoặc nội dung bị khiếu nại trên Game Vô Tri: [Tên trò chơi]
4. Đường dẫn URL gốc chứng minh quyền sở hữu: [Link tác phẩm gốc]
5. Tuyên bố thiện chí: Tôi cam đoan tin tưởng một cách thiện chí rằng việc sử dụng nội dung nêu trên chưa được chủ sở hữu bản quyền, đại diện hoặc pháp luật cho phép.
6. Chữ ký điện tử / Họ tên xác nhận: [Họ tên]`,
        sections: [
          {
            id: 'nguyen-tac-nhung',
            index: '01',
            heading: 'Nguyên tắc bản quyền và không sao chép game ngoài',
            paragraphs: [
              'Đối với các trò chơi đến từ website bên ngoài (như y8.com), Game Vô Tri chỉ thực hiện nhúng đường dẫn embed chính thức do trang gốc cung cấp hoặc đặt liên kết mở sang trang nguồn.',
              'Chúng tôi hoàn toàn không tải về, không sao chép mã nguồn, không lưu trữ tệp game và không chỉnh sửa nội dung của nhà phát hành thứ ba trên máy chủ của mình.',
            ],
          },
          {
            id: 'tai-nguyen-ma-nguon-mo',
            index: '02',
            heading: 'Tài nguyên mã nguồn mở và âm thanh',
            paragraphs: [
              'Các mini-game cộng đồng và tệp âm thanh ASMR đều được sử dụng theo giấy phép công khai tương ứng (MIT, CC0, CC BY 4.0, Pixabay Content License) kèm ghi nhận nguồn rõ ràng tại chân trang và trong thẻ trò chơi.',
              'Thương hiệu, biểu trưng nút bấm Game Vô Tri, giao diện người dùng và bộ mini-game tự viết thuộc quyền quản lý của Game Vô Tri.',
            ],
          },
          {
            id: 'quy-trinh-gui-yeu-cau-dmca',
            index: '03',
            heading: 'Hướng dẫn gửi thông báo DMCA / Gỡ bỏ nội dung',
            paragraphs: [
              `Nếu bạn là chủ sở hữu bản quyền hoặc đại diện hợp pháp và muốn yêu cầu gỡ bỏ một trò chơi, liên kết nhúng hoặc tệp âm thanh khỏi danh mục, vui lòng gửi thông báo về ${DMCA_CONTACT_EMAIL} với đầy đủ các thông tin sau:`,
            ],
            bullets: [
              'Tên tổ chức hoặc cá nhân sở hữu bản quyền cùng thông tin email liên hệ xác thực.',
              'Tên chính xác của trò chơi hoặc mục nội dung đang hiển thị trên Game Vô Tri.',
              'Đường dẫn tới tác phẩm gốc hoặc tài liệu chứng minh quyền sở hữu hợp pháp.',
              'Cam kết thiện chí rằng việc hiển thị chưa được chủ sở hữu cho phép và thông tin khai báo là trung thực.',
            ],
          },
          {
            id: 'thoi-gian-xu-ly',
            index: '04',
            heading: 'Thời gian phản hồi và xử lý',
            paragraphs: [
              'Sau khi tiếp nhận yêu cầu hợp lệ, chúng tôi sẽ rà soát và gỡ bỏ mục nội dung hoặc liên kết nhúng liên quan trong vòng 24–72 giờ làm việc, đồng thời gửi xác nhận lại cho người gửi yêu cầu.',
            ],
          },
        ],
      };

    case 'content-policy':
      return {
        id: 'content-policy',
        kicker: 'Tiêu chuẩn kiểm duyệt',
        title: 'Chính sách nội dung',
        summary:
          'Mọi trò chơi xuất hiện trong kho Game Vô Tri đều phải đáp ứng tiêu chuẩn an toàn trình duyệt, giải trí lành mạnh, không lừa đảo và tôn trọng trải nghiệm người chơi.',
        updatedAt,
        sections: [
          {
            id: 'tieu-chuan-tuyen-chon',
            index: '01',
            heading: 'Tiêu chuẩn tuyển chọn trò chơi',
            paragraphs: [
              'Danh mục ưu tiên các trò chơi ngắn gọn, dễ làm quen và phù hợp với nhiều lứa tuổi thuộc 6 nhóm trải nghiệm: Vô tri, ASMR, Phản xạ, Trí tuệ, May rủi và 2–4 người chơi trên cùng thiết bị.',
              'Các trò chơi được kiểm tra khả năng chạy trực tiếp trên trình duyệt máy tính và điện thoại mà không yêu cầu plugin lỗi thời.',
            ],
          },
          {
            id: 'noi-dung-khong-chap-nhan',
            index: '02',
            heading: 'Nội dung nghiêm cấm xuất hiện',
            paragraphs: [
              'Chúng tôi không đưa vào danh mục và sẽ lập tức gỡ bỏ nếu phát hiện trò chơi có bất kỳ yếu tố nào sau đây:',
            ],
            bullets: [
              'Mã độc, tập lệnh theo dõi trái phép, chuyển hướng lừa đảo hoặc yêu cầu nạp tiền thật để mở khóa.',
              'Nội dung đồi trụy, bạo lực cực đoan, kích động thù hằn, quấy rối hoặc phân biệt đối xử.',
              'Cờ bạc ăn tiền thật, cá độ trá hình hoặc cơ chế dụ dỗ giao dịch tài chính.',
              'Trò chơi nhúng bị nhà cung cấp gốc chặn hiển thị (X-Frame-Options / CSP) hoặc liên kết hỏng kéo dài.',
            ],
          },
          {
            id: 'kiem-soat-khung-nhung',
            index: '03',
            heading: 'An toàn khung nhúng và hiển thị',
            paragraphs: [
              'Mọi khung nhúng bên ngoài được chạy trong vùng rạp riêng biệt với giới hạn sandbox (allow-scripts, allow-same-origin, allow-forms, allow-pointer-lock, allow-popups) và luôn đi kèm tùy chọn mở trực tiếp tại trang nguồn để người chơi chủ động lựa chọn.',
            ],
          },
          {
            id: 'bao-cao-noi-dung',
            index: '04',
            heading: 'Báo cáo trò chơi lỗi hoặc không phù hợp',
            paragraphs: [
              `Nếu bạn bắt gặp một trò chơi bị lỗi hiển thị, đường dẫn nhúng không hoạt động hoặc chứa nội dung không phù hợp với tiêu chuẩn trên, hãy gửi thông báo kèm tên trò chơi tới ${SITE_CONTACT_EMAIL} để chúng tôi kiểm tra và gỡ bỏ kịp thời.`,
            ],
          },
        ],
      };
  }
}
