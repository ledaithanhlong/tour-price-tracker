'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';
import TourCard from '@/components/TourCard';
import FilterBar from '@/components/FilterBar';

// ── Types ─────────────────────────────────────────────────────
export interface Tour {
  tour_code: string;
  sub_tour_code: string;
  tour_name: string;
  ten_cong_ty: string;
  tour_type: string;
  quoc_gia: string;
  khu_vuc: string;
  category: string;
  vehicle: string;
  duration: string;
  noi_khoi_hanh: string;
  thang: number | null;
  departure_date: string;
  seats_available: number | null;
  sale_price: number;
  price_final: number;
  discount_amount: number;
  is_discount: string;
  promotion: string;
  source: string;
  scraped_at: string;
}

export interface FilterState {
  search: string;
  source: string;
  tourType: string;
  khuVuc: string;
  month: string;
}

// ── Constants ─────────────────────────────────────────────────
const API_BASE = 'http://localhost/travel-scraper/api/get_tours_v3.php';
const PAGE_1_SIZE = 6;   // trang 1: 3x2
const PAGE_N_SIZE = 12;  // trang 2+: 3x4

const SOURCES = [
  { value: 'vietravel', label: 'Vietravel' },
  { value: 'benthanhtourist', label: 'BenThanh Tourist' },
  { value: 'dulichviet', label: 'Du Lịch Việt' },
];
const KHU_VUC_LIST = ['Đông Nam Á', 'Đông Bắc Á', 'Châu Âu', 'Châu Mỹ', 'Châu Úc', 'Khác'];

const SOURCE_LABEL: Record<string, string> = {
  vietravel: 'Vietravel', benthanhtourist: 'BenThanh Tourist', dulichviet: 'Du Lịch Việt',
};
const SOURCE_COLOR: Record<string, string> = {
  vietravel: 'bg-[#E3F2FD] text-[#1976D2]',
  benthanhtourist: 'bg-[#FFF3E0] text-[#E65100]',
  dulichviet: 'bg-[#E8F5E9] text-[#2E7D32]',
};
const CHART_COLORS = ['#1976D2', '#FF6B35', '#2E7D32', '#9C27B0', '#F57C00', '#0097A7'];

// ── Pagination helper ─────────────────────────────────────────
function getPageSlice(tours: Tour[], page: number): Tour[] {
  if (page === 1) return tours.slice(0, PAGE_1_SIZE);
  const offset = PAGE_1_SIZE + (page - 2) * PAGE_N_SIZE;
  return tours.slice(offset, offset + PAGE_N_SIZE);
}

function getTotalPages(total: number): number {
  if (total <= PAGE_1_SIZE) return 1;
  return 1 + Math.ceil((total - PAGE_1_SIZE) / PAGE_N_SIZE);
}

function getPaginationRange(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
  if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
  return [1, '...', current - 1, current, current + 1, '...', total];
}

// ── Sub-components ────────────────────────────────────────────
export function SourceBadge({ source, label }: { source: string; label: string }) {
  const cls = SOURCE_COLOR[source] || 'bg-[#F5F5F5] text-[#757575]';
  return <span className={`rounded-full px-2.5 py-0.5 text-[0.7rem] font-semibold ${cls}`}>{label}</span>;
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-2xl border border-[#BBDEFB] bg-white px-6 py-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">{label}</p>
      <p className="mt-2 text-2xl font-bold text-[#0D47A1]">{value}</p>
      {sub && <p className="mt-1 text-xs text-[#757575]">{sub}</p>}
    </div>
  );
}

function PaginationBtn({ label, onClick, disabled }: { label: string; onClick: () => void; disabled: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled}
      className="min-w-[2rem] rounded-lg border border-[#BBDEFB] bg-white px-3 py-1.5 text-sm font-semibold text-[#1976D2] transition hover:bg-[#F0F7FF] disabled:cursor-not-allowed disabled:opacity-30">
      {label}
    </button>
  );
}

// ── Chart tooltip ─────────────────────────────────────────────
function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: { value: number; name?: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-[#BBDEFB] bg-white px-3 py-2 shadow-md text-xs">
      {label && <p className="font-semibold text-[#0D47A1] mb-1">{label}</p>}
      {payload.map((p, i) => (
        <p key={i} className="text-[#212121]">
          {p.name && <span className="text-[#757575]">{p.name}: </span>}
          {typeof p.value === 'number' && p.value > 1000
            ? new Intl.NumberFormat('vi-VN').format(p.value)
            : p.value}
        </p>
      ))}
    </div>
  );
}

// ── Dashboard Charts (trang 1 only) ───────────────────────────
function DashboardCharts({ tours }: { tours: Tour[] }) {
  // 1. Số lịch theo công ty
  const byCompany = useMemo(() => {
    const map: Record<string, number> = {};
    tours.forEach(t => {
      const label = SOURCE_LABEL[t.source] || t.source;
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [tours]);

  // 2. Số tour theo khu vực (pie)
  const byKhuVuc = useMemo(() => {
    const map: Record<string, number> = {};
    tours.forEach(t => {
      const k = t.khu_vuc || 'Khác';
      map[k] = (map[k] || 0) + 1;
    });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({ name, value }));
  }, [tours]);

  // 3. Giá TB theo tháng — breakout theo công ty
  const byMonth = useMemo(() => {
    const map: Record<number, Record<string, { total: number; count: number }>> = {};
    const companies = ['Vietravel', 'BenThanh Tourist', 'Du Lịch Việt'];
    tours.forEach(t => {
      const m = t.thang || new Date(t.departure_date).getMonth() + 1;
      if (m < 5 || m > 8) return; // chỉ lấy tháng 5-8
      const label = SOURCE_LABEL[t.source] || t.source;
      if (!map[m]) map[m] = {};
      if (!map[m][label]) map[m][label] = { total: 0, count: 0 };
      map[m][label].total += Number(t.price_final);
      map[m][label].count += 1;
    });
    return Object.entries(map)
      .sort((a, b) => Number(a[0]) - Number(b[0]))
      .map(([month, bySource]) => {
        const row: Record<string, number | string> = { name: `T${month}` };
        companies.forEach(c => {
          if (bySource[c]) row[c] = Math.round(bySource[c].total / bySource[c].count / 1_000_000 * 10) / 10;
        });
        return row;
      });
  }, [tours]);

  // 4. Nơi khởi hành theo công ty (stacked bar)
  const byDeparture = useMemo(() => {
    const companies = ['Vietravel', 'BenThanh Tourist', 'Du Lịch Việt'];
    const map: Record<string, Record<string, number>> = {};
    companies.forEach(c => { map[c] = {}; });
    tours.forEach(t => {
      const label = SOURCE_LABEL[t.source] || t.source;
      const dep = t.noi_khoi_hanh || 'Khác';
      if (!map[label]) return;
      map[label][dep] = (map[label][dep] || 0) + 1;
    });
    // Top 5 điểm khởi hành phổ biến nhất
    const depCount: Record<string, number> = {};
    tours.forEach(t => {
      const dep = t.noi_khoi_hanh || 'Khác';
      depCount[dep] = (depCount[dep] || 0) + 1;
    });
    const topDeps = Object.entries(depCount)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([d]) => d);
    return companies.map(c => {
      const row: Record<string, number | string> = { name: c };
      topDeps.forEach(dep => { row[dep] = map[c]?.[dep] || 0; });
      return row;
    });
  }, [tours]);

  const topDeps = useMemo(() => {
    const depCount: Record<string, number> = {};
    tours.forEach(t => {
      const dep = t.noi_khoi_hanh || 'Khác';
      depCount[dep] = (depCount[dep] || 0) + 1;
    });
    return Object.entries(depCount).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([d]) => d);
  }, [tours]);

  if (!tours.length) return null;

  return (
    <section className="mt-5 grid gap-4 lg:grid-cols-4">
      {/* Chart 1: Lịch theo công ty */}
      <div className="rounded-2xl border border-[#BBDEFB] bg-white p-5 shadow-sm lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">Lịch khởi hành theo công ty</p>
        <div className="mt-4 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCompany} barSize={32}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3F2FD" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#757575' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#757575' }} axisLine={false} tickLine={false} width={36} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F5FAFF' }} />
              <Bar dataKey="value" name="Số lịch" radius={[6, 6, 0, 0]}>
                {byCompany.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Khu vực (pie) */}
      <div className="rounded-2xl border border-[#BBDEFB] bg-white p-5 shadow-sm lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">Phân bổ khu vực</p>
        <div className="mt-4 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={byKhuVuc} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={65} innerRadius={32}>
                {byKhuVuc.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10, color: '#757575' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 3: Xu hướng giá theo tháng — 3 đường */}
      <div className="rounded-2xl border border-[#BBDEFB] bg-white p-5 shadow-sm lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">
          Xu hướng giá TB theo tháng <span className="normal-case font-normal text-[#9E9E9E]">(tr.đ)</span>
        </p>
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={byMonth}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3F2FD" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#757575' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#757575' }} axisLine={false} tickLine={false} width={32} />
              <Tooltip content={<ChartTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10, color: '#757575', marginTop: 8 }} />
              <Line type="monotone" dataKey="Vietravel" stroke="#1976D2" strokeWidth={2} dot={{ r: 2.5, fill: '#1976D2' }} activeDot={{ r: 4 }} connectNulls />
              <Line type="monotone" dataKey="BenThanh Tourist" stroke="#FF6B35" strokeWidth={2} dot={{ r: 2.5, fill: '#FF6B35' }} activeDot={{ r: 4 }} connectNulls />
              <Line type="monotone" dataKey="Du Lịch Việt" stroke="#2E7D32" strokeWidth={2} dot={{ r: 2.5, fill: '#2E7D32' }} activeDot={{ r: 4 }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 4: Nơi khởi hành theo công ty */}
      <div className="rounded-2xl border border-[#BBDEFB] bg-white p-5 shadow-sm lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">
          Nơi khởi hành theo công ty <span className="normal-case font-normal text-[#9E9E9E]">(top 5)</span>
        </p>
        <div className="mt-4 h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byDeparture} layout="vertical" barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3F2FD" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#757575' }} axisLine={false} tickLine={false} />
              <YAxis type="category" dataKey="name" tick={{ fontSize: 10, fill: '#757575' }} axisLine={false} tickLine={false} width={100} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F5FAFF' }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 10, color: '#757575', marginTop: 8 }} />
              {topDeps.map((dep, i) => (
                <Bar key={dep} dataKey={dep} stackId="a" fill={CHART_COLORS[i % CHART_COLORS.length]} radius={i === topDeps.length - 1 ? [0, 4, 4, 0] : [0, 0, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

// ── Footer ────────────────────────────────────────────────────
function DashboardFooter() {
  return (
    <footer className="border-t border-slate-200 bg-gradient-to-b from-white to-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-700 text-lg font-bold text-white shadow-md">TP</div>
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-slate-800">Tour Price Tracker</h2>
                  <p className="text-sm text-slate-500">Hệ thống scraping &amp; phân tích giá tour du lịch tự động</p>
                </div>
              </div>
              <p className="mt-5 max-w-xl text-sm leading-6 text-slate-600">
                Theo dõi, đồng bộ và so sánh giá tour từ nhiều công ty lữ hành nhằm hỗ trợ phân tích biến động giá và tối ưu trải nghiệm tra cứu.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Vietravel', 'BenThanh Tourist', 'Du Lịch Việt'].map((c) => (
                  <span key={c} className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-100">{c}</span>
                ))}
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500">
              <span>ReactJS</span><span>NodeJS</span><span>MySQL</span><span>TailwindCSS</span><span>Scraping Automation</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-[0_8px_30px_rgba(0,0,0,0.05)]">
            <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-sky-100 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">Internship Information</p>
                  <h3 className="mt-2 text-xl font-bold text-slate-800">Lê Đại Thanh Long</h3>
                </div>
                <div className="rounded-2xl bg-sky-50 px-3 py-2 text-right">
                  <p className="text-[0.7rem] font-medium text-slate-500">MSSV</p>
                  <p className="text-sm font-bold text-sky-700">2280601752</p>
                </div>
              </div>
              <div className="mt-6 rounded-2xl bg-slate-50 p-4">
                <div className="grid gap-x-6 gap-y-2 text-sm text-slate-600 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Học tập</p>
                    <p><span className="font-semibold text-slate-700">Lớp:</span> 22DTHD4</p>
                    <p><span className="font-semibold text-slate-700">Ngành:</span> CNTT – Công nghệ Phần mềm</p>
                    <p><span className="font-semibold text-slate-700">Trường:</span> HUTECH</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Thực tập</p>
                    <p><span className="font-semibold text-slate-700">Đơn vị:</span> Saigontourist</p>
                    <p><span className="font-semibold text-slate-700">CBHD:</span> Ngô Kiên Cường</p>
                    <p className="leading-snug"><span className="font-semibold text-slate-700">GVHD:</span> TS. Trương Thị Minh Châu</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-slate-700">
                <span className="font-semibold text-sky-700">Thời gian thực tập:</span> 28/04/2026 – 26/06/2026
              </div>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-400 sm:flex-row">
          <p>© 2026 Tour Price Tracker · Internship Project</p>
          <p>Dữ liệu cập nhật tự động lúc 07:30 hàng ngày</p>
        </div>
      </div>
    </footer>
  );
}

// ── Main Page ─────────────────────────────────────────────────
export default function HomePage() {
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<FilterState>({ search: '', source: '', tourType: '', khuVuc: '', month: '' });
  const [currentPage, setCurrentPage] = useState(1);

  const fetchTours = async (f: FilterState = filters) => {
    setLoading(true); setError('');
    try {
      const params = new URLSearchParams();
      if (f.source) params.set('source', f.source);
      if (f.tourType) params.set('type', f.tourType);
      if (f.khuVuc) params.set('khu_vuc', f.khuVuc);
      if (f.month) params.set('thang', f.month);
      const res = await fetch(`${API_BASE}?${params.toString()}`);
      const data = await res.json();
      if (Array.isArray(data)) {
        const kw = f.search.trim().toLowerCase();
        setTours(kw ? data.filter((t: Tour) =>
          t.tour_code?.toLowerCase().includes(kw) ||
          t.sub_tour_code?.toLowerCase().includes(kw) ||
          t.tour_name?.toLowerCase().includes(kw)
        ) : data);
      } else { setError('Không tải được dữ liệu.'); }
    } catch { setError('Lỗi kết nối tới API. Kiểm tra XAMPP đang chạy không.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchTours(); }, []);

  const stats = useMemo(() => {
    if (!tours.length) return null;
    return {
      uniqueTours: new Set(tours.map(t => t.tour_code)).size,
      avgPrice: Math.round(tours.reduce((s, t) => s + Number(t.price_final), 0) / tours.length),
      discountCount: tours.filter(t => t.is_discount === '1' || Number(t.discount_amount) > 0).length,
      companies: [...new Set(tours.map(t => t.source).filter(Boolean))].map(s => SOURCE_LABEL[s] || s),
    };
  }, [tours]);

  const handleFilter = (f: FilterState) => { setFilters(f); setCurrentPage(1); fetchTours(f); };
  const handleReset = () => {
    const e: FilterState = { search: '', source: '', tourType: '', khuVuc: '', month: '' };
    setFilters(e); setCurrentPage(1); fetchTours(e);
  };

  const totalPages = getTotalPages(tours.length);
  const pagedTours = getPageSlice(tours, currentPage);
  const isPage1 = currentPage === 1;

  return (
    <div className="flex min-h-screen flex-col bg-[#F0F7FF] text-[#212121]">
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">

          {/* ── Header ── */}
          <section className="rounded-2xl border border-[#BBDEFB] bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#1976D2]">Hệ thống so sánh giá tour</p>
                <h1 className="mt-2 text-2xl font-bold text-[#0D47A1] sm:text-3xl">Tour Price Tracker</h1>
                <p className="mt-2 max-w-xl text-sm text-[#757575]">
                  Theo dõi và so sánh giá tour từ{' '}
                  <span className="font-semibold text-[#1976D2]">3 công ty</span>:
                  Vietravel, BenThanh Tourist, Du Lịch Việt. Dữ liệu cập nhật tự động hàng ngày lúc 7:30.
                </p>
              </div>
              <button type="button" onClick={() => fetchTours()}
                className="shrink-0 rounded-lg bg-[#FF6B35] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E85520]">
                ↻ Làm mới
              </button>
            </div>

            <div className="mt-6">
              <FilterBar filters={filters} sources={SOURCES} khuVucList={KHU_VUC_LIST} onFilter={handleFilter} onReset={handleReset} />
            </div>

            <div className="mt-4 rounded-xl border border-[#E3F2FD] bg-[#F5FAFF] px-4 py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-semibold text-[#0D47A1]">{loading ? '--' : tours.length}</span>{' '}
                  lịch khởi hành
                  {!loading && stats && (
                    <span className="ml-2 text-[#757575]">({stats.uniqueTours} tour · {stats.companies.join(', ')})</span>
                  )}
                </p>
                {!loading && stats && stats.discountCount > 0 && (
                  <p className="font-semibold text-[#FF6B35]">🏷 {stats.discountCount} lịch đang giảm giá</p>
                )}
              </div>
            </div>
          </section>

          {/* ── Stat cards ── */}
          {!loading && !error && stats && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <StatCard label="Lịch khởi hành" value={tours.length.toLocaleString()} />
              <StatCard label="Tour đơn" value={stats.uniqueTours.toLocaleString()} />
              <StatCard label="Giá TB" value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(stats.avgPrice)} />
              <StatCard label="Đang giảm giá" value={stats.discountCount} sub={`${Math.round((stats.discountCount / tours.length) * 100)}% tổng lịch`} />
            </div>
          )}

          {/* ── Charts (trang 1 only) ── */}
          {!loading && !error && isPage1 && <DashboardCharts tours={tours} />}

          {/* ── Tour grid ── */}
          <section className="mt-5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">{error}</div>
            )}

            {loading && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="animate-pulse rounded-xl border border-[#BBDEFB] bg-white p-5 shadow-sm">
                    <div className="h-3 w-24 rounded-full bg-[#E3F2FD]" />
                    <div className="mt-3 h-4 w-4/5 rounded-full bg-[#E3F2FD]" />
                    <div className="mt-6 space-y-3">
                      <div className="h-3 w-3/5 rounded-full bg-[#E3F2FD]" />
                      <div className="h-3 w-4/5 rounded-full bg-[#E3F2FD]" />
                      <div className="h-5 w-2/5 rounded-full bg-[#E3F2FD]" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loading && !error && tours.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#BBDEFB] bg-white p-12 text-center shadow-sm">
                <p className="text-lg font-semibold text-[#0D47A1]">Không có lịch nào phù hợp.</p>
                <p className="mt-2 text-sm text-[#757575]">Thử thay đổi bộ lọc hoặc nhấn làm mới.</p>
                <button type="button" onClick={handleReset}
                  className="mt-5 inline-flex rounded-lg bg-[#FF6B35] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#E85520]">
                  Xóa bộ lọc
                </button>
              </div>
            )}

            {!loading && !error && tours.length > 0 && (
              <div className="space-y-6">
                {/* Grid — trang 1: 3×2, trang 2+: 3×4 */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {pagedTours.map((tour, i) => (
                    <TourCard key={`${tour.sub_tour_code}-${i}`} tour={tour} />
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3F2FD] bg-white px-5 py-4">
                    <p className="text-sm text-[#757575]">
                      Trang <span className="font-semibold text-[#0D47A1]">{currentPage}</span> / {totalPages}
                      <span className="ml-2 text-[#BDBDBD]">({tours.length} lịch)</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <PaginationBtn label="«" onClick={() => setCurrentPage(1)} disabled={currentPage === 1} />
                      <PaginationBtn label="‹" onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} />
                      {getPaginationRange(currentPage, totalPages).map((p, i) =>
                        p === '...' ? (
                          <span key={`e-${i}`} className="px-1 text-[#BDBDBD]">…</span>
                        ) : (
                          <button key={p} type="button" onClick={() => setCurrentPage(Number(p))}
                            className={`min-w-[2rem] rounded-lg px-3 py-1.5 text-sm font-semibold transition ${currentPage === p ? 'bg-[#1976D2] text-white shadow-sm' : 'border border-[#BBDEFB] bg-white text-[#1976D2] hover:bg-[#F0F7FF]'}`}>
                            {p}
                          </button>
                        )
                      )}
                      <PaginationBtn label="›" onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} />
                      <PaginationBtn label="»" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} />
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      <DashboardFooter />
    </div>
  );
}
