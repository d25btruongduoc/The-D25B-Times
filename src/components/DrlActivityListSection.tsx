import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Filter,
  Search,
} from 'lucide-react';

interface ActivityRow {
  stt: number;
  unit: string;
  program: string;
  criteria: string;
  criteriaGroup: '1' | '3' | '4' | 'other';
  points: string[];
  linkLabel: string;
  linkUrl: string;
}

const PDF_ACTIVITY_LIST_URL =
  '/assets/aistudio/_2026_-_2027_HK1__TO__NG_HO__P_DANH_SA_CH_SV_THAM_GIA_HOA_T__O__NG_CA__P_TRU_O__NG_DU_O__C.xlsx_-_TRU_O__NG_DU_O__C_7bea4dd7.pdf';
const MASTER_EXCEL_URL =
  'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCkLVT7m6QtTaX7CbRjbvD4Ab85Apadth3bQhDaE3J6JBs?e=DdeNvR';

const ACTIVITIES: ActivityRow[] = [
  // 1. ĐOÀN HỘI TRƯỜNG DƯỢC
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'LỄ KẾT NGHĨA TRƯỜNG DƯỢC',
    criteria: 'Tuỳ chương trình',
    criteriaGroup: 'other',
    points: ['Tuỳ chương trình'],
    linkLabel: 'Đoàn Hội Trường Dược - LỄ KẾT NGHĨA TRƯỜNG DƯỢC 2026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCfLMqezaT-QaKLBjB9QCykAc-w1JwMW12VoxCb11QpBN4?e=BcyOdX',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'LAURIER UNITOUR 2026',
    criteria: 'Mục 1.2.2: Hoạt động Học thuật, Kỹ năng cấp Trường Dược mở rộng',
    criteriaGroup: '1',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 4 điểm'],
    linkLabel: 'Đoàn Hội Trường Dược - 1.2.2 - LAURIER UNITOUR.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDDPI8m9LXLQohGO1krkc4qAeUgiR9MrE0XDgJp-yxJY_s?e=0d19t8',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'LỄ TUYÊN DƯƠNG SINH VIÊN 5 TỐT',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'Đoàn Hội Trường Dược - 3.1.1 - Lễ tuyên dương Sinh viên 5 Tốt',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBGvAeYIoZFQ7G5v7PNSebgAfPCyoa3gMTfizk-ftFfE7w?e=WL82IH',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'CHỦ NHẬT XANH',
    criteria: 'Mục 4.2.1: Hoạt động Tình nguyện offline ngắn ngày (dưới 05 ngày) cấp Trường Dược',
    criteriaGroup: '4',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'Đoàn Hội Trường Dược - 4.2.1 - Chủ Nhật Xanh Lần 1 - 20_09_2026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDMf89f-3vJQIpm-mZIRuL9Abb-OODk73PnDbwahBleQ9c?e=lScdNV',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'QUYÊN GÓP "TRAO ĐI YÊU THƯƠNG" - MẶT TRẬN CỦ CHI',
    criteria: 'Mục 4.2.3: Hoạt động Quyên góp',
    criteriaGroup: '4',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'Đoàn Hội Trường Dược - 4.2.3 - Quyên góp _Trao đi yêu thương_ - Chiến dịch Mùa Hè Xanh năm 2026 - 19.06 - mattrancuchi2026 muahexanh.2026 - ĐRL',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBvJE_vcfE5Q5Cr2c4j-4z-Ac4AAL9FkCfhXth5F_nGix0',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'WORKSHOP THẮP NẾN TRI ÂN - MẶT TRẬN CỦ CHI',
    criteria: 'Mục 4.2.1: Hoạt động Tình nguyện offline ngắn ngày (dưới 05 ngày) cấp Trường Dược',
    criteriaGroup: '4',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'Đoàn Hội Trường Dược - 4.2.1 - Workshop thắp nến tri ân - Chiến dịch Mùa Hè Xanh năm 2026 - 20.06 - mattrancuchi2026 muahexanh.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQD8zKZF_tzPQqt_hs7oePtRAZHHZEMraqXPqUwCctrumqE?e=9RrBYg',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'CAREER TALKS DAVIPHARM 2026: DISCOVER YOUR PATH IN PHARMA',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'Đoàn Hội Trường Dược - 1.2 - CAREER TALKS DAVIPHARM 2026 DISCOVER YOUR PATH IN PHARMA - 09.10.2026 - ĐRL',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCUFq-54-mfT5pMeGUWq2S-AY9toEik_yobQMfESp8XLqs?e=x2gunN',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'CON ĐƯỜNG SỰ NGHIỆP DƯỢC SĨ 2026 - MERCK HEALTHCARE',
    criteria: 'Mục 1.2: Hoạt động Kỹ năng cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'Đoàn Hội Trường Dược - 1.2.1 - CHƯƠNG TRÌNH CON ĐƯỜNG SỰ NGHIỆP DƯỢC SĨ NĂM 2026 - 21.09.2026 - ĐRL - Dang Phan Phuong Nguyen.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDGlMfzvq0-SJc7Tb6NNf4FAe_HbyutB8FaA0rMoTJbxwA?e=4Bt1It',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'Định hướng nghề nghiệp Servier',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'Đoàn Hội Trường Dược - 1.2 - ĐỊNH HƯỚNG NGHỀ NGHIỆP SERVIER.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDResJoqdvqRLq03WJAweiPAex_--pjZeoiGbKI5nV-mV0?e=CFNakX',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'EVENT - BEETALK - CHUYỆN NGHỀ, CHUYỆN MÌNH',
    criteria: 'Mục 1.2.2: Hoạt động Học thuật, Kỹ năng cấp Trường Dược mở rộng',
    criteriaGroup: '1',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 4 điểm'],
    linkLabel: 'Đoàn Hội Trường Dược - BEETALK "CHUYỆN NGHỀ DƯỢC"',
    linkUrl:
      'https://docs.google.com/spreadsheets/d/1biZmRMp-PkZfGCqjUb-c2QXG14jsQI7LUUKTAJKGFQc/edit?gid=0#gid=0',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'HỖ TRỢ LỄ TỐT NGHIỆP ĐẠI HỌC',
    criteria: 'Mục 4.2.1: Hoạt động Tình nguyện offline ngắn ngày (dưới 05 ngày) cấp Trường Dược',
    criteriaGroup: '4',
    points: ['Người tham gia: 2 điểm'],
    linkLabel: 'ĐOÀN HỘI TRƯỜNG DƯỢC - 4.2.1 - LỄ TỐT NGHIỆP ĐẠI HỌC.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCIqMtnvZZpTqdcAKJGQhw9AdQ9Dltq_v06s9xSwxSI0-0?e=PDPJhb',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'HỖ TRỢ ĐÓN ĐOÀN KIỂM ĐỊNH AUN-QA',
    criteria: 'Theo danh sách hoạt động',
    criteriaGroup: 'other',
    points: ['Theo danh sách đính kèm'],
    linkLabel: 'ĐOÀN HỘI TRƯỜNG DƯỢC - ĐÓN ĐOÀN KIỂM ĐỊNH AUN-QA.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDQCz_A2Uf3Qol3G8G68nBBAX2chdBn_HhDK9XFeE9Pv0g?e=eagKpm',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'HỖ TRỢ LỄ KỶ NIỆM 44 NĂM NGÀY NHÀ GIÁO VIỆT NAM',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm'],
    linkLabel: 'ĐOÀN HỘI TRƯỜNG DƯỢC - 3.1.1 - LỄ TÂN 20.11.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBxvfai3vT0RLI3e707Z1DwAa3iGEoK4XrdBbWycfsA13I?e=gT0yj1',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'DANH SÁCH THAM GIA LÀM BÀI THU HOẠCH TÌM HIỂU VỀ HỘI SINH VIÊN VIỆT NAM',
    criteria: 'Mục 1.2.2: Hoạt động Học thuật, Kỹ năng cấp Trường Dược mở rộng',
    criteriaGroup: '1',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 4 điểm'],
    linkLabel:
      'Đoàn Hội Trường Dược - 1.2.2 - DANH SÁCH THAM GIA LÀM BÀI THU HOẠCH TÌM HIỂU VỀ HỘI SINH VIÊN VIỆT NAM',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDi06JmqtubSbMCurGpYgJGAQMr3YyZ_8WlRhRuyLK9H0k',
  },
  {
    stt: 1,
    unit: 'ĐOÀN HỘI TRƯỜNG DƯỢC',
    program: 'DANH SÁCH SINH VIÊN KHOẺ',
    criteria: 'Mục 3.3',
    criteriaGroup: '3',
    points: ['Sinh viên khoẻ cấp Trường Dược: 1 điểm'],
    linkLabel: 'Ban_scan_Giay_chung_nhan_Sinh_vien_khoe_2026',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:b:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQAiHbqHmN4BSrcc6n_WcdZ8AQk_icuRCZUcjXcq33leKdU?e=pA1cs0',
  },

  // 2. CLB KỸ NĂNG
  {
    stt: 2,
    unit: 'CLB KỸ NĂNG',
    program: 'SAY YASS – LEARN SMART',
    criteria: 'Mục 1.2.2: Hoạt động Học thuật, Kỹ năng cấp Trường Dược mở rộng',
    criteriaGroup: '1',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 4 điểm'],
    linkLabel:
      'CLB Kỹ năng Trường Dược - 1.2.2 - SAY YASS - LEARN SMART - 19_09_2026 - ĐRL - Bùi Lê Bảo Duy.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBHi7VnNKw9Tqx8PCewMuNuAWVP3aQ_qn8M7fgtOfs9ULI?e=uJmeyd',
  },
  {
    stt: 2,
    unit: 'CLB KỸ NĂNG',
    program: 'Tuyển thành viên F17 – Vườn Cỏ Xước',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'CLB Kỹ năng Trường Dược - 3.1.1 - Tuyển thành viên F17.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQD-xERTblDbR43Xqw7JBk0gAWbCkE7eSUkDoAB-bdEZk6U?e=LfzMmt',
  },

  // 3. CLB PIRC
  {
    stt: 3,
    unit: 'CLB PIRC',
    program: 'PI LESSON: THE ART OF NETWORKING',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'CLB Quan hệ Quốc tế Trường Dược - 1.2.1 - PI LESSON_ THE ART OF NETWORKING - 15.11 - Pharmacy International Relations Club.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDOVCkRtj39Sp1G9d2T6j9vAT0ptf4rF1HRXobOM3CCIkw?e=KSGLJ8',
  },
  {
    stt: 3,
    unit: 'CLB PIRC',
    program: 'PIRCxUNITRAIN: TALK THE WALK',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'CLB Quan hệ Quốc tế Trường Dược - 1.2.1 - PIRCxUNITRAIN_ TALK THE WALK - 25.10 - Dũng Phạm Minh.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQD0KaXY1HeGT5NoncnxXczhAYL3I9ghm1Iv1E0UdMqLg_M?e=eiUClQ',
  },
  {
    stt: 3,
    unit: 'CLB PIRC',
    program: 'PI-SHARE: THE EXCHANGE DIARIES',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'CLB Quan hệ Quốc tế Trường Dược - 1.2.1 - PI-SHARE_ THE EXCHANGE DIARIES - 30.08 - Dũng Phạm Minh.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQA3qkMOePCKRa7Xg26hwspVAeLQ1WZNWQcZ4JK2JU7dC-8?e=oD3CJs',
  },
  {
    stt: 3,
    unit: 'CLB PIRC',
    program: 'TUYỂN THÀNH VIÊN CÂU LẠC BỘ QUAN HỆ QUỐC TẾ TRƯỜNG DƯỢC',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Quan hệ Quốc tế Trường Dược - 3.1.1 - TUYỂN THÀNH VIÊN CÂU LẠC BỘ QUAN HỆ QUỐC TẾ TRƯỜNG DƯỢC - 26.09.2026-27.09 - Dũng Phạm Minh.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQColm-L4C--RY7AxQ-mjMojAWqDsEp3aHLyKUb1FXj4VoM?e=9iX48I',
  },
  {
    stt: 3,
    unit: 'CLB PIRC',
    program: 'WELCOME STUDENTS OF UNIVERSITY OF PUTHISASTRA (CAMBODIA) AT SCHOOL OF PHARMACY',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Quan hệ Quốc tế Trường Dược - 3.1.1 - WELCOME STUDENTS OF UNIVERSITY OF PUTHISASTRA (CAMBODIA) AT SCHOOL OF PHARMACY - 19.10.2026-30.10 - Dũng Phạm Minh.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCY64NH8DtDQYfZfMbSjtalASvsPMlgkmO7ew2_J8gtrkk?e=xUuwUD',
  },
  {
    stt: 3,
    unit: 'CLB PIRC',
    program: 'WELCOMING STUDENTS OF UNIVERSITY OF HEALTH SCIENCES CAMBODIA 2026',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Quan hệ Quốc tế Trường Dược - 3.1.1 - WELCOMING STUDENTS OF UNIVERSITY OF HEALTH SCIENCES CAMBODIA 2026 - 10.06 - 12.06 - Pharmacy International Relations Club.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBfjQID3Fu3SpIyd8tHMDuCARTAZFqcJ7opVsrwPhxO0Ts?e=cGwCK1',
  },

  // 4. CLB VĂN THỂ MỸ
  {
    stt: 4,
    unit: 'CLB VĂN THỂ MỸ',
    program: 'TUYỂN THÀNH VIÊN MỚI CLB VĂN THỂ MỸ TRƯỜNG DƯỢC NĂM HỌC 2026-2027',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Văn Thể Mỹ Trường Dược - 3.1.1 - TUYỂN THÀNH VIÊN MỚI CLB VĂN THỂ MỸ TRƯỜNG DƯỢC NĂM HỌC 2026-2027 - 27.09 - CLB Văn Thể Mỹ Trường Dược.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCKMlqrjRkaSp4XsjedxibKAeGs-SsJZgp6snB5McdBGuY?e=HuPPG5',
  },

  // 5. PHARMAZONE
  {
    stt: 5,
    unit: 'PHARMAZONE',
    program: 'Vòng Bonding Tuyển Thành viên Gen 15 PharmaZone: "Họa sắc thời gian"',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'PharmaZone - 3.1.1 - VÒNG BONDING TUYỂN THÀNH VIÊN GEN 15 PHARMAZONE_ “HỌA SẮC THỜI GIAN”.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCwzetSY3rPTJU6w_uiOFv7AcP6jIaDEa31gzwEbMW_7yo?e=UAhhSK',
  },
  {
    stt: 5,
    unit: 'PHARMAZONE',
    program: 'Vòng Phỏng vấn và Báo cáo trình bày sản phẩm Tuyển Thành viên Gen 15 PharmaZone: "Họa sắc thời gian"',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'PharmaZone - 3.1.1 - VÒNG PHỎNG VẤN VÀ BÁO CÁO TRÌNH BÀY SẢN PHẨM TUYỂN THÀNH VIÊN GEN 15 PHARMAZONE_ “HỌA SẮC THỜI GIAN”.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDL0xmDarIdRZfh6CehR6WGATA0Tkni55AkJhD0l8x0BJw?e=zbYCxc',
  },
  {
    stt: 5,
    unit: 'PHARMAZONE',
    program: 'C.A.T PROJECT',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'PharmaZone - 3.1.1 - CAT PROJECT .xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQAV3LnmKR0RTK7CxiJS7o0jAb31oyMDGDgQ_iQdV6mr87c?e=4TQ9UJ',
  },

  // 6. CLB ECG
  {
    stt: 6,
    unit: 'CLB ECG',
    program: 'Sinh hoạt tiếng Anh định kì đợt 1 HK1',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia 1 buổi: 1 điểm', 'Người tham gia 2 buổi: 2 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CLB ECG - 1.2 - Sinh hoạt tiếng Anh định kì đợt 1 HK1 - 04.08.2026 - ĐRL - Vy Nguyễn.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBwRiVQd4y4Ta3UN991AmDNAZBjcyOT52OxUmxi0Bh_yos?e=U6V99T',
  },
  {
    stt: 6,
    unit: 'CLB ECG',
    program: 'Sinh hoạt định kỳ đợt 2 HK1',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia 1 buổi: 2 điểm', 'Người tham gia 2 buổi: 3 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Giao tiếp Tiếng Anh Trường Dược - 3.1.1 - Sinh hoạt định kỳ đợt 2 HK1 - 29092026 - 13102026 - ĐRL - Vy Nguyễn.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQA7oE_lC1_0TaVt5Wlkf3jmASd15FXJK_BqnOipaS5gnYI?e=DVi6pc',
  },
  {
    stt: 6,
    unit: 'CLB ECG',
    program: "LET'S HUNT TREASURE MÙA 3",
    criteria: 'Mục 1.2.2: Hoạt động Học thuật, Kỹ năng cấp Trường Dược mở rộng',
    criteriaGroup: '1',
    points: [
      'Người tham gia vòng loại: 2 điểm',
      'Người tham gia vòng Chung kết: 4 điểm',
      'Ban tổ chức: 4 điểm',
    ],
    linkLabel: "CLB ECG - 1.2 - LET'S HUNT TREASURE MÙA 3 - 13112026-21112026 - ĐRL - Vy Nguyễn.xlsx",
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCkKGQWyIZjRarSSTPcrxiyAfUP_781wo1VVC4VecZ5cA4?e=rNcwNH',
  },
  {
    stt: 6,
    unit: 'CLB ECG',
    program: 'Tuyển thành viên 2026: ECG DESTINATION',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Giao tiếp Tiếng Anh Trường Dược - 3.1.1 - Tuyển thành viên 2026 ECG DESTINATION - 29092026 - 13102026 - ĐRL - Vy Nguyễn.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDuJbSoGjf5TagMVH88d2snAXdkWEk3ozwc5A7hv-E7Mbk?e=UflciX',
  },

  // 7. CLB CTXH
  {
    stt: 7,
    unit: 'CLB CTXH',
    program: 'Quyên Góp Chương Trình Nắng 2026',
    criteria: 'Mục 4.2.3: Hoạt động Quyên góp',
    criteriaGroup: '4',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CTXH - 4.2.3 - Quyên góp Nắng.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQApoOt107U1TI0o17s2TPcjARKMptPAUMfMxcBmxco89eY?e=KXxqZO',
  },
  {
    stt: 7,
    unit: 'CLB CTXH',
    program: 'Nắng 2026',
    criteria: 'Mục 4.2.1: Hoạt động Tình nguyện offline dài ngày (trên 05 ngày) cấp Trường Dược',
    criteriaGroup: '4',
    points: [
      'Người tham gia: 2 điểm (nếu tham gia dưới 05 buổi)',
      'Người tham gia: 4 điểm (nếu tham gia trên 05 buổi)',
      'Ban tổ chức: 7 điểm',
    ],
    linkLabel: 'CTXH - 4.2.1 - Nắng 2026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDZsQCNropZQpSvLpBPHeADAQUgIPvWNfXLBrtPmkkd390?e=eAWgHg',
  },
  {
    stt: 7,
    unit: 'CLB CTXH',
    program: 'HIẾN MÁU NHÂN ĐẠO 2026',
    criteria: 'Mục 4.3',
    criteriaGroup: '4',
    points: ['Tình nguyện viên hiến máu: 5 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CTXH _ 4.3 _ Hiến máu nhân đạo 2026 _ 16092026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQB_20ZVTDXuQ7cX3nJkZ9KDAf-fayvuN_j2qHz7skye8cA?e=xtl3Sm',
  },
  {
    stt: 7,
    unit: 'CLB CTXH',
    program: 'CHƯƠNG TRÌNH TUYỂN BAN CHỦ NHIỆM CLB CÔNG TÁC XÃ HỘI TRƯỜNG DƯỢC 2026',
    criteria: 'Mục 1.2: Hoạt động Kỹ năng cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CTXH - 1.2 - TUYỂN BCN CLB CTXH.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBVDnAnfZ47Q64JcnejkX7aASL1ka4MLqCn48DP5B_v45M?e=JDpAqc',
  },
  {
    stt: 7,
    unit: 'CLB CTXH',
    program: 'HOẠT ĐỘNG TỔ CHỨC CHƯƠNG TRÌNH THIỆN NGUYỆN TẠI CÁC MÁI ẤM, NHÀ TÌNH THƯƠNG',
    criteria: 'Mục 4.2.1: Hoạt động Tình nguyện offline dài ngày (trên 05 ngày) cấp Trường Dược',
    criteriaGroup: '4',
    points: [
      'Người tham gia: 2 điểm (nếu tham gia dưới 05 buổi)',
      'Người tham gia: 4 điểm (nếu tham gia trên 05 buổi)',
      'Ban tổ chức: 7 điểm',
    ],
    linkLabel: 'CTXH - 4.2.1 - CHƯƠNG TRÌNH THIỆN NGUYỆN TẠI CÁC MÁI ẤM, NHÀ THƯƠNG.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQAW_N5s2MThTLt_l5SVn8WxAUX2XD25cEIyesYn0Uby6Ak?e=W9r21h',
  },
  {
    stt: 7,
    unit: 'CLB CTXH',
    program: 'HOẠT ĐỘNG HỖ TRỢ QUÁN CƠM "NGƯỜI TÔI CƯU MANG 2000 ĐỒNG"',
    criteria: 'Mục 1.2: Hoạt động Kỹ năng cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CTXH - 1.2 - HỖ TRỢ QUÁN CƠM _NGƯỜI TÔI CƯU MANG 2000 ĐỒNG_.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDJaiyt4hSuS7aoz3lDbla1AbpOTl5mLy9njR4lLKgpKGQ?e=Mfnbuw',
  },

  // 8. CLB PEC
  {
    stt: 8,
    unit: 'CLB PEC',
    program: 'CINENGLISH II',
    criteria: 'Mục 1.2.2: Hoạt động Học thuật, Kỹ năng cấp Trường Dược mở rộng',
    criteriaGroup: '1',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 4 điểm'],
    linkLabel: 'CLB PEC - 1.2.2 - CINENGLISH II - 20.09.2026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDhdoXa6xZSQJfgsDIedvODAS6uT3IjI02yV8_TlGMshl0?e=tG9fGt',
  },

  // 9. CLB THỂ THAO
  {
    stt: 9,
    unit: 'CLB THỂ THAO',
    program: 'CHƯƠNG TRÌNH WORKSHOP CHEERLEADING 2026 - MEET AND CHEER',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CLB Thể Thao Trường Dược - 1.2.1 - Workshop Cheerleading 2026 - 19.09.2026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCbhbuDYDpTTakt-VqmzHyWAZLuNlhiMryZ3xiP0BYSyUI?e=oy5VzV',
  },
  {
    stt: 9,
    unit: 'CLB THỂ THAO',
    program: 'HỘI THAO TRUYỀN THỐNG 2026',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: [
      'Người tham gia vòng loại: 2 điểm',
      'Người tham gia vòng Bán kết: 3 điểm',
      'Người tham gia vòng Chung kết: 4 điểm',
      'Ban tổ chức: 5 điểm',
    ],
    linkLabel: 'CLB Thể thao Trường Dược - 3.1.1 - HỘI THAO TRUYỀN THỐNG.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQAg-zgQwes8TrnP-3etJ6KcAY26mldbf4ZsE-o0tMQeljM?e=CKnpcU',
  },
  {
    stt: 9,
    unit: 'CLB THỂ THAO',
    program: 'NGÀY HỘI ĐỒNG HÀNH & TIẾP LỬA HỘI THAO 2026',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel:
      'CLB Thể Thao Trường Dược - 3.1.1 - NGÀY HỘI ĐỒNG HÀNH & TIẾP LỬA HỘI THAO 2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQCVEr9Nppu3QauOnr1K4WFLAYbAD6oiq8ThIu92WdLpDFM?e=gQTofS',
  },
  {
    stt: 9,
    unit: 'CLB THỂ THAO',
    program: 'TUYỂN THÀNH VIÊN NĂM HỌC 2026 - 2027',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'CLB Thể Thao Trường Dược - 3.1.1 - TUYỂN THÀNH VIÊN 2026-2027 - 15.09.2026.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBpzL0-c8IWR4Xa9nsA1EL5AU1fqWaeKB5YVmJm0axczEQ?e=45luj9',
  },

  // 10. CLB HỌC THUẬT
  {
    stt: 10,
    unit: 'CLB HỌC THUẬT',
    program: 'TUYỂN THÀNH VIÊN BAN CHỦ NHIỆM CLB HỌC THUẬT TRƯỜNG DƯỢC',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'CLB Học thuật - 3.1.1 - Tuyển thành viên.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQDJom40EobpQomClFDnm89PAcNpxayRZfu5ZU6r5QiYeXU?e=vOzS4X',
  },
  {
    stt: 10,
    unit: 'CLB HỌC THUẬT',
    program: 'Buổi chia sẻ phương pháp học tập các năm 2,3,4',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia 1 buổi: 1 điểm', 'Người tham gia 2 buổi: 2 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel:
      'CLB HỌC THUẬT TRƯỜNG DƯỢC - 1.2.1 - TALKSHOW PHARMAINSIGHT 2026 - 18.07.2026-19.07.2026 - ĐRL - Uyên Thảo.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQBmpSN8faFQTKRBy8QPVaElAdpRXOrDlL3dwQH66Y3xFCw?e=Mpbdld',
  },
  {
    stt: 10,
    unit: 'CLB HỌC THUẬT',
    program: 'WORKSHOP HƯỚNG DẪN XIN KINH PHÍ ĐỀ TÀI CƠ SỞ 2026',
    criteria: 'Mục 1.2: Hoạt động Học thuật cấp Trường Dược',
    criteriaGroup: '1',
    points: ['Người tham gia: 1 điểm', 'Ban tổ chức: 3 điểm'],
    linkLabel: 'CLB HỌC THUẬT TRƯỜNG DƯỢC - 1.2.1 - WORKSHOP HƯỚNG DẪN XIN KINH PHÍ ĐỀ TÀI CƠ SỞ.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQC-oZ-84U8CSLfJAhW2fYquAfxbfxGJOikXiFFNR4MEB6Y?e=pscsmv',
  },

  // 11. DƯỢC SĨ THẦU DẦU
  {
    stt: 11,
    unit: 'DƯỢC SĨ THẦU DẦU',
    program: 'SCHOOL TOUR',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'DƯỢC SĨ THẦU DẦU - 3.1.1- SCHOOL TOUR - 20.09.2026 - ĐRL - Thư Phạm.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQAMtX9EnbMFQYPg6RKFpTZxAdXICKTpQP8UAC39h-0IKuE?e=hxONfl',
  },
  {
    stt: 11,
    unit: 'DƯỢC SĨ THẦU DẦU',
    program: 'TUYỂN THÀNH VIÊN - DƯỢC SĨ THẦU DẦU',
    criteria: 'Mục 3.1.1: Hoạt động Văn hoá, Chính trị cấp Trường Dược',
    criteriaGroup: '3',
    points: ['Người tham gia: 2 điểm', 'Ban tổ chức: 5 điểm'],
    linkLabel: 'DƯỢC SĨ THẦU DẦU - 3.1.1- TUYỂN THÀNH VIÊN 2026 - 13.09.2026 - ĐRL.xlsx',
    linkUrl:
      'https://umpedu-my.sharepoint.com/:x:/g/personal/doanhoikhoaduoc_ump_edu_vn/IQAlfVp2osYxSq3qXochpVYlAb9g-RizfQfbJxHtX4gcXf8?e=lP9878',
  },
];

const UNITS = [
  'Tất cả',
  'ĐOÀN HỘI TRƯỜNG DƯỢC',
  'CLB KỸ NĂNG',
  'CLB PIRC',
  'CLB VĂN THỂ MỸ',
  'PHARMAZONE',
  'CLB ECG',
  'CLB CTXH',
  'CLB PEC',
  'CLB THỂ THAO',
  'CLB HỌC THUẬT',
  'DƯỢC SĨ THẦU DẦU',
];

function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="Sao chép đường link danh sách"
      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0E1525] hover:bg-[#16213A] border border-slate-700 hover:border-emerald-400/50 text-[11px] font-medium text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer shrink-0"
    >
      {copied ? (
        <>
          <Check className="w-3 h-3 text-emerald-400" />
          <span className="text-emerald-300">Đã chép</span>
        </>
      ) : (
        <>
          <Copy className="w-3 h-3" />
          <span>Chép link</span>
        </>
      )}
    </button>
  );
}

export function DrlActivityListSection() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUnit, setSelectedUnit] = useState('Tất cả');
  const [selectedGroup, setSelectedGroup] = useState<'all' | '1' | '3' | '4'>('all');

  const filteredActivities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ACTIVITIES.filter((row) => {
      if (selectedUnit !== 'Tất cả' && row.unit !== selectedUnit) return false;
      if (selectedGroup !== 'all' && row.criteriaGroup !== selectedGroup) return false;
      if (!q) return true;
      return (
        row.program.toLowerCase().includes(q) ||
        row.unit.toLowerCase().includes(q) ||
        row.criteria.toLowerCase().includes(q) ||
        row.linkLabel.toLowerCase().includes(q) ||
        row.points.some((p) => p.toLowerCase().includes(q))
      );
    });
  }, [searchQuery, selectedUnit, selectedGroup]);

  return (
    <section className="bg-[#0B1120] border-2 border-emerald-500/40 rounded-2xl p-5 sm:p-7 shadow-2xl space-y-5">
      {/* Spreadsheet Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <span className="text-[11px] font-mono text-emerald-400 uppercase tracking-widest font-semibold">
                Bảng tính Excel (1:1) · Sheet: TRƯỜNG DƯỢC · 47 chương trình / 11 đơn vị
              </span>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-50 leading-tight">
                Tổng Hợp Danh Sách SV Tham Gia Hoạt Động Cấp Trường Dược (HK1 2026–2027)
              </h2>
            </div>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
            Bấm trực tiếp vào tên tệp ở cột <strong className="text-emerald-300">Link danh sách tham gia</strong> để tra số thứ tự của bạn, hoặc bấm <strong className="text-slate-100">Chép link</strong> để dán ngay vào cột cuối của File Minh Chứng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={PDF_ACTIVITY_LIST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#131C31] hover:bg-[#1A2642] border border-slate-700 hover:border-emerald-400/50 rounded-lg transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-400" />
            <span>Xem PDF gốc</span>
            <Download className="w-3 h-3 text-slate-400" />
          </a>
          <a
            href={MASTER_EXCEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Mở Excel (.xlsx)</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh tên chương trình, đơn vị/CLB hoặc mục ĐRL (vd: hiến máu, lauriel, 1.2.2, 3.1.1...)"
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#070B14] border border-slate-700 hover:border-slate-600 focus:border-emerald-400 text-xs sm:text-sm text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Xóa
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 bg-[#070B14] border border-slate-700 rounded-xl p-1 shrink-0">
            <Filter className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1 hidden sm:block" />
            {[
              { id: 'all', label: 'Tất cả mục' },
              { id: '1', label: 'Mục 1' },
              { id: '3', label: 'Mục 3' },
              { id: '4', label: 'Mục 4' },
            ].map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGroup(g.id as 'all' | '1' | '3' | '4')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  selectedGroup === g.id
                    ? 'bg-emerald-400 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-slate-100 hover:bg-slate-800'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Unit / CLB Tabs (Excel Filter Row) */}
        <div className="flex flex-wrap gap-1.5">
          {UNITS.map((unit) => {
            const active = selectedUnit === unit;
            return (
              <button
                key={unit}
                type="button"
                onClick={() => setSelectedUnit(unit)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 font-semibold'
                    : 'bg-[#0E1525] border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                }`}
              >
                {unit}
              </button>
            );
          })}
        </div>
      </div>

      {/* Summary Count */}
      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
        <span>
          Đang hiển thị <strong className="text-emerald-300">{filteredActivities.length}</strong> /{' '}
          {ACTIVITIES.length} hoạt động
        </span>
        {(selectedUnit !== 'Tất cả' || selectedGroup !== 'all' || searchQuery) && (
          <button
            type="button"
            onClick={() => {
              setSelectedUnit('Tất cả');
              setSelectedGroup('all');
              setSearchQuery('');
            }}
            className="text-emerald-400 hover:underline cursor-pointer"
          >
            Đặt lại bộ lọc
          </button>
        )}
      </div>

      {/* 1:1 Excel-style Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800 bg-[#070B14]">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-[#111A2E] border-b border-slate-700 text-slate-200 font-semibold">
              <th className="py-3 px-3 border-r border-slate-800 w-10 text-center">STT</th>
              <th className="py-3 px-3 border-r border-slate-800 min-w-[140px]">ĐƠN VỊ / CLB</th>
              <th className="py-3 px-3 border-r border-slate-800 min-w-[210px]">TÊN CHƯƠNG TRÌNH</th>
              <th className="py-3 px-3 border-r border-slate-800 min-w-[200px]">
                MỤC TÍNH ĐRL (QĐ 1714)
              </th>
              <th className="py-3 px-3 border-r border-slate-800 min-w-[165px]">ĐIỂM CỘNG</th>
              <th className="py-3 px-3 min-w-[240px]">LINK DANH SÁCH THAM GIA</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredActivities.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 px-4 text-center text-slate-400 italic">
                  Không tìm thấy hoạt động nào khớp với từ khóa tìm kiếm.
                </td>
              </tr>
            ) : (
              filteredActivities.map((row, idx) => (
                <tr
                  key={`${row.unit}-${row.program}-${idx}`}
                  className="hover:bg-[#0E1628] transition-colors align-top"
                >
                  <td className="py-3 px-3 border-r border-slate-800/80 text-center font-mono text-slate-400">
                    {row.stt}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-800/80 font-semibold text-cyan-300">
                    {row.unit}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-800/80 font-semibold text-slate-100 leading-relaxed">
                    {row.program}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-800/80 text-slate-300 leading-relaxed">
                    {row.criteria}
                  </td>
                  <td className="py-3 px-3 border-r border-slate-800/80 space-y-1">
                    {row.points.map((pt, pIdx) => (
                      <div
                        key={pIdx}
                        className="text-[11px] leading-snug text-amber-300 font-medium"
                      >
                        {pt}
                      </div>
                    ))}
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex flex-col gap-2">
                      <a
                        href={row.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1.5 text-emerald-300 hover:text-emerald-200 hover:underline leading-snug break-words"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{row.linkLabel}</span>
                      </a>
                      <div className="flex items-center gap-2">
                        <CopyLinkButton url={row.linkUrl} />
                      </div>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
