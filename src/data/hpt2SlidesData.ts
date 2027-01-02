export interface Hpt2PdfItem {
  id: string;
  title: string;
  author: string;
  url: string;
  thumbnailUrl: string;
  pagesLabel: string;
  sizeLabel: string;
  downloadName: string;
  note?: string;
}

export interface Hpt2SlideGroup {
  number: number;
  title: string;
  subtitle: string;
  slides: Hpt2PdfItem[];
}

export interface Hpt2SyllabusTopic {
  title: string;
  classHours: number;
  selfStudyHours: number;
  clo: string;
  assessment: string;
}

export const HPT2_SYLLABUS_PDF: Hpt2PdfItem = {
  id: 'hpt2-de-cuong-chi-tiet',
  title: 'Đề cương chi tiết học phần Hóa phân tích 2',
  author: 'Trường Dược · Bộ môn Phân tích – Kiểm nghiệm',
  url: '/assets/aistudio/De_cuong_HPT2_b5840391.pdf',
  thumbnailUrl: '/assets/hpt2-thumbs/de-cuong.jpg',
  pagesLabel: '4 trang',
  sizeLabel: '158 KB',
  downloadName: 'De_cuong_chi_tiet_Hoa_phan_tich_2.pdf',
  note: 'Mã HP: 51052024 · 2 TC (2 LT + 0 TH)',
};

export const HPT2_SYLLABUS_META = {
  courseName: 'Hóa phân tích 2',
  courseCode: '51052024',
  credits: '2 TC (2 lý thuyết + 0 thực hành)',
  theoryHours: 30,
  selfStudyHours: 70,
  prerequisite: 'Không',
  corequisite: 'Không',
  attendanceRule: 'Điều kiện dự thi cuối kỳ lý thuyết: Tham dự ít nhất 80% giờ học lý thuyết.',
  description:
    'Học phần bắt buộc, giúp sinh viên có kiến thức lý thuyết sâu về các phương pháp phân tích công cụ như quang phổ và sắc ký được ứng dụng nhiều trong ngành dược.',
  primaryTextbook:
    'Vĩnh Định, Võ Thị Bạch Huệ và cộng sự. Hoá phân tích. Tập 2. Nhà xuất bản Y học; 2025.',
  references: [
    'Daniel C. Harris, Charles A. Lucy. Quantitative Chemical Analysis. 10th ed. W.H. Freeman; 2020.',
    'Douglas A. Skoog, Donald M. West, F. James Holler, Stanley R. Crouch. Fundamental of Analytical Chemistry. 10th ed. Cengage Learning; 2022.',
    'Douglas A. Skoog, F. James Holler, Stanley R. Crouch. Principles of Instrumental Analysis. 7th ed. Cengage Learning; 2017.',
  ],
  softwareAndPharmacopoeia: [
    'Chemoffice / ChemDraw',
    'ISIS/Draw',
    'Chemwindow',
    'MS-Excel',
    'Dược điển Việt Nam V',
    'Dược điển Mỹ (USP) online',
    'Dược điển Anh (BP) online',
    'Dược điển Châu Âu (EP) online',
  ],
  clos: [
    {
      code: 'CLO1',
      description:
        'Giải thích cách tính lượng chất gốc để pha dung dịch chuẩn gốc, dung dịch chuẩn được sử dụng để định lượng các hoạt chất bằng phương pháp phân tích công cụ.',
    },
    {
      code: 'CLO2',
      description:
        'Áp dụng phương pháp phân tích quang phổ và phương pháp sắc ký trong lĩnh vực phân tích dược.',
    },
  ],
  assessments: [
    {
      component: 'Kiểm tra giữa kỳ',
      method: 'Trắc nghiệm (tình huống)',
      clo: 'CLO1',
      weight: '30%',
    },
    {
      component: 'Thi kết thúc',
      method: 'Trắc nghiệm (tình huống)',
      clo: 'CLO2',
      weight: '35%',
    },
    {
      component: 'Thi kết thúc',
      method: 'Viết (tình huống)',
      clo: 'CLO2',
      weight: '35%',
    },
  ],
  contact: {
    department: 'Trường Dược / Bộ môn Phân tích – Kiểm nghiệm',
    address: '41 Đinh Tiên Hoàng, Phường Sài Gòn, Thành phố Hồ Chí Minh',
    coordinator: 'GS.TS. Nguyễn Đức Tuấn',
    phone: '0913799068',
    email: 'ductuan@ump.edu.vn',
  },
};

export const HPT2_SYLLABUS_TOPICS: Hpt2SyllabusTopic[] = [
  { title: 'Đại cương quang phổ', classHours: 2, selfStudyHours: 5, clo: 'CLO1, CLO2', assessment: 'GK + CK (TN & Viết)' },
  { title: 'Quang phổ UV-Vis', classHours: 3, selfStudyHours: 7, clo: 'CLO2, CLO1', assessment: 'GK + CK (TN & Viết)' },
  { title: 'Quang phổ hồng ngoại', classHours: 2, selfStudyHours: 5, clo: 'CLO1, CLO2', assessment: 'GK + CK (TN & Viết)' },
  { title: 'Quang phổ huỳnh quang', classHours: 2, selfStudyHours: 5, clo: 'CLO2, CLO1', assessment: 'GK + CK (TN & Viết)' },
  { title: 'Quang phổ nguyên tử', classHours: 3, selfStudyHours: 7, clo: 'CLO2, CLO1', assessment: 'CK (TN & Viết)' },
  { title: 'Các phương pháp chiết', classHours: 3, selfStudyHours: 7, clo: 'CLO2, CLO1', assessment: 'CK (TN & Viết)' },
  { title: 'Đại cương về sắc ký', classHours: 5, selfStudyHours: 11, clo: 'CLO2, CLO1', assessment: 'CK (TN & Viết)' },
  { title: 'Sắc ký khí', classHours: 2, selfStudyHours: 5, clo: 'CLO2, CLO1', assessment: 'CK (TN & Viết)' },
  { title: 'Sắc ký lỏng hiệu năng cao', classHours: 5, selfStudyHours: 11, clo: 'CLO1, CLO2', assessment: 'CK (TN & Viết)' },
  { title: 'Điện di mao quản', classHours: 3, selfStudyHours: 7, clo: 'CLO2, CLO1', assessment: 'CK (TN & Viết)' },
];

export const HPT2_SLIDE_GROUPS: Hpt2SlideGroup[] = [
  {
    number: 1,
    title: '1. PHƯƠNG PHÁP CHUẨN ĐỘ',
    subtitle: 'Phương pháp điện thế & Volt-Ampe',
    slides: [
      {
        id: 'hpt2-s1-dien-the',
        title: 'Phương pháp Điện Thế',
        author: 'TS. Phan Văn Hồ Nam · 04/2018',
        url: '/assets/aistudio/PP__IE__N_THE___d900bce0.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/dien-the.jpg',
        pagesLabel: '10 trang (~39 slide)',
        sizeLabel: '3.7 MB',
        downloadName: 'HPT2_Phuong_phap_Dien_the.pdf',
        note: 'Bản in 4 slide/trang',
      },
      {
        id: 'hpt2-s1-volt-ampe',
        title: 'Phương pháp Volt-Ampe',
        author: 'TS. Nguyễn Thị Hồng Hương, PGS.TS. Vĩnh Định, TS. Phan Văn Hồ Nam · 09/2014',
        url: '/assets/aistudio/PP_VOLT_AMPE_091cff0a.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/volt-ampe.jpg',
        pagesLabel: '9 trang (~33 slide)',
        sizeLabel: '1.1 MB',
        downloadName: 'HPT2_Phuong_phap_Volt_Ampe.pdf',
        note: 'Bản in 4 slide/trang',
      },
    ],
  },
  {
    number: 2,
    title: '2. QUANG PHỔ',
    subtitle: 'Đại cương, UV-Vis, Hồng ngoại, Huỳnh quang & Nguyên tử',
    slides: [
      {
        id: 'hpt2-s2-dai-cuong-qp',
        title: 'Đại cương về Quang phổ',
        author: 'PGS.TS. Vĩnh Định',
        url: '/assets/aistudio/_A_I_CU_O_NG_QUANG_PHO___6bb1e86c.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/dai-cuong-qp.jpg',
        pagesLabel: '49 trang',
        sizeLabel: '1.3 MB',
        downloadName: 'HPT2_Dai_cuong_Quang_pho.pdf',
      },
      {
        id: 'hpt2-s2-uv-vis',
        title: 'Quang phổ tử ngoại – khả kiến (UV-Vis)',
        author: 'TS.DS. Nguyễn Hữu Lạc Thủy',
        url: '/assets/aistudio/QUANG_PHO___UV_VIS_4edcff3e.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/uv-vis.jpg',
        pagesLabel: '61 trang',
        sizeLabel: '1.7 MB',
        downloadName: 'HPT2_Quang_pho_UV_Vis.pdf',
      },
      {
        id: 'hpt2-s2-ir',
        title: 'Quang phổ Hồng ngoại (IR / FT-IR)',
        author: 'Bộ môn Phân tích – Kiểm nghiệm',
        url: '/assets/aistudio/QUANG_PHO___HO__NG_NGOA_I_f89a9d7c.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/ir.jpg',
        pagesLabel: '66 trang',
        sizeLabel: '1.8 MB',
        downloadName: 'HPT2_Quang_pho_Hong_ngoai.pdf',
      },
      {
        id: 'hpt2-s2-huynh-quang',
        title: 'Quang phổ Huỳnh quang – Lân quang (FS)',
        author: 'TS.DS. Nguyễn Hữu Lạc Thủy',
        url: '/assets/aistudio/QUANG_PHO___HUY_NH_QUANG_6157da03.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/huynh-quang.jpg',
        pagesLabel: '43 trang',
        sizeLabel: '1.0 MB',
        downloadName: 'HPT2_Quang_pho_Huynh_quang.pdf',
      },
      {
        id: 'hpt2-s2-nguyen-tu',
        title: 'Quang phổ Nguyên tử (AES / ICP / AAS / AFS)',
        author: 'PGS.TS. Ngô Thị Thanh Diệp',
        url: '/assets/aistudio/QUANG_PHO___NGUYE_N_TU___c06a98b8.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/nguyen-tu.jpg',
        pagesLabel: '46 trang',
        sizeLabel: '897 KB',
        downloadName: 'HPT2_Quang_pho_Nguyen_tu.pdf',
      },
    ],
  },
  {
    number: 3,
    title: '3. PHƯƠNG PHÁP TÁCH CHIẾT',
    subtitle: 'Các phương pháp tách & Các phương pháp chiết (LLE, LSE, SPE)',
    slides: [
      {
        id: 'hpt2-s3-tach',
        title: 'Các phương pháp tách',
        author: 'Nguyễn Thị Ngọc Dung · 10/2021',
        url: '/assets/aistudio/PHU_O_NG_PHA_P_TA_CH__1__7a32f407.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/tach.jpg',
        pagesLabel: '32 trang',
        sizeLabel: '2.2 MB',
        downloadName: 'HPT2_Phuong_phap_tach.pdf',
      },
      {
        id: 'hpt2-s3-chiet',
        title: 'Các phương pháp chiết (LLE, LSE, SPE)',
        author: 'PGS.TS. Ngô Thị Thanh Diệp',
        url: '/assets/aistudio/PHU_O_NG_PHA_P_CHIE__T_53a00b8b.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/chiet.jpg',
        pagesLabel: '74 trang',
        sizeLabel: '1.0 MB',
        downloadName: 'HPT2_Phuong_phap_chiet.pdf',
      },
    ],
  },
  {
    number: 4,
    title: '4. SẮC KÝ',
    subtitle: 'Đại cương sắc ký, SKLM (TLC), SKK (GC) & HPLC',
    slides: [
      {
        id: 'hpt2-s4-dai-cuong-sk',
        title: 'Đại cương về Sắc ký',
        author: 'PGS.TS. Nguyễn Đức Tuấn',
        url: '/assets/aistudio/_A_I_CU_O_NG_SA__C_KY__e165894f.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/dai-cuong-sk.jpg',
        pagesLabel: '61 trang',
        sizeLabel: '2.8 MB',
        downloadName: 'HPT2_Dai_cuong_Sac_ky.pdf',
      },
      {
        id: 'hpt2-s4-tlc',
        title: 'Sắc ký lớp mỏng (SKLM / TLC)',
        author: 'PGS.TS. Nguyễn Đức Tuấn',
        url: '/assets/aistudio/SA__C_KY__LO__P_MO_NG_796f61e6.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/tlc.jpg',
        pagesLabel: '26 trang',
        sizeLabel: '602 KB',
        downloadName: 'HPT2_Sac_ky_lop_mong.pdf',
      },
      {
        id: 'hpt2-s4-gc',
        title: 'Sắc ký khí (SKK / GC)',
        author: 'PGS.TS. Ngô Thị Thanh Diệp',
        url: '/assets/aistudio/SA__C_KY__KHI__7399a8a8.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/gc.jpg',
        pagesLabel: '71 trang',
        sizeLabel: '1.2 MB',
        downloadName: 'HPT2_Sac_ky_khi.pdf',
      },
      {
        id: 'hpt2-s4-hplc',
        title: 'Sắc ký lỏng hiệu năng cao (HPLC)',
        author: 'PGS.TS. Phan Thanh Dũng · 06/2019',
        url: '/assets/aistudio/HPLC_3a328a25.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/hplc.jpg',
        pagesLabel: '83 trang',
        sizeLabel: '4.1 MB',
        downloadName: 'HPT2_HPLC.pdf',
      },
    ],
  },
  {
    number: 5,
    title: '5. ĐIỆN DI',
    subtitle: 'Phương pháp Điện di & Điện di mao quản (CE)',
    slides: [
      {
        id: 'hpt2-s5-ce',
        title: 'Phương pháp Điện di / Điện di mao quản (CE)',
        author: 'PGS.TS. Nguyễn Đức Tuấn',
        url: '/assets/aistudio/_IE__N_DI_MAO_QUA_N_e74a3382.pdf',
        thumbnailUrl: '/assets/hpt2-thumbs/ce.jpg',
        pagesLabel: '85 trang',
        sizeLabel: '3.0 MB',
        downloadName: 'HPT2_Dien_di_mao_quan.pdf',
      },
    ],
  },
];

export const HPT2_ALL_PDF_ITEMS: Hpt2PdfItem[] = [
  HPT2_SYLLABUS_PDF,
  ...HPT2_SLIDE_GROUPS.flatMap((group) => group.slides),
];
