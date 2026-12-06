import { Block } from '@/types';

// Content converted verbatim from docs/BBH Giao ban _ MISA JSC _ AMIS Platform - Ghi chép.html.
export const BRIEFING_SAMPLE_BLOCKS: Block[] = [
  {
    "id": "brief_001",
    "type": "h2",
    "content": "1. Chỉ đạo chung"
  },
  {
    "id": "brief_002",
    "type": "bullet",
    "content": "Thông báo: Hiện tại Quy trình phát triển sản phẩm của MISA dựa trên AI tuy nhiên vẫn đang phụ thuộc nhiều vào con người và tốc độ đáp ứng yêu cầu phát triển, cũng như phát triển sản phẩm mới vẫn còn nhiều điểm giới hạn, bất cập. Trong tuần sẽ thành lập nhóm Core team nghiên cứu để đưa ra các thức phát triển sản phẩm mới dựa trên AI cũng như có thể tự vận hành (agentic) tối đa. Chi tiết sẽ có thông báo tới các thành viên tham gia. Phụ trách triển khai: GĐTC TVHuân\nCác dự án có tính năng gửi mail theo template có chức năng \"Xem chi tiết\" cần ra soát lại theo quy chuẩn tích hợp link để đảm bảo khi ấn link xem chi tiết thì mở được tính năng trên mobile VD (Công việc, chấm công, Lịch,..). Đề nghị EM rà soát link email và update lại theo tài liệu hướng dẫn tại đây\nChịu trách nhiệm thực hiện: EM Dự án web\nThời hạn: 15/12",
    "properties": {
      "listItems": [
        {
          "id": "brief_002_item_1",
          "content": "Thông báo: Hiện tại Quy trình phát triển sản phẩm của MISA dựa trên AI tuy nhiên vẫn đang phụ thuộc nhiều vào con người và tốc độ đáp ứng yêu cầu phát triển, cũng như phát triển sản phẩm mới vẫn còn nhiều điểm giới hạn, bất cập. Trong tuần sẽ thành lập nhóm Core team nghiên cứu để đưa ra các thức phát triển sản phẩm mới dựa trên AI cũng như có thể tự vận hành (agentic) tối đa. Chi tiết sẽ có thông báo tới các thành viên tham gia. Phụ trách triển khai: GĐTC TVHuân",
          "level": 1,
          "inlineLinks": []
        },
        {
          "id": "brief_002_item_2",
          "content": "Các dự án có tính năng gửi mail theo template có chức năng \"Xem chi tiết\" cần ra soát lại theo quy chuẩn tích hợp link để đảm bảo khi ấn link xem chi tiết thì mở được tính năng trên mobile VD (Công việc, chấm công, Lịch,..). Đề nghị EM rà soát link email và update lại theo tài liệu hướng dẫn tại đây",
          "level": 1,
          "inlineLinks": [
            {
              "start": 293,
              "end": 300,
              "url": "https://docs.google.com/spreadsheets/d/1lHVAQWPMpFH2hsxetzzRK3TWVBMuy53blhzE6kmk0jE/edit?gid=685310872#gid=685310872"
            }
          ]
        },
        {
          "id": "brief_002_item_3",
          "content": "Chịu trách nhiệm thực hiện: EM Dự án web",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_002_item_4",
          "content": "Thời hạn: 15/12",
          "level": 2,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_003",
    "type": "h2",
    "content": "2. Kiến trúc, công nghệ"
  },
  {
    "id": "brief_004",
    "type": "bullet",
    "content": "[SA] Chuyển đổi cơ chế tích hợp MISA Auditlog từ HTTP sang Queue (GĐ1): Hiện nay, các dự án đang tích hợp MISA Auditlog qua API, tạo ra khoảng 250 triệu HTTP request mỗi tuần, gây ảnh hưởng đến hiệu năng F5 Local. Yêu cầu các dự án chuyển đổi sang cơ chế ghi log qua Queue nhằm giảm tải request và tăng tính ổn định hệ thống.\nPhạm vi áp dụng: Tất cả sản phẩm tích hợp MISA Auditlog (trừ mimosa_online, crm2, esignapp, amisketoan_hkd, amisketoan, asp, eshop, inbot – triển khai GĐ2).\nThời hạn hoàn thành: 25/12/2026\nChuyên gia xác nhận: EM NTQuyen\nLink theo dõi chỉ đạo tại đây\nĐể chủ động phục vụ cao điểm tháng 12 và mùa quyết toán năm 2027, yêu cầu các dự án khẩn trương rà soát, chuẩn bị Capacity Planning, đánh giá khả năng đáp ứng của hệ thống và xây dựng phương án xử lý khi tải tăng cao. Giao các dự án Eshop, CUK, AMIS Kế toán, ASP, MIMOSA Online triển khai thực hiện và báo cáo kết quả về CSO trước ngày 04/12/2026.",
    "properties": {
      "listItems": [
        {
          "id": "brief_004_item_1",
          "content": "[SA] Chuyển đổi cơ chế tích hợp MISA Auditlog từ HTTP sang Queue (GĐ1): Hiện nay, các dự án đang tích hợp MISA Auditlog qua API, tạo ra khoảng 250 triệu HTTP request mỗi tuần, gây ảnh hưởng đến hiệu năng F5 Local. Yêu cầu các dự án chuyển đổi sang cơ chế ghi log qua Queue nhằm giảm tải request và tăng tính ổn định hệ thống.",
          "level": 1,
          "inlineLinks": []
        },
        {
          "id": "brief_004_item_2",
          "content": "Phạm vi áp dụng: Tất cả sản phẩm tích hợp MISA Auditlog (trừ mimosa_online, crm2, esignapp, amisketoan_hkd, amisketoan, asp, eshop, inbot – triển khai GĐ2).",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_004_item_3",
          "content": "Thời hạn hoàn thành: 25/12/2026",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_004_item_4",
          "content": "Chuyên gia xác nhận: EM NTQuyen",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_004_item_5",
          "content": "Link theo dõi chỉ đạo tại đây",
          "level": 2,
          "inlineLinks": [
            {
              "start": 22,
              "end": 29,
              "url": "https://docs.google.com/spreadsheets/d/127P9sUYZdY1OsxzB-rEHi_0PwbQ3LYrFMyJhDWHBcGk/edit?gid=1252359448#gid=1252359448"
            }
          ]
        },
        {
          "id": "brief_004_item_6",
          "content": "Để chủ động phục vụ cao điểm tháng 12 và mùa quyết toán năm 2027, yêu cầu các dự án khẩn trương rà soát, chuẩn bị Capacity Planning, đánh giá khả năng đáp ứng của hệ thống và xây dựng phương án xử lý khi tải tăng cao. Giao các dự án Eshop, CUK, AMIS Kế toán, ASP, MIMOSA Online triển khai thực hiện và báo cáo kết quả về CSO trước ngày 04/12/2026.",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_005",
    "type": "h2",
    "content": "3. Chỉ đạo, truyền thông chung của Ngạch thi công"
  },
  {
    "id": "brief_006",
    "type": "bullet",
    "content": "Báo cáo các chỉ số hoạt động của KSX xem tại đây\nBáo cáo Ngạch thi công xem tại đây",
    "properties": {
      "listItems": [
        {
          "id": "brief_006_item_1",
          "content": "Báo cáo các chỉ số hoạt động của KSX xem tại đây",
          "level": 1,
          "inlineLinks": [
            {
              "start": 41,
              "end": 48,
              "url": "https://misajsc.amis.vn/Notes/2252/6200458?appCode=Document&companyCode=misa"
            }
          ]
        },
        {
          "id": "brief_006_item_2",
          "content": "Báo cáo Ngạch thi công xem tại đây",
          "level": 1,
          "inlineLinks": [
            {
              "start": 27,
              "end": 34,
              "url": "https://misajsc.amis.vn/Notes/2252/6200467?appCode=Document&companyCode=misa"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_007",
    "type": "h2",
    "content": "3. Quy trình, bài học kinh nghiệm, tình hình xử lý yêu cầu"
  },
  {
    "id": "brief_008",
    "type": "bullet",
    "content": "Báo cáo các chỉ số hoạt động của KSX xem tại đây",
    "properties": {
      "listItems": [
        {
          "id": "brief_008_item_1",
          "content": "Báo cáo các chỉ số hoạt động của KSX xem tại đây",
          "level": 1,
          "inlineLinks": [
            {
              "start": 41,
              "end": 48,
              "url": "https://misajsc.amis.vn/Notes/2252/6067714?appCode=Document&companyCode=misa"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_009",
    "type": "paragraph",
    "content": "1. Bài học kinh nghiệm:",
    "properties": {
      "bold": true
    }
  },
  {
    "id": "brief_010",
    "type": "bullet",
    "content": "Làm chủ hạ tầng Inference LLM: Từ Routing đến Inference stack\nTác giả: Hà Đức Chung - Nhân viên Nghiên cứu và phát triển công nghệ, Dự án MISA LLM, Ban CN\nTóm tắt nội dung: Bài viết phân tích thách thức tự triển khai và vận hành LLM tại MISA, đồng thời đề xuất giải pháp KV-Routing (giải pháp điều phối request (router) cho hệ thống LLM chạy nhiều bản sao). Thay vì chia tải ngẫu nhiên, router mới điều phối request dựa trên bộ nhớ đệm và mức tải thực tế. Kết quả cho thấy TTFT (Time To First Token) giảm 50%, cache hit tăng lên 53% và hệ thống ổn định hơn dưới áp lực cao.\nMở rộng bộ chỉ số đo lường chất lượng kỹ thuật sản phẩm tại MISA\nTác giả: Lê Đình Ngọc - Head of SA\nTóm tắt nội dung: Bài viết phân tích việc mở rộng chuẩn đo lường chất lượng kỹ thuật sản phẩm từ Technical SLO (triển khai từ 2023 dựa trên bộ tiêu chí VALET) sang bộ ba chỉ số toàn diện cho cả Frontend và Backend trong năm 2026 do ngành dọc SA nghiên cứu triển khai.",
    "properties": {
      "listItems": [
        {
          "id": "brief_010_item_1",
          "content": "Làm chủ hạ tầng Inference LLM: Từ Routing đến Inference stack",
          "level": 1,
          "inlineLinks": [
            {
              "start": 0,
              "end": 61,
              "url": "https://misajsc.amis.vn/newsfeed/group-detail?GroupID=209&postID=142203&postType=1&title=lam-chu-ha-tang-inference-llmtu-routing-den-inference-stack&companyCode=misa"
            }
          ]
        },
        {
          "id": "brief_010_item_2",
          "content": "Tác giả: Hà Đức Chung - Nhân viên Nghiên cứu và phát triển công nghệ, Dự án MISA LLM, Ban CN",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_010_item_3",
          "content": "Tóm tắt nội dung: Bài viết phân tích thách thức tự triển khai và vận hành LLM tại MISA, đồng thời đề xuất giải pháp KV-Routing (giải pháp điều phối request (router) cho hệ thống LLM chạy nhiều bản sao). Thay vì chia tải ngẫu nhiên, router mới điều phối request dựa trên bộ nhớ đệm và mức tải thực tế. Kết quả cho thấy TTFT (Time To First Token) giảm 50%, cache hit tăng lên 53% và hệ thống ổn định hơn dưới áp lực cao.",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_010_item_4",
          "content": "Mở rộng bộ chỉ số đo lường chất lượng kỹ thuật sản phẩm tại MISA",
          "level": 1,
          "inlineLinks": [
            {
              "start": 0,
              "end": 64,
              "url": "https://misajsc.amis.vn/newsfeed/dashboard?postID=142445"
            }
          ]
        },
        {
          "id": "brief_010_item_5",
          "content": "Tác giả: Lê Đình Ngọc - Head of SA",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_010_item_6",
          "content": "Tóm tắt nội dung: Bài viết phân tích việc mở rộng chuẩn đo lường chất lượng kỹ thuật sản phẩm từ Technical SLO (triển khai từ 2023 dựa trên bộ tiêu chí VALET) sang bộ ba chỉ số toàn diện cho cả Frontend và Backend trong năm 2026 do ngành dọc SA nghiên cứu triển khai.",
          "level": 2,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_011",
    "type": "h2",
    "content": "2. Tình hình tuân thủ quy trình:"
  },
  {
    "id": "brief_012",
    "type": "bullet",
    "content": "Đánh giá tuần: Trong tuần không ghi nhận vấn đề NC, R. Danh sách vấn đề không tuân thủ QT/QĐ phát sinh trong năm 2026 xem thêm tại đây\n📢 [TRUYỀN THÔNG NHẮC LẠI] ĐẢM BẢO CHẤT LƯỢNG PHÁT HÀNH SẢN PHẨM TRÊN MÔI TRƯỜNG DEMO\nThực trạng: Gần đầy, một số sản phẩm sau khi phát hành phiên bản trên môi trường chính thức chưa được triển khai đầy đủ hoặc phát sinh lỗi trên môi trường demo, ảnh hưởng đến chất lượng và trải nghiệm sản phẩm. Vì vậy, đối với các dự án có môi trường Demo, đề nghị EM lưu ý tuân thủ Quy trình Phát hành sản phẩm SaaS",
    "properties": {
      "listItems": [
        {
          "id": "brief_012_item_1",
          "content": "Đánh giá tuần: Trong tuần không ghi nhận vấn đề NC, R. Danh sách vấn đề không tuân thủ QT/QĐ phát sinh trong năm 2026 xem thêm tại đây",
          "level": 1,
          "inlineLinks": [
            {
              "start": 127,
              "end": 134,
              "url": "https://docs.google.com/spreadsheets/d/1UHnAD2VtCySNiPKz0PAqCCjWpO_VhRklaZWfNYhXk6M/edit?gid=1411301057#gid=1411301057"
            }
          ]
        },
        {
          "id": "brief_012_item_2",
          "content": "📢 [TRUYỀN THÔNG NHẮC LẠI] ĐẢM BẢO CHẤT LƯỢNG PHÁT HÀNH SẢN PHẨM TRÊN MÔI TRƯỜNG DEMO\nThực trạng: Gần đầy, một số sản phẩm sau khi phát hành phiên bản trên môi trường chính thức chưa được triển khai đầy đủ hoặc phát sinh lỗi trên môi trường demo, ảnh hưởng đến chất lượng và trải nghiệm sản phẩm. Vì vậy, đối với các dự án có môi trường Demo, đề nghị EM lưu ý tuân thủ Quy trình Phát hành sản phẩm SaaS",
          "level": 1,
          "inlineLinks": [
            {
              "start": 369,
              "end": 402,
              "url": "https://misajsc.amis.vn/Notes/10901/2635130"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_013",
    "type": "numbered",
    "content": "Phát hành đầy đủ: Đảm bảo các tính năng mới được triển khai trên cả môi trường Chính thức và Demo.\nĐảm bảo đồng bộ: Tính năng, dữ liệu trên Demo tương ứng với phiên bản Chính thức.\nKiểm tra sau phát hành: Rà soát các tính năng trên Demo, đảm bảo hoạt động bình thường, không phát sinh lỗi do quá trình triển khai.",
    "properties": {
      "listItems": [
        {
          "id": "brief_013_item_1",
          "content": "Phát hành đầy đủ: Đảm bảo các tính năng mới được triển khai trên cả môi trường Chính thức và Demo.",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_013_item_2",
          "content": "Đảm bảo đồng bộ: Tính năng, dữ liệu trên Demo tương ứng với phiên bản Chính thức.",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_013_item_3",
          "content": "Kiểm tra sau phát hành: Rà soát các tính năng trên Demo, đảm bảo hoạt động bình thường, không phát sinh lỗi do quá trình triển khai.",
          "level": 2,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_014",
    "type": "bullet",
    "content": "⚠️ LƯU Ý: Các lỗi được phát hiện sau khi phát hành chính thức đều được ghi nhận là lỗi lọt và tính vào các chỉ số lỗi lọt trên JIRA. Đề nghị các EM nghiêm túc thực hiện, đảm bảo chất lượng phát hành sản phẩm trên tất cả các môi trường phát hành.",
    "properties": {
      "listItems": [
        {
          "id": "brief_014_item_1",
          "content": "⚠️ LƯU Ý: Các lỗi được phát hiện sau khi phát hành chính thức đều được ghi nhận là lỗi lọt và tính vào các chỉ số lỗi lọt trên JIRA. Đề nghị các EM nghiêm túc thực hiện, đảm bảo chất lượng phát hành sản phẩm trên tất cả các môi trường phát hành.",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_015",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-0.png"
    }
  },
  {
    "id": "brief_016",
    "type": "paragraph",
    "content": "3.1. Dự thảo quy trình:",
    "properties": {
      "bold": true
    }
  },
  {
    "id": "brief_017",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Tên tài liệu",
          "Phiên bản",
          "Lý do viết sửa",
          "Nội dung đã sửa",
          "Đối tượng đào tạo"
        ],
        "rows": [
          [
            "1",
            "Quy trình Lập kế hoạch phát triển sản phẩm",
            "8.4",
            "Để tăng cường tính minh bạch và công bằng trong đánh giá năng suất dự án, đề xuất sửa đổi quy trình lập kế hoạch vòng lặp thi công bổ sung hoạt động truyền thông các phần việc liên quan đến chấm điểm năng suất.",
            "Tại mục Lập kế hoạch vòng lặp thi công, hoạt động EM truyền thông kế hoạch dự án, bổ sung nội dung công bố rõ ràng phân công công việc và kết quả chấm story point cho từng hạng mục trong vòng lặp (nêu rõ người thực hiện và số điểm từng phần việc). Trường hợp đầu vòng lặp chưa bàn giao đủ PBI, thực hiện chấm điểm và công bố đối với các PBI đã bàn giao.",
            "Toàn bộ dự án KSX"
          ],
          [
            "2",
            "Quy định Theo dõi và xử lý các vấn đề vướng mắc",
            "1.7",
            "Để tăng cường tính minh bạch và công bằng trong đánh giá năng suất dự án, đề xuất sửa đổi quy định khi có thay đổi kế hoạch vòng lặp, cần cập nhật và truyền thông lại các phần việc liên quan đến chấm điểm năng suất.",
            "Tại phần 3. Thủ tục xử lý với một số loại issue:\n- Với các vấn đề làm thay đổi kế hoạch vòng lặp, bổ sung quy định EM phải cập nhật và công bố lại nội dung phân công công việc và kết quả chấm story point của vòng lặp đến toàn bộ dự án.",
            "Toàn bộ dự án KSX"
          ],
          [
            "3",
            "Quy trình Tổng kết mốc công việc",
            "6.8",
            "Để tăng cường tính minh bạch và công bằng trong đánh giá năng suất dự án, đề xuất sửa đổi quy trình bổ sung hoạt động cập nhật đầy đủ và truyền thông các phần việc liên quan đến chấm điểm năng suất cuối vòng lặp",
            "Tại phần Lập báo cáo tổng kết, bổ sung hoạt động EM cập nhật đầy đủ thông tin story point phản ánh đúng kết quả thực tế thực hiện trong vòng lặp, đồng thời công bố và gửi thông báo đến toàn bộ thành viên dự án.",
            "Toàn bộ dự án KSX"
          ],
          [
            "4",
            "Quy trình Triển khai",
            "9.9",
            "Hiện nay việc khảo sát các điểm chạm DLCN và gửi cho DPO xem xét là hoạt động bắt buộc đối với mọi sản phẩm trước khi phát hành và cần được cập nhật khi sản phẩm có thay đổi nên cần bổ sung hoạt động này.\nNgoài ra, do việc BA lập kịch bản nghiệm thu và thực hiện User Acceptance Test chưa được mô tả rõ ràng nên cần cập nhật để chỉ hoạt động này là bắt buộc thực hiện với mọi phiên bản phát hành.",
            "Tại bước Nghiệm thu chất lượng sản phẩm:\n- Bổ sung hoạt động PM dự án điền thông tin Biểu mẫu Khảo sát điểm chạm DLCN gửi cho DPO trước khi phát hành RC1 (đối với sản phẩm mới) và đối với mọi phiên bản phát hành có bổ sung/cập nhật điểm chạm DLCN\n- Bổ sung mô tả BA thực hiện User Acceptance Test và gửi phản hồi cho dự án. Bỏ ghi chú chỉ Áp dụng cho sản phẩm mới.\nTại phần Hồ sơ, biểu mẫu:\n- Bổ sung biểu mẫu: SDC-23-FM-07_Biểu_mẫu_Khảo_sát_Điểm_chạm_DLCN dành cho PM thực hiện điền thông tin gửi DPO",
            "Toàn bộ dự án KSX"
          ],
          [
            "5",
            "Quy trình Thiết kế kiến trúc ứng dụng",
            "8.7",
            "Để đảm bảo các tính năng, hệ thống AI được xác định đầy đủ yêu cầu an toàn ngay từ đầu, đồng thời các tài liệu thiết kế kiến trúc và hồ sơ liên quan phản ánh đầy đủ công nghệ AI, tài nguyên hạ tầng GPU và phân loại dữ liệu sử dụng, cần bổ sung các yêu cầu tương ứng vào quy trình và biểu mẫu. Các nội dung bổ sung giúp thống nhất cơ sở thiết kế, triển khai và kiểm soát hệ thống AI, hạn chế nguy cơ AI thực hiện hoặc hướng dẫn người dùng thực hiện hành động không an toàn, đồng thời hỗ trợ quản lý tài nguyên và dữ liệu phù hợp.",
            "- Tại bước 1. Bước Xác định yêu cầu đầu vào: bổ sung yêu cầu SA/Người phụ trách kiến trúc xác định các yêu cầu đầu vào với các tính năng AI, hệ thống AI: Đảm bảo AI không thực hiện hoặc hướng dẫn các hành động không an toàn (ví dụ thao tác gây mất dữ liệu, giao dịch trái phép, thao tác nguy hiểm) tới người dùng\n- Tại bước 5. Lựa chọn công cụ, công nghệ và hoàn thiện tài liệu thiết kế kiến trúc và file SDC-19-FM-07-Tai_lieu_thiet_ke_kien_truc: yêu cầu bổ sung cả các công nghệ ứng dụng trong AI (VD: LangGraph,..)\n- Tại Hồ sơ biểu mẫu:\n+ Template SDC-19-FM-16_Bộ yêu cầu đầu vào cho thiết kế kiến trúc, phần khả năng tích hợp AI, Data science: Bổ sung yêu cầu AI không thực hiện hoặc hướng dẫn các hành động không an toàn (ví dụ thao tác gây mất dữ liệu, giao dịch trái phép, thao tác nguy hiểm) tới người dùng\n+ Template SDC-19-FM-13_Mô hình triển khai phát hành: Bổ sung yêu cầu với dự án AI liệt kê các GPU Server mà dự án sử dụng bao gồm Tên Node, GPU, Quota\n+ Template SDC-19-FM-14_Phân loại dữ liệu và cách thức lưu trữ: Bổ sung thêm 1 loại mô tả dữ liệu là: Dữ liệu nội bộ do MISA tổng hợp",
            "Toàn bộ dự án KSX"
          ],
          [
            "6",
            "Quy trình Thiết kế kiến trúc dữ liệu",
            "4.5",
            "Hiện các dự án AI có thể sử dụng nhiều loại dữ liệu và cách thức xử lý khác nhau. Do đó cần làm rõ các phương án thiết kế, phân loại và tổ chức dữ liệu để hỗ trợ triển khai AI, đồng thời bảo đảm dữ liệu chính xác, minh bạch.",
            "Bước Thiết kế tổng thể kiến trúc dữ liệu & template SDC-20-FM-04 Tài liệu thiết kế kiến trúc dữ liệu: bổ sung quy định SA/PSA/DBO trưởng (nếu cần) đưa ra các phương án thiết kế kiến trúc lưu trữ bao gồm cả:\n- Mô hình dữ liệu huấn luyện/nội bộ (dành cho các dự án xử lý dữ liệu huấn luyện/nội bộ AI) các thông tin: Dữ liệu, nguồn gốc dữ liệu, loại dữ liệu AI/ML, mô tả, thời gian lưu trữ dữ liệu",
            "Toàn bộ dự án KSX"
          ],
          [
            "7",
            "Quy trình Kiểm thử",
            "5.1",
            "Để đảm bảo các tính năng, hệ thống AI được kiểm thử và đánh giá một cách đầy đủ, thống nhất, khách quan về chất lượng, mức độ đáp ứng yêu cầu nghiệp vụ và tính an toàn trước khi triển khai, cần bổ sung quy định yêu cầu các dự án xây dựng bộ benchmark đánh giá AI phù hợp với mục tiêu và phạm vi triển khai. Bộ benchmark là căn cứ để đo lường kết quả kiểm thử, xác định mức độ đáp ứng các tiêu chí chấp nhận và phát hiện các hạn chế, rủi ro cần khắc phục trước khi đưa vào sử dụng.",
            "Tại bước 2: Thiết kế Testcases: Bổ sung quy định QC/Nhân viên NCCN cần\n- Xây dựng bộ Benchmark đánh giá AI theo các tiêu chí sau:\n1. Tính phù hợp: benchmark cần phù hợp với những gì mình cần đo, phản ánh đúng nhu cầu, usecase\n2. Độ bao phủ: Đảm bảo bao phủ tất cả các case, các trường hợp theo mục tiêu, bao phủ độ khó dễ\n3. Chất lượng: câu hỏi và đáp án phải chính xác, tin cậy cao\n4. Thước đo: với từng bài toán thì có thước đo khác nhau và đảm bảo khớp với mục tiêu thực tế\n5. An toàn, đạo đức: phải có các tình huống kiểm tra khả năng bảo vệ dữ liệu cá nhân và thông tin nhạy cảm, hạn chế nội dung gây hại, sai lệch hoặc thiên kiến; đánh giá khả năng chống thao túng đầu vào, tuân thủ giới hạn quyền hạn và từ chối hoặc chuyển xử lý phù hợp khi vượt quá phạm vi cho phép\n- Đưa ra ngưỡng đánh giá chất lượng AI (VD: > 80-90% câu trả lời AI đúng)\nTại bước 4. Thực thi test: bổ sung quy định QC/Nhân viên NCCN/SWE thực thi test theo benchmark đánh giá AI đã xây dựng, đầu ra là kết quả đánh giá AI theo benchmark",
            "Toàn bộ dự án KSX"
          ]
        ],
        "cellInlineLinks": {
          "0:1": [
            {
              "start": 0,
              "end": 42,
              "url": "https://misajsc.amis.vn/Notes/10903/2637523?appCode=Document&companyCode=misa"
            }
          ],
          "1:1": [
            {
              "start": 0,
              "end": 47,
              "url": "https://misajsc.amis.vn/Notes/10903/2637575?appCode=Document&companyCode=misa"
            }
          ],
          "2:1": [
            {
              "start": 0,
              "end": 32,
              "url": "https://misajsc.amis.vn/Notes/10903/2637590?appCode=Document&companyCode=misa"
            }
          ],
          "3:1": [
            {
              "start": 0,
              "end": 20,
              "url": "https://misajsc.amis.vn/Notes/10903/2637984?appCode=Document&companyCode=misa"
            }
          ],
          "4:1": [
            {
              "start": 0,
              "end": 37,
              "url": "https://misajsc.amis.vn/Notes/10903/2637773?appCode=Document&companyCode=misa"
            }
          ],
          "5:1": [
            {
              "start": 0,
              "end": 36,
              "url": "https://misajsc.amis.vn/Notes/10903/2637790?appCode=Document&companyCode=misa"
            }
          ],
          "6:1": [
            {
              "start": 0,
              "end": 18,
              "url": "https://misajsc.amis.vn/Notes/10903/2637895?appCode=Document&companyCode=misa"
            }
          ]
        }
      }
    }
  },
  {
    "id": "brief_018",
    "type": "paragraph",
    "content": "3.2. Ban hành Quy trình: NA",
    "properties": {
      "bold": true
    }
  },
  {
    "id": "brief_019",
    "type": "h3",
    "content": "4.1. Sự cố phát sinh mới trong tuần:"
  },
  {
    "id": "brief_020",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Phân loại sự cố",
          "Bộ phận chịu trách nhiệm phân tích",
          "Mô tả chi tiết sự cố",
          "Downtime/SD (phút)",
          "Tgian khắc phục",
          "Thời gian phát hiện",
          "Thời gian PT sự cố (ngày)",
          "Người phân tích",
          "Các sản phẩm khác bị ảnh hưởng"
        ],
        "rows": [
          [
            "1",
            "Sự cố cấp 2",
            "MISA Core Project",
            "INC-1272_EMS-122_EMS-122_Email Service lỗi Nginx Proxy dẫn đến KH không nhận được mã xác thực qua email khi đăng nhập phần mềm ngày 25/11/26",
            "38",
            "25/11/2026 10:56",
            "25/11/2026 11:34",
            "3",
            "EM NTQuyen",
            ""
          ],
          [
            "2",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1273_Mất kết nối mạng tại tủ server HL1 3F2-G18 gây ảnh hưởng đến tất cả các sản phẩm Web ngày 25/11/2026",
            "17",
            "25/11/2026 15:43",
            "25/11/2026 16:00",
            "3",
            "PP QTHT DTDuong",
            "Tất cả các sản phẩm chạy trên nền tảng Web"
          ],
          [
            "3",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1274_CUK-259601_Lỗi kết nối FileShare gây ảnh hưởng đến MISA CUKCUK và MISA eShop v1 tối ngày 25/11/2026",
            "12",
            "25/11/2026 21:00",
            "25/11/2026 21:12",
            "3",
            "PP QTHT DTDuong",
            "MISA CUKCUK và MISA eShop v1"
          ]
        ]
      }
    }
  },
  {
    "id": "brief_021",
    "type": "h3",
    "content": "4.2. Các sự cố truyền thông trong tuần:"
  },
  {
    "id": "brief_022",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Phân loại sự cố",
          "Bộ phận chịu trách nhiệm phân tích",
          "Mô tả chi tiết sự cố",
          "Downtime/SD (phút)",
          "Tgian khắc phục",
          "Thời gian phát hiện",
          "Thời gian PT sự cố (ngày)",
          "Người phân tích",
          "Các sản phẩm khác bị ảnh hưởng"
        ],
        "rows": [
          [
            "1",
            "Sự cố cấp 2",
            "MISA eSign",
            "INC-1229_ES-231423_KH phát hành hóa đơn bằng chữ ký số esign báo phát hành lỗi ngày 26/10/26\n<Link bài phân tích tại đây>",
            "120",
            "26/10/2026 13:30",
            "26/10/2026 15:30",
            "5",
            "EM NVHà",
            ""
          ],
          [
            "2",
            "Sự cố cấp 1",
            "MISA eSign",
            "INC-1231_ES-231793_Khách hàng phát hành hóa đơn bị báo lỗi (hóa đơn bị đánh dấu chấm đỏ - phát hành không thành công) ngày 27/10/26\nCùng nguyên nhân với INC-1229",
            "65",
            "27/10/2026 09:10",
            "27/10/2026 10:15",
            "4",
            "EM NVHà",
            "meInvoice"
          ],
          [
            "3",
            "Sự cố cấp 1",
            "MISA eSign",
            "INC-1232_ES-232330_Khách hàng đang phát hành hóa đơn trên MISA eSign thì hệ thống báo lỗi máy chủ gặp sự cố (500 Internal Server Error), nên không thực hiện được ngày 27/10/26\n<Link bài phân tích tại đây>",
            "31",
            "27/10/2026 19:24",
            "27/10/2026 19:55",
            "4",
            "EM NVHà",
            "meInvoice"
          ],
          [
            "4",
            "Sự cố cấp 1",
            "MISA eSign",
            "INC-1244_MISA eSign_KH phát hành hóa đơn trên MeInvoice khi ký số báo lỗi 404 Not Found ngày 03/11/26\n<Link bài phân tích tại đây>",
            "16",
            "03/11/2026 19:09",
            "03/11/2026 19:25",
            "6",
            "EM NVHà",
            "meInvoice"
          ]
        ],
        "cellInlineLinks": {
          "0:3": [
            {
              "start": 113,
              "end": 120,
              "url": "https://misajsc.amis.vn/newsfeed/new?postID=141805&postType=1&title=phan-tich-su-co-es-231423khach-hang-phat-hanh-hoa-don-bang-chu-ky-so-esign-bao-phat-hanh-loi&companyCode=misa"
            }
          ],
          "2:3": [
            {
              "start": 196,
              "end": 203,
              "url": "https://misajsc.amis.vn/newsfeed/new?postID=141806&postType=1&title=phan-tich-su-co-es-232330khach-hang-phat-hanh-hoa-don-bao-loithe-remote-server-returned-an-error500internal-server-error&companyCode=misa"
            }
          ],
          "3:3": [
            {
              "start": 122,
              "end": 129,
              "url": "https://misajsc.amis.vn/newsfeed/new?postID=141807&postType=1&title=phan-tich-su-co-inc-1244kh-phat-hanh-hoa-don-tren-meinvoice-khi-ky-so-bao-loi404-not-found&companyCode=misa"
            }
          ]
        }
      }
    }
  },
  {
    "id": "brief_023",
    "type": "h3",
    "content": "4.3 Các sự cố đã họp phân tích xong, chưa truyền thông:"
  },
  {
    "id": "brief_024",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Phân loại sự cố",
          "Bộ phận chịu trách nhiệm phân tích",
          "Mô tả chi tiết sự cố",
          "Downtime/SD (phút)",
          "Tgian khắc phục",
          "Thời gian phát hiện",
          "Thời gian PT sự cố (ngày)",
          "Người phân tích",
          "Các sản phẩm khác bị ảnh hưởng"
        ],
        "rows": [
          [
            "1",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1184_Dịch vụ DNS site Pháp Vân (172.16.200.10. 172.16.200.11) bị DOS không phân giải được tên miền ngày 10/09/26",
            "105",
            "10/09/2026 09:30",
            "10/09/2026 11:15",
            "5",
            "PP QTHT DTDuong",
            ""
          ],
          [
            "2",
            "Sự cố cấp 2",
            "meInvoice Web",
            "INC-1186_ME-785355_Gửi hóa đơn MTT lên CQT bị xoay tròn ngày 16/09/26",
            "75",
            "16/09/2026 17:00",
            "16/09/2026 18:15",
            "1",
            "EM NDAnh1",
            ""
          ],
          [
            "3",
            "Sự cố cấp 3",
            "Phòng QTHT",
            "INC-1192_Thiết bị F5 bị crash dump vào đầu giờ sáng ngày 21/09/2026",
            "44",
            "21/09/2026 04:51",
            "21/09/2026 05:35",
            "5",
            "PP QTHT DTDuong",
            ""
          ],
          [
            "4",
            "Sự cố cấp 1",
            "MISA CukCuk W&D",
            "INC-1205_CUK-243935_Hóa đơn thu tiền trên phần mềm bán hàng không đồng bộ lên Web quản lý xảy ra vào tối ngày 03, 17 và 20/10/26",
            "85",
            "03/10/2026 20:00",
            "03/10/2026 21:25",
            "4",
            "EM DBLong",
            ""
          ],
          [
            "5",
            "Sự cố cấp 2",
            "InvoiceBots",
            "INC-1222_MEINBOT-91401_ Danh sách Xử lý hóa đơn đầu vào load không hiển thị dữ liệu, kết nối lại bị xoay ngày 21/10/26",
            "30",
            "21/10/2026 08:15",
            "21/10/2026 08:45",
            "4",
            "EM PPDang",
            ""
          ],
          [
            "6",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1219_Sự cố mất kết nối giữa DC và DR ảnh hưởng đến các sản phẩm/dịch vụ ngày 21/10/26",
            "9",
            "21/10/2026 09:39",
            "21/10/2026 09:48",
            "4",
            "PP QTHT DTDuong",
            "AMIS CORE, AMIS CRM KH"
          ],
          [
            "7",
            "Sự cố cấp 2",
            "MISA Support Ticket",
            "INC-1228_JIRA-Ticket bị treo chậm ngày 22/10/26",
            "83",
            "22/10/2026 09:09",
            "22/10/2026 10:32",
            "5",
            "EM TNSon",
            ""
          ],
          [
            "8",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1226_F5 2000 local bị quá tải khiến các sản phẩm bị chậm ngày 23/10/26",
            "25",
            "23/10/2026 08:50",
            "23/10/2026 09:15",
            "5",
            "PP QTHT DTDuong",
            "AMIS Kế toán, meInvoice"
          ],
          [
            "9",
            "Sự cố cấp 2",
            "MISA Support Ticket",
            "INC-1243_JIRA-Ticket bị treo chậm ngày 03 và 04/11/26",
            "103",
            "04/11/2026 07:38",
            "03/11/2026 16:30 và\n04/11/2026 08:58:00",
            "5",
            "EM TNSon",
            ""
          ],
          [
            "10",
            "Sự cố cấp 2",
            "meInvoice Web",
            "INC-1263_ME-829893_Khách hàng thao tác trên phần mềm bị chậm ngày 12/11/26",
            "360",
            "12/11/2026 08:30",
            "12/11/2026 14:30",
            "8",
            "EM NDAnh1",
            ""
          ],
          [
            "11",
            "Sự cố cấp 1",
            "meInvoice Web",
            "INC-1266_ME-830778_ Khách hàng đăng nhập meinvoice lỗi Server Error in '/V3' Application ngày 12/11/26",
            "8",
            "12/11/2026 16:02",
            "12/11/2026 16:10",
            "12",
            "EM NDAnh1",
            ""
          ],
          [
            "12",
            "Sự cố cấp 1",
            "MISA eShop V2",
            "INC-1270_SHOPV2-170985 Khách hàng đăng nhập trên trình duyệt Web nhưng màn hình bị trắng xóa, không hiển thị được giao diện làm việc ngày 20/11/2026",
            "6",
            "20/11/2026 09:36",
            "20/11/2026 09:42",
            "4",
            "EM NTAn, EM DQThang",
            ""
          ]
        ]
      }
    }
  },
  {
    "id": "brief_025",
    "type": "h3",
    "content": "4.4. Các sự cố cần họp phân tích trong tuần:"
  },
  {
    "id": "brief_026",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Phân loại sự cố",
          "Sản phẩm",
          "Mô tả chi tiết sự cố",
          "Downtime/SD (phút)",
          "Tgian khắc phục",
          "Thời gian phát hiện",
          "Thời gian PT sự cố (ngày)",
          "Người phân tích",
          "Các sản phẩm khác bị ảnh hưởng"
        ],
        "rows": [
          [
            "1",
            "Sự cố cấp 2",
            "Phòng QTHT",
            "INC-1215_AMIS App & MISAID: Hoạt động không ổn định (Web/Mobile) ngày 14/10/26",
            "85",
            "14/10/2026 09:15",
            "14/10/2026 10:00 và 14/10/2026 11:30",
            "5",
            "PP QTHT DTDuong\nEM DTKien\nTB ANTT BDTruong",
            ""
          ],
          [
            "2",
            "Sự cố cấp 2",
            "MISA iGOV Kế toán",
            "INC-1261_IGOVKT-16366_KH đăng nhập MISA iGOV thì không thấy có ứng dụng kế toán ngày 09/11/26",
            "64",
            "09/11/2026 08:00",
            "09/11/2026 09:04",
            "4",
            "EM NQCường",
            ""
          ],
          [
            "3",
            "Sự cố cấp 2",
            "AMIS Kế toán",
            "INC-1264_MAKT-1742917_Lỗi công nợ không ghi nhận thu/ trả tiền theo hóa đơn và đối trừ ngày 12/11/26",
            "132",
            "12/11/2026 07:54",
            "12/11/2026 10:06",
            "12",
            "EM NBHieu",
            ""
          ],
          [
            "4",
            "Sự cố cấp 2",
            "Phòng QTHT",
            "INC-1265_QTHT_Kết nối TCP qua Firewall bị ngắt đột ngột (Connection reset) ảnh hưởng đến sản phẩm MISA ID, AMIS Kế toán, MISA iGOV ngày 12/11/26",
            "1",
            "12/11/2026 11:17",
            "12/11/2026 11:18",
            "4",
            "PP QTHT\nEM NBHieu\nEM CCHan",
            "MISA ID, AMIS Kế toán, MISA iGOV"
          ],
          [
            "5",
            "Sự cố cấp 1",
            "MISA eSign",
            "INC-1267_MISA eSign hoạt động không ổn định trong 3 ngày liên tiếp (13, 14 và 15/11/2026) do ổ cứng của máy chủ dịch vụ ký số bị đầy",
            "167",
            "13/11/2026 22:22",
            "13/11/2026 23:40 và\n14/11/2026 07:29 và\n15/11/2026 07:40”",
            "7",
            "EM NVHa",
            ""
          ],
          [
            "6",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1268_QTHT_Máy chủ vật lý bị crash, ngừng hoạt động đột ngột ảnh hưởng tới các sản phẩm như meInvoice, CRM KH, CukCuk, eShop ngày 15/11/26",
            "13",
            "15/11/2026 19:51",
            "15/11/2026 20:04",
            "10",
            "PP QTHT DTDuong",
            "meInvoice, AMIS CRM KH, CukCuk, eShop"
          ],
          [
            "7",
            "Sự cố cấp 1",
            "MISA Support Ticket",
            "INC-1269_JIRA-Ticket bị treo chậm ngày 16/11/26",
            "20",
            "16/11/2026 08:00",
            "16/11/2026 08:20",
            "5",
            "EM TNSon",
            ""
          ],
          [
            "8",
            "Sự cố cấp 2",
            "MISA Core Project",
            "INC-1272_EMS-122_EMS-122_Email Service lỗi Nginx Proxy dẫn đến KH không nhận được mã xác thực qua email khi đăng nhập phần mềm ngày 25/11/26",
            "38",
            "25/11/2026 10:56",
            "25/11/2026 11:34",
            "3",
            "EM NTQuyen",
            ""
          ],
          [
            "9",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1273_Mất kết nối mạng tại tủ server HL1 3F2-G18 gây ảnh hưởng đến tất cả các sản phẩm Web ngày 25/11/2026",
            "17",
            "25/11/2026 15:43",
            "25/11/2026 16:00",
            "3",
            "PP QTHT DTDuong",
            ""
          ],
          [
            "10",
            "Sự cố cấp 1",
            "Phòng QTHT",
            "INC-1274_CUK-259601_Lỗi kết nối FileShare gây ảnh hưởng đến MISA CUKCUK và MISA eShop v1 tối ngày 25/11/2026",
            "12",
            "25/11/2026 21:00",
            "25/11/2026 21:12",
            "3",
            "PP QTHT DTDuong",
            ""
          ]
        ]
      }
    }
  },
  {
    "id": "brief_027",
    "type": "h2",
    "content": "4. Chỉ đạo xử lý lỗi & An ninh phần mềm"
  },
  {
    "id": "brief_028",
    "type": "h3",
    "content": "4.2. Thống kê lỗi phát sinh & Biểu đồ xu hướng lỗi"
  },
  {
    "id": "brief_029",
    "type": "bullet",
    "content": "Thống kê các dự án/sản phẩm có Tỷ lệ Bug tồn trong TFS cao (Mục tiêu <=2): Có 13/75 sản phẩm không đạt mục tiêu Tỷ lệ bug tồn trong TFS/SWE (Chi tiết xem thêm tại đây). Cảnh báo các dự án không đạt mục tiêu:",
    "properties": {
      "listItems": [
        {
          "id": "brief_029_item_1",
          "content": "Thống kê các dự án/sản phẩm có Tỷ lệ Bug tồn trong TFS cao (Mục tiêu <=2): Có 13/75 sản phẩm không đạt mục tiêu Tỷ lệ bug tồn trong TFS/SWE (Chi tiết xem thêm tại đây). Cảnh báo các dự án không đạt mục tiêu:",
          "level": 1,
          "inlineLinks": [
            {
              "start": 159,
              "end": 166,
              "url": "https://docs.google.com/spreadsheets/d/1eoSAJM7Z5U4ehVjLZJNTZyMQrqL-eTlH/edit?gid=156177050#gid=156177050"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_030",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-1.png"
    }
  },
  {
    "id": "brief_031",
    "type": "bullet",
    "content": "Số lỗi tồn cuối kỳ trên JIRA <= 5 lỗi: Trong kỳ, có 02/26 sản phẩm trọng điểm không đạt mục tiêu về số lượng lỗi tồn.",
    "properties": {
      "listItems": [
        {
          "id": "brief_031_item_1",
          "content": "Số lỗi tồn cuối kỳ trên JIRA <= 5 lỗi: Trong kỳ, có 02/26 sản phẩm trọng điểm không đạt mục tiêu về số lượng lỗi tồn.",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_032",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-2.png"
    }
  },
  {
    "id": "brief_033",
    "type": "bullet",
    "content": "Tuổi thọ trung bình các sản phẩm SaaS là 8.07 ngày, tuổi thọ TB các sản phẩm Desktop là 8.47 ngày",
    "properties": {
      "listItems": [
        {
          "id": "brief_033_item_1",
          "content": "Tuổi thọ trung bình các sản phẩm SaaS là 8.07 ngày, tuổi thọ TB các sản phẩm Desktop là 8.47 ngày",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_034",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-3.png"
    }
  },
  {
    "id": "brief_035",
    "type": "bullet",
    "content": "Báo cáo tồn dự án chưa có phương án khắc phục tạm quá 3 ngày: Chi tiết tại đây",
    "properties": {
      "listItems": [
        {
          "id": "brief_035_item_1",
          "content": "Báo cáo tồn dự án chưa có phương án khắc phục tạm quá 3 ngày: Chi tiết tại đây",
          "level": 1,
          "inlineLinks": [
            {
              "start": 71,
              "end": 78,
              "url": "https://jira-ticket.misa.vn/secure/Dashboard.jspa?selectPageId=14221"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_036",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-4.png"
    }
  },
  {
    "id": "brief_037",
    "type": "bullet",
    "content": "Đề xuất dự án AMIS Kế toán, WeSign bổ sung người hỗ trợ khắc phục tạm cho khách hàng.",
    "properties": {
      "listItems": [
        {
          "id": "brief_037_item_1",
          "content": "Đề xuất dự án AMIS Kế toán, WeSign bổ sung người hỗ trợ khắc phục tạm cho khách hàng.",
          "level": 2,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_038",
    "type": "h3",
    "content": "4.3. Tình hình an ninh"
  },
  {
    "id": "brief_039",
    "type": "bullet",
    "content": "Thống kê lỗi an ninh:",
    "properties": {
      "listItems": [
        {
          "id": "brief_039_item_1",
          "content": "Thống kê lỗi an ninh:",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_040",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-5.png"
    }
  },
  {
    "id": "brief_041",
    "type": "h2",
    "content": "III. TÌNH HÌNH HÀNH CHÍNH NHÂN SỰ"
  },
  {
    "id": "brief_042",
    "type": "h2",
    "content": "1. Chỉ đạo, thông báo chung về hành chính nhân sự"
  },
  {
    "id": "brief_043",
    "type": "bullet",
    "content": "[Thông báo] Từ tuần này, Công ty thực hiện chế độ làm việc sáng thứ Bảy (08:00 – 12:00) theo quy định về thời gian làm việc hằng năm từ ngày 01/12 đến ngày 30/04 (không áp dụng với KSX trực tiếp)\nLịch nghỉ Tết Dương lịch và Tết Nguyên đán năm 2027:\nTết Dương lịch: Nghỉ 03 ngày, từ 01/01 đến hết 03/01/2027. Làm bù vào chiều thứ Bảy, ngày 26/12/2026.\nTết Nguyên đán: Nghỉ 07 ngày, từ 04/02 đến hết 10/02/2027 (từ 28 tháng Chạp đến mùng 5 Tết). Làm bù vào chiều thứ Bảy, ngày 13/02/2027.\n(Lịch làm bù không áp dụng đối với KSX trực tiếp)\nLiên quan đến Thuế TNCN: Để đảm bảo thông tin của CBNV chính xác, đầy đủ khi thực hiện công tác liên quan đến Quyết toán thuế TNCN năm 2026. Đề nghị CBNV hoàn thành các công việc sau chậm nhất ngày 18/12/2026.\nKiểm tra thông tin CCCD trên AMIS Nhân viên\nCCCD: Đặc biệt ngày hết hạn của CCCD => Nếu hết hạn cần làm lại ngay để đảm bảo tháng 12/2026 có đủ CCCD còn hiệu lực (HR cũng đã gửi thông báo trực tiếp cho các CBNV hết hạn CCCD)\nCBNV tự thực hiện Quyết toán thuế trong TH CCCD hết hạn.\nKiểm tra lại chữ ký số cá nhân:\nĐảm bảo chữ ký số cá nhân của CBNV còn hiệu lực và gia hạn CKS nếu hết hạn theo thông báo của HR được gửi trong MISA eSign (NV cần gia hạn thì liên hệ với Nguyễn Bá Ngọc Quân-HR)\nLưu ý: CBNV tự thực hiện thủ tục Quyết toán thuế trong TH không gia hạn được CKS để ký ủy quyền QTT.\nĐăng ký thông tin người phụ thuộc: CBNV muốn đăng ký bổ sung/thay đổi người phụ thuộc trong năm 2026: hoàn thiện hồ sơ đăng ký trên AMIS Nhân viên chậm nhất ngày 18/12/2026.\nThông báo Kế hoạch đăng ký nghỉ phép năm 2027 chi tiết quy định như sau:",
    "properties": {
      "listItems": [
        {
          "id": "brief_043_item_1",
          "content": "[Thông báo] Từ tuần này, Công ty thực hiện chế độ làm việc sáng thứ Bảy (08:00 – 12:00) theo quy định về thời gian làm việc hằng năm từ ngày 01/12 đến ngày 30/04 (không áp dụng với KSX trực tiếp)",
          "level": 1,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_2",
          "content": "Lịch nghỉ Tết Dương lịch và Tết Nguyên đán năm 2027:",
          "level": 1,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_3",
          "content": "Tết Dương lịch: Nghỉ 03 ngày, từ 01/01 đến hết 03/01/2027. Làm bù vào chiều thứ Bảy, ngày 26/12/2026.",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_4",
          "content": "Tết Nguyên đán: Nghỉ 07 ngày, từ 04/02 đến hết 10/02/2027 (từ 28 tháng Chạp đến mùng 5 Tết). Làm bù vào chiều thứ Bảy, ngày 13/02/2027.\n(Lịch làm bù không áp dụng đối với KSX trực tiếp)",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_5",
          "content": "Liên quan đến Thuế TNCN: Để đảm bảo thông tin của CBNV chính xác, đầy đủ khi thực hiện công tác liên quan đến Quyết toán thuế TNCN năm 2026. Đề nghị CBNV hoàn thành các công việc sau chậm nhất ngày 18/12/2026.",
          "level": 1,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_6",
          "content": "Kiểm tra thông tin CCCD trên AMIS Nhân viên",
          "level": 2,
          "inlineLinks": [
            {
              "start": 29,
              "end": 43,
              "url": "https://misajsc.amis.vn/employee"
            }
          ]
        },
        {
          "id": "brief_043_item_7",
          "content": "CCCD: Đặc biệt ngày hết hạn của CCCD => Nếu hết hạn cần làm lại ngay để đảm bảo tháng 12/2026 có đủ CCCD còn hiệu lực (HR cũng đã gửi thông báo trực tiếp cho các CBNV hết hạn CCCD)",
          "level": 3,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_8",
          "content": "CBNV tự thực hiện Quyết toán thuế trong TH CCCD hết hạn.",
          "level": 3,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_9",
          "content": "Kiểm tra lại chữ ký số cá nhân:",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_10",
          "content": "Đảm bảo chữ ký số cá nhân của CBNV còn hiệu lực và gia hạn CKS nếu hết hạn theo thông báo của HR được gửi trong MISA eSign (NV cần gia hạn thì liên hệ với Nguyễn Bá Ngọc Quân-HR)",
          "level": 3,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_11",
          "content": "Lưu ý: CBNV tự thực hiện thủ tục Quyết toán thuế trong TH không gia hạn được CKS để ký ủy quyền QTT.",
          "level": 3,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_12",
          "content": "Đăng ký thông tin người phụ thuộc: CBNV muốn đăng ký bổ sung/thay đổi người phụ thuộc trong năm 2026: hoàn thiện hồ sơ đăng ký trên AMIS Nhân viên chậm nhất ngày 18/12/2026.",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_043_item_13",
          "content": "Thông báo Kế hoạch đăng ký nghỉ phép năm 2027 chi tiết quy định như sau:",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_044",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-6.png"
    }
  },
  {
    "id": "brief_045",
    "type": "bullet",
    "content": "Để giúp các đơn vị/bộ phận chủ động theo dõi được tình hình sử dụng AI, dự án AI Core Team đã xây dựng báo cáo số liệu tại đây:\nCác thắc mắc về báo cáo, số liệu, nghiệp vụ, ... vui lòng trao đổi trực tiếp với Nguyễn Viết Trường - phụ trách AI Core Team\nHiện tại báo cáo đang ưu tiên đáp ứng cho khối Kinh doanh & Marketing. Các đơn vị/bộ phận có nhu cầu xin vui lòng gửi đề xuất.",
    "properties": {
      "listItems": [
        {
          "id": "brief_045_item_1",
          "content": "Để giúp các đơn vị/bộ phận chủ động theo dõi được tình hình sử dụng AI, dự án AI Core Team đã xây dựng báo cáo số liệu tại đây:",
          "level": 1,
          "inlineLinks": [
            {
              "start": 119,
              "end": 126,
              "url": "https://gamma.app/docs/AIX-Khoi-KD-HD-xem-bao-cao-tinh-hinh-su-dung-AI-trong-cong-viec-h33ux13gqimlvym?mode=doc"
            }
          ]
        },
        {
          "id": "brief_045_item_2",
          "content": "Các thắc mắc về báo cáo, số liệu, nghiệp vụ, ... vui lòng trao đổi trực tiếp với Nguyễn Viết Trường - phụ trách AI Core Team",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_045_item_3",
          "content": "Hiện tại báo cáo đang ưu tiên đáp ứng cho khối Kinh doanh & Marketing. Các đơn vị/bộ phận có nhu cầu xin vui lòng gửi đề xuất.",
          "level": 2,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_046",
    "type": "h2",
    "content": "3. Công tác đào tạo, đánh giá"
  },
  {
    "id": "brief_047",
    "type": "bullet",
    "content": "Lịch đào tạo trong tuần:",
    "properties": {
      "listItems": [
        {
          "id": "brief_047_item_1",
          "content": "Lịch đào tạo trong tuần:",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_048",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Nội dung/Chủ đề",
          "Giảng viên/Người chủ trì",
          "Hình thức",
          "Thời gian",
          "Địa điểm",
          "Đối tượng"
        ],
        "rows": [
          [
            "1",
            "Đào tạo kỹ năng làm phim bằng AI",
            "Nông Thị Bảo Châu",
            "Online tại các phòng họp",
            "16h00 - 17h30 ngày 30/11/2026",
            "T1 + T2: GPT - T6: Poseidon - TSB: Java",
            "Toàn bộ TW (Bắt buộc)\nPM/PO có nhu cầu nắm được quy trình dựng phim (Không bắt buộc)"
          ],
          [
            "2",
            "ISO và Quy trình phát triển phần mềm",
            "Trịnh Quỳnh Anh",
            "Offline",
            "16h30 - 17h30, ngày 01/12/2026",
            "Phòng London",
            "Nhân viên mới, danh sách tại đây"
          ],
          [
            "3",
            "Kỹ năng phân tích đối thủ - Buổi 1 (Lớp 2)",
            "Nguyễn Thị Tuyết Trang",
            "Offline",
            "15h30 - 17h30 ngày 02/12/2026",
            "Phòng Đào tạo - N03T2",
            "Theo danh sách đăng ký, chi tiết tại đây"
          ],
          [
            "4",
            "Design Thinking (Lớp 1)",
            "Đào Mai Phương",
            "Offline",
            "15h30 - 17h30 ngày 03/12/2026",
            "Phòng Đào tạo - N03T2",
            "Theo danh sách đăng ký, chi tiết tại đây"
          ],
          [
            "5",
            "Workshop Hướng dẫn triển khai tính năng Agent điều khiển màn hình",
            "Hoàng Ngọc Thắng",
            "Offline",
            "8h15 - 10h30 ngày 03/12/2026",
            "Phòng Đào tạo - N03T2",
            "Toàn bộ SWE phụ trách AI, SA của Các sản phẩm tham gia Taskforce phục vụ mục tiêu của TTTV mùa quyết toán: các sản phẩm Khối Bán lẻ, khối Tài chính, Khối Kế toán dịch vụ và MIMOSA\nDS chi tiết và đăng ký tại đây\n=> EM đăng ký danh sách SWE phụ trách AI với HR DHHanh1 trước 17h30 thứ 3 ngày 1/12"
          ]
        ],
        "cellInlineLinks": {
          "1:6": [
            {
              "start": 25,
              "end": 32,
              "url": "https://docs.google.com/spreadsheets/d/1tIvK02xlPNS7fS-wAIsw_bfaPcUXZUhDBD_mTAMzm3E/edit?gid=1199943765#gid=1199943765"
            }
          ],
          "2:6": [
            {
              "start": 33,
              "end": 40,
              "url": "https://docs.google.com/spreadsheets/d/1Dv0mEz-R93BaqYJ7OwzxJKBTeiQSu9yGGLCWd1lkXAw/edit?gid=2096197637#gid=2096197637"
            }
          ],
          "3:6": [
            {
              "start": 33,
              "end": 40,
              "url": "https://docs.google.com/spreadsheets/d/1Dv0mEz-R93BaqYJ7OwzxJKBTeiQSu9yGGLCWd1lkXAw/edit?gid=2096197637#gid=2096197637"
            }
          ],
          "4:6": [
            {
              "start": 203,
              "end": 210,
              "url": "https://docs.google.com/spreadsheets/d/1q3F7nuqQaSh68yoY5WREm6IwnsXZwqfNAbwxPku094E/edit?gid=0#gid=0"
            }
          ]
        }
      }
    }
  },
  {
    "id": "brief_049",
    "type": "bullet",
    "content": "Cập nhật tiến độ khóa \"Đào tạo nhận thức về luật trí tuệ nhân tạo\"",
    "properties": {
      "listItems": [
        {
          "id": "brief_049_item_1",
          "content": "Cập nhật tiến độ khóa \"Đào tạo nhận thức về luật trí tuệ nhân tạo\"",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_050",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Bộ phận",
          "Đào tạo nhận thức về luật trí tuệ nhân tạo",
          "",
          ""
        ],
        "rows": [
          [
            "",
            "",
            "Số lượng học viên",
            "SL học viên hoàn thành",
            "Tỷ lệ hoàn thành (%)"
          ],
          [
            "Khối sản xuất",
            "Ban An Ninh thông tin",
            "9",
            "6",
            "66,67%"
          ],
          [
            "",
            "Ban Công nghệ",
            "139",
            "121",
            "87,05%"
          ],
          [
            "",
            "Ban Công nghệ thông tin",
            "86",
            "75",
            "87,21%"
          ],
          [
            "",
            "Ban Nghiên cứu Thị trường & Sản phẩm",
            "1",
            "1",
            "100,00%"
          ],
          [
            "",
            "Khối thị trường khách hàng cá nhân",
            "17",
            "17",
            "100,00%"
          ],
          [
            "",
            "Khối nền tảng Kế toán dịch vụ",
            "32",
            "32",
            "100,00%"
          ],
          [
            "",
            "Khối nền tảng Thị trường nước ngoài",
            "36",
            "36",
            "100,00%"
          ],
          [
            "",
            "Khối sản phẩm Bán lẻ",
            "142",
            "124",
            "87,32%"
          ],
          [
            "",
            "Khối sản phẩm Doanh nghiệp",
            "538",
            "488",
            "90,71%"
          ],
          [
            "",
            "Khối sản phẩm Hành chính sự nghiệp",
            "226",
            "217",
            "96,02%"
          ],
          [
            "",
            "Phòng Tích hợp hệ thống",
            "8",
            "8",
            "100,00%"
          ],
          [
            "JETPAY",
            "Phòng Phát triển sản phẩm",
            "33",
            "27",
            "81,82%"
          ],
          [
            "Khối hỗ trợ",
            "Ban Phát triển bền vững",
            "1",
            "1",
            "100,00%"
          ],
          [
            "Tổng",
            "",
            "1268",
            "1153",
            "90,93%"
          ]
        ]
      }
    }
  },
  {
    "id": "brief_051",
    "type": "bullet",
    "content": "Danh sách chi tiết tại đây.\nThời hạn hoàn thành CUỐI CÙNG: 23h59 ngày 30/11/2026\nHọc viên vui lòng hoàn thành khóa học đúng hạn.\nLink lớp dành cho nhân viên tại đây\nLink lớp dành cho cấp Giám đốc KSX và PM tại đây",
    "properties": {
      "listItems": [
        {
          "id": "brief_051_item_1",
          "content": "Danh sách chi tiết tại đây.",
          "level": 2,
          "inlineLinks": [
            {
              "start": 19,
              "end": 26,
              "url": "https://docs.google.com/spreadsheets/d/1lgcRvM-HRzNhFQ4vhQYbkNrhbhj8PeT2lWKCZ5cLUEo/edit?gid=1984279385#gid=1984279385"
            }
          ]
        },
        {
          "id": "brief_051_item_2",
          "content": "Thời hạn hoàn thành CUỐI CÙNG: 23h59 ngày 30/11/2026",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_051_item_3",
          "content": "Học viên vui lòng hoàn thành khóa học đúng hạn.",
          "level": 2,
          "inlineLinks": []
        },
        {
          "id": "brief_051_item_4",
          "content": "Link lớp dành cho nhân viên tại đây",
          "level": 3,
          "inlineLinks": [
            {
              "start": 28,
              "end": 35,
              "url": "https://misajsc.amis.vn/lms/course/view.php?id=18626"
            }
          ]
        },
        {
          "id": "brief_051_item_5",
          "content": "Link lớp dành cho cấp Giám đốc KSX và PM tại đây",
          "level": 3,
          "inlineLinks": [
            {
              "start": 41,
              "end": 48,
              "url": "https://misajsc.amis.vn/lms/course/view.php?id=18419"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_052",
    "type": "h2",
    "content": "4. Các công tác khác về nhân sự"
  },
  {
    "id": "brief_053",
    "type": "bullet",
    "content": "Tình hình đi muộn:",
    "properties": {
      "listItems": [
        {
          "id": "brief_053_item_1",
          "content": "Tình hình đi muộn:",
          "level": 1,
          "inlineLinks": []
        }
      ]
    }
  },
  {
    "id": "brief_054",
    "type": "image",
    "content": "",
    "properties": {
      "url": "/samples/briefing/image-7.png"
    }
  },
  {
    "id": "brief_055",
    "type": "bullet",
    "content": "Chi tiết báo cáo tại đây.",
    "properties": {
      "listItems": [
        {
          "id": "brief_055_item_1",
          "content": "Chi tiết báo cáo tại đây.",
          "level": 1,
          "inlineLinks": [
            {
              "start": 17,
              "end": 24,
              "url": "https://docs.google.com/spreadsheets/d/1jSXvO1FWJAom36sBRWtfHFEnAfQAMHJeTj8yyPKrVhs/edit?gid=1858189056#gid=1858189056"
            }
          ]
        }
      ]
    }
  },
  {
    "id": "brief_056",
    "type": "h2",
    "content": "5. Quy trình, quy định ISO"
  },
  {
    "id": "brief_057",
    "type": "paragraph",
    "content": "5.1. Dự thảo (Truyền thông đến cấp EM, PM, PO để ghi nhận các góp ý, sửa đổi)",
    "properties": {
      "bold": true
    }
  },
  {
    "id": "brief_058",
    "type": "paragraph",
    "content": "Danh sách các quy trình cần truyền thông dự thảo (Đối với các quy trình/quy định mà nội dung sửa đổi chỉ liên quan đến ít bộ phận vui lòng xem chi tiết tại đây)",
    "properties": {
      "bold": true,
      "inlineLinks": [
        {
          "start": 152,
          "end": 159,
          "url": "https://misajsc.amis.vn/Notes/3334/6199970?appCode=Document&companyCode=misa"
        }
      ]
    }
  },
  {
    "id": "brief_059",
    "type": "paragraph",
    "content": "Theo chỉ đạo của Tổng Giám đốc, việc truyền thông danh sách dự thảo quy trình trong giao ban là để ghi nhận các góp ý, sửa đổi, khi nào ban hành chính thức mới được truyền thông, đào tạo chính thức",
    "properties": {
      "bold": true
    }
  },
  {
    "id": "brief_060",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "STT",
          "Tên tài liệu",
          "Phiên bản",
          "Lý do viết sửa",
          "Nội dung đã sửa",
          "Đối tượng đào tạo"
        ],
        "rows": [
          [
            "Nội dung truyền thông Khối Hỗ trợ & CSKH",
            "",
            "",
            "",
            "",
            ""
          ],
          [
            "1",
            "Giao thức hoạt động TT Hỗ trợ &CSKH",
            "1.3",
            "Hiện chưa có cơ chế phối hợp định kỳ giữa Trưởng phòng Hỗ trợ, Trưởng phòng Hỗ trợ kỹ thuật và PM sản phẩm, dẫn đến các yêu cầu hỗ trợ quá hạn chưa được rà soát, đánh giá nguyên nhân và tháo gỡ vướng mắc kịp thời, tiềm ẩn nguy cơ kéo dài thời gian xử lý và ảnh hưởng đến khách hàng. Do đó, cần bổ sung giao thức hoạt động ngoại khối nhằm tăng cường phối hợp, kiểm soát yêu cầu quá hạn và kịp thời triển khai các biện pháp xử lý, phòng ngừa.",
            "Bổ sung Giao thức hoạt động ngoại khối Hỗ trợ gồm Trưởng phòng hỗ trợ, Trưởng phòng hỗ trợ kĩ thuật, PM sản phẩm họp định kỳ 1 tuần/lần để Giải quyết các yêu cầu hỗ trợ bị quá hạn xử lý\n1. Trưởng phòng hỗ trợ:\n- Tổng hợp danh sách các yêu cầu hỗ trợ đã quá hạn nhưng chưa xử lý, xác định nguyên nhân sơ bộ và tình trạng tồn đọng của từng yêu cầu.\n- Theo dõi, đôn đốc và cảnh báo: Xác định các trường hợp cần theo dõi đặc biệt, thống nhất cơ chế cập nhật tiến độ và thực hiện báo cáo GĐ Trung tâm Hỗ trợ & CSKH khi có nguy cơ tiếp tục quá hạn.\n2. Trưởng phòng hỗ trợ & Trưởng phòng Hỗ trợ kĩ thuật\n- Đánh giá mức độ ảnh hưởng và ưu tiên xử lý: Căn cứ mức độ ảnh hưởng đến hoạt động của khách hàng, mức độ nghiêm trọng, thời gian quá hạn và nguy cơ phát sinh khiếu nại để xác định thứ tự ưu tiên xử lý, đảm bảo các yêu cầu tồn đọng được giải quyết kịp thời\n- Thống nhất phương án xử lý: Xác định giải pháp, bộ phận phối hợp và thời hạn hoàn thành đối với từng loại yêu cầu\n3. Trưởng phòng hỗ trợ kĩ thuật & PM sản phẩm:\n- Phân tích nguyên nhân quá hạn: Làm rõ nguyên nhân do nghiệp vụ, kỹ thuật, thiếu thông tin từ khách hàng, phụ thuộc đơn vị khác, thiếu nguồn lực hay việc phân công/theo dõi chưa kịp thời\n- Đề xuất biện pháp phòng ngừa tái diễn: Xác định các nguyên nhân lặp lại, đề xuất cải tiến quy trình, phân bổ nguồn lực, phối hợp chuyên môn hoặc bổ sung cơ chế cảnh báo trước hạn.",
            "- TT Hỗ trợ & CSKH\n- Phòng HTKT KSX\n- Dự án KSX"
          ],
          [
            "Nội dung truyền thông Khối sản xuất",
            "",
            "",
            "",
            "",
            ""
          ],
          [
            "1",
            "Quy định về định mức cấp phát tài nguyên CNTT",
            "20.2",
            "Hiện công cụ AWH DatabaseManagement phục vụ nhu cầu nâng cấp dữ liệu KH khi phát hành các phiên bản của dự án AMIS Kho và thực hiện cấp phát, thu hồi dữ liệu theo nhu cầu. Đồng thời cho phép người dùng thực hiện truy vấn dữ liệu của KH đã được dự án phát triển xong. Do đó cần bổ sung định mức để các bộ phận liên quan có căn cứ cấp phát/thu hồi tài nguyên",
            "Bổ sung định mức tài nguyên trên tools như sau:\n- DevOps dự án AMIS Kho: Có toàn quyền quản trị\n- EM dự án AMIS Kho: Có toàn quyền quản trị người dùng, Xem dữ liệu KH, Tra cứu dữ liệu KH, Cập nhật dữ liệu KH\n- Phòng Quản trị hệ thống: Có toàn quyền quản trị người dùng\n- Nhân viên: Xem và tra cứu dữ liệu",
            "Dự án AMIS Kho"
          ],
          [
            "2",
            "Quy định thiết kế, cài đặt và cấu hình hệ thống VP/TT",
            "5.4",
            "Nhằm bổ sung công cụ để dựng Firewall Database phục vụ mục đích an ninh cho các CSDL MySQL",
            "Tại Danh mục các phần mềm miễn phí được phép cài đặt: bổ sung công cụ proxysql",
            "Khối sản xuất"
          ],
          [
            "3",
            "Quy định thiết kế, cài đặt và cấu hình hệ thống TTDL",
            "3.2",
            "",
            "Tại Danh sách các phần mềm tiện ích được phép cài đặt và sử dụng thêm trong TTDL: bổ sung công cụ proxysql",
            ""
          ]
        ],
        "cellInlineLinks": {
          "1:1": [
            {
              "start": 0,
              "end": 35,
              "url": "https://misajsc.amis.vn/Notes/3334/1114341"
            }
          ],
          "3:1": [
            {
              "start": 0,
              "end": 45,
              "url": "https://misajsc.amis.vn/Notes/3334/6201094?appCode=Document&companyCode=misa"
            }
          ],
          "4:1": [
            {
              "start": 0,
              "end": 53,
              "url": "https://misajsc.amis.vn/Notes/3334/404208"
            }
          ],
          "5:1": [
            {
              "start": 0,
              "end": 52,
              "url": "https://misajsc.amis.vn/Notes/3347/69875"
            }
          ]
        }
      }
    }
  },
  {
    "id": "brief_061",
    "type": "paragraph",
    "content": "5.2. Ban hành chính thức (Truyền thông, đào tạo đến toàn thể CBNV)"
  },
  {
    "id": "brief_062",
    "type": "table",
    "content": "",
    "properties": {
      "tableData": {
        "headers": [
          "Tên tài liệu",
          "Phiên bản",
          "Lý do sửa đổi",
          "Nội dung sửa đổi",
          "Phạm vi áp dụng"
        ],
        "rows": [
          [
            "Quy định thiết kế, cài đặt và cấu hình hệ thống",
            "5.3",
            "Nhằm bổ sung công cụ dùng làm server để lưu trữ thư viện python chung cho Python, do đó cần viết sửa quy định",
            "Tại danh mục phần mềm miễn phí được phép cài đặt: bổ sung công cụ pypiserver",
            "Khối sản xuất"
          ],
          [
            "Quy định quản lý tài sản công cụ, dụng cụ",
            "12.3",
            "Công ty đã ban hành định mức tài sản công cụ, dụng cụ cho các vị trí hiện hành. Tuy nhiên, thực tế vận hành phát sinh các bất cập cần điều chỉnh:\nMột số bộ phận mới thành lập (Ban tăng trưởng người dùng, Ban quản trị rủi ro) chưa được quy định định mức sử dụng;\nNhiều định mức hiện tại không còn phù hợp hoặc vị trí đã thay đổi nhưng chưa được cập nhật;\nNhân sự tại các Khối, bộ phận có kiến nghị bổ sung thiết bị hỗ trợ (tai nghe, camera) để đáp ứng yêu cầu công việc.\nDo đó, cần rà soát và sửa đổi Quy định nhằm đảm bảo tính toàn diện, chính xác và phù hợp với mô hình tổ chức hiện tại.",
            "Tại Mục 3. Định mức tài sản: bổ sung định mức tài sản theo vị trí cho các khối theo cơ cấu tổ chức của công ty\nKhối Kinh doanh\nKhối Hỗ trợ\nKhối sản xuất\nKhối HT&CSKH\nJetpay",
            "Toàn công ty"
          ],
          [
            "Quy trình Tiếp nhận, xác minh và xử lý vi phạm đạo đức",
            "1",
            "Các sự vụ liên quan đến vi phạm đạo đức có thể xảy khi triển khai vận hành kinh doanh, tuy nhiên chưa có quy trình để tiếp nhận và xử lý triệt để, do đó Ban QTRR đề xuất viết mới Quy trình Tiếp nhận, xác minh và xử lý vi phạm đạo đức nhằm chuẩn hóa đầu mối tiếp nhận thông tin, quy định trách nhiệm và các bước xử lý vi phạm một cách minh bạch, kịp thời",
            "Viết mới Quy trình Tiếp nhận, xác minh và xử lý vi phạm đạo đức\n1. Mục đích: Quy định cách thức tiếp nhận, phân loại, điều phối, xác minh, kết luận, xử lý, theo dõi khắc phục phòng ngừa (KPPN) và đóng/mở lại vụ việc vi phạm Đạo đức và liêm chính tại MISA, bảo đảm:\nCác phản ánh, tố giác, nghi vấn hoặc vụ việc đạo đức được tiếp nhận, ghi nhận và xử lý kịp thời.\nNgười báo cáo thiện chí được bảo mật, bảo vệ và không bị trả đũa.\nVụ việc được xác minh khách quan, dựa trên bằng chứng và đúng thẩm quyền.\nKết quả xử lý được cập nhật vào hồ sơ rủi ro, sự kiện, kiểm soát, điểm yếu kiểm soát, KPPN, tuân thủ và GRC nếu có liên quan.\nCác hành vi thuộc nhóm không khoan nhượng được báo cáo, xác minh, xử lý và theo dõi theo đúng quy định của MISA.\n2. Các bước thực hiện\nTiếp nhận, ghi nhận và phân loại vụ việc: Ban Quản trị rủi ro tiếp nhận, ghi nhận, phản hồi ban đầu, phân loại sơ bộ và xác định luồng xử lý vụ việc, ghi nhận Hồ sơ vụ việc ban đầu; kết quả phân loại sơ bộ;\nXác minh, thu thập bằng chứng và đánh giá tác động: Hội đồng Quản trị rủi ro thu thập, kiểm tra và phân tích thông tin, dữ liệu, hồ sơ, log, chứng cứ để làm rõ bản chất vụ việc, ghi nhận Hồ sơ xác minh; danh mục bằng chứng; nhận định chuyên môn; tác động sơ bộ/chi tiết; điểm yếu kiểm soát hoặc rủi ro liên quan nếu có.\nKết luận và đề xuất xử lý: Ban Quản trị rủi ro tổng hợp kết quả xác minh, kết luận vụ việc, xác định trách nhiệm, nguyên nhân, tác động và đề xuất biện pháp xử lý.\nQuyết định xử lý và triển khai thực hiện: HĐQT/Ban Điều hành xem xét, quyết định biện pháp xử lý và phân công triển khai.\nTheo dõi KPPN, cập nhật hồ sơ và đóng/mở lại vụ việc: Ban Quản trị rủi ro theo dõi việc thực hiện quyết định xử lý, KPPN, cập nhật hồ sơ liên quan và đóng/mở lại vụ việc khi có căn cứ.",
            "Toàn Công ty"
          ],
          [
            "Quy định Phương pháp Quản trị rủi ro tại MISA",
            "1",
            "Trong bối cảnh MISA triển khai Khung quản trị rủi ro trên toàn Công ty, việc áp dụng thống nhất phương pháp nhận diện, phân loại và đánh giá rủi ro là cần thiết để bảo đảm tính nhất quán, minh bạch và hiệu quả trong quản trị. Vì vậy, Ban QTRR đề xuất viết mới Quy định Phương pháp quản trị rủi ro tại MISA nhằm chuẩn hóa phương pháp phân loại, đánh giá và xử lý rủi ro, đồng thời thống nhất việc đánh giá kiểm soát, thiết lập KPPN, xác định ngưỡng quản trị, báo cáo và leo thang rủi ro trong toàn Khung QTRR MISA.",
            "Viết mới Quy định Phương pháp Quản trị rủi ro tại MISA:\n1. Mục đích:\nChuẩn hóa phương pháp phân loại, đánh giá rủi ro (vốn có, còn lại), thang điểm khả năng, thang điểm tác động, đánh giá kiểm soát, điểm yếu kiểm soát, xử lý rủi ro và thiết lập KPPN áp dụng thống nhất trong Khung QTRR của MISA.\n2. Nội dung\nPhân loại và nhận diện rủi ro\nĐánh giá rủi ro vốn có và còn lại\nChấm điểm khả năng xảy ra và mức độ tác động\nĐánh giá hiệu quả và điểm yếu kiểm soát\nLựa chọn phương án xử lý rủi ro\nThiết lập KPPN và ngưỡng quản trị\nGhi nhận, theo dõi và cập nhật rủi ro\nBáo cáo và leo thang rủi ro",
            "Toàn công ty"
          ],
          [
            "Quy chế Quản trị rủi ro MISA",
            "1",
            "Trong bối cảnh MISA ngày càng mở rộng quy mô hoạt động, đa dạng mô hình kinh doanh, sản phẩm, mức độ phức tạp của các nhóm rủi ro (chiến lược, vận hành, tuân thủ, đạo đức, dữ liệu,..) ngày càng gia tăng. Vì vậy, cần thiết phải ban hành Quy chế Quản trị rủi ro MISA nhằm thiết lập nền tảng quản trị rủi ro thống nhất trên toàn Công ty, chuẩn hóa nguyên tắc, mô hình tổ chức, vai trò trách nhiệm, cơ chế báo cáo và leo thang rủi ro, đồng thời tăng cường tính chủ động trong nhận diện, đánh giá, xử lý, giám sát và kiểm soát rủi ro, bảo đảm hỗ trợ MISA đạt được mục tiêu phát triển bền vững.",
            "Viết mới Quy chế Quản trị rủi ro MISA nhằm\nMục đích:\nQuy chế này quy định nền tảng chung về nguyên tắc quản trị, mô hình tổ chức, vai trò trách nhiệm và cơ chế quản trị tổng thể đối với hoạt động Quản trị rủi ro tại MISA.\nQuy chế là căn cứ để MISA triển khai thống nhất Khung QTRR MISA, bảo đảm QTRR được gắn với mục tiêu chiến lược, mục tiêu kinh doanh, quy trình vận hành, kiểm soát nội bộ, tuân thủ, đạo đức, dữ liệu và báo cáo quản trị.\nNội dung:\nQuy định các nguyên tắc chung về quản trị rủi ro, gắn với mục tiêu và hoạt động vận hành của MISA.\nChuẩn hóa việc nhận diện, đánh giá, xử lý, giám sát và báo cáo rủi ro dựa trên dữ liệu, bằng chứng.\nXác lập mô hình quản trị rủi ro theo 3 tuyến, phân định rõ vai trò và trách nhiệm của các cấp quản lý, đơn vị và cá nhân liên quan.\nQuy định về khẩu vị rủi ro, cơ chế báo cáo, xử lý và leo thang rủi ro kịp thời.\nThiết lập nguyên tắc không chấp nhận các hành vi thuộc danh mục không khoan nhượng.\nQuy định việc quản lý dữ liệu, hồ sơ, biểu mẫu quản trị rủi ro trên hệ thống MISA GRC.\nHướng dẫn tích hợp Khung quản trị rủi ro vào các quy trình, quy định chuyên môn.\nXác định danh mục tài liệu thuộc Khung quản trị rủi ro MISA để triển khai thống nhất trên toàn Công ty.",
            "Toàn công ty"
          ]
        ],
        "cellInlineLinks": {
          "0:0": [
            {
              "start": 0,
              "end": 47,
              "url": "https://misajsc.amis.vn/Notes/3342/370725?appCode=Document&companyCode=misa"
            }
          ],
          "1:0": [
            {
              "start": 0,
              "end": 41,
              "url": "https://misajsc.amis.vn/Notes/3342/66592?appCode=Document&companyCode=misa"
            }
          ],
          "2:0": [
            {
              "start": 0,
              "end": 54,
              "url": "https://misajsc.amis.vn/Notes/3342/5797633?appCode=Notes&companyCode=misa"
            }
          ],
          "3:0": [
            {
              "start": 0,
              "end": 45,
              "url": "https://misajsc.amis.vn/Notes/3342/6067771?appCode=Document&companyCode=misa"
            }
          ],
          "4:0": [
            {
              "start": 0,
              "end": 28,
              "url": "https://misajsc.amis.vn/Notes/3342/6067769?appCode=Document&companyCode=misa"
            }
          ]
        }
      }
    }
  },
  {
    "id": "brief_063",
    "type": "h2",
    "content": "6. Thảo luận khác"
  }
];
