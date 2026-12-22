export interface KstMidtermStudent {
  sbd: string;
  mssv: string;
  fullName: string;
  gender: 'Nam' | 'Nữ';
  className: string;
  room: string;
}

export interface KstMidtermRoomSummary {
  room: string;
  fromSbd: string;
  toSbd: string;
  count: number;
}

export const KST_MIDTERM_PDF =
  '/assets/aistudio/DANH_SA_CH_THI_KST_GK_HK2_NH_26-27_e73b4bcc.pdf';

export const KST_EXAM_VIOLATION_POLICY_URL =
  'https://umpedu-my.sharepoint.com/:b:/g/personal/ree_sp_ump_edu_vn/ESgJW9Cp_bhMnYgrrF7cYfEBrzXT1GTHdGqeiswuQdaGKA?e=nxqGCd';

export const KST_MIDTERM_META = {
  courseName: 'Ký sinh trùng',
  courseCode: '101600002204',
  semester: 'HK2 · Năm học 2026–2027 (Thi giữa kỳ)',
  dateLabel: '7h30 ngày 27/12/2026 (Chủ nhật)',
  location: 'Giảng đường Trường Dược (41 Đinh Tiên Hoàng, phường Sài Gòn, TP.HCM)',
  adjustReason:
    'Từ ngày 25/12 đến 29/12/2026: tổ chức kỳ thi thử Đánh giá năng lực Hội đồng Y khoa Quốc gia nên Phòng máy 3A, 3B tạm ngưng sử dụng.',
  totalStudents: 556,
};

export const KST_MIDTERM_ROOMS: KstMidtermRoomSummary[] = [
  {
    "room": "GĐ1",
    "fromSbd": "10001",
    "toSbd": "10085",
    "count": 85
  },
  {
    "room": "GĐ6",
    "fromSbd": "10086",
    "toSbd": "10150",
    "count": 65
  },
  {
    "room": "GĐ5",
    "fromSbd": "20001",
    "toSbd": "20090",
    "count": 90
  },
  {
    "room": "GĐ10",
    "fromSbd": "20091",
    "toSbd": "20134",
    "count": 44
  },
  {
    "room": "GĐ3",
    "fromSbd": "30001",
    "toSbd": "30085",
    "count": 85
  },
  {
    "room": "GĐ4",
    "fromSbd": "30086",
    "toSbd": "30124",
    "count": 39
  },
  {
    "room": "GĐ2",
    "fromSbd": "40001",
    "toSbd": "40085",
    "count": 85
  },
  {
    "room": "GĐ8",
    "fromSbd": "40086",
    "toSbd": "40148",
    "count": 63
  }
];

export const KST_MIDTERM_STUDENTS: KstMidtermStudent[] = [
  {
    "sbd": "10001",
    "mssv": "511256001",
    "fullName": "Bùi Minh Diệu Ái",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10002",
    "mssv": "511256002",
    "fullName": "Dương Nguyễn Mỹ An",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10003",
    "mssv": "511256006",
    "fullName": "Nguyễn Thúy An",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10004",
    "mssv": "511256007",
    "fullName": "Nguyễn Trần Minh An",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10005",
    "mssv": "511256010",
    "fullName": "Lâm Nguyễn Thiên Ân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10006",
    "mssv": "511256019",
    "fullName": "Lê Nguyễn Hoàng Anh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10007",
    "mssv": "511256020",
    "fullName": "Lê Nguyễn Quỳnh Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10008",
    "mssv": "511256021",
    "fullName": "Lê Trần Minh Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10009",
    "mssv": "511256024",
    "fullName": "Nguyễn Hoàng Lan Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10010",
    "mssv": "511256025",
    "fullName": "Nguyễn Lan Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10011",
    "mssv": "511256028",
    "fullName": "Nguyễn Ngọc Hà Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10012",
    "mssv": "511256031",
    "fullName": "Nguyễn Quỳnh Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10013",
    "mssv": "511256033",
    "fullName": "Nguyễn Thị Hiền Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10014",
    "mssv": "511256034",
    "fullName": "Nguyễn Trâm Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10015",
    "mssv": "511256036",
    "fullName": "Phạm Ngọc Bảo Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10016",
    "mssv": "511256037",
    "fullName": "Phạm Quỳnh Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10017",
    "mssv": "511256038",
    "fullName": "Phạm Thị Lan Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10018",
    "mssv": "511256039",
    "fullName": "Thới Lê Phương Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10019",
    "mssv": "511256040",
    "fullName": "Tô Tuyết Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10020",
    "mssv": "511256043",
    "fullName": "Võ Hà Tú Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10021",
    "mssv": "511256045",
    "fullName": "Trần Trọng Ánh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10022",
    "mssv": "511256046",
    "fullName": "Vũ Ngọc Ánh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10023",
    "mssv": "511256047",
    "fullName": "Bùi Nguyễn Hoàng Bách",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10024",
    "mssv": "511256048",
    "fullName": "Nguyễn Đăng Bách",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10025",
    "mssv": "511256049",
    "fullName": "Nguyễn Gia Bách",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10026",
    "mssv": "511256051",
    "fullName": "Đỗ Nguyên Bảo",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10027",
    "mssv": "511256052",
    "fullName": "Lương Gia Bảo",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10028",
    "mssv": "511256054",
    "fullName": "Ngô Gia Bảo",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10029",
    "mssv": "511256055",
    "fullName": "Phạm Nguyễn Thế Bảo",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10030",
    "mssv": "511256057",
    "fullName": "Trần Khánh Bình",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10031",
    "mssv": "511256063",
    "fullName": "Võ Minh Châu",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10032",
    "mssv": "511256065",
    "fullName": "Nguyễn Thị Kim Chi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10033",
    "mssv": "511256066",
    "fullName": "Trương Quỳnh Chi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10034",
    "mssv": "511256068",
    "fullName": "Lê Quốc Cường",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10035",
    "mssv": "511256069",
    "fullName": "Đặng Quốc Đại",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10036",
    "mssv": "511256072",
    "fullName": "Đặng Nguyễn Minh Đạt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10037",
    "mssv": "511256073",
    "fullName": "Dương Trọng Đạt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10038",
    "mssv": "511256074",
    "fullName": "Lê Thành Đạt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10039",
    "mssv": "511256076",
    "fullName": "Vương Châu Minh Đạt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10040",
    "mssv": "511256077",
    "fullName": "Hồ Ngọc Diễm",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10041",
    "mssv": "511256081",
    "fullName": "Trần Hỷ Đồng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10042",
    "mssv": "511256087",
    "fullName": "Lê Thị Ngọc Dung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10043",
    "mssv": "511256089",
    "fullName": "Vũ Nguyễn Thuỳ Dung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10044",
    "mssv": "511256093",
    "fullName": "Nguyễn Huỳnh Thanh Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10045",
    "mssv": "511256105",
    "fullName": "Đặng Mỹ Duyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10046",
    "mssv": "511256110",
    "fullName": "Vương Lê Thảo Duyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10047",
    "mssv": "511256111",
    "fullName": "Huỳnh Hương Giang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10048",
    "mssv": "511256112",
    "fullName": "Nguyễn Đặng Hoài Giang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10049",
    "mssv": "511256113",
    "fullName": "Nguyễn Ngô Trà Giang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10050",
    "mssv": "511256115",
    "fullName": "Lê Thái Hà",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10051",
    "mssv": "511256117",
    "fullName": "Nguyễn Thanh Hà",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10052",
    "mssv": "511256120",
    "fullName": "Quách Vũ Diệu Hạ",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10053",
    "mssv": "511256121",
    "fullName": "Nguyễn Hoàng Hải",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10054",
    "mssv": "511256122",
    "fullName": "Quách Bùi Đại Hải",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10055",
    "mssv": "511256123",
    "fullName": "Lý Gia Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10056",
    "mssv": "511256664",
    "fullName": "Lỷ Khải Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10057",
    "mssv": "511256124",
    "fullName": "Nguyễn Ngọc Bảo Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10058",
    "mssv": "511256125",
    "fullName": "Nguyễn Nhan Gia Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10059",
    "mssv": "511256127",
    "fullName": "Nguyễn Thị Ngọc Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10060",
    "mssv": "511256128",
    "fullName": "Phạm Ngọc Gia Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10061",
    "mssv": "511256129",
    "fullName": "Quách Gia Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10062",
    "mssv": "511256131",
    "fullName": "Võ Gia Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10063",
    "mssv": "511246141",
    "fullName": "Võ Thị Ngọc Hân",
    "gender": "Nữ",
    "className": "D24",
    "room": "GĐ1"
  },
  {
    "sbd": "10064",
    "mssv": "511256134",
    "fullName": "Phạm Võ Xuân Hằng",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10065",
    "mssv": "511256137",
    "fullName": "Bùi Nguyễn Anh Hào",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10066",
    "mssv": "511256138",
    "fullName": "Huỳnh Quốc Hào",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10067",
    "mssv": "511256142",
    "fullName": "Đào Ngọc Hiền",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10068",
    "mssv": "511256143",
    "fullName": "Đinh Nguyễn Thanh Hiền",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10069",
    "mssv": "511256144",
    "fullName": "Dương Thị Thanh Hiền",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10070",
    "mssv": "511256146",
    "fullName": "Nguyễn Trương Ngọc Hiển",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10071",
    "mssv": "511256147",
    "fullName": "Đoàn Khắc Hiếu",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10072",
    "mssv": "511256150",
    "fullName": "Vũ Trần Chí Hiếu",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10073",
    "mssv": "511256151",
    "fullName": "Nguyễn Quỳnh Hoa",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10074",
    "mssv": "511256164",
    "fullName": "Lê Đặng Phúc Hưng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10075",
    "mssv": "511256168",
    "fullName": "Bùi Gia Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10076",
    "mssv": "511256187",
    "fullName": "Huỳnh Triều Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10077",
    "mssv": "511256214",
    "fullName": "Trương Anh Kiệt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10078",
    "mssv": "511256234",
    "fullName": "Phạm Thái Thùy Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10079",
    "mssv": "511256241",
    "fullName": "Trần Đắc Lộc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10080",
    "mssv": "511256243",
    "fullName": "Hoàng Phi Long",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10081",
    "mssv": "511256245",
    "fullName": "Nguyễn Hoàng Long",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10082",
    "mssv": "511256251",
    "fullName": "Nguyễn Văn Mạnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10083",
    "mssv": "511256252",
    "fullName": "Nguyễn Cao Minh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10084",
    "mssv": "511256253",
    "fullName": "Nguyễn Lê Quang Minh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10085",
    "mssv": "511256255",
    "fullName": "Nguyễn Trần Gia Minh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ1"
  },
  {
    "sbd": "10086",
    "mssv": "511256259",
    "fullName": "Huỳnh Thị Kiều My",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10087",
    "mssv": "511256264",
    "fullName": "Hồ Lê Thái Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10088",
    "mssv": "511256265",
    "fullName": "Ngô Minh Bảo Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10089",
    "mssv": "511256266",
    "fullName": "Nguyễn Bảo Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10090",
    "mssv": "511256270",
    "fullName": "Nguyễn Thu Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10091",
    "mssv": "511256277",
    "fullName": "Phạm Trần Phương Nghi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10092",
    "mssv": "511256289",
    "fullName": "Nguyễn Hoàng Khánh Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10093",
    "mssv": "511256304",
    "fullName": "Ngô Thanh Nhàn",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10094",
    "mssv": "511256308",
    "fullName": "Lê Thanh Nhân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10095",
    "mssv": "511256309",
    "fullName": "Nguyễn Thị Thanh Nhân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10096",
    "mssv": "511256312",
    "fullName": "Đặng Châu Minh Nhật",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10097",
    "mssv": "511256313",
    "fullName": "Đinh Kim Nhật",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10098",
    "mssv": "511256316",
    "fullName": "Trương Thị Hồng Nhật",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10099",
    "mssv": "511256317",
    "fullName": "Bùi Thị Ngọc Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10100",
    "mssv": "511256329",
    "fullName": "Nguyễn Quỳnh Tuyết Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10101",
    "mssv": "511256332",
    "fullName": "Phùng Bảo Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10102",
    "mssv": "511246369",
    "fullName": "Trần Minh Nhựt",
    "gender": "Nam",
    "className": "D24",
    "room": "GĐ6"
  },
  {
    "sbd": "10103",
    "mssv": "511256364",
    "fullName": "Bá Nữ Phú Phong",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10104",
    "mssv": "511256365",
    "fullName": "Lưu Hải Phong",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10105",
    "mssv": "511256368",
    "fullName": "Nguyễn Vũ Quốc Phong",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10106",
    "mssv": "511256369",
    "fullName": "Cao Việt Phú",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10107",
    "mssv": "511256370",
    "fullName": "Nguyễn Hoàng Thiên Phú",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10108",
    "mssv": "511256371",
    "fullName": "Nguyễn Phan Thanh Phú",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10109",
    "mssv": "511256373",
    "fullName": "Dương Diệu Phúc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10110",
    "mssv": "511256374",
    "fullName": "Lâm Trần Bảo Phúc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10111",
    "mssv": "511256375",
    "fullName": "Lê Vũ Hoàng Phúc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10112",
    "mssv": "511256384",
    "fullName": "Bùi Bích Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10113",
    "mssv": "511256385",
    "fullName": "Bùi Mai Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10114",
    "mssv": "511256387",
    "fullName": "Đoàn Thị Yến Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10115",
    "mssv": "511256391",
    "fullName": "Nguyễn Trần Minh Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10116",
    "mssv": "511256394",
    "fullName": "Vũ Thị Bách Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10117",
    "mssv": "511256397",
    "fullName": "Phạm Bùi Hoàng Quân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10118",
    "mssv": "511256398",
    "fullName": "Trần Hoàng Uyển Quân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10119",
    "mssv": "511256403",
    "fullName": "Văng Công Quý",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10120",
    "mssv": "511256404",
    "fullName": "Đào Thị Tố Quyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10121",
    "mssv": "511256405",
    "fullName": "Đỗ Quyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10122",
    "mssv": "511256406",
    "fullName": "Nguyễn Huyền Quyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10123",
    "mssv": "511256407",
    "fullName": "Đặng Thanh Trúc Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10124",
    "mssv": "511256408",
    "fullName": "Lê Đặng Mỹ Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10125",
    "mssv": "511256410",
    "fullName": "Nguyễn Lê Trúc Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10126",
    "mssv": "511256411",
    "fullName": "Nguyễn Trần Khánh Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10127",
    "mssv": "511256413",
    "fullName": "Trần Ngọc Như Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10128",
    "mssv": "511256414",
    "fullName": "Trần Phương Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10129",
    "mssv": "511256415",
    "fullName": "Lý Bảo San",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10130",
    "mssv": "511256416",
    "fullName": "Nguyễn Thu Sang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10131",
    "mssv": "511256417",
    "fullName": "Lý Hữu Sáng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10132",
    "mssv": "511256418",
    "fullName": "Nguyễn Thị Sen",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10133",
    "mssv": "511256420",
    "fullName": "Lê Ngô Anh Tài",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10134",
    "mssv": "511256424",
    "fullName": "Huỳnh Nguyễn Anh Thái",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10135",
    "mssv": "511256438",
    "fullName": "Liên Đức Thành",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10136",
    "mssv": "511256470",
    "fullName": "Hà Ngọc Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10137",
    "mssv": "511256476",
    "fullName": "Nguyễn Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10138",
    "mssv": "511256483",
    "fullName": "Phan Thị Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10139",
    "mssv": "511256484",
    "fullName": "Phùng Duy Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10140",
    "mssv": "511256490",
    "fullName": "Phạm Ngọc Thúy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10141",
    "mssv": "511256495",
    "fullName": "Phan Nguyễn Minh Thy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10142",
    "mssv": "511256527",
    "fullName": "Phạm Thị Thùy Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10143",
    "mssv": "511256531",
    "fullName": "Nguyễn Văn Phước Trí",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10144",
    "mssv": "511256552",
    "fullName": "Lê Cẩm Tú",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10145",
    "mssv": "511256577",
    "fullName": "Trương Thành Vinh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10146",
    "mssv": "511256581",
    "fullName": "Nguyễn Bảo Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10147",
    "mssv": "511256584",
    "fullName": "Nguyễn Khánh Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10148",
    "mssv": "511256585",
    "fullName": "Nguyễn Lê Bảo Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10149",
    "mssv": "511256588",
    "fullName": "Nguyễn Trần Thảo Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "10150",
    "mssv": "511256596",
    "fullName": "Nguyễn Phạm Như Ý",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ6"
  },
  {
    "sbd": "20001",
    "mssv": "511236048",
    "fullName": "Phạm Vũ Bảo",
    "gender": "Nam",
    "className": "D24",
    "room": "GĐ5"
  },
  {
    "sbd": "20002",
    "mssv": "511256067",
    "fullName": "Đinh Thái Công",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20003",
    "mssv": "511256075",
    "fullName": "Lưu Thành Đạt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20004",
    "mssv": "511216086",
    "fullName": "Phan Lâm Mỹ Dung",
    "gender": "Nữ",
    "className": "D21",
    "room": "GĐ5"
  },
  {
    "sbd": "20005",
    "mssv": "511256090",
    "fullName": "Hoàng Lê Tiến Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20006",
    "mssv": "511256114",
    "fullName": "Nguyễn Đức Giàu",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20007",
    "mssv": "511246125",
    "fullName": "Nguyễn Thanh Hải",
    "gender": "Nam",
    "className": "D24",
    "room": "GĐ5"
  },
  {
    "sbd": "20008",
    "mssv": "511256126",
    "fullName": "Nguyễn Thái Gia Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20009",
    "mssv": "511256133",
    "fullName": "Nguyễn Thị Thúy Hằng",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20010",
    "mssv": "511256136",
    "fullName": "Phan Thị Kiều Hạnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20011",
    "mssv": "511256141",
    "fullName": "Nguyễn Phước Hậu",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20012",
    "mssv": "511256149",
    "fullName": "Ninh Duy Hiếu",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20013",
    "mssv": "511256153",
    "fullName": "Đồng Minh Hoàng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20014",
    "mssv": "511256154",
    "fullName": "Lâm Khánh Hoàng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20015",
    "mssv": "511256155",
    "fullName": "Phạm Huy Hoàng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20016",
    "mssv": "511256156",
    "fullName": "Võ Hồng Hoàng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20017",
    "mssv": "511256157",
    "fullName": "Nguyễn Thái Học",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20018",
    "mssv": "511256159",
    "fullName": "Nguyễn Đức Huân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20019",
    "mssv": "511256161",
    "fullName": "Dương Chánh Hùng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20020",
    "mssv": "511256162",
    "fullName": "Đặng Minh Hưng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20021",
    "mssv": "511256163",
    "fullName": "Lâm Thế Hưng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20022",
    "mssv": "511256165",
    "fullName": "Nguyễn Tấn Hưng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20023",
    "mssv": "511256166",
    "fullName": "Đặng Quỳnh Hương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20024",
    "mssv": "511256169",
    "fullName": "Cao Quan Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20025",
    "mssv": "511256170",
    "fullName": "Đinh Gia Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20026",
    "mssv": "511256171",
    "fullName": "Đỗ Gia Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20027",
    "mssv": "511256172",
    "fullName": "Hồ Nguyễn Quang Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20028",
    "mssv": "511256173",
    "fullName": "Nguyễn Anh Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20029",
    "mssv": "511256177",
    "fullName": "Nguyễn Nhật Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20030",
    "mssv": "511256178",
    "fullName": "Phạm Bảo Khánh Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20031",
    "mssv": "511256179",
    "fullName": "Tôn Thất Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20032",
    "mssv": "511256180",
    "fullName": "Tống Gia Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20033",
    "mssv": "511256181",
    "fullName": "Vòng Thế Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20034",
    "mssv": "511256183",
    "fullName": "Đoàn Ngọc Huyền",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20035",
    "mssv": "511256184",
    "fullName": "Đỗ Lê Kha",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20036",
    "mssv": "511256186",
    "fullName": "Hồ Minh Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20037",
    "mssv": "511256188",
    "fullName": "Lê Minh Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20038",
    "mssv": "511256190",
    "fullName": "Nguyễn Phúc Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20039",
    "mssv": "511256191",
    "fullName": "Nguyễn Phúc An Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20040",
    "mssv": "511256192",
    "fullName": "Trần An Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20041",
    "mssv": "511256193",
    "fullName": "Trương Nam Khang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20042",
    "mssv": "511256195",
    "fullName": "Võ Ngọc Phương Khanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20043",
    "mssv": "511256197",
    "fullName": "Hồ Đăng Khánh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20044",
    "mssv": "511256198",
    "fullName": "Nguyễn Phan Bảo Khánh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20045",
    "mssv": "511256200",
    "fullName": "Huỳnh Thanh Khiết",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20046",
    "mssv": "511256201",
    "fullName": "Đinh Phan Trọng Khoa",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20047",
    "mssv": "511256203",
    "fullName": "Lê Đăng Khoa",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20048",
    "mssv": "511256204",
    "fullName": "Lê Trang Đăng Khoa",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20049",
    "mssv": "511256205",
    "fullName": "Trần Hữu Khoa",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20050",
    "mssv": "511256206",
    "fullName": "Huỳnh Công Khôi",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20051",
    "mssv": "511256207",
    "fullName": "Lê Nguyễn Mai Khôi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20052",
    "mssv": "511256208",
    "fullName": "Phan Lê Minh Khôi",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20053",
    "mssv": "511256210",
    "fullName": "Phan Ngọc Minh Khuê",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20054",
    "mssv": "511256211",
    "fullName": "Võ Nhật Minh Khuê",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20055",
    "mssv": "511256212",
    "fullName": "Nguyễn Anh Kiệt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20056",
    "mssv": "511256213",
    "fullName": "Tô Tuấn Kiệt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20057",
    "mssv": "511256215",
    "fullName": "Trần Thiên Kim",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20058",
    "mssv": "511256216",
    "fullName": "Huỳnh Kỷ Lam",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20059",
    "mssv": "511256217",
    "fullName": "Nguyễn Hoàng Duy Lam",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20060",
    "mssv": "511256218",
    "fullName": "Đỗ Lương Trường Lâm",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20061",
    "mssv": "511256220",
    "fullName": "Lê Thị Mai Lan",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20062",
    "mssv": "511256221",
    "fullName": "Nguyễn Tâm Lan",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20063",
    "mssv": "511256222",
    "fullName": "Đinh Thanh Liêm",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20064",
    "mssv": "511256223",
    "fullName": "Điệp Vũ Như Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20065",
    "mssv": "511256224",
    "fullName": "Đỗ Khánh Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20066",
    "mssv": "511256225",
    "fullName": "Hồ Ngọc Thúy Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20067",
    "mssv": "511256226",
    "fullName": "Huỳnh Nhật Linh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20068",
    "mssv": "511256227",
    "fullName": "Lê Thùy Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20069",
    "mssv": "511256228",
    "fullName": "Nguyễn Lưu Gia Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20070",
    "mssv": "511256229",
    "fullName": "Nguyễn Ngọc Mai Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20071",
    "mssv": "511256230",
    "fullName": "Nguyễn Thị Mai Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20072",
    "mssv": "511256231",
    "fullName": "Nguyễn Trần Hải Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20073",
    "mssv": "511256232",
    "fullName": "Nguyễn Vũ Diệu Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20074",
    "mssv": "511256233",
    "fullName": "Phạm Lê Thùy Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20075",
    "mssv": "511256235",
    "fullName": "Phạm Thị Mỹ Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20076",
    "mssv": "511256236",
    "fullName": "Phạm Yến Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20077",
    "mssv": "511256237",
    "fullName": "Tăng Huyền Bảo Linh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20078",
    "mssv": "511256240",
    "fullName": "Dương Thiên Lộc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20079",
    "mssv": "511256242",
    "fullName": "Trần Tấn Lợi",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20080",
    "mssv": "511256244",
    "fullName": "Ngô Văn Long",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20081",
    "mssv": "511256246",
    "fullName": "Trần Hoàng Long",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20082",
    "mssv": "511256248",
    "fullName": "Trần Ngọc Như Mai",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20083",
    "mssv": "511256249",
    "fullName": "Nguyễn Vũ Triệu Mẫn",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20084",
    "mssv": "511256256",
    "fullName": "Phạm Nhất Minh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20085",
    "mssv": "511256258",
    "fullName": "Trương Nguyễn Phương Minh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20086",
    "mssv": "511256260",
    "fullName": "Lê Hà My",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20087",
    "mssv": "511256263",
    "fullName": "Nguyễn Hữu Nên",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20088",
    "mssv": "511256272",
    "fullName": "Trịnh Kim Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20089",
    "mssv": "511256273",
    "fullName": "Trương Kim Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20090",
    "mssv": "511256275",
    "fullName": "Nguyễn Đức Gia Nghi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ5"
  },
  {
    "sbd": "20091",
    "mssv": "511256276",
    "fullName": "Nguyễn Trần Bảo Nghi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20092",
    "mssv": "511256281",
    "fullName": "Hoàng Bảo Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20093",
    "mssv": "511256282",
    "fullName": "Lai Bùi Bảo Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20094",
    "mssv": "511256283",
    "fullName": "Lê Nguyễn Phương Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20095",
    "mssv": "511256284",
    "fullName": "Lê Thanh Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20096",
    "mssv": "511256285",
    "fullName": "Lê Thị Ánh Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20097",
    "mssv": "511256286",
    "fullName": "Lê Thụy Khánh Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20098",
    "mssv": "511256287",
    "fullName": "Lương Thị Yến Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20099",
    "mssv": "511256288",
    "fullName": "Nguyễn Bích Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20100",
    "mssv": "511256290",
    "fullName": "Nguyễn Hoàng Minh Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20101",
    "mssv": "511256292",
    "fullName": "Phan Kim Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20102",
    "mssv": "511256293",
    "fullName": "Phùng Khánh Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20103",
    "mssv": "511256294",
    "fullName": "Trần Hồng Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20104",
    "mssv": "511256296",
    "fullName": "Hà Tố Nguyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20105",
    "mssv": "511256297",
    "fullName": "Lê Đăng Hoàng Nguyên",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20106",
    "mssv": "511256298",
    "fullName": "Nguyễn Đỗ Thảo Nguyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20107",
    "mssv": "511256299",
    "fullName": "Nguyễn Nhật Thảo Nguyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20108",
    "mssv": "511256300",
    "fullName": "Võ Thị Thảo Nguyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20109",
    "mssv": "511256301",
    "fullName": "Vũ Thảo Nguyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20110",
    "mssv": "511256302",
    "fullName": "Nguyễn Lê Nguyễn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20111",
    "mssv": "511196332",
    "fullName": "Lầu Thanh Nhã",
    "gender": "Nữ",
    "className": "D22",
    "room": "GĐ10"
  },
  {
    "sbd": "20112",
    "mssv": "511256311",
    "fullName": "Trương Thiện Nhân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20113",
    "mssv": "511256344",
    "fullName": "Phùng Hải Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20114",
    "mssv": "511246370",
    "fullName": "Lê Trần Hải Ninh",
    "gender": "Nam",
    "className": "D24",
    "room": "GĐ10"
  },
  {
    "sbd": "20115",
    "mssv": "511256354",
    "fullName": "Huỳnh Tấn Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20116",
    "mssv": "511256358",
    "fullName": "Nguyễn Tường Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20117",
    "mssv": "511256376",
    "fullName": "Nguyễn Bảo Phúc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20118",
    "mssv": "511246394",
    "fullName": "Nguyễn Mai Phương",
    "gender": "Nữ",
    "className": "D24",
    "room": "GĐ10"
  },
  {
    "sbd": "20119",
    "mssv": "511256396",
    "fullName": "Nguyễn Văn Quân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20120",
    "mssv": "511246434",
    "fullName": "Huỳnh Quốc Thanh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20121",
    "mssv": "511256442",
    "fullName": "Trương Kiến Thành",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20122",
    "mssv": "511256464",
    "fullName": "Lê Minh Nhật Thống",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20123",
    "mssv": "511256465",
    "fullName": "Cao Minh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20124",
    "mssv": "511256468",
    "fullName": "Đỗ Hồng Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20125",
    "mssv": "511256471",
    "fullName": "Huỳnh Hoàng Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20126",
    "mssv": "511256494",
    "fullName": "Nguyễn Lê Anh Thy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20127",
    "mssv": "511256502",
    "fullName": "Trần Cao Tiến",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20128",
    "mssv": "511256522",
    "fullName": "Đỗ Trần Phương Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20129",
    "mssv": "511256532",
    "fullName": "Phan Đức Trí",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20130",
    "mssv": "511256538",
    "fullName": "Nguyễn Lê Phương Trinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20131",
    "mssv": "511256545",
    "fullName": "Nguyễn Thành Trung",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20132",
    "mssv": "511226547",
    "fullName": "Lê Văn Nguyên Tú",
    "gender": "Nam",
    "className": "D22",
    "room": "GĐ10"
  },
  {
    "sbd": "20133",
    "mssv": "511256565",
    "fullName": "Bùi Lê Thanh Vân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "20134",
    "mssv": "511256567",
    "fullName": "Nguyễn Thị Thùy Vân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ10"
  },
  {
    "sbd": "30001",
    "mssv": "511256003",
    "fullName": "Hà Phước Gia An",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30002",
    "mssv": "511256004",
    "fullName": "Lê Nguyễn Hồng An",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30003",
    "mssv": "511256005",
    "fullName": "Nguyễn Ngọc Dân An",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30004",
    "mssv": "511256008",
    "fullName": "Nguyễn Việt Khánh An",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30005",
    "mssv": "511256009",
    "fullName": "Phạm Quang Tuấn An",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30006",
    "mssv": "511256011",
    "fullName": "Nguyễn Hoàng Ân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30007",
    "mssv": "511246014",
    "fullName": "Vũ Trần Thiên Ân",
    "gender": "Nam",
    "className": "D24",
    "room": "GĐ3"
  },
  {
    "sbd": "30008",
    "mssv": "511256012",
    "fullName": "Bùi Thị Mai Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30009",
    "mssv": "511256015",
    "fullName": "Dương Mỹ Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30010",
    "mssv": "511256016",
    "fullName": "Hoàng Ngọc Vân Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30011",
    "mssv": "511256017",
    "fullName": "Huỳnh Phương Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30012",
    "mssv": "511256018",
    "fullName": "Lê Lan Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30013",
    "mssv": "511256023",
    "fullName": "Nguyễn Cao Đức Anh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30014",
    "mssv": "511256026",
    "fullName": "Nguyễn Minh Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30015",
    "mssv": "511256027",
    "fullName": "Nguyễn Ngô Kim Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30016",
    "mssv": "511256029",
    "fullName": "Nguyễn Ngọc Trâm Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30017",
    "mssv": "511256032",
    "fullName": "Nguyễn Quỳnh Trâm Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30018",
    "mssv": "511256053",
    "fullName": "Mai Thiên Bảo",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30019",
    "mssv": "511256056",
    "fullName": "Trần Gia Bảo",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30020",
    "mssv": "511256059",
    "fullName": "Nguyễn Ngọc Minh Châu",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30021",
    "mssv": "511256060",
    "fullName": "Nguyễn Như Minh Châu",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30022",
    "mssv": "511256061",
    "fullName": "Phan Ngọc Minh Châu",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30023",
    "mssv": "511256062",
    "fullName": "Phan Nguyễn Ngọc Châu",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30024",
    "mssv": "511256070",
    "fullName": "Hồ Thị Thanh Danh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30025",
    "mssv": "511256071",
    "fullName": "Trịnh Công Danh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30026",
    "mssv": "511226073",
    "fullName": "Dương Quốc Đạt",
    "gender": "Nam",
    "className": "D22",
    "room": "GĐ3"
  },
  {
    "sbd": "30027",
    "mssv": "511256109",
    "fullName": "Trần Nguyễn Mỹ Duyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30028",
    "mssv": "511256119",
    "fullName": "Vũ Nam Hà",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30029",
    "mssv": "511256132",
    "fullName": "Vương Ngọc Hân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30030",
    "mssv": "511256135",
    "fullName": "Nguyễn Thị Hồng Hạnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30031",
    "mssv": "511256152",
    "fullName": "Phạm Phú Hòa",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30032",
    "mssv": "511256160",
    "fullName": "Trần Thị Thu Huệ",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30033",
    "mssv": "511256167",
    "fullName": "Bùi Đức Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30034",
    "mssv": "511256176",
    "fullName": "Nguyễn Minh Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30035",
    "mssv": "511256182",
    "fullName": "Đỗ Thái Thanh Huyền",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30036",
    "mssv": "511216188",
    "fullName": "Phạm Trần Nguyên Khánh",
    "gender": "Nam",
    "className": "D21",
    "room": "GĐ3"
  },
  {
    "sbd": "30037",
    "mssv": "511246218",
    "fullName": "Thái Hồng Khuyến",
    "gender": "Nữ",
    "className": "D24",
    "room": "GĐ3"
  },
  {
    "sbd": "30038",
    "mssv": "511226202",
    "fullName": "Lê Hoàng Lan",
    "gender": "Nữ",
    "className": "D22",
    "room": "GĐ3"
  },
  {
    "sbd": "30039",
    "mssv": "511246263",
    "fullName": "Lê Phú Lộc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30040",
    "mssv": "511256247",
    "fullName": "Bùi Chí Mai",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30041",
    "mssv": "511256250",
    "fullName": "Hà Trọng Mạnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30042",
    "mssv": "511256257",
    "fullName": "Phan Tuệ Minh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30043",
    "mssv": "511256262",
    "fullName": "Phan Thành Nam",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30044",
    "mssv": "511256267",
    "fullName": "Nguyễn Ngọc Kim Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30045",
    "mssv": "511256268",
    "fullName": "Nguyễn Thị Kim Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30046",
    "mssv": "511256269",
    "fullName": "Nguyễn Thị Thu Ngân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30047",
    "mssv": "511256274",
    "fullName": "Bùi Nguyễn Đông Nghi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30048",
    "mssv": "511256291",
    "fullName": "Phạm Phương Ngọc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30049",
    "mssv": "511256303",
    "fullName": "Đỗ Thị Ánh Nguyệt",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30050",
    "mssv": "511256305",
    "fullName": "Trương Ngọc Nhàn",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30051",
    "mssv": "511256306",
    "fullName": "Lê Hoàng Phúc Nhân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30052",
    "mssv": "511256307",
    "fullName": "Lê Huỳnh Trung Nhân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30053",
    "mssv": "511256314",
    "fullName": "Đoàn Nguyễn Minh Nhật",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30054",
    "mssv": "511256318",
    "fullName": "Đặng Thái Quỳnh Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30055",
    "mssv": "511256319",
    "fullName": "Đoàn Bảo Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30056",
    "mssv": "511256321",
    "fullName": "Hà Minh Ngọc Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30057",
    "mssv": "511256322",
    "fullName": "Huỳnh Tuyết Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30058",
    "mssv": "511256323",
    "fullName": "Lê Ngọc Phương Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30059",
    "mssv": "511256324",
    "fullName": "Lê Yến Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30060",
    "mssv": "511256325",
    "fullName": "Ma Hoàng Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30061",
    "mssv": "511256327",
    "fullName": "Nguyễn Đỗ Phương Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30062",
    "mssv": "511256328",
    "fullName": "Nguyễn Phương Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30063",
    "mssv": "511256330",
    "fullName": "Nguyễn Thị Tuyết Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30064",
    "mssv": "511256333",
    "fullName": "Tô Nữ Yến Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30065",
    "mssv": "511256334",
    "fullName": "Trần Hồ Yến Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30066",
    "mssv": "511256338",
    "fullName": "Lê Quỳnh Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30067",
    "mssv": "511256345",
    "fullName": "Trần Ngọc Tuyết Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30068",
    "mssv": "511256349",
    "fullName": "Nguyễn Thị Nhung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30069",
    "mssv": "511256351",
    "fullName": "Thái Hoàng Phong Nhựt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30070",
    "mssv": "511256353",
    "fullName": "Nguyễn Thị Kim Oanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30071",
    "mssv": "511256355",
    "fullName": "Lâm Vĩnh Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30072",
    "mssv": "511256356",
    "fullName": "Nguyễn Thiên Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30073",
    "mssv": "511256359",
    "fullName": "Phạm Lưu Tấn Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30074",
    "mssv": "511256361",
    "fullName": "Võ Tuấn Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30075",
    "mssv": "511256362",
    "fullName": "Nguyễn Nhựt Phi",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30076",
    "mssv": "511256366",
    "fullName": "Nguyễn Huy Phong",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30077",
    "mssv": "511256367",
    "fullName": "Nguyễn Thanh Phong",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30078",
    "mssv": "511256372",
    "fullName": "Nguyễn Vĩnh Phú",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30079",
    "mssv": "511256377",
    "fullName": "Nguyễn Thiên Phúc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30080",
    "mssv": "511256379",
    "fullName": "Trần Minh Phúc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30081",
    "mssv": "511256381",
    "fullName": "Trương Vạn Phúc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30082",
    "mssv": "511256383",
    "fullName": "Phạm Vạn Phước",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30083",
    "mssv": "511256388",
    "fullName": "Lê Hà Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30084",
    "mssv": "511256395",
    "fullName": "Bùi Tường Quân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30085",
    "mssv": "511256400",
    "fullName": "Nguyễn Vinh Quang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ3"
  },
  {
    "sbd": "30086",
    "mssv": "511256401",
    "fullName": "Phan Minh Quang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30087",
    "mssv": "511256409",
    "fullName": "Mai Trúc Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30088",
    "mssv": "511256412",
    "fullName": "Phạm Ngọc Như Quỳnh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30089",
    "mssv": "511256419",
    "fullName": "Nguyễn Hoàng Sơn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30090",
    "mssv": "511256421",
    "fullName": "Trần Kính Tài",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30091",
    "mssv": "511256422",
    "fullName": "Bùi Nhật Tân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30092",
    "mssv": "511256423",
    "fullName": "Đào Duy Tân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30093",
    "mssv": "511256425",
    "fullName": "Tạ Thành Thái",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30094",
    "mssv": "511256426",
    "fullName": "Lê Việt Thắng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30095",
    "mssv": "511256427",
    "fullName": "Nguyễn Cao Thắng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30096",
    "mssv": "511256428",
    "fullName": "Nguyễn Quang Thắng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30097",
    "mssv": "511256429",
    "fullName": "Nguyễn Đan Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30098",
    "mssv": "511256430",
    "fullName": "Nguyễn Kim Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30099",
    "mssv": "511256432",
    "fullName": "Nguyễn Thị Tâm Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30100",
    "mssv": "511256434",
    "fullName": "Tô Hải Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30101",
    "mssv": "511256435",
    "fullName": "Trần Lê Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30102",
    "mssv": "511256436",
    "fullName": "Trần Thiên Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30103",
    "mssv": "511256439",
    "fullName": "Lương Lê Chí Thành",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30104",
    "mssv": "511256450",
    "fullName": "Trần Thị Thanh Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30105",
    "mssv": "511256452",
    "fullName": "Đỗ Hoàng Thiện",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30106",
    "mssv": "511256463",
    "fullName": "Đặng Nữ Kim Thoa",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30107",
    "mssv": "511256475",
    "fullName": "Mai Ngọc Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30108",
    "mssv": "511226463",
    "fullName": "Nguyễn Thị Minh Thư",
    "gender": "Nữ",
    "className": "D22",
    "room": "GĐ4"
  },
  {
    "sbd": "30109",
    "mssv": "511256482",
    "fullName": "Phạm Lê Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30110",
    "mssv": "511256501",
    "fullName": "Nguyễn Hùng Tiến",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30111",
    "mssv": "511226502",
    "fullName": "Lê Minh Toàn",
    "gender": "Nam",
    "className": "D22",
    "room": "GĐ4"
  },
  {
    "sbd": "30112",
    "mssv": "511256513",
    "fullName": "Lê Trần Bảo Trâm",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30113",
    "mssv": "511246513",
    "fullName": "Nguyễn Khánh Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30114",
    "mssv": "511246516",
    "fullName": "Nguyễn Thị Thu Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30115",
    "mssv": "511256541",
    "fullName": "Đỗ Nguyễn Thanh Trúc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30116",
    "mssv": "511256542",
    "fullName": "Phạm Thị Ngân Trúc",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30117",
    "mssv": "511216555",
    "fullName": "Nguyễn Thái Tuấn",
    "gender": "Nam",
    "className": "D22",
    "room": "GĐ4"
  },
  {
    "sbd": "30118",
    "mssv": "511196567",
    "fullName": "Bùi Thanh Vân",
    "gender": "Nữ",
    "className": "D20",
    "room": "GĐ4"
  },
  {
    "sbd": "30119",
    "mssv": "511246555",
    "fullName": "Vũ Thị Tuyết Vi",
    "gender": "Nữ",
    "className": "D24",
    "room": "GĐ4"
  },
  {
    "sbd": "30120",
    "mssv": "511246560",
    "fullName": "Mai Thế Vinh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30121",
    "mssv": "511256583",
    "fullName": "Nguyễn Huỳnh Nhật Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30122",
    "mssv": "511256591",
    "fullName": "Trần Ngọc Khởi Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30123",
    "mssv": "511256594",
    "fullName": "Lưu Bình Vỹ",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "30124",
    "mssv": "511256595",
    "fullName": "La Ngọc Ý",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ4"
  },
  {
    "sbd": "40001",
    "mssv": "511226016",
    "fullName": "Huỳnh Minh Anh",
    "gender": "Nữ",
    "className": "D22",
    "room": "GĐ2"
  },
  {
    "sbd": "40002",
    "mssv": "511226021",
    "fullName": "Nguyễn Bảo Vân Anh",
    "gender": "Nữ",
    "className": "D22",
    "room": "GĐ2"
  },
  {
    "sbd": "40003",
    "mssv": "511256041",
    "fullName": "Trần Hồng Anh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40004",
    "mssv": "511256078",
    "fullName": "Nguyễn Thị Ngọc Diệp",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40005",
    "mssv": "511256079",
    "fullName": "Lê Bá Khánh Đoan",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40006",
    "mssv": "511256080",
    "fullName": "Lê Quỳnh Thảo Đoan",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40007",
    "mssv": "511256082",
    "fullName": "Nguyễn Cát Hải Du",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40008",
    "mssv": "511256083",
    "fullName": "Phạm Trí Đức",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40009",
    "mssv": "511256084",
    "fullName": "Tăng Phúc Đức",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40010",
    "mssv": "511256085",
    "fullName": "Hoàng Ngọc Phương Dung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40011",
    "mssv": "511256086",
    "fullName": "Lâm Kim Dung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40012",
    "mssv": "511256091",
    "fullName": "Huỳnh Tấn Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40013",
    "mssv": "511256092",
    "fullName": "Nguyễn Chí Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40014",
    "mssv": "511256094",
    "fullName": "Nguyễn Mạnh Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40015",
    "mssv": "511256095",
    "fullName": "Nguyễn Tấn Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40016",
    "mssv": "511256097",
    "fullName": "Phạm Minh Dũng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40017",
    "mssv": "511256098",
    "fullName": "Nguyễn Đình Dương",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40018",
    "mssv": "511256099",
    "fullName": "Phan Ánh Dương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40019",
    "mssv": "511256101",
    "fullName": "Nguyễn Minh Duy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40020",
    "mssv": "511256102",
    "fullName": "Nguyễn Minh Duy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40021",
    "mssv": "511256103",
    "fullName": "Trần Phương Duy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40022",
    "mssv": "511256104",
    "fullName": "Trương Minh Duy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40023",
    "mssv": "511256106",
    "fullName": "Nguyễn Cao Kỳ Duyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40024",
    "mssv": "511256107",
    "fullName": "Nguyễn Thị Mỹ Duyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40025",
    "mssv": "511256175",
    "fullName": "Nguyễn Hùng Huy",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40026",
    "mssv": "511236310",
    "fullName": "Phạm Thành Nguyên",
    "gender": "Nam",
    "className": "D24",
    "room": "GĐ2"
  },
  {
    "sbd": "40027",
    "mssv": "511256310",
    "fullName": "Phan Trọng Nhân",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40028",
    "mssv": "511256320",
    "fullName": "Hà Hồng Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40029",
    "mssv": "511256331",
    "fullName": "Phạm Phương Nhi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40030",
    "mssv": "511256335",
    "fullName": "Bùi Lê Quỳnh Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40031",
    "mssv": "511256336",
    "fullName": "Lại Hoàng Yến Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40032",
    "mssv": "511256337",
    "fullName": "Lê Nguyễn Uyên Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40033",
    "mssv": "511256341",
    "fullName": "Nguyễn Thị Quỳnh Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40034",
    "mssv": "511256342",
    "fullName": "Nguyễn Thị Vân Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40035",
    "mssv": "511256343",
    "fullName": "Phan Thị Quỳnh Như",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40036",
    "mssv": "511256347",
    "fullName": "Đỗ Cẩm Nhung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40037",
    "mssv": "511256348",
    "fullName": "Nguyễn Thị Nhung",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40038",
    "mssv": "511256360",
    "fullName": "Thái Hồng Phát",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40039",
    "mssv": "511256378",
    "fullName": "Phan Thanh Phúc",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40040",
    "mssv": "511256386",
    "fullName": "Đặng Mai Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40041",
    "mssv": "511256390",
    "fullName": "Nguyễn Thị Hoài Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40042",
    "mssv": "511256393",
    "fullName": "Trần Thị Thu Phương",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40043",
    "mssv": "511256399",
    "fullName": "Nguyễn Minh Quang",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40044",
    "mssv": "511256402",
    "fullName": "Nguyễn Ngọc Quý",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40045",
    "mssv": "511256437",
    "fullName": "Trang Ngọc Đan Thanh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40046",
    "mssv": "511256443",
    "fullName": "Đỗ Phương Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40047",
    "mssv": "511256444",
    "fullName": "Dương Nguyễn Bích Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40048",
    "mssv": "511256445",
    "fullName": "Hoàng Ngọc Phương Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40049",
    "mssv": "511256446",
    "fullName": "Nguyễn Phương Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40050",
    "mssv": "511256447",
    "fullName": "Phan Gia Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40051",
    "mssv": "511256448",
    "fullName": "Phan Nguyễn Như Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40052",
    "mssv": "511256665",
    "fullName": "Trần Phương Thảo",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40053",
    "mssv": "511256453",
    "fullName": "Lê Vũ Tâm Thiện",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40054",
    "mssv": "511256454",
    "fullName": "Lưu Khánh Thiện",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40055",
    "mssv": "511256455",
    "fullName": "Nguyễn Ngọc Thiện",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40056",
    "mssv": "511256456",
    "fullName": "Nguyễn Thanh Thiện",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40057",
    "mssv": "511256457",
    "fullName": "Võ Đức Thiện",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40058",
    "mssv": "511256458",
    "fullName": "Ngô Phú Hưng Thịnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40059",
    "mssv": "511256459",
    "fullName": "Nguyễn Phúc Thịnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40060",
    "mssv": "511256460",
    "fullName": "Trần Văn Thịnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40061",
    "mssv": "511256461",
    "fullName": "Trương Phúc Thịnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40062",
    "mssv": "511256462",
    "fullName": "Võ Quốc Trường Thịnh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40063",
    "mssv": "511256466",
    "fullName": "Đặng Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40064",
    "mssv": "511256469",
    "fullName": "Đỗ Ngọc Minh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40065",
    "mssv": "511256474",
    "fullName": "Lê Phúc Minh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40066",
    "mssv": "511256477",
    "fullName": "Nguyễn Hoàng Minh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40067",
    "mssv": "511256478",
    "fullName": "Nguyễn Ngọc Minh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40068",
    "mssv": "511256479",
    "fullName": "Nguyễn Thị Minh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40069",
    "mssv": "511256480",
    "fullName": "Phạm Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40070",
    "mssv": "511256481",
    "fullName": "Phạm Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40071",
    "mssv": "511256485",
    "fullName": "Trần Anh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40072",
    "mssv": "511256486",
    "fullName": "Trần Tuệ Khánh Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40073",
    "mssv": "511256487",
    "fullName": "Võ Lê Hoàng Ngọc Thư",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40074",
    "mssv": "511256488",
    "fullName": "Phan Thanh Hoàng Thục",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40075",
    "mssv": "511256489",
    "fullName": "Ngô Minh Thúy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40076",
    "mssv": "511256491",
    "fullName": "Trần Lê Như Thùy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40077",
    "mssv": "511256493",
    "fullName": "Bùi Nhã Thy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40078",
    "mssv": "511256496",
    "fullName": "Trần Anh Thy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40079",
    "mssv": "511256497",
    "fullName": "Hoàng Hà Tiên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40080",
    "mssv": "511256498",
    "fullName": "Nguyễn Phạm Cát Tiên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40081",
    "mssv": "511256499",
    "fullName": "Nguyễn Thị Thủy Tiên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40082",
    "mssv": "511256500",
    "fullName": "Bùi Lý Anh Tiến",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40083",
    "mssv": "511256503",
    "fullName": "Trương Minh Tiến",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40084",
    "mssv": "511256504",
    "fullName": "Phạm Bảo Tín",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40085",
    "mssv": "511256505",
    "fullName": "Trịnh Trọng Tín",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ2"
  },
  {
    "sbd": "40086",
    "mssv": "511256506",
    "fullName": "Nguyễn Đạt Toàn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40087",
    "mssv": "511256507",
    "fullName": "Nguyễn Đình Toàn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40088",
    "mssv": "511256509",
    "fullName": "Trần Mai Phúc Toàn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40089",
    "mssv": "511256511",
    "fullName": "Lê Phạm Thùy Trâm",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40090",
    "mssv": "511256512",
    "fullName": "Lê Thị Quỳnh Trâm",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40091",
    "mssv": "511256514",
    "fullName": "Nguyễn Phạm Thùy Trâm",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40092",
    "mssv": "511256515",
    "fullName": "Đặng Nguyễn Ngọc Trân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40093",
    "mssv": "511256516",
    "fullName": "Đỗ Ngọc Bảo Trân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40094",
    "mssv": "511256517",
    "fullName": "Nguyễn Bảo Trân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40095",
    "mssv": "511256518",
    "fullName": "Nguyễn Lê Huỳnh Trân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40096",
    "mssv": "511256666",
    "fullName": "Phan Ngọc Bảo Trân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40097",
    "mssv": "511256519",
    "fullName": "Trần Kim Bảo Trân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40098",
    "mssv": "511256521",
    "fullName": "Đặng Thị Thùy Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40099",
    "mssv": "511256523",
    "fullName": "Lê Thị Phương Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40100",
    "mssv": "511256524",
    "fullName": "Mai Hà Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40101",
    "mssv": "511256525",
    "fullName": "Nguyễn Ngọc Quỳnh Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40102",
    "mssv": "511256526",
    "fullName": "Nguyễn Thùy Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40103",
    "mssv": "511256528",
    "fullName": "Phan Thùy Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40104",
    "mssv": "511256529",
    "fullName": "Trương Thị Huyền Trang",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40105",
    "mssv": "511256533",
    "fullName": "Nguyễn Ngọc Thiên Trì",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40106",
    "mssv": "511256534",
    "fullName": "Bùi Minh Triết",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40107",
    "mssv": "511256536",
    "fullName": "Mai Diễm Trinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40108",
    "mssv": "511256537",
    "fullName": "Nguyễn Duy Phương Trinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40109",
    "mssv": "511256539",
    "fullName": "Nguyễn Ngọc Phương Trinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40110",
    "mssv": "511256540",
    "fullName": "Trịnh Thị Thu Trinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40111",
    "mssv": "511256543",
    "fullName": "Hà Trung",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40112",
    "mssv": "511256544",
    "fullName": "Lê Thành Trung",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40113",
    "mssv": "511256546",
    "fullName": "Trần Hữu Trung",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40114",
    "mssv": "511256547",
    "fullName": "Nguyễn Huỳnh Trước",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40115",
    "mssv": "511256549",
    "fullName": "Đặng Anh Tú",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40116",
    "mssv": "511256550",
    "fullName": "Đỗ Thái Khuê Tú",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40117",
    "mssv": "511256551",
    "fullName": "Dương Huỳnh Mỹ Tú",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40118",
    "mssv": "511256553",
    "fullName": "Trần Hữu Tú",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40119",
    "mssv": "511256554",
    "fullName": "Trương Ngọc Thanh Tú",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40120",
    "mssv": "511256555",
    "fullName": "Lê Đỗ Minh Tuấn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40121",
    "mssv": "511256556",
    "fullName": "Nguyễn Hoàng Tuấn",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40122",
    "mssv": "511256558",
    "fullName": "Ngô Quang Tùng",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40123",
    "mssv": "511256559",
    "fullName": "Lê Nguyên Cát Tường",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40124",
    "mssv": "511256560",
    "fullName": "Phan Thị Thanh Tuyền",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40125",
    "mssv": "511256562",
    "fullName": "Phan Thị Minh Tuyết",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40126",
    "mssv": "511256563",
    "fullName": "Đặng Ngọc Minh Uyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40127",
    "mssv": "511256564",
    "fullName": "Nguyễn Ngọc Thảo Uyên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40128",
    "mssv": "511256566",
    "fullName": "Đinh Thị Thùy Vân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40129",
    "mssv": "511256667",
    "fullName": "Hoàng Thanh Vân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40130",
    "mssv": "511256568",
    "fullName": "Trương Tú Vân",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40131",
    "mssv": "511256569",
    "fullName": "Nguyễn Ngọc Thảo Vi",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40132",
    "mssv": "511256570",
    "fullName": "Lê Ngô Tường Viên",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40133",
    "mssv": "511256571",
    "fullName": "Nguyễn Thanh Việt",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40134",
    "mssv": "511256572",
    "fullName": "Nguyễn Hồ Hải Vinh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40135",
    "mssv": "511256573",
    "fullName": "Nguyễn Thị Hạnh Vinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40136",
    "mssv": "511256574",
    "fullName": "Nguyễn Trịnh Thanh Vinh",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40137",
    "mssv": "511256575",
    "fullName": "Phạm Công Vinh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40138",
    "mssv": "511256576",
    "fullName": "Phạm Hoàng Phú Vinh",
    "gender": "Nam",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40139",
    "mssv": "511256579",
    "fullName": "Lê Nguyễn Hạ Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40140",
    "mssv": "511256580",
    "fullName": "Ngô Phương Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40141",
    "mssv": "511256582",
    "fullName": "Nguyễn Hà Phương Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40142",
    "mssv": "511256586",
    "fullName": "Nguyễn Thị Bảo Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40143",
    "mssv": "511256587",
    "fullName": "Nguyễn Thị Tường Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40144",
    "mssv": "511256589",
    "fullName": "Phan Hoàng Thúy Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40145",
    "mssv": "511256590",
    "fullName": "Phùng Ngọc Nhã Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40146",
    "mssv": "511256593",
    "fullName": "Trương Hoàng Kiều Vy",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40147",
    "mssv": "511256597",
    "fullName": "Trương Ngọc Ý",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  },
  {
    "sbd": "40148",
    "mssv": "511256598",
    "fullName": "Võ Trần Như Ý",
    "gender": "Nữ",
    "className": "D25",
    "room": "GĐ8"
  }
];
