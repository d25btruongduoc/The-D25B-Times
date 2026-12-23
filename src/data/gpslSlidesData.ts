export interface SlidePdfItem {
  id: string;
  fileId: string;
  folderId: string;
  title: string;
  asciiFilename: string;
  utf8Filename: string;
  sizeLabel: string;
  folderUrl: string;
}

export interface SlideTopicGroup {
  number: number;
  title: string;
  folderId: string;
  folderUrl: string;
  slides: SlidePdfItem[];
}

export const GPSL_SLIDE_GROUPS: SlideTopicGroup[] = [
  {
    number: 1,
    title: '1. Sinh lý máu',
    folderId: '1KAkWZ8I8QHH_b3xz1p8dMMXzWekp79j0',
    folderUrl: 'https://drive.google.com/drive/folders/1KAkWZ8I8QHH_b3xz1p8dMMXzWekp79j0',
    slides: [
      {
        id: 'gpsl-s1-1',
        fileId: '16ZVrGJNcaRUGnV9tQ4_sv7A_X34cv-dn',
        folderId: '1KAkWZ8I8QHH_b3xz1p8dMMXzWekp79j0',
        title: 'Giải phẫu - Sinh lý Hệ máu',
        asciiFilename: 'Giai_phau_Sinh_ly_He_mau.pdf',
        utf8Filename: 'Giải phẫu - Sinh lý Hệ máu.pdf',
        sizeLabel: '10.2 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1KAkWZ8I8QHH_b3xz1p8dMMXzWekp79j0',
      },
    ],
  },
  {
    number: 2,
    title: '2. Sinh lý hệ tuần hoàn',
    folderId: '1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
    folderUrl: 'https://drive.google.com/drive/folders/1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
    slides: [
      {
        id: 'gpsl-s2-1',
        fileId: '1Lfn7RtAjVaGNTpunpXWKpWEYPV9i4yYI',
        folderId: '1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
        title: 'Giải phẫu hệ tuần hoàn (Dược CQ)',
        asciiFilename: 'Giai_phau_he_tuan_hoan_Duoc_CQ.pdf',
        utf8Filename: 'Giai phau he tuan hoan - Dược CQ.pdf',
        sizeLabel: '0.5 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
      },
      {
        id: 'gpsl-s2-2',
        fileId: '1d9fkhPnDnJy_6-C70pt0-bvo_GSJwh3M',
        folderId: '1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
        title: 'Giải phẫu hệ tuần hoàn (PPT)',
        asciiFilename: 'Giai_phau_he_tuan_hoan_ppt.pdf',
        utf8Filename: 'Giải phẫu hệ tuần hoàn ppt.pdf',
        sizeLabel: '1.1 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
      },
      {
        id: 'gpsl-s2-3',
        fileId: '1z35U6Vux3kqK73ymWfQP1Km3Pu0cQE28',
        folderId: '1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
        title: 'Sinh lý hệ mạch (PPT)',
        asciiFilename: 'Sinh_ly_he_mach_ppt.pdf',
        utf8Filename: 'Sinh ly he mach ppt.pdf',
        sizeLabel: '1.1 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
      },
      {
        id: 'gpsl-s2-4',
        fileId: '1S_-NEF2o3pGo5gg4Bu2oyjnebhzPsE3v',
        folderId: '1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
        title: 'Sinh lý tim (PPT)',
        asciiFilename: 'Sinh_ly_tim_ppt.pdf',
        utf8Filename: 'Sinh ly tim ppt.pdf',
        sizeLabel: '0.8 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1jfeXeMPjAlj_q_fe37PKxqv6ucnaE98L',
      },
    ],
  },
  {
    number: 3,
    title: '3. Sinh lý hệ hô hấp',
    folderId: '1FQvbU3ZomY5Va3MKUFp8tU1MlQipT5CJ',
    folderUrl: 'https://drive.google.com/drive/folders/1FQvbU3ZomY5Va3MKUFp8tU1MlQipT5CJ',
    slides: [
      {
        id: 'gpsl-s3-1',
        fileId: '1HSHDnawBbdOlo2lMX47Ivcu5pQXFmrWQ',
        folderId: '1FQvbU3ZomY5Va3MKUFp8tU1MlQipT5CJ',
        title: 'GP - SL Hô hấp 2025 (Dược CQ)',
        asciiFilename: 'GP_SL_ho_hap_2025_Duoc_CQ.pdf',
        utf8Filename: 'GP SL ho hap 2025 - Duoc CQ.pdf',
        sizeLabel: '6.4 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1FQvbU3ZomY5Va3MKUFp8tU1MlQipT5CJ',
      },
    ],
  },
  {
    number: 4,
    title: '4. Sinh lý hệ tiêu hóa',
    folderId: '1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
    folderUrl: 'https://drive.google.com/drive/folders/1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
    slides: [
      {
        id: 'gpsl-s4-1',
        fileId: '1hdulWbBiFhUKfYn_7iaY4WSY9llfDJYd',
        folderId: '1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
        title: 'Chức năng chung - Điều hòa Hệ Tiêu hóa',
        asciiFilename: 'Chuc_nang_chung_Dieu_hoa_He_Tieu_hoa.pdf',
        utf8Filename: 'Chức năng chung - Điều hòa Hệ Tiêu hóa.pdf',
        sizeLabel: '2.0 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
      },
      {
        id: 'gpsl-s4-2',
        fileId: '1Wb09sEd7GZ6IWb8GSLowYTAUb14KSCO8',
        folderId: '1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
        title: 'Giải phẫu hệ tiêu hóa',
        asciiFilename: 'Giai_phau_he_tieu_hoa.pdf',
        utf8Filename: 'Giải phẫu hệ tiêu hóa.pdf',
        sizeLabel: '2.0 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
      },
      {
        id: 'gpsl-s4-3',
        fileId: '1Irqzpk92utclzOIfZIjo6HlWqOgxfNE9',
        folderId: '1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
        title: 'Sinh lý dạ dày',
        asciiFilename: 'Sinh_ly_da_day.pdf',
        utf8Filename: 'Sinh lý dạ dày.pdf',
        sizeLabel: '1.8 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
      },
      {
        id: 'gpsl-s4-4',
        fileId: '1TG1cJjiDCh5H1Xjxd38LVHBiJL6xK7E1',
        folderId: '1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
        title: 'Sinh lý gan',
        asciiFilename: 'Sinh_ly_gan.pdf',
        utf8Filename: 'Sinh lý gan.pdf',
        sizeLabel: '1.9 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
      },
      {
        id: 'gpsl-s4-5',
        fileId: '1rMRxHP6oLOms0qTWWW15jEMQLka5A3l6',
        folderId: '1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
        title: 'Sinh lý ruột non',
        asciiFilename: 'Sinh_ly_ruot_non.pdf',
        utf8Filename: 'Sinh lý ruột non.pdf',
        sizeLabel: '1.9 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1_iH7LSWO3Yw0w9Ic8h4AW36eCzCErpqJ',
      },
    ],
  },
  {
    number: 5,
    title: '5. Sinh lý hệ thận niệu',
    folderId: '1CiDxjPNykKwM90faLhteFEjj3NG335fh',
    folderUrl: 'https://drive.google.com/drive/folders/1CiDxjPNykKwM90faLhteFEjj3NG335fh',
    slides: [
      {
        id: 'gpsl-s5-1',
        fileId: '1Nhe3ZD2WkxS9q-xGsf8ZD9dZx1G-mhNM',
        folderId: '1CiDxjPNykKwM90faLhteFEjj3NG335fh',
        title: 'GP - SL Hệ tiết niệu',
        asciiFilename: 'GP_SL_he_tiet_nieu.pdf',
        utf8Filename: 'GP-SL he tiet nieu.pdf',
        sizeLabel: '5.7 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1CiDxjPNykKwM90faLhteFEjj3NG335fh',
      },
    ],
  },
  {
    number: 6,
    title: '6. Sinh lý hệ nội tiết',
    folderId: '1Dt3Zdc-GnVvixADI305vC6R7Eva0SMrt',
    folderUrl: 'https://drive.google.com/drive/folders/1Dt3Zdc-GnVvixADI305vC6R7Eva0SMrt',
    slides: [],
  },
  {
    number: 7,
    title: '7. Sinh lý hệ sinh sản',
    folderId: '1ZBN3aAJdFE8BkorT9At3wlCoQ0diA8Wt',
    folderUrl: 'https://drive.google.com/drive/folders/1ZBN3aAJdFE8BkorT9At3wlCoQ0diA8Wt',
    slides: [],
  },
  {
    number: 8,
    title: '8. Sinh lý hệ thần kinh trung ương',
    folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
    folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
    slides: [
      {
        id: 'gpsl-s8-1',
        fileId: '16cdhX817yiqcdWhMDga0YTTZ8vbMKIat',
        folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
        title: '1. Tổng quan SL-GP Hệ TKTW',
        asciiFilename: '1_Tong_quan_SL_GP_He_TKTW.pdf',
        utf8Filename: '1. Tổng quan SL-GP Hệ TKTW.pdf',
        sizeLabel: '1.6 MB',
        folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
      },
      {
        id: 'gpsl-s8-2',
        fileId: '1PE4R0T4tUkXnk79rijHIZM1_pXKc81pf',
        folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
        title: '2. Sinh lý tủy gai',
        asciiFilename: '2_Sinh_ly_tuy_gai.pdf',
        utf8Filename: '2. SINH LÝ TỦY GAI.pdf',
        sizeLabel: '1.9 MB',
        folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
      },
      {
        id: 'gpsl-s8-3',
        fileId: '1n7bO6eZv8-tlaflYOdbtR-qFAvhMq9c1',
        folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
        title: '3. Sinh lý thân não',
        asciiFilename: '3_Sinh_ly_than_nao.pdf',
        utf8Filename: '3. SINH LÝ THÂN NÃO.pdf',
        sizeLabel: '0.7 MB',
        folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
      },
      {
        id: 'gpsl-s8-4',
        fileId: '1WoNGqNEqaqE0nTWr_z9a68E_Zryy91S9',
        folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
        title: '4. Sinh lý tiểu não',
        asciiFilename: '4_Sinh_ly_tieu_nao.pdf',
        utf8Filename: '4. SINH LÝ TIỂU NÃO.pdf',
        sizeLabel: '0.8 MB',
        folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
      },
      {
        id: 'gpsl-s8-5',
        fileId: '1j6q3uonIgs9q7-ppMfT6OyWirHm7VHlm',
        folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
        title: '5. Sinh lý thần kinh thực vật',
        asciiFilename: '5_Sinh_ly_TKTV.pdf',
        utf8Filename: '5. SINH LY TKTV.pdf',
        sizeLabel: '1.5 MB',
        folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
      },
      {
        id: 'gpsl-s8-6',
        fileId: '1CalqM8dsF2_Vqu0cWZ3HqiHqVOrRHa1X',
        folderId: '16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
        title: '6. Sinh lý vỏ đại não',
        asciiFilename: '6_Sinh_ly_vo_dai_nao.pdf',
        utf8Filename: '6. SINH LÝ VỎ ĐẠI NÃO.pdf',
        sizeLabel: '1.8 MB',
        folderUrl: 'https://drive.google.com/drive/folders/16L9FXguYL7g3Fy8YEiGZ2s2oXnxyE7N0',
      },
    ],
  },
  {
    number: 9,
    title: '9. Sinh lý thần kinh cao cấp',
    folderId: '1WJFJQKySQCQIpT-7sJebd-vFAHSJdlZM',
    folderUrl: 'https://drive.google.com/drive/folders/1WJFJQKySQCQIpT-7sJebd-vFAHSJdlZM',
    slides: [
      {
        id: 'gpsl-s9-1',
        fileId: '1qdEdHcr4EsRoerbtHm4Kisejypu5z9hN',
        folderId: '1WJFJQKySQCQIpT-7sJebd-vFAHSJdlZM',
        title: 'GP - SL Hoạt động TK cấp cao',
        asciiFilename: 'GP_SL_Hoat_dong_TK_cap_cao.pdf',
        utf8Filename: 'GP_ SL Hoạt động TK cấp cao.pdf',
        sizeLabel: '5.0 MB',
        folderUrl: 'https://drive.google.com/drive/folders/1WJFJQKySQCQIpT-7sJebd-vFAHSJdlZM',
      },
    ],
  },
];

export const GPSL_SLIDES_FLAT: SlidePdfItem[] = GPSL_SLIDE_GROUPS.flatMap((g) => g.slides);
