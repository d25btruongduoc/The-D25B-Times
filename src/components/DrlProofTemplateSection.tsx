import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
} from 'lucide-react';

interface DrlProofTemplateSectionProps {
  onJumpToActivities?: () => void;
  onJumpToGuide?: () => void;
}

const PDF_TEMPLATE_URL = '/assets/aistudio/MA__U_FILE_MINH_CHU__NG.docx_e5d77c25.pdf';
const DOCX_TEMPLATE_URL =
  'https://umpedu-my.sharepoint.com/:w:/g/personal/doanhoikhoaduoc_ump_edu_vn/ERP9PqaAvkxKt_rLG1TMI3UBuVQ2XK1v56OMiUZka7lGbA?e=8WwJee';

export function DrlProofTemplateSection({
  onJumpToActivities,
  onJumpToGuide,
}: DrlProofTemplateSectionProps) {
  const [drlTo, setDrlTo] = useState('01');
  const [drlMssv, setDrlMssv] = useState('511250001');
  const [drlName, setDrlName] = useState('Nguyễn Văn A');
  const [drlClass, setDrlClass] = useState('D25');
  const [drlDob, setDrlDob] = useState('07052007');
  const [copiedName, setCopiedName] = useState(false);

  const normalizedTo = (drlTo.trim() || '01').padStart(2, '0');
  const fileName = `${normalizedTo} - ${drlMssv.trim() || '511250001'} - ${drlName.trim() || 'Nguyễn Văn A'} - ${drlClass.trim() || 'D25'} - ${drlDob.trim() || '07052007'}`;

  const handleCopyFileName = async () => {
    try {
      await navigator.clipboard.writeText(fileName);
      setCopiedName(true);
      setTimeout(() => setCopiedName(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <section className="bg-[#0B1120] border-2 border-amber-500/40 rounded-2xl p-5 sm:p-7 shadow-2xl space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <span className="text-[11px] font-mono text-amber-400 uppercase tracking-widest font-semibold">
                Tài liệu Word (1:1) · MẪU FILE MINH CHỨNG.docx
              </span>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-slate-50 leading-tight">
                Mẫu Bảng Minh Chứng &amp; Quy Định Trình Bày File PDF
              </h2>
            </div>
          </div>
          <p className="mt-2 text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
            Sinh viên tải file Word mẫu bên phải để điền minh chứng, sau đó xuất sang <strong className="text-amber-300">PDF</strong>, đặt tên đúng cú pháp và tải lên ở câu cuối cùng của Microsoft Forms.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <a
            href={PDF_TEMPLATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-100 bg-[#131C31] hover:bg-[#1A2642] border border-slate-700 hover:border-amber-400/50 rounded-lg transition-colors"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span>Xem PDF mẫu</span>
            <Download className="w-3 h-3 text-slate-400" />
          </a>
          <a
            href={DOCX_TEMPLATE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Tải File Word (.docx)</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* 1:1 Word Document Reproduction Sheet */}
      <div className="rounded-xl bg-[#070B14] border border-slate-700/80 p-5 sm:p-7 space-y-5 shadow-inner">
        {/* Top Student Box */}
        <div className="border border-slate-600 bg-[#0D1424] p-4 rounded-md text-xs sm:text-sm font-serif text-slate-100 space-y-1">
          <p>
            <strong className="text-slate-50">Họ và tên:</strong>{' '}
            <span className="text-cyan-300">{drlName || 'Nguyễn Văn A'}</span>
          </p>
          <p>
            <strong className="text-slate-50">MSSV:</strong>{' '}
            <span className="font-mono text-cyan-300">{drlMssv || '511xxxxx'}</span>
          </p>
          <p>
            <strong className="text-slate-50">Lớp:</strong>{' '}
            <span className="font-mono text-cyan-300">{drlClass || 'D25B'}</span>
          </p>
          <p>
            <strong className="text-slate-50">Tổ:</strong>{' '}
            <span className="font-mono text-cyan-300">{normalizedTo}</span>
          </p>
        </div>

        {/* Red Bold Mandatory Rules Block (1:1 from DOCX) */}
        <div className="space-y-2.5 text-xs sm:text-sm leading-relaxed">
          <h3 className="font-bold text-rose-400 text-sm sm:text-base">
            Bảng minh chứng phải đáp ứng đúng các quy định sau:
          </h3>
          <ul className="space-y-2 pl-5 list-disc text-slate-200">
            <li>
              Ảnh minh chứng phải thấy rõ <em>Tên chương trình, Họ và Tên, vai trò</em>.
            </li>
            <li>
              <strong className="text-slate-100">
                <em>Đối với các Chương trình gửi GCN vào mail,</em>
              </strong>{' '}
              minh chứng là ảnh chụp màn hình có:{' '}
              <em>
                hình GCN, mail người gửi là Đơn vị tổ chức Chương trình và mail người nhận là mail của Người chấm.
              </em>{' '}
              <strong className="text-rose-400">
                <em>(NẾU MINH CHỨNG KHÔNG ĐẠT YÊU CẦU SẼ KHÔNG ĐƯỢC CÔNG NHẬN ĐIỂM)</em>
              </strong>
            </li>
            <li>
              Các chương trình được điền theo{' '}
              <strong className="text-amber-300">
                <em>đúng thứ tự các mục</em>
              </strong>{' '}
              trong biểu mẫu.
              <br />
              <span className="text-slate-300">
                <strong>
                  <em>Ví dụ:</em>
                </strong>{' '}
                <em>điền hết các chương trình của mục 1.2, tiếp đến mới điền các chương trình của mục 3.1.1, 3.1.2,…</em>
              </span>
            </li>
            <li>
              Đối với mỗi chương trình có link danh sách, phải điền đầy đủ các cột (không được để trống).
              <br />
              <span className="text-slate-300">
                <strong>
                  <em>Lưu ý:</em>
                </strong>{' '}
                <em>
                  Trong trường hợp đường dẫn link danh sách quá dài, bạn vui lòng copy theo link trong bảng{' '}
                  <button
                    type="button"
                    onClick={onJumpToActivities}
                    className="text-emerald-400 hover:underline font-semibold cursor-pointer"
                  >
                    Danh sách các hoạt động, chương trình HK1 năm học 2026–2027
                  </button>
                  .
                </em>
              </span>
            </li>
            <li>
              Hầu hết các chương trình trong HK1 năm học 2026–2027 đã được liệt kê sẵn trong{' '}
              <em>Danh sách các hoạt động, chương trình HK1 năm học 2026–2027</em>, có kèm theo link danh sách minh chứng (nếu có).
            </li>
            <li>
              Đối với các chương trình không được quy định điểm sẵn trong{' '}
              <em>Danh sách các hoạt động, chương trình HK1 năm học 2026–2027</em> thì chấm theo quy định của{' '}
              <button
                type="button"
                onClick={onJumpToGuide}
                className="text-[#39FF14] hover:underline font-semibold cursor-pointer"
              >
                <em>Bảng hướng dẫn chấm điểm rèn luyện HK1 năm học 2026–2027</em>
              </button>
              .
            </li>
          </ul>
        </div>

        {/* 1:1 5-Column Proof Table */}
        <div className="space-y-2">
          <p className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
            Cấu trúc bảng minh chứng chuẩn (5 cột đúng theo mẫu .docx):
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-600">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#131C31] text-slate-100 font-bold text-center border-b border-slate-600">
                  <th className="py-2.5 px-3 border-r border-slate-600 w-16">Mục</th>
                  <th className="py-2.5 px-3 border-r border-slate-600 min-w-[180px]">
                    Tên Chương trình + Đơn vị/ CLB tổ chức
                  </th>
                  <th className="py-2.5 px-3 border-r border-slate-600 w-36">Vai trò + Điểm</th>
                  <th className="py-2.5 px-3 border-r border-slate-600 min-w-[180px]">
                    Ảnh minh chứng
                  </th>
                  <th className="py-2.5 px-3 min-w-[200px]">
                    Link danh sách minh chứng (kèm số thứ tự trong danh sách)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700 bg-[#0B1120]">
                <tr className="bg-cyan-950/20 text-slate-300 italic">
                  <td className="py-2.5 px-3 border-r border-slate-700 text-center font-mono text-cyan-300 not-italic font-semibold">
                    1.2.2
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-700">
                    <span className="text-[10px] uppercase tracking-wider text-cyan-400 block not-italic font-semibold mb-0.5">
                      (Ví dụ minh họa)
                    </span>
                    LAURIER UNITOUR 2026 — Đoàn Hội Trường Dược
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-700 not-italic text-amber-300">
                    Người tham gia — 2 điểm
                  </td>
                  <td className="py-2.5 px-3 border-r border-slate-700">
                    [Dán ảnh chụp GCN / email thấy rõ Họ tên, chương trình, mail gửi/nhận]
                  </td>
                  <td className="py-2.5 px-3">
                    [Dán link SharePoint lấy từ Danh sách hoạt động] — STT: ...
                  </td>
                </tr>
                {[1, 2, 3].map((r) => (
                  <tr key={r} className="h-9 text-slate-600">
                    <td className="border-r border-slate-700 text-center font-mono">...</td>
                    <td className="border-r border-slate-700 px-3">...</td>
                    <td className="border-r border-slate-700 px-3">...</td>
                    <td className="border-r border-slate-700 px-3">...</td>
                    <td className="px-3">...</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* File Naming Syntax Generator Tool */}
      <div className="p-4 sm:p-5 rounded-xl bg-amber-950/20 border border-amber-500/35 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <h3 className="text-xs sm:text-sm font-bold text-amber-300">
              Công cụ đặt tên File Minh Chứng PDF (Bắt buộc đúng cú pháp)
            </h3>
          </div>
          <span className="text-[11px] font-medium text-rose-400 bg-rose-950/50 px-2 py-0.5 rounded border border-rose-500/30">
            Sai cú pháp trừ 2 điểm tổng
          </span>
        </div>

        <p className="text-xs text-slate-300">
          Cú pháp chuẩn:{' '}
          <strong className="font-mono text-cyan-300">
            Tổ - MSSV - Họ và tên - Lớp - Ngày tháng năm sinh
          </strong>{' '}
          (Tổ lấy 2 chữ số; Ví dụ: 01 - 511186433 - Nguyễn Văn A - D18 - 07052000).
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Tổ (2 số)</label>
            <input
              type="text"
              value={drlTo}
              onChange={(e) => setDrlTo(e.target.value)}
              placeholder="01"
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">MSSV</label>
            <input
              type="text"
              value={drlMssv}
              onChange={(e) => setDrlMssv(e.target.value)}
              placeholder="511250001"
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Họ và tên</label>
            <input
              type="text"
              value={drlName}
              onChange={(e) => setDrlName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400 mb-1">Lớp</label>
            <input
              type="text"
              value={drlClass}
              onChange={(e) => setDrlClass(e.target.value)}
              placeholder="D25"
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-amber-400 focus:outline-none"
            />
          </div>
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[11px] text-slate-400 mb-1">Ngày sinh (DDMMYYYY)</label>
            <input
              type="text"
              value={drlDob}
              onChange={(e) => setDrlDob(e.target.value)}
              placeholder="07052007"
              className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-slate-100 font-mono text-xs focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-3">
          <span className="font-mono text-xs text-amber-200 select-all break-all">{fileName}</span>
          <button
            type="button"
            onClick={handleCopyFileName}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#131C31] hover:bg-[#1B2742] text-cyan-300 border border-slate-700 rounded transition-colors cursor-pointer shrink-0"
          >
            {copiedName ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedName ? 'Đã chép' : 'Sao chép tên file'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
