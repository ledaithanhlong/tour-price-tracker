# UI/UX Guidelines for Jurni

Phiên bản: 1.0.0
Ngày tạo: 2026-04-28
Mục đích: Tách riêng quy chuẩn giao diện và trải nghiệm người dùng từ RULE.md.

---

## 1. DESIGN SYSTEM

### 1.1 Color Palette — Quy tắc 60/30/10

> **60% Dominant** → màu nền/background (trắng & xanh nhạt)
> **30% Secondary** → màu xanh blue chính (text, border, icon, nav)
> **10% Accent** → màu cam (CTA, badge, highlight)

```css
--color-bg-primary:   #FFFFFF;
--color-bg-soft:      #F0F7FF;
--color-bg-muted:     #E3F2FD;
--color-bg-subtle:    #F5FAFF;

--color-primary-dark:   #0D47A1;
--color-primary:        #1976D2;
--color-primary-light:  #42A5F5;
--color-text-primary:   #212121;
--color-text-secondary: #757575;
--color-text-disabled:  #BDBDBD;
--color-border-light:   #BBDEFB;
--color-border-medium:  #90CAF9;

--color-accent:         #FF6B35;
--color-accent-hover:   #E85520;
--color-accent-soft:    #FF9800;
--color-accent-light:   #FFE8E0;
```

**Nguyên tắc áp dụng:**
- PHẢI dùng màu Dominant (60%) cho `background`, `section`, `card`.
- PHẢI dùng màu Secondary (30%) cho `heading`, `nav`, `border`, `icon`.
- PHẢI dùng màu Accent (10%) CHỈ cho `button CTA`, `price`, `badge`, `tab active`.
- KHÔNG ĐƯỢC dùng màu Accent cho background lớn hoặc text thông thường.

### 1.2 Typography

```css
--text-xs: 0.75rem;    /* 12px */
--text-sm: 0.875rem;   /* 14px */
--text-base: 1rem;     /* 16px */
--text-lg: 1.125rem;   /* 18px */
--text-xl: 1.25rem;    /* 20px */
--text-2xl: 1.5rem;    /* 24px */
--text-3xl: 1.875rem;  /* 30px */

--font-normal: 400;
--font-semibold: 600;
--font-bold: 700;
```

### 1.3 Spacing & Radius

```css
--spacing-section: 2rem;    /* py-8 */
--spacing-card: 1.5rem;     /* p-6 */
--spacing-element: 1rem;    /* gap-4 */

--radius-sm: 4px;
--radius-md: 8px;
--radius-lg: 12px;
--radius-full: 9999px;
```

---

## 2. COMPONENT PATTERNS

### 2.1 Component Structure

PHẢI tổ chức components theo Single Responsibility Principle.

```
components/
├── layout/      # Header, Footer, Sidebar
├── common/      # Button, Input, Card
└── features/    # Feature-specific components
```

PHẢI sử dụng PropTypes cho type checking.
PHẢI export default function cho functional components.

### 2.2 Styling

PHẢI sử dụng TailwindCSS utilities.
KHÔNG ĐƯỢC sử dụng inline styles trừ khi cần dynamic values.
PHẢI thêm transition cho hover states.

```jsx
<div className="rounded-lg bg-white p-6 shadow-md hover:shadow-lg transition">

<div style={{ padding: '24px', backgroundColor: 'white' }}>
```

### 2.3 UI Component Standards

```jsx
<div className="border rounded-lg bg-white p-5 shadow-sm hover:shadow-lg transition"
     style={{ borderRadius: '8px', borderColor: '#BBDEFB' }}>

<button className="px-5 py-2 rounded-lg text-white font-semibold shadow-md hover:opacity-90 transition"
        style={{ backgroundColor: '#FF6B35', borderRadius: '8px' }}>
```

- PHẢI sử dụng border-radius thống nhất: `8px`.
- PHẢI sử dụng color palette từ design system.
- PHẢI add hover effects với transition.

---

## 3. RESPONSIVE DESIGN

- PHẢI implement mobile-first approach.
- PHẢI test trên breakpoints: `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px).

```jsx
<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
```

---

## 4. LOADING & EMPTY STATES

### 4.1 Loading States

- PHẢI implement loading states cho async operations.
- PHẢI sử dụng skeleton hoặc spinner.

```jsx
{loading ? <div className="animate-pulse">...</div> : <div>{content}</div>}
```

### 4.2 Empty States

- PHẢI implement empty states cho empty data.
- PHẢI provide actionable next steps.

---

## 5. FORM VALIDATION

- PHẢI validate forms trước khi submit.
- PHẢI display validation errors inline.
- PHẢI highlight invalid fields.

---

## 6. QUICK REFERENCE

### Colors — Quy tắc 60/30/10

| Vai trò | Tỉ lệ | Màu | Hex | Dùng cho |
|---------|-------|-----|-----|----------|
| Dominant | 60% | Background trắng | `#FFFFFF` | Nền trang, card |
| Dominant | 60% | Background xanh nhạt | `#F0F7FF` | Section, nền xen kẽ |
| Secondary | 30% | Blue chính | `#1976D2` | Button, link, icon |
| Secondary | 30% | Blue đậm | `#0D47A1` | Heading, nav active |
| Secondary | 30% | Text chính | `#212121` | Body text |
| Accent | 10% | Cam CTA | `#FF6B35` | Button CTA, price |
| Accent | 10% | Cam nhạt | `#FFE8E0` | Accent background |

### Standards
- Border Radius: `8px` (`rounded-lg`)
- Section Padding: `py-8` (`2rem`)
- Card Padding: `p-6` (`1.5rem`)
- Element Gaps: `gap-4` (`1rem`)
