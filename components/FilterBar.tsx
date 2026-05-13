'use client';

import { FilterState } from '@/app/page';

interface FilterBarProps {
  filters: FilterState;
  sources: { value: string; label: string }[];
  khuVucList: string[];
  onFilter: (f: FilterState) => void;
  onReset: () => void;
}

const MONTHS = Array.from({ length: 12 }, (_, i) => ({
  value: String(i + 1),
  label: `Tháng ${i + 1}`,
}));

const TOUR_TYPES = [
  { value: 'domestic', label: 'Trong nước' },
  { value: 'international', label: 'Nước ngoài' },
];

const inputCls = `
  w-full rounded-lg border border-[#BBDEFB] bg-[#F5FAFF] px-3 py-2
  text-sm text-[#212121] placeholder:text-[#90CAF9]
  focus:border-[#1976D2] focus:bg-white focus:outline-none transition
`;

const labelCls = 'text-xs font-semibold uppercase tracking-[0.22em] text-[#757575]';

export default function FilterBar({
  filters,
  sources,
  khuVucList,
  onFilter,
  onReset,
}: FilterBarProps) {
  const set = (key: keyof FilterState) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    onFilter({ ...filters, [key]: e.target.value });

  return (
    <div className="space-y-4">
      {/* Row 1: Search + Công ty + Loại */}
      <div className="grid gap-3 sm:grid-cols-3">
        {/* Search */}
        <div className="flex flex-col gap-1.5">
          <label className={labelCls}>Tìm theo tên / mã tour</label>
          <input
            type="text"
            placeholder="VD: NDSGN538 hoặc Hà Giang"
            value={filters.search}
            onChange={set('search')}
            onKeyDown={(e) => e.key === 'Enter' && onFilter(filters)}
            className={inputCls}
          />
        </div>

        {/* Công ty */}
        <div className="flex flex-col gap-1.5">
          <label className={labelCls}>Công ty</label>
          <select value={filters.source} onChange={set('source')} className={inputCls}>
            <option value="">Tất cả (3 công ty)</option>
            {sources.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Loại tour */}
        <div className="flex flex-col gap-1.5">
          <label className={labelCls}>Loại tour</label>
          <select value={filters.tourType} onChange={set('tourType')} className={inputCls}>
            <option value="">Tất cả</option>
            {TOUR_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 2: Khu vực + Tháng + Buttons */}
      <div className="grid gap-3 sm:grid-cols-[1fr_160px_auto]">
        {/* Khu vực */}
        <div className="flex flex-col gap-1.5">
          <label className={labelCls}>Khu vực</label>
          <select value={filters.khuVuc} onChange={set('khuVuc')} className={inputCls}>
            <option value="">Tất cả khu vực</option>
            {khuVucList.map((k) => (
              <option key={k} value={k}>{k}</option>
            ))}
          </select>
        </div>

        {/* Tháng */}
        <div className="flex flex-col gap-1.5">
          <label className={`${labelCls} whitespace-nowrap`}>Tháng khởi hành</label>
          <select value={filters.month} onChange={set('month')} className={inputCls}>
            <option value="">Tất cả</option>
            {MONTHS.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
        </div>

        {/* Buttons */}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => onFilter(filters)}
            className="rounded-lg bg-[#FF6B35] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#E85520]"
          >
            Tìm
          </button>
          <button
            type="button"
            onClick={onReset}
            className="rounded-lg border border-[#BBDEFB] bg-white px-5 py-2 text-sm font-semibold text-[#1976D2] transition hover:bg-[#F0F7FF]"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Active filters preview */}
      {Object.values(filters).some(Boolean) && (
        <div className="flex flex-wrap gap-2">
          {filters.source && (
            <FilterTag label={`Công ty: ${sources.find(s => s.value === filters.source)?.label}`} onRemove={() => onFilter({ ...filters, source: '' })} />
          )}
          {filters.tourType && (
            <FilterTag label={filters.tourType === 'domestic' ? 'Trong nước' : 'Nước ngoài'} onRemove={() => onFilter({ ...filters, tourType: '' })} />
          )}
          {filters.khuVuc && (
            <FilterTag label={filters.khuVuc} onRemove={() => onFilter({ ...filters, khuVuc: '' })} />
          )}
          {filters.month && (
            <FilterTag label={`Tháng ${filters.month}`} onRemove={() => onFilter({ ...filters, month: '' })} />
          )}
          {filters.search && (
            <FilterTag label={`"${filters.search}"`} onRemove={() => onFilter({ ...filters, search: '' })} />
          )}
        </div>
      )}
    </div>
  );
}

function FilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BBDEFB] bg-[#E3F2FD] px-3 py-1 text-xs font-semibold text-[#1976D2]">
      {label}
      <button type="button" onClick={onRemove} className="hover:text-[#E85520] transition">✕</button>
    </span>
  );
}
