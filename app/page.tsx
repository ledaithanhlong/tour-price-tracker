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

function StatCard({ label, value, sub, accent, tooltip }: { label: string; value: string | number; sub?: string; accent?: boolean; tooltip?: string }) {
  return (
    <div
      className={`group relative rounded-2xl border px-6 py-5 shadow-sm ${accent ? 'border-[#FFD8CC] bg-[#FFF8F5]' : 'border-[#BBDEFB] bg-white'}`}
      title={tooltip}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">
        {label}
        {tooltip && <span className="ml-1 inline-flex h-3 w-3 items-center justify-center rounded-full border border-[#BBDEFB] text-[0.5rem] leading-none text-[#BBDEFB] cursor-help align-middle">?</span>}
      </p>
      <p className={`mt-2 text-2xl font-bold ${accent ? 'text-[#FF6B35]' : 'text-[#0D47A1]'}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-[#757575]">{sub}</p>}
      {tooltip && (
        <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-48 -translate-x-1/2 rounded-lg border border-[#BBDEFB] bg-white px-3 py-2 text-xs text-[#212121] shadow-md opacity-0 transition group-hover:opacity-100">
          {tooltip}
        </div>
      )}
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

// ── Dashboard Charts ─────────────────────────────────────────
//
// Để chuyển giữa REALTIME và STATIC:
//   - REALTIME: bỏ comment phần [REALTIME DATA], comment phần [STATIC DATA]
//               đổi signature thành: function DashboardCharts({ tours }: { tours: Tour[] })
//               và call site thành: <DashboardCharts tours={tours} />
//   - STATIC:   giữ nguyên như hiện tại (không truyền prop tours)
//
// ── [REALTIME DATA] ── bỏ comment đoạn này để dùng data realtime
// function DashboardCharts({ tours }: { tours: Tour[] }) {
//   const byCompany = useMemo(() => {
//     const map: Record<string, number> = {};
//     tours.forEach(t => { const label = SOURCE_LABEL[t.source] || t.source; map[label] = (map[label] || 0) + 1; });
//     return Object.entries(map).map(([name, value]) => ({ name, value }));
//   }, [tours]);
//
//   const byKhuVuc = useMemo(() => {
//     const map: Record<string, number> = {};
//     tours.forEach(t => { const k = t.khu_vuc || 'Khác'; map[k] = (map[k] || 0) + 1; });
//     const total = Object.values(map).reduce((s, v) => s + v, 0);
//     return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 6)
//       .map(([name, value]) => ({ name, value, pct: Math.round(value / total * 100) }));
//   }, [tours]);
//
//   const byMonth = useMemo(() => {
//     const map: Record<number, Record<string, { total: number; count: number }>> = {};
//     const companies = ['Vietravel', 'BenThanh Tourist', 'Du Lịch Việt'];
//     tours.forEach(t => {
//       const m = t.thang || new Date(t.departure_date).getMonth() + 1;
//       if (m < 5 || m > 8) return;
//       const label = SOURCE_LABEL[t.source] || t.source;
//       if (!map[m]) map[m] = {};
//       if (!map[m][label]) map[m][label] = { total: 0, count: 0 };
//       map[m][label].total += Number(t.price_final);
//       map[m][label].count += 1;
//     });
//     return Object.entries(map).sort((a, b) => Number(a[0]) - Number(b[0])).map(([month, bySource]) => {
//       const row: Record<string, number | string> = { name: `T${month}` };
//       companies.forEach(c => { if (bySource[c]) row[c] = Math.round(bySource[c].total / bySource[c].count / 1_000_000 * 10) / 10; });
//       return row;
//     });
//   }, [tours]);
//
//   const byDeparture = useMemo(() => {
//     const companies = ['Vietravel', 'BenThanh Tourist', 'Du Lịch Việt'];
//     const map: Record<string, Record<string, number>> = {};
//     companies.forEach(c => { map[c] = {}; });
//     tours.forEach(t => {
//       const label = SOURCE_LABEL[t.source] || t.source;
//       const dep = t.noi_khoi_hanh || 'Khác';
//       if (!map[label]) return;
//       map[label][dep] = (map[label][dep] || 0) + 1;
//     });
//     const depCount: Record<string, number> = {};
//     tours.forEach(t => { const dep = t.noi_khoi_hanh || 'Khác'; depCount[dep] = (depCount[dep] || 0) + 1; });
//     const topDeps = Object.entries(depCount).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([d]) => d);
//     return { rows: companies.map(c => { const row: Record<string, number | string> = { name: c }; topDeps.forEach(dep => { row[dep] = map[c]?.[dep] || 0; }); return row; }), topDeps };
//   }, [tours]);
//   const { rows: byDepartureRows, topDeps } = byDeparture;
// ── [END REALTIME DATA] ──

// ── [STATIC DATA] — snapshot 14/05/2026 ──────────────────────
// Để dùng realtime: comment đoạn này, bỏ comment [REALTIME DATA] ở trên
function DashboardCharts() {
  // 1. Số lịch theo công ty
  const byCompany = [
    { name: 'Vietravel', value: 3996 },
    { name: 'BenThanh Tourist', value: 212 },
    { name: 'Du Lịch Việt', value: 2080 },
  ];

  // 2. Phân bổ khu vực (top 6, tổng 6288)
  const byKhuVuc = [
    { name: 'Đông Nam Á', value: 2768, pct: 44 },
    { name: 'Châu Á', value: 2688, pct: 43 },
    { name: 'Khác', value: 307, pct: 5 },
    { name: 'Châu Âu', value: 297, pct: 5 },
    { name: 'Châu Mỹ', value: 126, pct: 2 },
    { name: 'Châu Úc', value: 87, pct: 1 },
  ];

  // 3. Giá TB theo tháng T5–T8 (đơn vị: triệu đồng)
  const byMonth = [
    { name: 'T5', 'Vietravel': 13.8, 'BenThanh Tourist': 15.3, 'Du Lịch Việt': 21.3 },
    { name: 'T6', 'Vietravel': 16.8, 'BenThanh Tourist': 26.3, 'Du Lịch Việt': 25.1 },
    { name: 'T7', 'Vietravel': 17.6, 'BenThanh Tourist': 29.8, 'Du Lịch Việt': 24.4 },
    { name: 'T8', 'Vietravel': 17.5, 'BenThanh Tourist': 29.5, 'Du Lịch Việt': 22.4 },
  ];

  // 4. Nơi khởi hành top 5 theo công ty
  const topDeps = ['TP. Hồ Chí Minh', 'Hà Nội', 'Cần Thơ', 'Đà Nẵng', 'Nha Trang'];
  const byDeparture = [
    { name: 'Vietravel', 'TP. Hồ Chí Minh': 2757, 'Hà Nội': 809, 'Cần Thơ': 193, 'Đà Nẵng': 125, 'Nha Trang': 50 },
    { name: 'BenThanh Tourist', 'TP. Hồ Chí Minh': 212, 'Hà Nội': 0, 'Cần Thơ': 0, 'Đà Nẵng': 0, 'Nha Trang': 0 },
    { name: 'Du Lịch Việt', 'TP. Hồ Chí Minh': 1272, 'Hà Nội': 759, 'Cần Thơ': 0, 'Đà Nẵng': 0, 'Nha Trang': 0 },
  ];
  // ── [END STATIC DATA] ────────────────────────────────────────

  return (
    <section className="mt-5 grid gap-4 lg:grid-cols-4">
      {/* Chart 1: Lịch theo công ty */}
      <div className="rounded-2xl border border-[#BBDEFB] bg-white p-5 shadow-sm lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">Lịch khởi hành theo công ty</p>
        <div className="mt-4 h-40">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCompany} barSize={40}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E3F2FD" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#757575' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#757575' }} axisLine={false} tickLine={false} width={40} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: '#F5FAFF' }} />
              <Bar dataKey="value" name="Số lịch" radius={[6, 6, 0, 0]}>
                {byCompany.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Khu vực (donut) — custom legend có % */}
      <div className="rounded-2xl border border-[#BBDEFB] bg-white p-5 shadow-sm lg:col-span-2">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">Phân bổ khu vực</p>
        <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-6">
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byKhuVuc} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={42}>
                  {byKhuVuc.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<ChartTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-col justify-center gap-2.5 min-w-[140px]">
            {byKhuVuc.map((item, i) => (
              <div key={item.name} className="flex items-center justify-between gap-4 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                  <span className="text-[#757575]">{item.name}</span>
                </div>
                <span className="shrink-0 font-semibold text-[#0D47A1]">{item.pct}%</span>
              </div>
            ))}
          </div>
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
              <Line type="monotone" dataKey="Vietravel" stroke="#1976D2" strokeWidth={2} dot={{ r: 2.5, fill: '#1976D2' }} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="BenThanh Tourist" stroke="#FF6B35" strokeWidth={2} dot={{ r: 2.5, fill: '#FF6B35' }} activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="Du Lịch Việt" stroke="#2E7D32" strokeWidth={2} dot={{ r: 2.5, fill: '#2E7D32' }} activeDot={{ r: 4 }} />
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
    <footer className="bg-[#0D47A1]">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
          <div className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3">
                <img src="/JURNI_logo.png" alt="Jurni logo" className="h-11 w-11 rounded-2xl object-contain brightness-0 invert" />
                <div>
                  <h2 className="text-lg font-bold tracking-tight text-white">Tour Price Tracker</h2>
                  <p className="text-sm text-[#90CAF9]">Hệ thống scraping &amp; phân tích giá tour du lịch tự động</p>
                </div>
              </div>
              <p className="mt-5 max-w-xl text-sm leading-6 text-[#BBDEFB]">
                Theo dõi, đồng bộ và so sánh giá tour từ nhiều công ty lữ hành nhằm hỗ trợ phân tích biến động giá và tối ưu trải nghiệm tra cứu.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {['Vietravel', 'BenThanh Tourist', 'Du Lịch Việt'].map((c) => (
                  <span key={c} className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/20">{c}</span>
                ))}
              </div>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-[#90CAF9]">
              <span>ReactJS</span><span>NodeJS</span><span>MySQL</span><span>TailwindCSS</span><span>Scraping Automation</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-white/20 bg-white/10 p-6">
            <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-white/5 blur-3xl" />
            <div className="relative">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#90CAF9]">Internship Information</p>
                  <h3 className="mt-2 text-xl font-bold text-white">Lê Đại Thanh Long</h3>
                </div>
                <div className="rounded-2xl bg-white/20 px-3 py-2 text-right">
                  <p className="text-[0.7rem] font-medium text-[#90CAF9]">MSSV</p>
                  <p className="text-sm font-bold text-white">2280601752</p>
                </div>
              </div>
              <div className="mt-6 rounded-2xl bg-white/10 p-4">
                <div className="grid gap-x-6 gap-y-2 text-sm text-[#BBDEFB] sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#90CAF9]">Học tập</p>
                    <p><span className="font-semibold text-white">Lớp:</span> 22DTHD4</p>
                    <p><span className="font-semibold text-white">Ngành:</span> CNTT – Công nghệ Phần mềm</p>
                    <p><span className="font-semibold text-white">Trường:</span> HUTECH</p>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#90CAF9]">Thực tập</p>
                    <p><span className="font-semibold text-white">Đơn vị:</span> Saigontourist</p>
                    <p><span className="font-semibold text-white">CBHD:</span> Ngô Kiên Cường</p>
                    <p className="leading-snug"><span className="font-semibold text-white">GVHD:</span> TS. Trương Thị Minh Châu</p>
                  </div>
                </div>
              </div>
              <div className="mt-5 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 text-sm text-[#BBDEFB]">
                <span className="font-semibold text-white">Thời gian thực tập:</span> 28/04/2026 – 26/06/2026
              </div>
            </div>
          </div>
        </div>
        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-white/20 pt-5 text-xs text-[#90CAF9] sm:flex-row">
          <p>© 2026 Tour Price Tracker · Internship Project</p>
          <p>Dữ liệu cập nhật tự động lúc 07:30 hàng ngày</p>
        </div>
      </div>
    </footer>
  );
}

// ── Main Page ─────────────────────────────────────────────────
// ── Month Bar ────────────────────────────────────────────────
function MonthBar({ tours }: { tours: Tour[] }) {
  const months = [5, 6, 7, 8];
  const counts = useMemo(() => {
    const map: Record<number, number> = {};
    months.forEach(m => { map[m] = 0; });
    tours.forEach(t => {
      const m = t.thang || new Date(t.departure_date).getMonth() + 1;
      if (months.includes(m)) map[m] = (map[m] || 0) + 1;
    });
    return map;
  }, [tours]);

  const max = Math.max(...Object.values(counts), 1);

  return (
    <div className="mt-3 rounded-xl border border-[#E3F2FD] bg-[#F5FAFF] px-4 py-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#757575]">Lịch theo tháng</p>
      <div className="flex items-end gap-2">
        {months.map(m => {
          const count = counts[m] || 0;
          const pct = Math.round(count / max * 100);
          return (
            <div key={m} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[0.65rem] font-semibold text-[#0D47A1]">{count.toLocaleString()}</span>
              <div className="relative w-full rounded-sm bg-[#E3F2FD]" style={{ height: 28 }}>
                <div
                  className="absolute bottom-0 w-full rounded-sm bg-[#1976D2] transition-all"
                  style={{ height: `${Math.max(pct, 4)}%` }}
                />
              </div>
              <span className="text-[0.65rem] text-[#757575]">T{m}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Scroll To Top ────────────────────────────────────────────
function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      className="fixed bottom-6 right-6 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-[#0D47A1] text-white shadow-lg transition hover:bg-[#1976D2] hover:scale-110"
      aria-label="Scroll to top"
    >
      ↑
    </button>
  );
}

// ── Navbar ───────────────────────────────────────────────────
function Navbar() {
  const [lastUpdated] = useState(() => {
    const now = new Date();
    return now.toLocaleString('vi-VN', {
      timeZone: 'Asia/Ho_Chi_Minh',
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  });

  return (
    <nav className="sticky top-0 z-50 bg-[#0D47A1] shadow-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-14 items-center justify-between gap-4">

          {/* Logo + brand */}
          <div className="flex items-center gap-3">
            <img
              src="/JURNI_logo.png"
              alt="Jurni logo"
              className="h-8 w-8 shrink-0 object-contain brightness-0 invert"
            />
            <div className="flex items-baseline gap-2.5">
              <span className="text-base font-bold text-white">Tour Price Tracker</span>
              <span className="hidden text-xs text-[#90CAF9] sm:inline">|</span>
              <span className="hidden text-xs text-[#90CAF9] sm:inline">So sánh giá 3 công ty</span>
            </div>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Company badges */}
            <div className="hidden items-center gap-1.5 lg:flex">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[0.65rem] font-semibold text-white">Vietravel</span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[0.65rem] font-semibold text-white">BenThanh Tourist</span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[0.65rem] font-semibold text-white">Du Lịch Việt</span>
            </div>

            {/* Last updated */}
            <div className="hidden items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 sm:flex">
              <span className="h-1.5 w-1.5 rounded-full bg-[#69F0AE]" />
              <span className="text-xs text-[#90CAF9]">Cập nhật {lastUpdated}</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}

export default function HomePage() {
  const [tours, setTours] = useState<Tour[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<FilterState>({ search: '', source: '', tourType: '', khuVuc: '', month: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<'card' | 'table'>('card');
  const [sortBy, setSortBy] = useState<'date' | 'price_asc' | 'price_desc' | 'discount'>('date');
  const [onlyDiscount, setOnlyDiscount] = useState(false);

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
    const now = Date.now();
    const prices = tours.map(t => Number(t.price_final)).filter(p => p > 0);
    return {
      uniqueTours: new Set(tours.map(t => t.tour_code)).size,
      avgPrice: Math.round(prices.reduce((s, p) => s + p, 0) / prices.length),
      minPrice: Math.min(...prices),
      discountCount: tours.filter(t => t.is_discount === '1' || Number(t.discount_amount) > 0).length,
      soonCount: tours.filter(t => {
        const diff = new Date(t.departure_date).getTime() - now;
        return diff > 0 && diff < 14 * 86400000;
      }).length,
      companies: [...new Set(tours.map(t => t.source).filter(Boolean))].map(s => SOURCE_LABEL[s] || s),
    };
  }, [tours]);

  const handleFilter = (f: FilterState) => { setFilters(f); setCurrentPage(1); fetchTours(f); };
  const handleViewMode = (mode: 'card' | 'table') => { setViewMode(mode); setCurrentPage(1); };
  const handleReset = () => {
    const e: FilterState = { search: '', source: '', tourType: '', khuVuc: '', month: '' };
    setFilters(e); setCurrentPage(1); fetchTours(e);
  };

  const totalPages = getTotalPages(tours.length);

  // Sort tours theo lựa chọn
  const sortedTours = useMemo(() => {
    const base = onlyDiscount ? tours.filter(t => t.is_discount === '1' || Number(t.discount_amount) > 0) : tours;
    const now = new Date(); now.setHours(0, 0, 0, 0); // so sánh từ đầu ngày hôm nay
    const byDate = (a: Tour, b: Tour) => new Date(a.departure_date).getTime() - new Date(b.departure_date).getTime();

    // Tách tour tương lai và quá khứ
    const future = base.filter(t => new Date(t.departure_date) >= now);
    const past = base.filter(t => new Date(t.departure_date) < now);

    // Sort từng nhóm: tương lai gần nhất lên đầu, quá khứ xuống cuối
    const sortGroup = (arr: Tour[]) => {
      if (sortBy === 'price_asc') return arr.sort((a, b) => Number(a.price_final) - Number(b.price_final) || byDate(a, b));
      if (sortBy === 'price_desc') return arr.sort((a, b) => Number(b.price_final) - Number(a.price_final) || byDate(a, b));
      if (sortBy === 'discount') return arr.sort((a, b) => Number(b.discount_amount) - Number(a.discount_amount) || byDate(a, b));
      return arr.sort(byDate);
    };

    return [...sortGroup([...future]), ...sortGroup([...past])];
  }, [tours, sortBy, onlyDiscount]);

  const pagedTours = getPageSlice(sortedTours, currentPage);
  const isPage1 = currentPage === 1;

  return (
    <div className="flex min-h-screen flex-col bg-[#F0F7FF] text-[#212121]">
      <Navbar />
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
                  <button
                    type="button"
                    onClick={() => { setOnlyDiscount(v => !v); setCurrentPage(1); }}
                    className={`text-xs font-semibold transition ${onlyDiscount ? 'rounded-full bg-[#FF6B35] px-3 py-1 text-white' : 'text-[#FF6B35] hover:underline'}`}
                  >
                    {stats.discountCount} lịch đang giảm giá {onlyDiscount ? ' · Bỏ lọc' : ' · Xem'}
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* ── Stat cards ── */}
          {!loading && !error && stats && (
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatCard label="Lịch khởi hành" value={tours.length.toLocaleString()} tooltip="Tổng số lịch khởi hành từ tất cả công ty đang hiển thị" />
              <StatCard label="Tour đơn" value={stats.uniqueTours.toLocaleString()} tooltip="Số lượng tour riêng biệt (không tính nhiều lịch của cùng 1 tour)" />
              <StatCard label="Giá thấp nhất" value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(stats.minPrice)} accent tooltip="Giá cuối thấp nhất trong tất cả lịch đang hiển thị" />
              <StatCard label="Giá trung bình" value={new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(stats.avgPrice)} tooltip="Trung bình cộng giá cuối của tất cả lịch đang hiển thị" />
              <StatCard label="Sắp khởi hành" value={stats.soonCount} sub="trong 14 ngày tới" accent tooltip="Số lịch khởi hành trong vòng 14 ngày tới kể từ hôm nay" />
            </div>
          )}

          {/* ── Month bar ── */}
          {!loading && !error && stats && <MonthBar tours={tours} />}

          {/* ── Charts (trang 1 only) ── */}
          {!loading && !error && isPage1 && <DashboardCharts />}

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

            {!loading && !error && sortedTours.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[#BBDEFB] bg-white p-10 text-center shadow-sm">
                <p className="text-lg font-semibold text-[#0D47A1]">Không có lịch nào phù hợp.</p>
                <p className="mt-2 text-sm text-[#757575]">Thử một trong các gợi ý bên dưới:</p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {[
                    { label: 'Tour Đông Nam Á', action: () => handleFilter({ ...filters, khuVuc: 'Đông Nam Á' }) },
                    { label: 'Tour trong nước', action: () => handleFilter({ ...filters, tourType: 'domestic' }) },
                    { label: 'Tháng 6', action: () => handleFilter({ ...filters, month: '6' }) },
                    { label: 'Xóa tất cả bộ lọc', action: handleReset },
                  ].map(s => (
                    <button key={s.label} type="button" onClick={s.action}
                      className="rounded-full border border-[#BBDEFB] bg-[#F5FAFF] px-4 py-2 text-sm font-semibold text-[#1976D2] transition hover:bg-[#E3F2FD]">
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {!loading && !error && sortedTours.length > 0 && (
              <div className="space-y-4">
                {/* Section header + sort + view toggle */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]">
                    Danh sách lịch khởi hành — trang {currentPage} / {totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    {/* Sort */}
                    <select
                      value={sortBy}
                      onChange={e => { setSortBy(e.target.value as typeof sortBy); setCurrentPage(1); }}
                      className="rounded-lg border border-[#BBDEFB] bg-white px-3 py-1.5 text-xs font-semibold text-[#757575] focus:border-[#1976D2] focus:outline-none transition"
                    >
                      <option value="date">Ngày khởi hành ↑</option>
                      <option value="price_asc">Giá thấp → cao</option>
                      <option value="price_desc">Giá cao → thấp</option>
                      <option value="discount">Giảm giá nhiều nhất</option>
                    </select>
                    {/* View toggle */}
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => handleViewMode('card')}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${viewMode === 'card' ? 'border-[#90CAF9] bg-[#E3F2FD] text-[#1976D2]' : 'border-[#BBDEFB] bg-white text-[#757575] hover:bg-[#F0F7FF]'}`}>
                        ⊞ Card
                      </button>
                      <button type="button" onClick={() => handleViewMode('table')}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${viewMode === 'table' ? 'border-[#90CAF9] bg-[#E3F2FD] text-[#1976D2]' : 'border-[#BBDEFB] bg-white text-[#757575] hover:bg-[#F0F7FF]'}`}>
                        ≡ Bảng
                      </button>
                    </div>
                  </div>
                </div>

                {/* Card view */}
                {viewMode === 'card' && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {pagedTours.map((tour, i) => (
                      <TourCard key={`${tour.sub_tour_code}-${i}`} tour={tour} />
                    ))}
                  </div>
                )}

                {/* Table view */}
                {viewMode === 'table' && (
                  <div className="overflow-x-auto rounded-xl border border-[#BBDEFB] bg-white shadow-sm">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-[#E3F2FD] bg-[#F5FAFF]">
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.15em] text-[#757575]">Công ty</th>
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.15em] text-[#757575]">Tên tour</th>
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.15em] text-[#757575]">Quốc gia</th>
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.15em] text-[#757575]">Khởi hành</th>
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.15em] text-[#757575]">Thời gian</th>
                          <th className="px-4 py-3 text-left font-semibold uppercase tracking-[0.15em] text-[#757575]">Ngày đi</th>
                          <th className="px-4 py-3 text-right font-semibold uppercase tracking-[0.15em] text-[#757575]">Giá</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedTours.map((tour, i) => {
                          const hasDiscount = tour.is_discount === '1' || Number(tour.discount_amount) > 0;
                          return (
                            <tr key={`${tour.sub_tour_code}-${i}`}
                              className="border-b border-[#F5FAFF] transition hover:bg-[#F5FAFF]">
                              <td className="px-4 py-3">
                                <SourceBadge source={tour.source} label={SOURCE_LABEL[tour.source] || tour.source} />
                              </td>
                              <td className="px-4 py-3 max-w-[220px]">
                                <p className="font-semibold text-[#0D47A1] line-clamp-1">{tour.tour_name || tour.tour_code}</p>
                                <p className="font-mono text-[0.65rem] text-[#9E9E9E]">{tour.sub_tour_code}</p>
                              </td>
                              <td className="px-4 py-3 text-[#212121]">{tour.quoc_gia || '—'}</td>
                              <td className="px-4 py-3 text-[#212121]">{tour.noi_khoi_hanh || '—'}</td>
                              <td className="px-4 py-3 text-[#212121]">{tour.duration || '—'}</td>
                              <td className="px-4 py-3 text-[#212121]">
                                {new Date(tour.departure_date).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <p className="font-semibold text-[#0D47A1]">
                                  {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(Number(tour.price_final))}
                                </p>
                                {hasDiscount && <p className="text-[0.65rem] text-[#FF6B35]">Giảm giá</p>}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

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
      <ScrollToTop />
    </div>
  );
}
