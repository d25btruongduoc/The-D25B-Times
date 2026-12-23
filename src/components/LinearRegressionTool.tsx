import { useMemo, useRef, useState } from 'react';
import type { ClipboardEvent as ReactClipboardEvent } from 'react';
import { PDFDocument } from 'pdf-lib';
import {
  ArrowLeft,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Eye,
  FileDown,
  FileSpreadsheet,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';

type ChartTemplateId = 'horizontal-navy' | 'vertical-green';

interface DataRowPoint {
  id: string;
  label: string;
  xText: string;
  yText: string;
}

interface ValidPoint {
  index: number;
  label: string;
  x: number;
  y: number;
  yRaw: string;
}

interface RegressionStats {
  n: number;
  slope: number;
  intercept: number;
  r2: number;
  r: number;
  ssRes: number;
  ssTot: number;
  rmse: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  points: ValidPoint[];
}

interface AxisScale {
  min: number;
  max: number;
  step: number;
  ticks: number[];
}

interface TemplateConfig {
  id: ChartTemplateId;
  name: string;
  shortTag: string;
  description: string;
  tableLayout: 'horizontal' | 'vertical';
  defaultTitle: string;
  defaultXLabel: string;
  defaultYLabel: string;
  defaultDecimals: number;
  defaultShowDataLabels: boolean;
  defaultShowR2OnChart: boolean;
  defaultShowSampleLabels: boolean;
  dotColor: string;
  trendlineColor: string;
  dataLabelColor: string;
  xTickFixedDecimals: number | null;
  yTickFixedDecimals: number | null;
  sampleRows: { label: string; xText: string; yText: string }[];
  badges: string[];
}

const CHART_TEMPLATES: Record<ChartTemplateId, TemplateConfig> = {
  'horizontal-navy': {
    id: 'horizontal-navy',
    name: 'Đường chuẩn ngang (Xanh dương · Kèm R²)',
    shortTag: 'Mẫu 1 · Bảng ngang',
    description:
      'Bảng số liệu 3 dòng nằm phía trên đồ thị (Mẫu · Nồng độ · Độ hấp thu), điểm xanh dương đậm, đường hồi quy đen chấm bi kèm phương trình và R².',
    tableLayout: 'horizontal',
    defaultTitle:
      'Phương trình hồi quy về sự tương quan giữa nồng độ (ppm) và độ hấp thu (A)',
    defaultXLabel: 'Nồng độ (ppm)',
    defaultYLabel: 'Độ hấp thu (A)',
    defaultDecimals: 4,
    defaultShowDataLabels: false,
    defaultShowR2OnChart: true,
    defaultShowSampleLabels: true,
    dotColor: '#000080',
    trendlineColor: '#000000',
    dataLabelColor: '#000080',
    xTickFixedDecimals: null,
    yTickFixedDecimals: null,
    sampleRows: [
      { label: '1', xText: '0.0999', yText: '0.0048' },
      { label: '2', xText: '0.2498', yText: '0.013' },
      { label: '3', xText: '0.4995', yText: '0.0263' },
      { label: '4', xText: '0.9991', yText: '0.0505' },
      { label: '5', xText: '1.4986', yText: '0.074' },
    ],
    badges: ['Bảng ngang 3 dòng', 'Hiện PT & R²', 'PDF Excel trên–dưới'],
  },
  'vertical-green': {
    id: 'vertical-green',
    name: 'Đường chuẩn dọc (Xanh lá · Nhãn điểm)',
    shortTag: 'Mẫu 2 · Bảng dọc x | y',
    description:
      'Bảng dọc 2 cột (x | y) nằm bên trái đồ thị, điểm xanh lá cây kèm nhãn giá trị ngay trên mỗi điểm, đường hồi quy xanh lá chấm bi và phương trình 5 chữ số thập phân.',
    tableLayout: 'vertical',
    defaultTitle: 'Đồ thị biểu diễn độ hấp thu theo nồng độ',
    defaultXLabel: 'Nồng độ (µg/ml)',
    defaultYLabel: 'Độ hấp thu',
    defaultDecimals: 5,
    defaultShowDataLabels: true,
    defaultShowR2OnChart: false,
    defaultShowSampleLabels: false,
    dotColor: '#008000',
    trendlineColor: '#1E5631',
    dataLabelColor: '#006600',
    xTickFixedDecimals: 1,
    yTickFixedDecimals: 4,
    sampleRows: [
      { label: '1', xText: '0.4', yText: '0.0544' },
      { label: '2', xText: '1.0', yText: '0.1901' },
      { label: '3', xText: '2.0', yText: '0.4165' },
      { label: '4', xText: '3.0', yText: '0.6383' },
      { label: '5', xText: '4.0', yText: '0.8563' },
    ],
    badges: ['Bảng dọc x | y', 'Nhãn giá trị điểm', 'PDF Excel trái–phải'],
  },
};

const TEMPLATE_LIST: TemplateConfig[] = [
  CHART_TEMPLATES['horizontal-navy'],
  CHART_TEMPLATES['vertical-green'],
];

function createEmptyRows(count = 5): DataRowPoint[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `pt-${idx + 1}`,
    label: String(idx + 1),
    xText: '',
    yText: '',
  }));
}

function parseLocaleNumber(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return null;
  let normalized = cleaned;
  if (cleaned.includes(',') && !cleaned.includes('.')) {
    normalized = cleaned.replace(',', '.');
  } else if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/,/g, '');
  }
  const num = Number(normalized);
  return Number.isFinite(num) ? num : null;
}

function formatTickValue(val: number, fixedDecimals: number | null): string {
  const clean = Math.abs(val) < 1e-12 ? 0 : val;
  if (fixedDecimals !== null) {
    return clean.toFixed(fixedDecimals);
  }
  return String(Number(clean.toPrecision(10)));
}

function niceStep(rawStep: number): number {
  if (!Number.isFinite(rawStep) || rawStep <= 0) return 1;
  const exp = Math.floor(Math.log10(rawStep));
  const frac = rawStep / Math.pow(10, exp);
  let niceFrac = 1;
  if (frac <= 1.0) niceFrac = 1;
  else if (frac <= 2.0) niceFrac = 2;
  else if (frac <= 2.5) niceFrac = 2.5;
  else if (frac <= 5.0) niceFrac = 5;
  else niceFrac = 10;
  return niceFrac * Math.pow(10, exp);
}

function computeAxisScale(
  minVal: number,
  maxVal: number,
  targetIntervals = 8,
  extraHeadroomRatio = 0.05
): AxisScale {
  if (minVal === maxVal) {
    const pad = Math.abs(minVal) > 0 ? Math.abs(minVal) * 0.5 : 1;
    minVal = minVal >= 0 ? 0 : minVal - pad;
    maxVal = maxVal + pad;
  }

  const anchorZero = minVal >= 0;
  const loRaw = anchorZero ? 0 : minVal;
  const hiRaw = maxVal;
  const range = Math.max(hiRaw - loRaw, 1e-9);

  const step = niceStep(range / targetIntervals);
  const min = anchorZero ? 0 : Math.floor(loRaw / step) * step;
  let max = Math.ceil(hiRaw / step) * step;
  if (max <= hiRaw + step * extraHeadroomRatio) {
    max += step;
  }

  const ticks: number[] = [];
  const count = Math.round((max - min) / step);
  for (let i = 0; i <= count && i <= 24; i++) {
    const v = min + i * step;
    ticks.push(Math.abs(v) < step * 1e-9 ? 0 : Number(v.toPrecision(10)));
  }

  return { min, max: ticks[ticks.length - 1] ?? max, step, ticks };
}

function computeRegression(rows: DataRowPoint[], forceZero: boolean): RegressionStats | null {
  const points: ValidPoint[] = [];
  rows.forEach((row, idx) => {
    const x = parseLocaleNumber(row.xText);
    const y = parseLocaleNumber(row.yText);
    if (x !== null && y !== null) {
      points.push({
        index: idx,
        label: row.label.trim() || String(idx + 1),
        x,
        y,
        yRaw: row.yText.trim(),
      });
    }
  });

  if (points.length < 2) return null;

  const n = points.length;
  let sumX = 0;
  let sumY = 0;
  let sumXY = 0;
  let sumX2 = 0;

  let minX = points[0].x;
  let maxX = points[0].x;
  let minY = points[0].y;
  let maxY = points[0].y;

  for (const p of points) {
    sumX += p.x;
    sumY += p.y;
    sumXY += p.x * p.y;
    sumX2 += p.x * p.x;
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const meanY = sumY / n;

  let slope = 0;
  let intercept = 0;

  if (forceZero) {
    if (Math.abs(sumX2) < 1e-18) return null;
    slope = sumXY / sumX2;
    intercept = 0;
  } else {
    const denom = n * sumX2 - sumX * sumX;
    if (Math.abs(denom) < 1e-18) return null;
    slope = (n * sumXY - sumX * sumY) / denom;
    intercept = (sumY - slope * sumX) / n;
  }

  let ssTot = 0;
  let ssRes = 0;
  for (const p of points) {
    const yHat = slope * p.x + intercept;
    ssRes += (p.y - yHat) ** 2;
    ssTot += forceZero ? p.y ** 2 : (p.y - meanY) ** 2;
  }

  const r2 = ssTot < 1e-18 ? 1 : Math.max(0, Math.min(1, 1 - ssRes / ssTot));
  const r = (slope >= 0 ? 1 : -1) * Math.sqrt(r2);
  const dof = forceZero ? Math.max(1, n - 1) : Math.max(1, n - 2);
  const rmse = Math.sqrt(ssRes / dof);

  return {
    n,
    slope,
    intercept,
    r2,
    r,
    ssRes,
    ssTot,
    rmse,
    minX,
    maxX,
    minY,
    maxY,
    points,
  };
}

function wrapChartTitle(title: string, maxCharsPerLine = 54): string[] {
  const trimmed = title.trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxCharsPerLine) return [trimmed];

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if ((current + ' ' + word).length <= maxCharsPerLine) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 3);
}

function formatEquation(
  slope: number,
  intercept: number,
  decimals: number,
  forceZero: boolean
): string {
  const aStr = slope.toFixed(decimals);
  if (forceZero || Math.abs(intercept) < 0.5 * Math.pow(10, -decimals)) {
    return `y = ${aStr}x`;
  }
  const absB = Math.abs(intercept).toFixed(decimals);
  const sign = intercept >= 0 ? '+' : '−';
  return `y = ${aStr}x ${sign} ${absB}`;
}

function excelColumnLetter(index: number): string {
  let num = index;
  let result = '';
  while (num >= 0) {
    result = String.fromCharCode((num % 26) + 65) + result;
    num = Math.floor(num / 26) - 1;
  }
  return result;
}

function TemplateThumbnail({ template }: { template: TemplateConfig }) {
  const isGreen = template.id === 'vertical-green';
  return (
    <svg
      viewBox="0 0 280 148"
      className="w-full h-auto rounded-lg border border-slate-300 bg-white block"
      aria-hidden="true"
    >
      <rect width="280" height="148" fill="#FFFFFF" />
      {/* Faint Excel grid background */}
      {[20, 40, 60, 80, 100, 120].map((y) => (
        <line key={`h-${y}`} x1="0" y1={y} x2="280" y2={y} stroke="#E5E7EB" strokeWidth="1" />
      ))}
      {[36, 72, 108, 144, 180, 216, 252].map((x) => (
        <line key={`v-${x}`} x1={x} y1="0" x2={x} y2="148" stroke="#E5E7EB" strokeWidth="1" />
      ))}

      {!isGreen ? (
        <>
          {/* Horizontal table top */}
          <rect x="12" y="10" width="180" height="30" fill="#FFFFFF" stroke="#4B5563" strokeWidth="1" />
          <line x1="12" y1="20" x2="192" y2="20" stroke="#4B5563" strokeWidth="0.8" />
          <line x1="12" y1="30" x2="192" y2="30" stroke="#4B5563" strokeWidth="0.8" />
          {[56, 90, 124, 158].map((x) => (
            <line key={`tc-${x}`} x1={x} y1="10" x2={x} y2="40" stroke="#4B5563" strokeWidth="0.8" />
          ))}
          <text x="34" y="17.5" textAnchor="middle" fontSize="6" fill="#111827">Mẫu</text>
          <text x="34" y="27.5" textAnchor="middle" fontSize="5.5" fill="#111827">Nồng độ</text>
          <text x="34" y="37.5" textAnchor="middle" fontSize="5.5" fill="#111827">Độ hấp thu</text>

          {/* Chart box below */}
          <rect x="28" y="45" width="224" height="94" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="52" y="64" width="186" height="62" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          {[79, 94, 110].map((y) => (
            <line key={`gy-${y}`} x1="52" y1={y} x2="238" y2={y} stroke="#E5E7EB" strokeWidth="0.7" />
          ))}
          <line
            x1="64"
            y1="119"
            x2="226"
            y2="71"
            stroke="#111111"
            strokeWidth="1.6"
            strokeDasharray="1.5 3.5"
            strokeLinecap="round"
          />
          {[
            [64, 119],
            [92, 110],
            [130, 98],
            [176, 86],
            [226, 71],
          ].map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r="3.2" fill="#000080" />
          ))}
          <text x="196" y="106" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#111827">
            y = ax + b
          </text>
          <text x="196" y="115" textAnchor="middle" fontSize="6.5" fontWeight="600" fill="#111827">
            R² = 0.9993
          </text>
        </>
      ) : (
        <>
          {/* Vertical x|y table left */}
          <rect x="10" y="34" width="52" height="72" fill="#FFFFFF" stroke="#374151" strokeWidth="1" />
          <line x1="36" y1="34" x2="36" y2="106" stroke="#374151" strokeWidth="0.8" />
          {[46, 58, 70, 82, 94].map((y) => (
            <line key={`tr-${y}`} x1="10" y1={y} x2="62" y2={y} stroke="#374151" strokeWidth="0.8" />
          ))}
          <text x="23" y="42.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#111827">x</text>
          <text x="49" y="42.5" textAnchor="middle" fontSize="7" fontWeight="700" fill="#111827">y</text>

          {/* Chart box right */}
          <rect x="70" y="14" width="200" height="120" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="96" y="34" width="160" height="82" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.8" />
          {[50, 66, 82, 98].map((y) => (
            <line key={`gy2-${y}`} x1="96" y1={y} x2="256" y2={y} stroke="#E5E7EB" strokeWidth="0.7" />
          ))}
          <line
            x1="108"
            y1="108"
            x2="244"
            y2="46"
            stroke="#1E5631"
            strokeWidth="1.6"
            strokeDasharray="1.5 3.5"
            strokeLinecap="round"
          />
          {[
            [108, 108, '0.0544'],
            [132, 96, '0.1901'],
            [168, 79, '0.4165'],
            [206, 62, '0.6383'],
            [244, 46, '0.8563'],
          ].map(([cx, cy, lbl], i) => (
            <g key={i}>
              <circle cx={Number(cx)} cy={Number(cy)} r="3.2" fill="#008000" />
              <text
                x={Number(cx)}
                y={Number(cy) - 6}
                textAnchor="middle"
                fontSize="5.2"
                fontWeight="700"
                fill="#006600"
              >
                {lbl}
              </text>
            </g>
          ))}
          <text x="218" y="88" textAnchor="middle" fontSize="6.2" fontWeight="600" fill="#111827">
            y = ax − b
          </text>
        </>
      )}
    </svg>
  );
}

const SVG_W = 820;
const SVG_H = 470;
const PLOT_LEFT = 92;
const PLOT_RIGHT = 782;
const PLOT_BOTTOM = 404;

interface LinearRegressionToolProps {
  defaultExpanded?: boolean;
}

export function LinearRegressionTool({ defaultExpanded = false }: LinearRegressionToolProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [selectedTemplate, setSelectedTemplate] = useState<ChartTemplateId | null>(null);

  const [rows, setRows] = useState<DataRowPoint[]>(() => createEmptyRows(5));
  const [chartTitle, setChartTitle] = useState(CHART_TEMPLATES['horizontal-navy'].defaultTitle);
  const [xLabel, setXLabel] = useState(CHART_TEMPLATES['horizontal-navy'].defaultXLabel);
  const [yLabel, setYLabel] = useState(CHART_TEMPLATES['horizontal-navy'].defaultYLabel);
  const [decimals, setDecimals] = useState<number>(4);
  const [forceZero, setForceZero] = useState(false);
  const [showDataLabels, setShowDataLabels] = useState(false);
  const [showR2OnChart, setShowR2OnChart] = useState(true);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [copiedEq, setCopiedEq] = useState(false);
  const [calcInputA, setCalcInputA] = useState('');
  const [calcInputC, setCalcInputC] = useState('');
  const [pasteNotice, setPasteNotice] = useState('');
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);
  const nextIdRef = useRef(6);

  const activeTemplate = selectedTemplate ? CHART_TEMPLATES[selectedTemplate] : null;

  const openTemplate = (id: ChartTemplateId) => {
    const tpl = CHART_TEMPLATES[id];
    nextIdRef.current = 6;
    setSelectedTemplate(id);
    setRows(createEmptyRows(5));
    setChartTitle(tpl.defaultTitle);
    setXLabel(tpl.defaultXLabel);
    setYLabel(tpl.defaultYLabel);
    setDecimals(tpl.defaultDecimals);
    setForceZero(false);
    setShowDataLabels(tpl.defaultShowDataLabels);
    setShowR2OnChart(tpl.defaultShowR2OnChart);
    setCalcInputA('');
    setCalcInputC('');
    setPasteNotice('');
    setHoveredIdx(null);
  };

  const loadSampleData = () => {
    if (!activeTemplate) return;
    nextIdRef.current = activeTemplate.sampleRows.length + 1;
    setRows(
      activeTemplate.sampleRows.map((item, idx) => ({
        id: `pt-${idx + 1}`,
        label: item.label,
        xText: item.xText,
        yText: item.yText,
      }))
    );
    setChartTitle(activeTemplate.defaultTitle);
    setXLabel(activeTemplate.defaultXLabel);
    setYLabel(activeTemplate.defaultYLabel);
    setDecimals(activeTemplate.defaultDecimals);
    setForceZero(false);
    setShowDataLabels(activeTemplate.defaultShowDataLabels);
    setShowR2OnChart(activeTemplate.defaultShowR2OnChart);
    setCalcInputA('');
    setCalcInputC('');
  };

  const stats = useMemo(() => computeRegression(rows, forceZero), [rows, forceZero]);

  const titleLines = useMemo(() => wrapChartTitle(chartTitle, 54), [chartTitle]);
  const plotTop = titleLines.length >= 2 ? 92 : titleLines.length === 1 ? 66 : 38;
  const plotW = PLOT_RIGHT - PLOT_LEFT;
  const plotH = PLOT_BOTTOM - plotTop;

  const xScale = useMemo<AxisScale>(() => {
    if (!stats) {
      if (selectedTemplate === 'vertical-green') {
        return { min: 0, max: 4.5, step: 0.5, ticks: [0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5] };
      }
      return { min: 0, max: 1.6, step: 0.2, ticks: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6] };
    }
    return computeAxisScale(
      stats.minX,
      stats.maxX,
      selectedTemplate === 'vertical-green' ? 9 : 8,
      0.08
    );
  }, [stats, selectedTemplate]);

  const yScale = useMemo<AxisScale>(() => {
    if (!stats) {
      if (selectedTemplate === 'vertical-green') {
        return {
          min: 0,
          max: 1,
          step: 0.1,
          ticks: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1],
        };
      }
      return {
        min: 0,
        max: 0.08,
        step: 0.01,
        ticks: [0, 0.01, 0.02, 0.03, 0.04, 0.05, 0.06, 0.07, 0.08],
      };
    }
    const trendY1 = stats.slope * stats.minX + stats.intercept;
    const trendY2 = stats.slope * stats.maxX + stats.intercept;
    const lo = Math.min(stats.minY, trendY1, trendY2);
    const hi = Math.max(stats.maxY, trendY1, trendY2);
    return computeAxisScale(
      lo,
      hi,
      selectedTemplate === 'vertical-green' ? 10 : 8,
      showDataLabels ? 0.65 : 0.05
    );
  }, [stats, selectedTemplate, showDataLabels]);

  const mapX = (x: number) =>
    PLOT_LEFT + ((x - xScale.min) / Math.max(xScale.max - xScale.min, 1e-12)) * plotW;
  const mapY = (y: number) =>
    PLOT_BOTTOM - ((y - yScale.min) / Math.max(yScale.max - yScale.min, 1e-12)) * plotH;

  const equationText = stats
    ? formatEquation(stats.slope, stats.intercept, decimals, forceZero)
    : 'y = —';
  const r2Text = stats ? `R² = ${stats.r2.toFixed(decimals)}` : 'R² = —';

  const eqBoxPos = useMemo(() => {
    if (!stats || stats.slope >= 0) {
      return {
        x: PLOT_LEFT + plotW * (selectedTemplate === 'vertical-green' ? 0.78 : 0.74),
        y: plotTop + plotH * (selectedTemplate === 'vertical-green' ? 0.56 : 0.65),
      };
    }
    return { x: PLOT_LEFT + plotW * 0.74, y: plotTop + plotH * 0.2 };
  }, [stats, plotW, plotH, plotTop, selectedTemplate]);

  const updateCell = (id: string, field: 'label' | 'xText' | 'yText', value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
  };

  const addSample = () => {
    if (rows.length >= 20) return;
    const id = `pt-${nextIdRef.current++}`;
    setRows((prev) => [...prev, { id, label: String(prev.length + 1), xText: '', yText: '' }]);
  };

  const removeLastSample = () => {
    if (rows.length <= 2) return;
    setRows((prev) => prev.slice(0, -1));
  };

  const removeSampleAt = (id: string) => {
    if (rows.length <= 2) return;
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const clearAllValues = () => {
    setRows((prev) => prev.map((r) => ({ ...r, xText: '', yText: '' })));
    setCalcInputA('');
    setCalcInputC('');
  };

  // Multi-cell paste for both Horizontal (rows) and Vertical (columns) spreadsheets
  const handleCellPaste = (
    e: ReactClipboardEvent<HTMLInputElement>,
    startIndex: number,
    rowField: 'xText' | 'yText'
  ) => {
    const raw = e.clipboardData.getData('text/plain');
    if (!raw || (!raw.includes('\t') && !raw.includes('\n'))) return;
    e.preventDefault();

    const parsedLines = raw
      .replace(/\r/g, '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.split('\t').map((cell) => cell.trim()));

    if (parsedLines.length === 0) return;

    const isVertical = activeTemplate?.tableLayout === 'vertical';

    setRows((prev) => {
      const next = prev.map((r) => ({ ...r }));

      if (isVertical) {
        const needed = Math.min(20, startIndex + parsedLines.length);
        while (next.length < needed) {
          next.push({
            id: `pt-${nextIdRef.current++}`,
            label: String(next.length + 1),
            xText: '',
            yText: '',
          });
        }
        parsedLines.forEach((cols, offset) => {
          const idx = startIndex + offset;
          if (idx >= next.length) return;
          if (cols.length >= 2 && rowField === 'xText') {
            next[idx].xText = cols[0];
            next[idx].yText = cols[1];
          } else {
            next[idx][rowField] = cols[0];
          }
        });
      } else {
        const maxColsNeeded = Math.min(20, startIndex + Math.max(...parsedLines.map((l) => l.length)));
        while (next.length < maxColsNeeded) {
          next.push({
            id: `pt-${nextIdRef.current++}`,
            label: String(next.length + 1),
            xText: '',
            yText: '',
          });
        }
        if (parsedLines.length >= 2 && rowField === 'xText') {
          parsedLines[0].forEach((val, offset) => {
            const idx = startIndex + offset;
            if (idx < next.length) next[idx].xText = val;
          });
          parsedLines[1].forEach((val, offset) => {
            const idx = startIndex + offset;
            if (idx < next.length) next[idx].yText = val;
          });
        } else {
          parsedLines[0].forEach((val, offset) => {
            const idx = startIndex + offset;
            if (idx < next.length) next[idx][rowField] = val;
          });
        }
      }
      return next;
    });

    setPasteNotice('Đã dán dữ liệu từ Excel / Google Sheets.');
    window.setTimeout(() => setPasteNotice(''), 2600);
  };

  const serializeSvg = (): string | null => {
    if (!svgRef.current) return null;
    const serializer = new XMLSerializer();
    let svgString = serializer.serializeToString(svgRef.current);
    if (!svgString.includes('xmlns="http://www.w3.org/2000/svg"')) {
      svgString = svgString.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    return svgString;
  };

  const handleCopyEquation = async () => {
    if (!stats) return;
    const text = showR2OnChart ? `${equationText} | ${r2Text}` : `${equationText} (R² = ${stats.r2.toFixed(decimals)})`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedEq(true);
    window.setTimeout(() => setCopiedEq(false), 1800);
  };

  const handleDownloadSvg = () => {
    const svgString = serializeSvg();
    if (!svgString) return;
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'do-thi-hoi-quy.svg';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = () => {
    const svgString = serializeSvg();
    if (!svgString) return;
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const scale = 3;
      const canvas = document.createElement('canvas');
      canvas.width = SVG_W * scale;
      canvas.height = SVG_H * scale;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, SVG_W, SVG_H);
        const pngUrl = canvas.toDataURL('image/png');
        const link = document.createElement('a');
        link.href = pngUrl;
        link.download = 'do-thi-hoi-quy.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  const handleDownloadCsv = () => {
    if (!activeTemplate) return;
    const csvRows: string[][] =
      activeTemplate.tableLayout === 'vertical'
        ? [
            ['x', 'y'],
            ...rows.map((r) => [r.xText, r.yText]),
          ]
        : [
            ['Mau', ...rows.map((r, i) => r.label.trim() || String(i + 1))],
            [xLabel, ...rows.map((r) => r.xText)],
            [yLabel, ...rows.map((r) => r.yText)],
          ];

    if (stats) {
      csvRows.push([]);
      csvRows.push(['Phuong trinh hoi quy', equationText]);
      csvRows.push(['R^2', stats.r2.toFixed(decimals)]);
      csvRows.push(['r (Pearson)', stats.r.toFixed(decimals)]);
      csvRows.push(['Slope (a)', stats.slope.toFixed(6)]);
      csvRows.push(['Intercept (b)', stats.intercept.toFixed(6)]);
      csvRows.push(['RMSE / SE', stats.rmse.toFixed(6)]);
    }
    const content =
      '\uFEFF' +
      csvRows
        .map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
        .join('\r\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'so-lieu-duong-chuan.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Render authentic Excel-sheet grid tailored to either Horizontal (table on top) or Vertical (table on left)
  const renderCombinedExcelSheet = async (scale = 3): Promise<{
    canvas: HTMLCanvasElement;
    logicalW: number;
    logicalH: number;
  } | null> => {
    const svgString = serializeSvg();
    if (!svgString || !activeTemplate) return null;

    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);

    const chartImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Không thể dựng đồ thị SVG'));
      img.src = svgUrl;
    }).finally(() => {
      URL.revokeObjectURL(svgUrl);
    });

    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    const excelFont = '15px Calibri, Roboto, Arial, sans-serif';
    if (mCtx) mCtx.font = excelFont;

    const rowH = 29;

    if (activeTemplate.tableLayout === 'vertical') {
      // Side-by-side Excel layout matching Mẫu 2 screenshot: x|y table on LEFT, white chart on RIGHT
      let maxXW = 46;
      let maxYW = 56;
      if (mCtx) {
        for (const r of rows) {
          maxXW = Math.max(maxXW, mCtx.measureText(r.xText.trim()).width);
          maxYW = Math.max(maxYW, mCtx.measureText(r.yText.trim()).width);
        }
      }
      const colXW = Math.min(130, Math.max(78, Math.ceil(maxXW + 24)));
      const colYW = Math.min(130, Math.max(92, Math.ceil(maxYW + 24)));
      const tableW = colXW + colYW;
      const tableRowsCount = rows.length + 1;
      const tableH = tableRowsCount * rowH;

      const leftMargin = 20;
      const gapBetween = 18;
      const rightMargin = 48;
      const chartW = 760;
      const chartH = Math.round(chartW * (SVG_H / SVG_W));

      const logicalW = leftMargin + tableW + gapBetween + chartW + rightMargin;
      const rawH = Math.max(tableH + rowH * 4, chartH + rowH * 2.5);
      const totalGridRows = Math.ceil(rawH / rowH);
      const logicalH = totalGridRows * rowH;

      const chartX = leftMargin + tableW + gapBetween;
      const chartY = Math.round((logicalH - chartH) / 2);
      const tableX = leftMargin;
      const tableY = Math.max(rowH * 2, Math.round((logicalH - tableH) / 2) - rowH * 2);

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(logicalW * scale);
      canvas.height = Math.round(logicalH * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.scale(scale, scale);

      // White worksheet background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, logicalW, logicalH);

      // Light gray Excel gridlines across entire sheet
      ctx.strokeStyle = '#C8C8C8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      const gridStepX = 76;
      for (let x = 0.5; x <= logicalW; x += gridStepX) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, logicalH);
      }
      for (let r = 0; r <= totalGridRows; r++) {
        const y = r * rowH + 0.5;
        ctx.moveTo(0, y);
        ctx.lineTo(logicalW, y);
      }
      ctx.stroke();

      // Left vertical table (white cells + crisp black borders)
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(tableX, tableY, tableW, tableH);
      ctx.strokeStyle = '#1F2937';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let r = 0; r <= tableRowsCount; r++) {
        const y = tableY + r * rowH + 0.5;
        ctx.moveTo(tableX, y);
        ctx.lineTo(tableX + tableW, y);
      }
      ctx.moveTo(tableX + 0.5, tableY);
      ctx.lineTo(tableX + 0.5, tableY + tableH);
      ctx.moveTo(tableX + colXW + 0.5, tableY);
      ctx.lineTo(tableX + colXW + 0.5, tableY + tableH);
      ctx.moveTo(tableX + tableW + 0.5, tableY);
      ctx.lineTo(tableX + tableW + 0.5, tableY + tableH);
      ctx.stroke();

      ctx.fillStyle = '#111827';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 15px Calibri, Roboto, Arial, sans-serif';
      ctx.fillText('x', tableX + colXW / 2, tableY + rowH * 0.5 + 1);
      ctx.fillText('y', tableX + colXW + colYW / 2, tableY + rowH * 0.5 + 1);

      ctx.font = excelFont;
      rows.forEach((r, idx) => {
        const cy = tableY + (idx + 1.5) * rowH + 1;
        ctx.fillText(r.xText.trim(), tableX + colXW / 2, cy);
        ctx.fillText(r.yText.trim(), tableX + colXW + colYW / 2, cy);
      });

      // Right white chart card
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(chartX, chartY, chartW, chartH);
      ctx.drawImage(chartImg, chartX, chartY, chartW, chartH);
      ctx.strokeStyle = '#D1D5DB';
      ctx.lineWidth = 1;
      ctx.strokeRect(chartX + 0.5, chartY + 0.5, chartW - 1, chartH - 1);

      return { canvas, logicalW, logicalH };
    }

    // Horizontal layout matching Mẫu 1 screenshot: 3-row table on TOP, white chart BELOW
    const labelTextW = Math.max(
      mCtx ? mCtx.measureText('Mẫu').width : 40,
      mCtx ? mCtx.measureText(xLabel || 'X').width : 100,
      mCtx ? mCtx.measureText(yLabel || 'Y').width : 100
    );
    const labelColW = Math.min(240, Math.max(152, Math.ceil(labelTextW + 28)));

    let maxValW = 60;
    if (mCtx) {
      for (const r of rows) {
        maxValW = Math.max(
          maxValW,
          mCtx.measureText(r.label || '').width,
          mCtx.measureText(r.xText || '').width,
          mCtx.measureText(r.yText || '').width
        );
      }
    }
    const dataColW = Math.min(130, Math.max(82, Math.ceil(maxValW + 20)));
    const minSheetW = 980;
    const usedTableW = labelColW + rows.length * dataColW;
    const targetSheetW = Math.max(minSheetW, usedTableW + dataColW * 2);
    const extraCols = Math.max(1, Math.ceil((targetSheetW - usedTableW) / dataColW));
    const logicalW = usedTableW + extraCols * dataColW;

    const chartSidePad = Math.max(46, Math.round(dataColW * 0.85));
    const chartW = Math.min(logicalW - chartSidePad * 2, Math.max(760, SVG_W));
    const chartH = Math.round(chartW * (SVG_H / SVG_W));
    const chartX = Math.round((logicalW - chartW) / 2);
    const chartY = rowH * 3 + 5;

    const totalRows = Math.ceil((chartY + chartH + rowH * 1.4) / rowH);
    const logicalH = totalRows * rowH;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(logicalW * scale);
    canvas.height = Math.round(logicalH * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.scale(scale, scale);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, logicalW, logicalH);

    // Full Excel gridlines
    ctx.strokeStyle = '#C8C8C8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0.5, 0);
    ctx.lineTo(0.5, logicalH);
    ctx.moveTo(labelColW + 0.5, 0);
    ctx.lineTo(labelColW + 0.5, logicalH);
    for (let c = 1; c <= rows.length + extraCols; c++) {
      const x = labelColW + c * dataColW + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, logicalH);
    }
    for (let r = 0; r <= totalRows; r++) {
      const y = r * rowH + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(logicalW, y);
    }
    ctx.stroke();

    // Data table block
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, usedTableW, rowH * 3);
    ctx.strokeStyle = '#4B5563';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let r = 0; r <= 3; r++) {
      const y = r * rowH + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(usedTableW, y);
    }
    ctx.moveTo(0.5, 0);
    ctx.lineTo(0.5, rowH * 3);
    ctx.moveTo(labelColW + 0.5, 0);
    ctx.lineTo(labelColW + 0.5, rowH * 3);
    for (let c = 1; c <= rows.length; c++) {
      const x = labelColW + c * dataColW + 0.5;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, rowH * 3);
    }
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = excelFont;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('Mẫu', labelColW / 2, rowH * 0.5 + 1);
    ctx.fillText(xLabel || 'Nồng độ', labelColW / 2, rowH * 1.5 + 1);
    ctx.fillText(yLabel || 'Độ hấp thu', labelColW / 2, rowH * 2.5 + 1);

    ctx.textAlign = 'right';
    rows.forEach((r, idx) => {
      const cellRight = labelColW + (idx + 1) * dataColW - 8;
      ctx.fillText(r.label.trim() || String(idx + 1), cellRight, rowH * 0.5 + 1);
      ctx.fillText(r.xText.trim(), cellRight, rowH * 1.5 + 1);
      ctx.fillText(r.yText.trim(), cellRight, rowH * 2.5 + 1);
    });

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(chartX, chartY, chartW, chartH);
    ctx.drawImage(chartImg, chartX, chartY, chartW, chartH);
    ctx.strokeStyle = '#D1D5DB';
    ctx.lineWidth = 1;
    ctx.strokeRect(chartX + 0.5, chartY + 0.5, chartW - 1, chartH - 1);

    return { canvas, logicalW, logicalH };
  };

  const handlePreviewExcelPdf = async () => {
    try {
      setIsExportingPdf(true);
      const rendered = await renderCombinedExcelSheet(2);
      if (!rendered) return;
      setPdfPreviewUrl(rendered.canvas.toDataURL('image/png'));
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportExcelPdf = async () => {
    try {
      setIsExportingPdf(true);
      const rendered = await renderCombinedExcelSheet(3);
      if (!rendered) return;

      const pngBlob = await new Promise<Blob | null>((resolve) =>
        rendered.canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (!pngBlob) return;

      const pngBytes = await pngBlob.arrayBuffer();
      const pdfDoc = await PDFDocument.create();
      const pngImage = await pdfDoc.embedPng(pngBytes);

      const pageW = rendered.logicalW * 0.75;
      const pageH = rendered.logicalH * 0.75;
      const page = pdfDoc.addPage([pageW, pageH]);
      page.drawImage(pngImage, {
        x: 0,
        y: 0,
        width: pageW,
        height: pageH,
      });

      const pdfBytes = await pdfDoc.save();
      const pdfBlob = new Blob([pdfBytes.slice().buffer], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(pdfBlob);
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download =
        activeTemplate?.id === 'vertical-green'
          ? 'do-thi-duong-chuan-doc-excel.pdf'
          : 'bang-va-do-thi-hoi-quy.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(pdfUrl);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const solvedC = useMemo(() => {
    if (!stats || Math.abs(stats.slope) < 1e-18) return null;
    const aVal = parseLocaleNumber(calcInputA);
    if (aVal === null) return null;
    return (aVal - stats.intercept) / stats.slope;
  }, [stats, calcInputA]);

  const solvedA = useMemo(() => {
    if (!stats) return null;
    const cVal = parseLocaleNumber(calcInputC);
    if (cVal === null) return null;
    return stats.slope * cVal + stats.intercept;
  }, [stats, calcInputC]);

  const hoveredPoint =
    hoveredIdx !== null && stats
      ? stats.points.find((p) => p.index === hoveredIdx) ?? null
      : null;

  return (
    <div className="rounded-2xl border border-slate-800 hover:border-emerald-500/40 bg-[#0B1220] overflow-hidden shadow-xl transition-colors">
      {/* Collapsible Card Header */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        className={`w-full px-4 sm:px-6 py-4 bg-[#070B14] hover:bg-[#0A1120] flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
          isExpanded ? 'border-b border-slate-800' : ''
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <span className="flex items-center justify-center w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-heading text-base sm:text-lg font-bold text-slate-50">
                Vẽ đồ thị đường chuẩn &amp; Hồi quy tuyến tính
              </h3>
              <span className="px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-wider rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 shrink-0">
                {TEMPLATE_LIST.length} mẫu đồ thị · Excel / PDF
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              Chọn mẫu bảng &amp; biểu đồ phù hợp với bài thực tập — tự tính phương trình hồi quy, R² và xuất PDF nền lưới Excel.
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] border border-slate-700 text-xs font-semibold text-emerald-300 shrink-0">
          <span>{isExpanded ? 'Thu gọn' : 'Mở công cụ'}</span>
          {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {isExpanded && (
        <div className="p-4 sm:p-6">
          {/* Step 1: Template Selection Grid */}
          {!activeTemplate ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-xs font-mono uppercase tracking-wider text-emerald-400 font-semibold">
                    Bước 1 · Chọn mẫu đồ thị
                  </p>
                  <h4 className="mt-0.5 font-heading text-lg font-bold text-slate-50">
                    Bạn muốn vẽ loại đồ thị nào?
                  </h4>
                </div>
                <p className="text-xs text-slate-400">
                  Mỗi lựa chọn có sẵn bộ công cụ bảng nhập, định dạng trục và mẫu xuất PDF riêng.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {TEMPLATE_LIST.map((tpl) => {
                  const isGreen = tpl.id === 'vertical-green';
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => openTemplate(tpl.id)}
                      className={`group rounded-2xl border bg-[#070B14] hover:bg-[#0D1628] p-4 text-left flex flex-col gap-3.5 transition-all cursor-pointer ${
                        isGreen
                          ? 'border-slate-800 hover:border-emerald-400/60'
                          : 'border-slate-800 hover:border-cyan-400/60'
                      }`}
                    >
                      <TemplateThumbnail template={tpl} />

                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${
                              isGreen
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                            }`}
                          >
                            {tpl.shortTag}
                          </span>
                        </div>
                        <h5 className="font-heading text-base font-bold text-slate-50 group-hover:text-white">
                          {tpl.name}
                        </h5>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {tpl.description}
                        </p>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {tpl.badges.map((badge) => (
                            <span
                              key={badge}
                              className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700/80 text-[10px] font-mono text-slate-300"
                            >
                              {badge}
                            </span>
                          ))}
                        </div>
                        <span
                          className={`text-xs font-semibold whitespace-nowrap ${
                            isGreen ? 'text-emerald-300' : 'text-cyan-300'
                          }`}
                        >
                          Sử dụng mẫu →
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Step 2: Dedicated Toolkit for Selected Template */
            <div className="space-y-6">
              {/* Sub-header with Back button & Template Quick Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedTemplate(null)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Đổi mẫu khác</span>
                  </button>
                  <div className="min-w-0">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                      {activeTemplate.shortTag}
                    </span>
                    <h4 className="font-heading text-sm sm:text-base font-bold text-slate-100 truncate">
                      {activeTemplate.name}
                    </h4>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={loadSampleData}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Nạp dữ liệu mẫu</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 border border-emerald-500/40 text-xs font-medium text-emerald-300 transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất CSV</span>
                  </button>
                </div>
              </div>

              {/* Editable Spreadsheet Section */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={addSample}
                      disabled={rows.length >= 20}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 disabled:opacity-40 border border-cyan-500/35 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{activeTemplate.tableLayout === 'vertical' ? 'Thêm dòng' : 'Thêm mẫu'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={removeLastSample}
                      disabled={rows.length <= 2}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 disabled:opacity-40 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <span>{activeTemplate.tableLayout === 'vertical' ? 'Bớt dòng cuối' : 'Bớt cột cuối'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={clearAllValues}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-medium text-rose-300 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa số liệu</span>
                    </button>
                  </div>

                  {pasteNotice ? (
                    <span className="text-xs font-medium text-emerald-300">{pasteNotice}</span>
                  ) : (
                    <span className="text-[11px] font-mono text-slate-400">
                      Mẹo: Hỗ trợ Ctrl+V dán trực tiếp từ Excel · Chấp nhận dấu phẩy hoặc chấm
                    </span>
                  )}
                </div>

                {activeTemplate.tableLayout === 'vertical' ? (
                  /* Vertical 2-Column Table (x | y) matching Mẫu 2 */
                  <div className="overflow-x-auto rounded-lg border border-slate-400/70 bg-white shadow-inner max-w-md">
                    <table className="w-full border-collapse text-slate-900 text-xs sm:text-sm">
                      <thead>
                        <tr className="bg-[#E9ECEF] text-slate-600 font-mono text-[11px]">
                          <th className="w-10 border-b border-r border-slate-300 py-1 text-center font-normal" />
                          <th className="border-b border-r border-slate-300 py-1 text-center font-semibold">
                            A
                          </th>
                          <th className="border-b border-r border-slate-300 py-1 text-center font-semibold">
                            B
                          </th>
                          <th className="w-9 border-b border-slate-300 py-1" />
                        </tr>
                        <tr className="bg-[#F8FAFC] text-slate-900">
                          <td className="bg-[#E9ECEF] border-b border-r border-slate-300 text-center font-mono text-[11px] text-slate-600 py-1.5">
                            1
                          </td>
                          <th className="border-b border-r border-slate-300 py-1.5 text-center font-bold">
                            x
                          </th>
                          <th className="border-b border-r border-slate-300 py-1.5 text-center font-bold">
                            y
                          </th>
                          <td className="border-b border-slate-300" />
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row, idx) => {
                          const xInvalid = row.xText.trim() !== '' && parseLocaleNumber(row.xText) === null;
                          const yInvalid = row.yText.trim() !== '' && parseLocaleNumber(row.yText) === null;
                          return (
                            <tr key={row.id}>
                              <td className="bg-[#E9ECEF] border-b border-r border-slate-300 text-center font-mono text-[11px] text-slate-600 py-1">
                                {idx + 2}
                              </td>
                              <td className="border-b border-r border-slate-300 p-0">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={row.xText}
                                  onChange={(e) => updateCell(row.id, 'xText', e.target.value)}
                                  onPaste={(e) => handleCellPaste(e, idx, 'xText')}
                                  placeholder="0.0000"
                                  aria-label={`x dòng ${idx + 1}`}
                                  className={`w-full px-2.5 py-1.5 text-center font-mono tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 ${
                                    xInvalid
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-white text-slate-900 focus:bg-emerald-50/70'
                                  }`}
                                />
                              </td>
                              <td className="border-b border-r border-slate-300 p-0">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={row.yText}
                                  onChange={(e) => updateCell(row.id, 'yText', e.target.value)}
                                  onPaste={(e) => handleCellPaste(e, idx, 'yText')}
                                  placeholder="0.0000"
                                  aria-label={`y dòng ${idx + 1}`}
                                  className={`w-full px-2.5 py-1.5 text-center font-mono tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 ${
                                    yInvalid
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-white text-slate-900 focus:bg-emerald-50/70'
                                  }`}
                                />
                              </td>
                              <td className="border-b border-slate-300 text-center p-0 bg-[#F8FAFC]">
                                {rows.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => removeSampleAt(row.id)}
                                    aria-label={`Xóa dòng ${idx + 1}`}
                                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                                  >
                                    <X className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  /* Horizontal 3-Row Table matching Mẫu 1 */
                  <div className="overflow-x-auto rounded-lg border border-slate-400/70 bg-white shadow-inner">
                    <table className="w-full border-collapse text-slate-900 text-xs sm:text-sm min-w-[620px]">
                      <thead>
                        <tr className="bg-[#E9ECEF] text-slate-600 font-mono text-[11px]">
                          <th className="w-10 border-b border-r border-slate-300 py-1 text-center font-normal" />
                          <th className="w-44 border-b border-r border-slate-300 py-1 text-center font-semibold">
                            A
                          </th>
                          {rows.map((row, idx) => (
                            <th
                              key={row.id}
                              className="min-w-[100px] border-b border-r border-slate-300 py-1 px-1 text-center font-semibold relative group"
                            >
                              <span>{excelColumnLetter(idx + 1)}</span>
                              {rows.length > 2 && (
                                <button
                                  type="button"
                                  onClick={() => removeSampleAt(row.id)}
                                  title={`Xóa cột ${excelColumnLetter(idx + 1)}`}
                                  aria-label={`Xóa mẫu ${row.label || idx + 1}`}
                                  className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute right-1 top-1/2 -translate-y-1/2 p-0.5 rounded hover:bg-rose-100 text-rose-600 transition-opacity cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="bg-[#E9ECEF] border-b border-r border-slate-300 text-center font-mono text-[11px] text-slate-600 py-1.5">
                            1
                          </td>
                          <td className="border-b border-r border-slate-300 bg-[#F8FAFC] px-3 py-1.5 font-semibold text-center text-slate-800">
                            Mẫu
                          </td>
                          {rows.map((row) => (
                            <td key={row.id} className="border-b border-r border-slate-300 p-0">
                              <input
                                type="text"
                                value={row.label}
                                onChange={(e) => updateCell(row.id, 'label', e.target.value)}
                                aria-label={`Tên mẫu ${row.label}`}
                                className="w-full px-2 py-1.5 text-center font-medium text-slate-900 bg-white focus:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600"
                              />
                            </td>
                          ))}
                        </tr>
                        <tr>
                          <td className="bg-[#E9ECEF] border-b border-r border-slate-300 text-center font-mono text-[11px] text-slate-600 py-1.5">
                            2
                          </td>
                          <td className="border-b border-r border-slate-300 bg-[#F8FAFC] p-0">
                            <input
                              type="text"
                              value={xLabel}
                              onChange={(e) => setXLabel(e.target.value)}
                              aria-label="Tên trục hoành (X)"
                              className="w-full px-2.5 py-1.5 text-center font-semibold text-slate-800 bg-transparent focus:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600"
                            />
                          </td>
                          {rows.map((row, idx) => {
                            const invalid = row.xText.trim() !== '' && parseLocaleNumber(row.xText) === null;
                            return (
                              <td key={row.id} className="border-b border-r border-slate-300 p-0">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={row.xText}
                                  onChange={(e) => updateCell(row.id, 'xText', e.target.value)}
                                  onPaste={(e) => handleCellPaste(e, idx, 'xText')}
                                  placeholder="0.0000"
                                  aria-label={`${xLabel} - Mẫu ${row.label || idx + 1}`}
                                  className={`w-full px-2 py-1.5 text-right font-mono tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 ${
                                    invalid
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-white text-slate-900 focus:bg-sky-50'
                                  }`}
                                />
                              </td>
                            );
                          })}
                        </tr>
                        <tr>
                          <td className="bg-[#E9ECEF] border-r border-slate-300 text-center font-mono text-[11px] text-slate-600 py-1.5">
                            3
                          </td>
                          <td className="border-r border-slate-300 bg-[#F8FAFC] p-0">
                            <input
                              type="text"
                              value={yLabel}
                              onChange={(e) => setYLabel(e.target.value)}
                              aria-label="Tên trục tung (Y)"
                              className="w-full px-2.5 py-1.5 text-center font-semibold text-slate-800 bg-transparent focus:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600"
                            />
                          </td>
                          {rows.map((row, idx) => {
                            const invalid = row.yText.trim() !== '' && parseLocaleNumber(row.yText) === null;
                            return (
                              <td key={row.id} className="border-r border-slate-300 p-0">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={row.yText}
                                  onChange={(e) => updateCell(row.id, 'yText', e.target.value)}
                                  onPaste={(e) => handleCellPaste(e, idx, 'yText')}
                                  placeholder="0.0000"
                                  aria-label={`${yLabel} - Mẫu ${row.label || idx + 1}`}
                                  className={`w-full px-2 py-1.5 text-right font-mono tabular-nums placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-emerald-600 ${
                                    invalid
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-white text-slate-900 focus:bg-sky-50'
                                  }`}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Chart Labels & Per-Template Controls */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                <div className="md:col-span-6 space-y-1">
                  <label
                    htmlFor="reg-chart-title"
                    className="block text-[11px] font-mono uppercase tracking-wider text-slate-400"
                  >
                    Tiêu đề biểu đồ
                  </label>
                  <input
                    id="reg-chart-title"
                    type="text"
                    value={chartTitle}
                    onChange={(e) => setChartTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs sm:text-sm text-slate-100"
                  />
                </div>
                <div className="md:col-span-3 space-y-1">
                  <label
                    htmlFor="reg-x-label"
                    className="block text-[11px] font-mono uppercase tracking-wider text-slate-400"
                  >
                    Nhãn trục X
                  </label>
                  <input
                    id="reg-x-label"
                    type="text"
                    value={xLabel}
                    onChange={(e) => setXLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs sm:text-sm text-slate-100"
                  />
                </div>
                <div className="md:col-span-3 space-y-1">
                  <label
                    htmlFor="reg-y-label"
                    className="block text-[11px] font-mono uppercase tracking-wider text-slate-400"
                  >
                    Nhãn trục Y
                  </label>
                  <input
                    id="reg-y-label"
                    type="text"
                    value={yLabel}
                    onChange={(e) => setYLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#070B14] border border-slate-700 focus:border-cyan-400 focus:outline-none text-xs sm:text-sm text-slate-100"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={forceZero}
                    onChange={(e) => setForceZero(e.target.checked)}
                    className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
                  />
                  <span>Ép qua gốc (0, 0)</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showDataLabels}
                    onChange={(e) => setShowDataLabels(e.target.checked)}
                    className="w-4 h-4 rounded accent-emerald-400 cursor-pointer"
                  />
                  <span>Hiện nhãn giá trị trên điểm</span>
                </label>

                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showR2OnChart}
                    onChange={(e) => setShowR2OnChart(e.target.checked)}
                    className="w-4 h-4 rounded accent-cyan-400 cursor-pointer"
                  />
                  <span>Hiện R² trên biểu đồ</span>
                </label>

                <div className="inline-flex items-center gap-1.5">
                  <span>Chữ số thập phân:</span>
                  <select
                    value={decimals}
                    onChange={(e) => setDecimals(Number(e.target.value))}
                    aria-label="Số chữ số thập phân hiển thị"
                    className="px-2 py-1 rounded-lg bg-[#070B14] border border-slate-700 text-xs font-mono text-slate-100 focus:border-cyan-400 focus:outline-none cursor-pointer"
                  >
                    <option value={3}>3</option>
                    <option value={4}>4</option>
                    <option value={5}>5</option>
                    <option value={6}>6</option>
                  </select>
                </div>
              </div>

              {/* Metrics Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                <div className="col-span-2 rounded-xl bg-[#070B14] border border-cyan-500/35 px-3.5 py-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-cyan-400">
                    Phương trình hồi quy
                  </p>
                  <p className="mt-0.5 font-mono text-sm sm:text-base font-bold text-slate-50 truncate tabular-nums">
                    {equationText}
                  </p>
                </div>
                <div className="rounded-xl bg-[#070B14] border border-emerald-500/35 px-3.5 py-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
                    Hệ số R²
                  </p>
                  <p className="mt-0.5 font-mono text-sm sm:text-base font-bold text-emerald-300 tabular-nums">
                    {stats ? stats.r2.toFixed(decimals) : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#070B14] border border-slate-800 px-3.5 py-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Hệ số r
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-200 tabular-nums">
                    {stats ? stats.r.toFixed(decimals) : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#070B14] border border-slate-800 px-3.5 py-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Hệ số góc (a)
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-200 tabular-nums">
                    {stats ? stats.slope.toFixed(decimals) : '—'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#070B14] border border-slate-800 px-3.5 py-2.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                    Tung độ gốc (b)
                  </p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-200 tabular-nums">
                    {stats ? stats.intercept.toFixed(decimals) : '—'}
                  </p>
                </div>
              </div>

              {/* Export Bar + Chart Canvas */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-mono text-slate-400">
                    Đồ thị chuẩn báo cáo ({stats ? `${stats.n} điểm hợp lệ` : 'cần tối thiểu 2 cặp số liệu hợp lệ'})
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyEquation}
                      disabled={!stats}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      {copiedEq ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span className="text-emerald-300">Đã sao chép</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Sao chép PT &amp; R²</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSvg}
                      disabled={!stats}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải SVG</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadPng}
                      disabled={!stats}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 disabled:opacity-40 border border-slate-700 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Tải PNG đồ thị</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handlePreviewExcelPdf()}
                      disabled={!stats || isExportingPdf}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0E1525] hover:bg-slate-800 disabled:opacity-40 border border-emerald-500/40 text-xs font-medium text-emerald-300 transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Xem trước PDF</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExportExcelPdf()}
                      disabled={!stats || isExportingPdf}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-xs font-semibold text-slate-950 transition-colors cursor-pointer"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>{isExportingPdf ? 'Đang xuất...' : 'Xuất PDF (lưới Excel)'}</span>
                    </button>
                  </div>
                </div>

                {/* Crisp White Excel Export Canvas */}
                <div className="relative rounded-xl border border-slate-300 bg-white p-2 sm:p-4 shadow-md overflow-hidden">
                  <svg
                    ref={svgRef}
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                    className="w-full h-auto block select-none"
                    role="img"
                    aria-label={chartTitle || 'Đồ thị hồi quy tuyến tính'}
                  >
                    <rect x="0" y="0" width={SVG_W} height={SVG_H} fill="#FFFFFF" />

                    {/* Title */}
                    {titleLines.map((line, i) => (
                      <text
                        key={i}
                        x={SVG_W / 2}
                        y={36 + i * 28}
                        textAnchor="middle"
                        fill="#111827"
                        fontFamily="Calibri, Roboto, Arial, sans-serif"
                        fontSize="21"
                        fontWeight="700"
                      >
                        {line}
                      </text>
                    ))}

                    {/* Plot Frame */}
                    <rect
                      x={PLOT_LEFT}
                      y={plotTop}
                      width={plotW}
                      height={plotH}
                      fill="#FFFFFF"
                      stroke="#BFBFBF"
                      strokeWidth="1"
                    />

                    {/* Horizontal Gridlines & Y Ticks */}
                    {yScale.ticks.map((tick) => {
                      const py = mapY(tick);
                      return (
                        <g key={`y-${tick}`}>
                          <line
                            x1={PLOT_LEFT}
                            y1={py}
                            x2={PLOT_RIGHT}
                            y2={py}
                            stroke="#D9D9D9"
                            strokeWidth="1"
                          />
                          <text
                            x={PLOT_LEFT - 10}
                            y={py + 4}
                            textAnchor="end"
                            fill="#1F2937"
                            fontFamily="Calibri, Roboto, Arial, sans-serif"
                            fontSize="13"
                            fontWeight="600"
                          >
                            {formatTickValue(tick, activeTemplate.yTickFixedDecimals)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Vertical Gridlines & X Ticks */}
                    {xScale.ticks.map((tick) => {
                      const px = mapX(tick);
                      return (
                        <g key={`x-${tick}`}>
                          <line
                            x1={px}
                            y1={plotTop}
                            x2={px}
                            y2={PLOT_BOTTOM}
                            stroke="#D9D9D9"
                            strokeWidth="1"
                          />
                          <text
                            x={px}
                            y={PLOT_BOTTOM + 22}
                            textAnchor="middle"
                            fill="#1F2937"
                            fontFamily="Calibri, Roboto, Arial, sans-serif"
                            fontSize="13"
                            fontWeight="600"
                          >
                            {formatTickValue(tick, activeTemplate.xTickFixedDecimals)}
                          </text>
                        </g>
                      );
                    })}

                    <line
                      x1={PLOT_LEFT}
                      y1={plotTop}
                      x2={PLOT_LEFT}
                      y2={PLOT_BOTTOM}
                      stroke="#9CA3AF"
                      strokeWidth="1.2"
                    />
                    <line
                      x1={PLOT_LEFT}
                      y1={PLOT_BOTTOM}
                      x2={PLOT_RIGHT}
                      y2={PLOT_BOTTOM}
                      stroke="#9CA3AF"
                      strokeWidth="1.2"
                    />

                    {/* Axis Titles */}
                    <text
                      x={PLOT_LEFT + plotW / 2}
                      y={SVG_H - 18}
                      textAnchor="middle"
                      fill="#111827"
                      fontFamily="Calibri, Roboto, Arial, sans-serif"
                      fontSize="15"
                      fontWeight="600"
                    >
                      {xLabel || 'X'}
                    </text>

                    <text
                      x={26}
                      y={plotTop + plotH / 2}
                      textAnchor="middle"
                      fill="#111827"
                      fontFamily="Calibri, Roboto, Arial, sans-serif"
                      fontSize="15"
                      fontWeight="600"
                      transform={`rotate(-90 26 ${plotTop + plotH / 2})`}
                    >
                      {yLabel || 'Y'}
                    </text>

                    {/* Dotted Linear Trendline */}
                    {stats && (
                      <line
                        x1={mapX(stats.minX)}
                        y1={mapY(stats.slope * stats.minX + stats.intercept)}
                        x2={mapX(stats.maxX)}
                        y2={mapY(stats.slope * stats.maxX + stats.intercept)}
                        stroke={activeTemplate.trendlineColor}
                        strokeWidth="2.4"
                        strokeDasharray="1.5 6"
                        strokeLinecap="round"
                      />
                    )}

                    {/* Scatter Points + Optional Value Labels */}
                    {stats &&
                      stats.points.map((pt) => {
                        const cx = mapX(pt.x);
                        const cy = mapY(pt.y);
                        const isHovered = hoveredIdx === pt.index;
                        const labelY = cy - 14;
                        return (
                          <g
                            key={pt.index}
                            onMouseEnter={() => setHoveredIdx(pt.index)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            style={{ cursor: 'pointer' }}
                          >
                            <circle cx={cx} cy={cy} r={12} fill="transparent" />
                            {isHovered && (
                              <circle
                                cx={cx}
                                cy={cy}
                                r={9}
                                fill={
                                  activeTemplate.id === 'vertical-green'
                                    ? 'rgba(0,128,0,0.18)'
                                    : 'rgba(0,0,128,0.16)'
                                }
                              />
                            )}
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isHovered ? 6.2 : 5.2}
                              fill={activeTemplate.dotColor}
                              stroke="#FFFFFF"
                              strokeWidth={isHovered ? 1.5 : 0.9}
                            />
                            {showDataLabels && (
                              <text
                                x={cx}
                                y={labelY}
                                textAnchor="middle"
                                fill={activeTemplate.dataLabelColor}
                                fontFamily="Calibri, Roboto, Arial, sans-serif"
                                fontSize="13.5"
                                fontWeight="600"
                              >
                                {pt.yRaw || pt.y}
                              </text>
                            )}
                          </g>
                        );
                      })}

                    {/* Equation (& optional R²) Callout */}
                    {stats && (
                      <g>
                        <rect
                          x={eqBoxPos.x - 98}
                          y={eqBoxPos.y - 20}
                          width={196}
                          height={showR2OnChart ? 48 : 28}
                          rx={4}
                          fill="rgba(255,255,255,0.9)"
                        />
                        <text
                          x={eqBoxPos.x}
                          y={eqBoxPos.y}
                          textAnchor="middle"
                          fill="#111827"
                          fontFamily="Calibri, Roboto, Arial, sans-serif"
                          fontSize="14.5"
                          fontWeight="600"
                        >
                          {equationText}
                        </text>
                        {showR2OnChart && (
                          <text
                            x={eqBoxPos.x}
                            y={eqBoxPos.y + 20}
                            textAnchor="middle"
                            fill="#111827"
                            fontFamily="Calibri, Roboto, Arial, sans-serif"
                            fontSize="14.5"
                            fontWeight="600"
                          >
                            {r2Text}
                          </text>
                        )}
                      </g>
                    )}

                    {/* Empty State Hint */}
                    {!stats && (
                      <text
                        x={PLOT_LEFT + plotW / 2}
                        y={plotTop + plotH / 2}
                        textAnchor="middle"
                        fill="#6B7280"
                        fontFamily="Calibri, Roboto, Arial, sans-serif"
                        fontSize="15"
                      >
                        Vui lòng nhập ít nhất 2 cặp số liệu hợp lệ (x, y) để vẽ đồ thị
                      </text>
                    )}
                  </svg>

                  {/* Hover Inspector */}
                  {hoveredPoint && stats && (
                    <div className="mt-2 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-slate-800">
                      <span
                        className="font-bold"
                        style={{ color: activeTemplate.dotColor }}
                      >
                        Mẫu {hoveredPoint.label}
                      </span>
                      <span>x = {hoveredPoint.x}</span>
                      <span>y = {hoveredPoint.y}</span>
                      <span>
                        ŷ = {(stats.slope * hoveredPoint.x + stats.intercept).toFixed(decimals + 1)}
                      </span>
                      <span>
                        Sai số ={' '}
                        {(hoveredPoint.y - (stats.slope * hoveredPoint.x + stats.intercept)).toFixed(
                          decimals + 1
                        )}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Forward / Reverse Calculator */}
              {stats && (
                <div className="rounded-xl bg-[#070B14] border border-slate-800 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                    <Calculator className="w-4 h-4" />
                    <span>Tính nhanh từ phương trình đường chuẩn</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                      <label htmlFor="calc-input-a" className="text-slate-300 shrink-0 min-w-[140px]">
                        Nhập y ({yLabel || 'A'}):
                      </label>
                      <input
                        id="calc-input-a"
                        type="text"
                        inputMode="decimal"
                        value={calcInputA}
                        onChange={(e) => setCalcInputA(e.target.value)}
                        placeholder="0.0000"
                        className="w-full sm:w-32 px-2.5 py-1.5 rounded-lg bg-[#0E1525] border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-slate-100 placeholder:text-slate-500"
                      />
                      <span className="font-mono text-emerald-300 font-semibold">
                        → x = {solvedC !== null ? solvedC.toFixed(decimals) : '—'}
                      </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-2 text-xs">
                      <label htmlFor="calc-input-c" className="text-slate-300 shrink-0 min-w-[140px]">
                        Nhập x ({xLabel || 'C'}):
                      </label>
                      <input
                        id="calc-input-c"
                        type="text"
                        inputMode="decimal"
                        value={calcInputC}
                        onChange={(e) => setCalcInputC(e.target.value)}
                        placeholder="0.0000"
                        className="w-full sm:w-32 px-2.5 py-1.5 rounded-lg bg-[#0E1525] border border-slate-700 focus:border-cyan-400 focus:outline-none font-mono text-slate-100 placeholder:text-slate-500"
                      />
                      <span className="font-mono text-cyan-300 font-semibold">
                        → y = {solvedA !== null ? solvedA.toFixed(decimals) : '—'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Excel-Grid PDF Preview Modal */}
      {pdfPreviewUrl && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
          onClick={() => setPdfPreviewUrl(null)}
        >
          <div
            className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-700 bg-[#0B1220] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Xem trước file PDF nền lưới Excel"
          >
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-[#070B14] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-heading text-sm sm:text-base font-bold text-slate-50">
                  Xem trước bản xuất PDF (bảng &amp; đồ thị trên nền lưới Excel)
                </h4>
                <p className="text-[11px] text-slate-400">
                  Ảnh sắc nét 300 DPI, đầy đủ dấu tiếng Việt — sẵn sàng chèn báo cáo hoặc in ấn.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleExportExcelPdf()}
                  disabled={isExportingPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-xs font-semibold text-slate-950 transition-colors cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{isExportingPdf ? 'Đang xuất...' : 'Tải file PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPdfPreviewUrl(null)}
                  aria-label="Đóng xem trước"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 bg-slate-900/80 flex items-start justify-center">
              <img
                src={pdfPreviewUrl}
                alt="Bản xem trước bảng số liệu và đồ thị hồi quy trên nền lưới Excel"
                className="w-full h-auto rounded-lg border border-slate-400 bg-white shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
