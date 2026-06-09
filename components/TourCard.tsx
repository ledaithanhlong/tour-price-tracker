import { Tour, SourceBadge } from '@/app/page';

function formatPrice(price: number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(price);
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
}

const SOURCE_LABEL: Record<string, string> = {
  vietravel: 'Vietravel', benthanhtourist: 'BenThanh Tourist', dulichviet: 'Du Lịch Việt',
};

// SVG icons — stroke-only, 16×16, Heroicons style
const IconGlobe = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <circle cx="8" cy="8" r="6.5" />
    <path d="M8 1.5C8 1.5 5.5 4.5 5.5 8s2.5 6.5 2.5 6.5M8 1.5C8 1.5 10.5 4.5 10.5 8S8 14.5 8 14.5M1.5 8h13" />
  </svg>
);

const IconMapPin = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <path d="M8 1.5A4.5 4.5 0 0 1 12.5 6c0 3.5-4.5 8.5-4.5 8.5S3.5 9.5 3.5 6A4.5 4.5 0 0 1 8 1.5Z" />
    <circle cx="8" cy="6" r="1.5" />
  </svg>
);

const IconClock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <circle cx="8" cy="8" r="6.5" />
    <path d="M8 4.5V8l2.5 2" />
  </svg>
);

const IconVehicle = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <rect x="1.5" y="5" width="13" height="7.5" rx="1.5" />
    <path d="M4.5 5V4A1.5 1.5 0 0 1 6 2.5h4A1.5 1.5 0 0 1 11.5 4v1" />
    <circle cx="4.5" cy="12.5" r="1" /><circle cx="11.5" cy="12.5" r="1" />
  </svg>
);

const IconCalendar = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <rect x="1.5" y="2.5" width="13" height="12" rx="1.5" />
    <path d="M1.5 6.5h13M5 1.5v2M11 1.5v2" />
  </svg>
);

const IconSeat = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
    <path d="M3.5 2.5v5a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-5M1.5 9.5h13M5 9.5v4M11 9.5v4" />
  </svg>
);

function InfoRow({ icon, label, sub, highlight }: {
  icon: React.ReactNode; label: string; sub?: string; highlight?: boolean;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className={`mt-0.5 shrink-0 ${highlight ? 'text-[#FF6B35]' : 'text-[#90CAF9]'}`}>{icon}</span>
      <div className="min-w-0">
        <span className={`text-xs leading-tight ${highlight ? 'font-semibold text-[#FF6B35]' : 'text-[#212121]'}`}>{label}</span>
        {sub && <span className="ml-1.5 text-xs text-[#9E9E9E]">{sub}</span>}
      </div>
    </div>
  );
}

export default function TourCard({ tour }: { tour: Tour }) {
  const hasDiscount = tour.is_discount === '1' || Number(tour.discount_amount) > 0;
  const hasSeats = tour.seats_available !== null && tour.seats_available !== undefined;
  const sourceLabel = SOURCE_LABEL[tour.source] || tour.ten_cong_ty || tour.source;
  const lowSeats = hasSeats && Number(tour.seats_available) <= 5;

  // Badge sắp khởi hành: trong vòng 14 ngày tới
  const daysUntil = Math.ceil((new Date(tour.departure_date).getTime() - Date.now()) / 86400000);
  const isSoon = daysUntil > 0 && daysUntil <= 14;

  return (
    <div className={`flex h-full flex-col rounded-xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${hasDiscount
        ? 'border-[#FFD8CC] bg-[#FFFAF8] hover:border-[#FF6B35]'
        : 'border-[#BBDEFB] bg-white hover:border-[#90CAF9]'
      }`}>

      <div className="flex items-start justify-between gap-2">
        <SourceBadge source={tour.source} label={sourceLabel} />
        <div className="flex flex-wrap justify-end gap-1">
          {isSoon && (
            <span className="rounded-full border border-[#FFE082] bg-[#FFF8E1] px-2.5 py-0.5 text-[0.65rem] font-semibold text-[#F57F17]">
              {daysUntil === 1 ? 'Ngày mai' : `Còn ${daysUntil} ngày`}
            </span>
          )}
          {hasDiscount && (
            <span className="rounded-full border border-[#FFD8CC] bg-[#FFE8E0] px-2.5 py-0.5 text-[0.65rem] font-semibold text-[#FF6B35]">
              Giảm giá
            </span>
          )}
        </div>
      </div>

      <p className="mt-3 line-clamp-2 text-sm font-semibold leading-snug text-[#0D47A1]">
        {tour.tour_name || tour.tour_code}
      </p>
      <p className="mt-1 font-mono text-xs text-[#9E9E9E]">
        {tour.sub_tour_code || tour.tour_code}
      </p>

      <div className="mt-4 space-y-2 border-t border-[#E3F2FD] pt-4">
        {tour.quoc_gia && <InfoRow icon={<IconGlobe />} label={tour.quoc_gia} sub={tour.khu_vuc} />}
        {tour.noi_khoi_hanh && <InfoRow icon={<IconMapPin />} label={tour.noi_khoi_hanh} />}
        {tour.duration && <InfoRow icon={<IconClock />} label={tour.duration} />}
        {tour.vehicle && <InfoRow icon={<IconVehicle />} label={tour.vehicle} />}
        <InfoRow icon={<IconCalendar />} label={formatDate(tour.departure_date)} />
        {hasSeats && (
          <InfoRow icon={<IconSeat />} label={`${tour.seats_available} chỗ còn`} highlight={lowSeats} />
        )}
      </div>

      <div className="mt-auto pt-4">
        {hasDiscount && Number(tour.sale_price) !== Number(tour.price_final) && (
          <p className="text-xs text-[#9E9E9E] line-through">{formatPrice(Number(tour.sale_price))}</p>
        )}
        <p className="text-xl font-bold text-[#0D47A1]">{formatPrice(Number(tour.price_final))}</p>
        {hasDiscount && Number(tour.discount_amount) > 0 && (
          <p className="mt-0.5 text-xs font-semibold text-[#FF6B35]">Tiết kiệm {formatPrice(Number(tour.discount_amount))}</p>
        )}
        {tour.category && <p className="mt-1 text-xs text-[#9E9E9E]">{tour.category}</p>}
      </div>

      <p className="mt-3 border-t border-[#E3F2FD] pt-3 text-[0.65rem] text-[#BDBDBD]">
        Cập nhật: {new Date(tour.scraped_at).toLocaleString('vi-VN')}
      </p>
    </div>
  );
}
