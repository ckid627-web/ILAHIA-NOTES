# DESIGN.MD — KTU Academic Hub

**Version:** 1.0  
**Status:** Primary Source of Truth for Frontend Visual Language & Interaction Design  
**Reference Direction:** Uploaded Refero full-page reference (`Why Mac` editorial layout — *used strictly for visual rhythm, typography hierarchy, surface discipline, spacing, and component craft; zero Apple branding, logos, names, or proprietary assets copied*).  
**Companion Specification:** [PRD.pdf](file:///Users/adithyakrishnansr/Documents/DBMS/PRD.pdf) (Final PRD v3.1).

> **Precedence Rule (from PRD v3.1):** If `PRD.pdf` and `DESIGN.MD` ever appear to conflict on visual presentation, **follow `DESIGN.MD` for visual decisions** while preserving every functional, security, data-integrity, and no-mock-data requirement in `PRD.pdf`.

---

## 1. Design Philosophy & Core Principles

> **Locked-In Project Rule (Approved Minimalism Principle):** Keep **every** screen strictly minimal, quiet, and useful — **zero extra wording, zero marketing landing pages, zero developer jargon, zero noisy banners or KPI clutter, and zero unnecessary buttons.** Show only what the user actually needs for the task right in front of them.

The visual identity of **KTU Academic Hub** is **calm, editorial, minimal, structured, and highly usable**. It feels like a thoughtfully designed digital library rather than a cluttered enterprise admin dashboard.

1. **Clarity over decoration** — Strong typography, generous purposeful whitespace, and crisp hairline dividers organize content instead of nested boxes, heavy drop shadows, or flashy chrome.
2. **Surface rhythm, not visual noise** — Pages alternate cleanly between pure white (`#FFFFFF`), soft neutral gray (`#F5F5F7`), and occasional high-contrast dark obsidian (`#161617` / `#1D1D1F`) focal bands.
3. **Calm academic focus** — While the reference screenshot showcases bold marketing color bands, KTU Academic Hub is a daily study and administration tool. Rich gradient bands are **optional and strictly reserved for the public landing/sign-in hero or empty editorial highlights**; all authenticated workspaces (Student browse, Teacher upload, Admin moderation) remain crisp, flat, light-neutral, and distraction-free.
4. **Honest states & zero mock data** — Every screen is designed for real states: **loading, empty, validation, success, error, and permission-denied**. When the database has no records yet, polished empty states replace fabricated examples.
5. **Accessible by default** — WCAG 2.1 AA+ contrast, semantic HTML landmarks, full keyboard navigation, visible focus rings, and `prefers-reduced-motion` support across every view.
6. **Zero borrowed branding** — Native system typography, open-source stroke icons (e.g., `lucide-react`), and original KTU Academic Hub wording only. Never imply affiliation with Apple or copy proprietary symbols/assets.

---

## 2. Reference Anatomy & Adaptation Map

Every major section observed in the uploaded Refero reference screenshot translates cleanly to **KTU Academic Hub**:

| Reference Section (Screenshot) | Visual Signature Observed | Adaptation in KTU Academic Hub |
| :--- | :--- | :--- |
| **Global Top Bar** | Ultra-slim (~44px), translucent light surface, centered concise single-line links, subtle search/account icons | Primary app shell top bar (48px desktop): wordmark left, role-appropriate concise links centered, Search / User menu right |
| **Sticky Local Sub-Nav** | ~52px translucent white bar with 1px bottom hairline, section/page title left, inline links + compact blue pill CTA right | Contextual bar on Browse / Subject / Admin pages: page or subject title left, section tabs center/right, single primary pill action (e.g., `Upload PDF`, `Add Subject`) |
| **Hero Statement Band** | Pure `#FFFFFF`, large tight-tracked centered headline, centered visual frame, concise centered 2–3 line paragraph | Landing / Entry Hero: clean headline, short value statement, centered `Sign in` / `Student Register` pill CTAs (no fake screenshots or dummy PDF previews) |
| **Warm Luminous Feature Band** | Full-bleed golden-amber/sky soft gradient, dark ink centered title + paragraph, solid dark pill CTA (`#1D1D1F`) with chevron | *Optional & restrained:* Only subtle warm neutral wash on Landing highlight if desired — **never** inside tables, forms, or dashboards |
| **Split Showcase Band** | Pure `#FFFFFF`, symmetrical composition flanking centered bold headline, concise text, solid dark pill CTA | Clean 2-column or centered workflow explanation band on Landing page (how Students, Teachers, and Admins collaborate) |
| **Bold Accent Showcase Band** | Full-bleed coral-to-plum gradient, crisp white centered title/copy, high-contrast light pill CTA, framed UI edge | *Adapted conservatively:* Soft neutral-dark (`#1D1D1F`) or muted slate band if emphasis is needed on Landing; avoid saturated rainbow gradients in workspace screens |
| **Dark Privacy/Security Band** | Deep charcoal/midnight surface with subtle ambient edge glow, centered monochrome icon above headline, white text, light pill CTA | **Role & Access / Security notice band** on Landing & Teacher Request info (explains Admin-approved Teacher access & protected PDF delivery) |
| **2-Column Icon-Badge Grid** | `#F5F5F7` soft gray section, centered heading, 2×3 grid; each item has a crisp rounded-square tinted icon badge, bold title, 2–3 line copy, inline blue link (`Learn more ›`) | **Platform capabilities / Role highlights** on Landing & **Quick-action hub** tiles on empty Admin/Teacher overviews (no heavy bordered cards) |
| **4-Column Structured Grid** | Pure `#FFFFFF`, centered headline + secondary blue link, 4×2 clean column grid with uniform visual slot, bold title, short descriptor, compact blue pill button, secondary blue link | **Academic directory grid** (Colleges / Programmes / Semesters / Subjects when real DB data exists) & **Resource card grid** view toggle |
| **3-Column Utility / Trust Strip** | `#F5F5F7` light gray band, 3 centered minimal outline icons, short bold label, 1–2 line note, inline blue link | **Helpful platform info strip** (e.g., Supported PDF Rules, Teacher Approval Process, Academic Scope & Help) |
| **Footnotes + 5-Col Directory Footer** | `#F5F5F7`, hairline divider, muted micro-copy notes, compact breadcrumb line, structured multi-column links, bottom legal row | Compact academic hub footer: concise platform note, single-row links grouped cleanly (Navigation, Access, Support), bottom attribution/version line |

---

## 3. Color System

All colors are derived from the uploaded reference aesthetic and standardized for **WCAG AA+ readability**.

### 3.1 Neutral Surfaces (Primary Canvas)

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-primary` | `#FFFFFF` | Main content canvas, cards (when elevation/contrast needed), inputs, modals, resource tables |
| `--bg-secondary` | `#F5F5F7` | Alternating landing bands, workspace page backdrop, icon-badge feature sections, footer, subtle table headers |
| `--bg-tertiary` | `#EBEBED` | Hover states on neutral chips/rows, segmented control track, subtle pressed surfaces |
| `--bg-glass` | `rgba(255, 255, 255, 0.82)` | Sticky top navigation & local sub-nav (`backdrop-filter: saturate(180%) blur(20px)`) |
| `--bg-glass-subtle` | `rgba(245, 245, 247, 0.88)` | Global ultra-slim top bar |
| `--bg-inverse` | `#161617` | Dark emphasis/security band, dark primary pill CTAs on light surfaces |
| `--bg-inverse-elevated` | `#1D1D1F` | Hover/secondary dark surface, primary ink on light backgrounds |

### 3.2 Text & Icon Ink Hierarchy

| Token | Hex | Contrast on `#FFFFFF` | Usage |
| :--- | :--- | :--- | :--- |
| **Text Primary** (`--text-primary`) | `#1D1D1F` | `16.8:1` (AAA) | Headlines, page titles, primary labels, resource titles, active nav links |
| **Text Secondary** (`--text-secondary`) | `#424245` | `10.0:1` (AAA) | Lead body copy, modal descriptions, table body cells |
| **Text Muted** (`--text-muted`) | `#6E6E73` | `5.1:1` on `#FFFFFF` / `4.7:1` on `#F5F5F7` (AA) | Metadata (subject code, upload date, file size), captions, footnotes, helper text, placeholders |
| **Text Disabled** (`--text-disabled`) | `#A1A1A6` | — | Disabled labels and inactive controls only (not for body text) |
| **Text Inverse** (`--text-inverse`) | `#F5F5F7` | — | Text on `--bg-inverse` / dark emphasis bands |
| **Text Inverse Muted** (`--text-inverse-muted`) | `#A1A1A6` | `7.0:1` on `#161617` (AAA) | Secondary copy on dark surfaces |

### 3.3 Hairlines & Borders

| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--border-hairline` | `#D2D2D7` | Decorative dividers, sticky sub-nav bottom rule, non-input separators (`1.5:1` — decorative only) |
| `--border-subtle` | `#E5E5EA` | Table row separators, internal card dividers, flat card frames, footer horizontal rules |
| `--border-control` | `#86868B` | Interactive form control boundaries: inputs, selects, textareas, checkboxes (`3.6:1` on `#FFFFFF`, `3.3:1` on `#F5F5F7` — WCAG 1.4.11) |
| `--border-control-hover` | `#6E6E73` | Hover state for interactive form controls |
| `--border-strong` | `#6E6E73` | High-contrast outlines where extra delineation is needed |
| `--border-inverse` | `rgba(255, 255, 255, 0.24)` | Hairlines and ghost buttons on dark surfaces |

### 3.4 Primary Brand / Interactive Accents

Inspired by the crisp blue action pills and inline chevron links in the reference:

| Token | Hex | Contrast w/ White | Usage |
| :--- | :--- | :--- | :--- |
| `--accent-primary` | `#0071E3` | `4.7:1` (AA) | Primary filled pill buttons (`Upload PDF`, `Sign in`, `Submit`, `Approve`, `Save`) |
| `--accent-primary-hover` | `#0066CC` | `5.6:1` (AA) | Hover state for primary filled buttons |
| `--accent-primary-active` | `#0055B3` | `7.1:1` (AAA) | Pressed state for primary filled buttons |
| `--accent-link` | `#0066CC` | `5.6:1` on `#FFFFFF` / `5.1:1` on `#F5F5F7` | Inline text links (`Learn more ›`, `View PDF ›`, `Reset filters`), active tab underline, breadcrumb hover |
| `--accent-link-hover` | `#0055B3` | `7.1:1` on `#FFFFFF` | Hover state for inline links (with underline on hover) |
| `--accent-tint` | `#EBF3FC` | — | Selected table row tint, active sidebar/filter pill background, subtle informational banner |
| `--focus-ring` | `rgba(0, 113, 227, 0.40)` | — | Accessible `2px` outline offset / `3px` box-shadow focus indicator |

### 3.5 Semantic Status Colors (Academic Workflows)

Used strictly for **resource moderation states, teacher account statuses, form validation, and alerts** — never for decorative backgrounds:

| State | Foreground | Background Tint | Border | Used For |
| :--- | :--- | :--- | :--- | :--- |
| **Approved / Active / Success** | `#166534` | `#ECFDF3` | `#BBF7D0` | Approved resources, Active teacher/student accounts, Upload complete |
| **Pending / Review / Warning** | `#92400E` | `#FFFBEB` | `#FDE68A` | Pending teacher access requests, Pending resource moderation |
| **Rejected / Error / Danger** | `#B42318` | `#FEF3F2` | `#FECDCA` | Rejected submissions, Suspended accounts, Validation/API errors, Delete actions |
| **Archived / Deactivated / Neutral** | `#424245` | `#F5F5F7` | `#D2D2D7` | Archived resources, Deactivated accounts, Inactive metadata, Read-only notes |
| **Category / Scope Tag** | `#0055B3` | `#EBF3FC` | `#C2DDFB` | Resource category chip (e.g., Notes, Question Paper, Assignment), Semester tag |

### 3.6 Restrained Feature-Band & Icon-Badge Accents

Inspired by the reference's soft colored rounded-square badges in the 2-column feature grid and its editorial bands:

- **Feature Icon Badges (32–40px rounded squares, `#FFFFFF` glyph or soft tinted surface):**
  - Purple/Plum: `#7E3AF2` (tint `#F3EFFE`) — *Academic Structure*
  - Warm Orange: `#B45309` (tint `#FEF3C7`) — *Teacher Submissions*
  - Crisp Blue: `#0071E3` (tint `#EBF3FC`) — *Discovery & Search*
  - Emerald Green: `#15803D` (tint `#ECFDF3`) — *Verified Resources*
  - Indigo: `#4F46E5` (tint `#EEF2FF`) — *Role & Scope Security*
  - Slate Teal: `#0E7490` (tint `#ECFEFF`) — *PDF Storage & Delivery*
- **Optional Landing-Only Ambient Gradients (strictly opt-in, subtle, max 1–2 on public landing page):**
  - Soft Sky/Amber wash: `linear-gradient(135deg, #FBFBFD 0%, #F5F5F7 55%, #EFF5FB 100%)` (calm academic equivalent of the golden/sky hero mood without hurting legibility)
  - Dark Security Ambient Glow: `radial-gradient(circle at 20% 20%, rgba(0, 113, 227, 0.14), transparent 55%), radial-gradient(circle at 80% 80%, rgba(14, 116, 144, 0.12), transparent 50%), #161617`
- **Hard rule:** Do **not** put saturated amber-orange or coral-plum full-bleed gradients behind Student resource lists, Teacher upload forms, or Admin tables.

---

## 4. Typography System

Use a **native system font stack** (zero external font latency, zero licensing issues, exact visual harmony on macOS/iOS while degrading gracefully on Windows/Linux).

### 4.1 Font Families

```css
--font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-text: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
--font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", monospace;
```

Use `--font-mono` strictly for **subject codes** (owner-provided codes where tabular alignment helps), **file IDs**, and **technical metadata** in Admin views. Use `font-variant-numeric: tabular-nums;` for **counts, academic years, file sizes, pagination, and table dates**. Note: zero proprietary font files are bundled; on non-macOS systems the stack falls back natively to `"Segoe UI"`, `Roboto`, `"Helvetica Neue"`, or `Arial`.

### 4.2 Type Scale

| Token / Role | Desktop Size | Mobile Size | Weight | Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Display Hero** | `56px` (`3.5rem`) | `36px` (`2.25rem`) | `600` (Semibold) | `1.07` | `-0.025em` | Landing hero headline (`Why` / platform statement) |
| **Display Section** | `40px` (`2.5rem`) | `28px` (`1.75rem`) | `600` | `1.10` | `-0.02em` | Major landing band titles |
| **Page Title (H1)** | `32px` (`2rem`) | `24px` (`1.5rem`) | `600` | `1.15` | `-0.018em` | App workspace page titles (`Resource Library`, `Teacher Approvals`) |
| **Section Heading (H2)** | `24px` (`1.5rem`) | `20px` (`1.25rem`) | `600` | `1.22` | `-0.014em` | Subsections, modal titles, dashboard groups |
| **Card / Block Title (H3)** | `18px` (`1.125rem`) | `17px` (`1.0625rem`) | `600` | `1.30` | `-0.01em` | Feature grid titles, resource card titles, empty state titles |
| **Lead Paragraph** | `19px` (`1.1875rem`) | `16px` (`1rem`) | `400` | `1.47` | `-0.01em` | Hero & section intros (max measure `60–65ch`) |
| **Body Default** | `15px` (`0.9375rem`) | `15px` | `400` | `1.50` | `0em` | Standard prose, form values, table primary text, descriptions |
| **Body Compact / UI** | `14px` (`0.875rem`) | `14px` | `400` / `500` | `1.45` | `0em` | Nav items, buttons, filter selects, table cells, tabs |
| **Meta / Label** | `13px` (`0.8125rem`) | `13px` | `500` | `1.40` | `0.002em` | Form labels, table column headers, badges, inline metadata |
| **Caption / Micro** | `12px` (`0.75rem`) | `12px` | `400` | `1.35` | `0.005em` | Footnotes, timestamps, file sizes, validation helper copy, copyright |

### 4.3 Typography Rules

- Never use ultra-light (`100–300`) weights for body text or labels.
- Keep centered marketing copy to **max 680px** width (`max-w-[680px]`). Keep readable long-form descriptions to **60–68 characters per line**.
- Never use ALL CAPS for long headings or paragraphs. Reserve subtle uppercase strictly for compact table headers (`11–12px`, `letter-spacing: 0.04em`, `font-weight: 600`, `--text-muted`) only when improving scanability.
- Maintain a single `<h1>` per page.

---

## 5. Spacing, Grid & Layout Rhythm

### 5.1 Spacing Scale (4px Base Unit)

Use consistent multiples of `4px`:

| Token | Value | Primary Use |
| :--- | :--- | :--- |
| `space-1` | `4px` | Tight inline icon/text gaps, micro spacing |
| `space-2` | `8px` | Chip padding, label-to-input gap, compact button group gap |
| `space-3` | `12px` | Form field internal padding, small card element spacing |
| `space-4` | `16px` | Default mobile horizontal gutter, compact row padding, grid gap (tight) |
| `space-5` | `20px` | Standard card padding (compact), filter bar gaps |
| `space-6` | `24px` | Standard card padding, desktop grid gap, modal inner padding |
| `space-8` | `32px` | Subsection vertical separation, dashboard group gap |
| `space-10` | `40px` | Workspace page header-to-content spacing |
| `space-12` | `48px` | Mobile section vertical padding |
| `space-16` | `64px` | Tablet section vertical padding, footer vertical padding |
| `space-20` | `80px` | Standard desktop editorial section padding |
| `space-24` | `96px` | Hero top/bottom breathing room (desktop) |

### 5.2 Container Widths

| Context | Max Width | Horizontal Padding |
| :--- | :--- | :--- |
| **Global / Local Nav Inner** | `1200px` | `16px` (mobile) / `24px` (tablet) / `32px` (desktop) |
| **Landing Editorial Content** | `980px` | Centered (`mx-auto`), `24px` mobile padding |
| **Wide Grid / App Workspace** | `1200px` | `16px` (mobile) / `24px` (tablet) / `32px` (desktop) |
| **Admin Dense Tables** | `1280px` | `16px` (mobile) / `24px` (tablet) / `32px` (desktop) |
| **Auth Forms / Focused Dialogs** | `440px` | Centered card with generous surrounding whitespace |
| **Upload / Structure Forms** | `720px` | Single readable column or balanced 2-column short fields |

### 5.3 Grid Layouts (Directly Mapped to Reference)

- **Landing Feature Grid:** `grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10` (matches the reference's airy 2×3 icon-badge grid).
- **Academic / Resource Card Grid:** `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6` (mirrors the reference's 4-column catalog rhythm).
- **Utility / Info Strip:** `grid-cols-1 md:grid-cols-3 gap-8` (matches the 3-column centered strip above the footer).
- **Footer Directory:** `grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8` (scales cleanly down from the reference's 5-column footer).
- **Dashboard Split:** Optional calm sidebar (`240px` fixed on desktop `lg:`, collapsible drawer on mobile) *only* for **Admin** when navigation exceeds 5 top-level sections. For **Student** and **Teacher**, prefer the **slim top bar + sticky local sub-nav** from the reference!

### 5.4 Navigation Chrome Heights

- **Global Top Bar:** `48px` height (`h-12`), sticky `top-0`, `z-40`, translucent `--bg-glass-subtle`, `1px` bottom border on scroll.
- **Local Contextual Sub-Nav:** `52px` height (`h-[52px]`), sticky `top-12`, `z-30`, translucent `--bg-glass`, `1px` bottom border `--border-hairline`.
- **Scroll Margin:** Anchor targets and focused elements use `scroll-mt-28` so sticky bars never obscure headings or focus rings.

---

## 6. Border Radius, Borders & Elevation

The reference aesthetic is **flat, crisp, and tactile** — elevation is subtle and used only when an element genuinely floats above the canvas.

### 6.1 Border Radius Scale

| Token | Value | Usage |
| :--- | :--- | :--- |
| `radius-xs` | `6px` | Tiny code chips, checkboxes, inline icon accents |
| `radius-sm` | `8px` | Dropdown menu items, compact badges, table inline action buttons |
| `radius-md` | `10px` | Text inputs, selects, search fields, icon-badge rounded squares (`32–40px`) |
| `radius-lg` | `14px` | Cards, alert banners, file upload dropzone, table containers |
| `radius-xl` | `18px` | Modals, drawers, PDF preview frame container, auth card |
| `radius-full` | `9999px` | **All primary & secondary pill buttons**, status pills, filter chips, avatars |

### 6.2 Elevation / Shadow Scale

| Token | Value | Usage |
| :--- | :--- | :--- |
| `shadow-none` | `none` | Default state for workspace sections, flat `#F5F5F7` bands, hairline cards, tables |
| `shadow-xs` | `0 1px 2px rgba(0, 0, 0, 0.04)` | White cards sitting lightly on `#F5F5F7` backdrop |
| `shadow-sm` | `0 4px 14px rgba(0, 0, 0, 0.06)` | Elevated card hover (optional subtle lift), active segmented tab pill |
| `shadow-md` | `0 12px 32px rgba(0, 0, 0, 0.10)` | Popovers, dropdown menus, toast notifications |
| `shadow-lg` | `0 24px 60px rgba(0, 0, 0, 0.16)` | Modals, slide-over drawers, PDF preview dialog |

**Rule:** Never stack heavy shadows inside shadows. If a surface sits inside a modal or bordered panel, use `#F5F5F7` fill or a `1px` hairline border (`--border-subtle`) instead of another shadow.

---

## 7. Motion & Interaction Rules

Motion should feel **quiet, weighted, and responsive** — never bouncy or theatrical.

- **Easing Curve:** `cubic-bezier(0.25, 0.1, 0.25, 1)` (calm ease-out / standard deceleration).
- **Durations:**
  - Micro-interactions (color, border, opacity, icon chevron nudge): `150ms`
  - Hover elevation / pill active scale (`scale(0.985)` on `:active`): `180ms`
  - Dropdowns, modals, slide-over drawers, toast enter/exit: `220ms–260ms`
- **Micro-interaction Details:**
  - Trailing chevrons (`›`) in text links and pill CTAs nudge subtly right (`translateX(2px)`) on hover.
  - Sticky top bars transition seamlessly from crisp white to translucent glass with a subtle bottom hairline as `scrollY > 8`.
  - No continuous looping animations, floating badges, parallax gimmicks, or pulsing call-to-action buttons.
- **Reduced Motion:** Wrap all transforms and transitions in `@media (prefers-reduced-motion: reduce)` fallbacks (`transition-duration: 0.01ms !important; transform: none !important;`).

---

## 8. Iconography & Media Guidelines

- **Icon Library:** `lucide-react` (clean geometric line icons, uniform visual weight).
- **Stroke & Sizing:**
  - Inline with text / buttons: `16px` (`w-4 h-4`), `strokeWidth={1.75}`
  - Nav / table row actions: `18px` (`w-[18px] h-[18px]`), `strokeWidth={1.75}`
  - Feature grid rounded-square badges: `20px` icon inside a `36px × 36px` (`rounded-[10px]`) tinted badge container (directly mirrors the reference's 2-column feature grid)
  - Empty state focal icon: `28px–32px` icon inside a `56px × 56px` soft `#F5F5F7` circle or `rounded-2xl` container with `1px` `--border-subtle`
- **No fabricated imagery:** Per PRD v3.1, do not put stock photos of fake students, fake notes screenshots, or fake PDF thumbnails. Use clean typographic PDF frames, icon badges, and subtle neutral surfaces until real owner-supplied assets exist.

---

## 9. Component Specifications

### 9.1 Buttons & Pill CTAs

Directly mirrors the pill geometry of the reference (`rounded-full`, crisp horizontal balance, clear visual weight hierarchy):

| Variant | Default | Hover | Active | Disabled |
| :--- | :--- | :--- | :--- | :--- |
| **Primary Blue Pill** (main action) | Bg `#0071E3`, Text `#FFFFFF`, `h-9` (compact `h-8` in sub-nav / `h-11` on auth/hero), `px-5` | Bg `#0066CC` | Bg `#0055B3`, `scale-[0.985]` | Opacity `0.45`, `cursor-not-allowed` |
| **Primary Dark Pill** (editorial / landing) | Bg `#1D1D1F`, Text `#FFFFFF`, `h-10`, `px-5` | Bg `#2C2C2E` | Bg `#000000` | Opacity `0.45` |
| **Inverse Light Pill** (on dark bands) | Bg `#FFFFFF`, Text `#1D1D1F`, `h-10`, `px-5` | Bg `#F5F5F7` | Bg `#E5E5EA` | Opacity `0.45` |
| **Secondary Outline Pill** | Bg `transparent`, `1px solid #86868B`, Text `#1D1D1F` | Bg `#F5F5F7`, border `#6E6E73` | Bg `#EBEBED` | Opacity `0.45` |
| **Ghost / Subtle Action** | Bg `transparent`, Text `#424245`, `rounded-full` or `rounded-lg` | Bg `#F5F5F7`, Text `#1D1D1F` | Bg `#EBEBED` | Opacity `0.45` |
| **Danger Pill / Action** (delete, reject, suspend) | Bg `#FEF3F2`, Text `#B42318`, `1px solid #FECDCA` (or solid `#B42318` inside confirm dialog) | Bg `#FEE4E2` | Bg `#FECDCA` | Opacity `0.45` |

**Inline Link with Chevron (signature reference pattern):**
- Color `--accent-link` (`#0066CC`), `14–15px`, weight `400` or `500`, optional trailing `ChevronRight` (`15px`). Underline text on hover; nudge chevron `+2px` right.

### 9.2 Form Inputs, Selects & Textareas

- Height: `42px` (`h-[42px]`) for forms/auth; `38px` (`h-[38px]`) for compact filter bars.
- Surface: `#FFFFFF` fill, `1px solid #86868B` (`--border-control`, WCAG 1.4.11 compliant `≥3:1`), `rounded-[10px]`, `px-3.5`, `text-[15px] text-[#1D1D1F]`, placeholder `#6E6E73`.
- Hover: `border-[#6E6E73]`.
- Focus: `border-[#0071E3]`, `ring-[3px] ring-[#0071E3]/20`, `outline-none`.
- Error: `border-[#B42318]`, `ring-[3px] ring-[#B42318]/15`, with concise error copy directly below (`13px`, `#B42318`, linked via `aria-describedby`).
- Labels: Always visible **above** the input (`13px`, `font-medium`, `#1D1D1F`, `mb-1.5`) — never rely on placeholder text as a label. Mark optional fields cleanly as `(Optional)` in `--text-muted`.
- Password inputs: Include an accessible show/hide toggle button (`aria-label`).

### 9.3 PDF File Upload Dropzone

- Clean dashed surface (`1.5px dashed #D2D2D7`, bg `#F5F5F7`, `rounded-[14px]`, `p-8`, centered layout).
- Drag-over / active state: `border-[#0071E3]`, bg `#EBF3FC`.
- Clear rules displayed concisely beneath icon: `PDF only · Server-verified file type & size`.
- Once a file is selected: Display a clean horizontal file summary row (PDF icon, real filename, formatted size, remove `×` button) — no fake progress bars or fake upload confirmations.
- Note for Stage 1 (pre-backend): Clearly indicate when upload submission is not yet connected to a backend/storage server.

### 9.4 Search & Filter Bar

- Clean single-row bar on desktop (`flex flex-wrap items-center gap-3`), wrapping gracefully on tablet/mobile (with a `Filters` toggle drawer on small screens).
- Pill or `rounded-[10px]` search field (`Search resources by title or code…`) with leading `Search` icon (`#6E6E73`) and clear `×` button when populated.
- Cascading database-driven filter selects matching the PRD hierarchy: **College** *(auto-scoped/hidden when only one college exists; shown automatically as more colleges are added)* **→ Programme → Semester → Subject → Module (optional) → Category → Academic Year**.
- When real academic structure records don't exist yet, dropdowns show clear neutral empty options (`No programmes added yet`) — never hardcoded fake semesters or subjects.
- Include a crisp `Clear filters` text link only when ≥1 filter is active.

### 9.5 Cards & Resource Grid Items

- Default style: Bg `#FFFFFF`, `1px solid #E5E5EA`, `rounded-[14px]`, `p-5`, `shadow-xs`.
- Hover (clickable cards): `border-[#D2D2D7]`, `shadow-sm` — no loud scale zooms.
- **Resource Card Anatomy (strict hierarchy, max 4 layers):**
  1. Top row: Resource category chip (`#EBF3FC` / `#0055B3`) + status badge (only visible to Teacher/Admin) + `PDF` indicator
  2. Title (`17px`, `font-semibold`, `#1D1D1F`, max 2 lines)
  3. Metadata line (`13px`, `#6E6E73`): Subject code/name · Optional Module · Academic Year (only if supplied)
  4. Footer row (separated by `1px solid #E5E5EA` hairline): Upload date / uploader + right-aligned `Preview ›` and compact `Download` action

### 9.6 Dense Data Tables (Admin & Teacher Management)

- Container: Bg `#FFFFFF`, `1px solid #E5E5EA`, `rounded-[14px]`, `overflow-hidden` with `overflow-x-auto` wrapper for mobile horizontal scroll.
- Header row: Bg `#F5F5F7`, `12px`, `font-semibold`, `--text-muted`, `border-b border-[#E5E5EA]`, `h-10`.
- Body rows: `min-h-[52px]`, `py-3 px-4`, `border-b border-[#E5E5EA]` (omit on last row), hover bg `#FAFAFC`.
- Columns align logically: text left-aligned, counts/years/sizes right-aligned with `tabular-nums`, status pills centered or left-aligned, row actions right-aligned (`View`, `Edit`, `Approve`, `Reject`, `Archive`).
- Keep destructive actions separated visually and confirm them in a clear modal explaining the impact.

### 9.7 Modals, Drawers & PDF Preview Viewer

- **Backdrop:** `rgba(22, 22, 23, 0.42)` with subtle `backdrop-blur-[4px]`.
- **Modal Panel:** Bg `#FFFFFF`, `rounded-[18px]`, `shadow-lg`, `max-w-[520px]` (confirm/form) or `max-w-[760px]` (detail/edit), `p-6`, Escape-key closes, focus trapped inside.
- **PDF Preview Viewer Modal / Page:**
  - Large calm viewer (`max-w-[1040px]`, height `min(82vh, 860px)`), crisp top toolbar with title, subject/module meta, `Download PDF` primary blue pill, and Close button.
  - Viewing area uses neutral `#F5F5F7` canvas framing the PDF cleanly.
  - Graceful fallback state when preview fails or file is missing: clear message + `Download PDF` fallback or retry guidance without exposing internal server paths.

### 9.8 Segmented Controls & Tabs

- **Segmented Control** (e.g., Grid / Table view switch, role selector tabs): Track `#EBEBED`, `rounded-full` or `rounded-[10px]`, `p-1`; active segment `#FFFFFF`, `shadow-xs`, `#1D1D1F`, `font-medium`.
- **Underline Tabs** (e.g., Admin Moderation: `Pending`, `Approved`, `Rejected`, `Archived`): Clean horizontal list resting on `1px solid #E5E5EA`, active tab `#1D1D1F` with `2px solid #0071E3` bottom indicator.

### 9.9 Badges & Status Pills

- `rounded-full`, `h-6`, `px-2.5`, `text-[12px]`, `font-medium`, `inline-flex items-center gap-1.5`.
- Optional `6px` status dot before the label for quick scanning (`Pending`, `Approved`, `Rejected`, `Suspended`, `Archived`).

### 9.10 Pagination

- Centered or space-between row below resource grids and Admin tables (`pt-6 border-t border-[#E5E5EA]`).
- Left: concise range summary (`Showing 1–12 of N resources`, `tabular-nums`, `13px`, `--text-muted`).
- Right: `Previous` / `Next` compact outline pills (`h-8 px-3.5`) flanking numeric page indicator (`Page 1 of N`, `tabular-nums`) or compact page pills on desktop (hide extra numbers on mobile).
- Disabled ends use `aria-disabled="true"` and `opacity-45`; active page uses `aria-current="page"`.

### 9.11 Feedback: Toasts, Inline Alerts & Confirmations

- **Inline Alert Banner:** `rounded-[12px]`, `px-4 py-3`, `1px solid` semantic border, matching tint background, crisp icon + concise sentence + optional recovery link.
- **Toast Notifications:** Top-right (desktop) or bottom-center (mobile), bg `#FFFFFF`, `1px solid #E5E5EA`, `shadow-md`, `rounded-[12px]`, auto-dismiss after `4s` for success/info (persistent with manual close for errors).
- **Destructive Confirmation Dialog:** Always states **what** is being deleted/rejected/suspended and whether it is reversible. Never use browser `alert()` / `confirm()`.

### 9.12 Required States (Every Data Screen)

| State | Visual Treatment |
| :--- | :--- |
| **Loading** | Calm pulse skeleton rows/cards using `#EBEBED` → `#F5F5F7` (respects `prefers-reduced-motion`). No loud spinners covering entire screens unless an action is submitting. |
| **Empty (No Content Yet)** | Centered inside clean `#FFFFFF` or `#F5F5F7` container (`py-16 px-6`): muted `56px` icon badge, concise title (`No approved resources yet`), 1–2 line honest explanation (`Resources uploaded by approved teachers and cleared by an admin will appear here.`), and **only** real contextual action if permitted (e.g., `Upload PDF` for Teacher, `Manage Academic Structure` for Admin). |
| **Empty (No Search Matches)** | Distinct from zero-data empty state: explains no items match current filters + offers `Clear filters` pill button. |
| **Validation Error** | Clear field-level border + helper message below input + focus moves to first invalid field on submit. |
| **Server / Network Error** | Honest inline banner with safe message (never raw stack traces or DB internals) + `Try again` secondary button. |
| **Unauthorized / Forbidden (401/403)** | Calm access-denied state with concise explanation and return/sign-in link (matches role enforcement rule). |
| **Pending Teacher Approval** | Dedicated calm informational view explaining the account is awaiting Admin review, with `Sign out` option. |

---

## 10. Page-by-Page Blueprint (KTU Academic Hub — Approved Minimal Flow)

### 10.1 Entry / Login (`/`, `/login` redirects to `/`)
- Ultra-minimal top bar (`KTU Academic Hub` wordmark only — no extra nav links).
- Centered single card (`max-w-[400px]`, `#FFFFFF`, `1px solid #E5E5EA`, `rounded-[18px]`, `p-8`): Brand icon, `Sign in`, Email, Password, `Sign in` blue pill, and two subtle inline links (`Student Register · Request Teacher Access`).
- Single-line minimal footer (`KTU Academic Hub`). **No marketing landing page, no feature grids, no dark hero banners.**

### 10.2 Auth Views (`/register`, `/teacher-request`)
- Same centered `max-w-[400px]` minimal card. Clear labels, zero alert banners, minimal copy.
- **No public Admin registration screen or link anywhere.**

### 10.3 Student Library (`/resources`, `/resources/:id`)
- Minimal top bar (`Library`, `Teacher`, `Admin` | `Account`, `Sign in`).
- Heading (`Library`) + clean filter bar: Search (`Search notes or PYQs`) + **Class → Semester → Subject → Module (optional) → Type (Notes / PYQ)**.
- Clean file list/grid or minimal empty state (`No files yet.`).
- Detail view (`/resources/:id`): back link, title/meta header, `Download` pill, framed PDF preview canvas.

### 10.4 Teacher Workspace (`/teacher`, `/teacher/upload`)
- Heading (`Teacher`) + primary `Upload PDF` button + two clean tabs: `My Uploads`, `Subjects`. Zero KPI stat cards.
- Upload form (`/teacher/upload`): focused `max-w-[600px]` card — `Class`, `Semester`, `Subject`, optional `Module`, `Type`, optional `Year`, `Title`, `PDFDropzone`, `Cancel` + `Upload PDF` (**publishes directly — no per-file Admin approval queue**).

### 10.5 Lightweight Admin Console (`/admin`)
- Clean 3-tab interface (no heavy sidebar or KPI dashboard):
  - `Teachers` — approve, reject, suspend, or deactivate teacher accounts & subject assignments.
  - `Classes & Subjects` — manage College, Class/Programme, Semester, Subject, Module, and Resource Types.
  - `Uploads` — view/remove uploaded PDFs if needed.
- Note: Hiding nav items by role is UX only — the backend enforces every permission independently.

### 10.6 Account & Session View (`/account`)
- Clean single-column minimal card (`max-w-[560px]`): profile details, role/status (read-only), and sign-out action.

---

## 11. Responsive Breakpoints

| Breakpoint | Width | Key Layout Adjustments |
| :--- | :--- | :--- |
| **Mobile** | `< 640px` (`default`) | Single-column grids; hamburger/drawer nav; search bar stacks above compact `Filters` sheet button; tables scroll horizontally inside rounded wrapper; modals open near-full-width (`mx-4`) or bottom-sheet style; touch targets ≥ `44px × 44px`. |
| **Tablet** | `640px – 1023px` (`sm`/`md`) | 2-column feature & resource grids; 2-column compact form rows; collapsible Admin drawer; balanced `24px` page gutters. |
| **Desktop** | `1024px – 1279px` (`lg`) | 3–4 column resource grids; full inline global + sticky local sub-nav; persistent Admin sidebar (`240px`); `32px` page gutters. |
| **Wide Desktop** | `≥ 1280px` (`xl`) | Centered max-width containers (`1200px` / `1280px` admin tables) with generous outer whitespace — **never** stretch prose or inputs edge-to-edge on ultrawide monitors. |

---

## 12. Accessibility Checklist (Mandatory)

- Semantic HTML5 landmarks: `<header>`, `<nav aria-label="...">`, `<main>`, `<section>`, `<aside>`, `<footer>`.
- Keyboard reachable interactive elements in logical DOM order; `Escape` closes modals, drawers, and dropdowns.
- High-visibility focus ring (`:focus-visible`) on every link, button, input, tab, and card link — never strip `outline` without replacing it.
- Skip-to-content link at top of document for keyboard users.
- Explicit `<label htmlFor="...">` bound to every form control; validation messages connected with `aria-describedby` and `aria-invalid="true"`.
- Contrast ≥ `4.5:1` for normal text and ≥ `3:1` for large text (`≥24px` / `18.67px` bold) and UI control borders.
- Icon-only buttons always carry an explicit `aria-label` and `title`.
- Respect `prefers-reduced-motion: reduce`.

---

## 13. Anti-Patterns — Do NOT Do This

- **No mock, dummy, or invented data** — No fake student/teacher names, fake subject codes or names, fake PDFs, fake counts, or fake upload timestamps. Show honest empty states.
- **No fake persistence** — During Stage 1 (frontend-first), never display *"Uploaded successfully!"* or *"Logged in!"* as if persisted to MySQL. Mark placeholder actions honestly or show disabled/preview notice.
- **No generic SaaS admin clutter** — Avoid neon purple/cyan gradients, glowing KPI cards, giant doughnut charts, rainbow badges, dark-mode-only cyber themes, or heavy nested card borders.
- **No Apple assets or copycat branding** — Do not use Apple logos, SF icons copied verbatim, product names, or trademarks.
- **No hardcoded academic dropdowns** — Never hardcode semesters (`S1–S8`) or branches directly as static source-of-truth data in UI components; keep components ready for DB-driven lists.
- **No extra copy, jargon, or bloated chrome** — Never put developer terms (`MySQL`, `bcrypt`, `parameterized SQL`, `Stage 1 preview`), marketing hero sections, KPI card walls, multi-column footers, or persistent informational banners inside app screens.
- **No decorative walls of text** — Keep descriptions scannable, concise, and purposeful.

---

## 14. CSS Custom Properties & Tailwind Mapping

Drop these tokens directly into `frontend/src/styles/tokens.css` (or Tailwind CSS v4 `@theme` / v3 `tailwind.config.js`) during Stage 1.

```css
:root {
  /* Surfaces */
  --bg-primary: #ffffff;
  --bg-secondary: #f5f5f7;
  --bg-tertiary: #ebebed;
  --bg-glass: rgba(255, 255, 255, 0.82);
  --bg-glass-subtle: rgba(245, 245, 247, 0.88);
  --bg-inverse: #161617;
  --bg-inverse-elevated: #1d1d1f;

  /* Text */
  --text-primary: #1d1d1f;
  --text-secondary: #424245;
  --text-muted: #6e6e73;
  --text-disabled: #a1a1a6;
  --text-inverse: #f5f5f7;
  --text-inverse-muted: #a1a1a6;

  /* Borders */
  --border-hairline: #d2d2d7;
  --border-subtle: #e5e5ea;
  --border-control: #86868b;
  --border-control-hover: #6e6e73;
  --border-strong: #6e6e73;
  --border-inverse: rgba(255, 255, 255, 0.24);

  /* Brand & Interactive */
  --accent-primary: #0071e3;
  --accent-primary-hover: #0066cc;
  --accent-primary-active: #0055b3;
  --accent-link: #0066cc;
  --accent-link-hover: #0055b3;
  --accent-tint: #ebf3fc;
  --focus-ring: rgba(0, 113, 227, 0.4);

  /* Semantic Status */
  --status-success-fg: #166534;
  --status-success-bg: #ecfdf3;
  --status-success-border: #bbf7d0;
  --status-warning-fg: #92400e;
  --status-warning-bg: #fffbeb;
  --status-warning-border: #fde68a;
  --status-danger-fg: #b42318;
  --status-danger-bg: #fef3f2;
  --status-danger-border: #fecdca;
  --status-neutral-fg: #424245;
  --status-neutral-bg: #f5f5f7;
  --status-neutral-border: #d2d2d7;
  --status-info-fg: #0055b3;
  --status-info-bg: #ebf3fc;
  --status-info-border: #c2ddfb;

  /* Typography */
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-text: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Monaco, Consolas, "Liberation Mono", monospace;

  /* Radius */
  --radius-xs: 6px;
  --radius-sm: 8px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 18px;
  --radius-full: 9999px;

  /* Elevation */
  --shadow-xs: 0 1px 2px rgba(0, 0, 0, 0.04);
  --shadow-sm: 0 4px 14px rgba(0, 0, 0, 0.06);
  --shadow-md: 0 12px 32px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 24px 60px rgba(0, 0, 0, 0.16);

  /* Motion */
  --ease-standard: cubic-bezier(0.25, 0.1, 0.25, 1);
  --duration-fast: 150ms;
  --duration-base: 180ms;
  --duration-panel: 240ms;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

### Quick Tailwind Utility Cheatsheet (v3 & v4 compatible)

- **Primary Pill Button:** `inline-flex items-center justify-center rounded-full bg-[#0071E3] px-5 h-9 text-[14px] font-medium text-white transition-colors hover:bg-[#0066CC] active:bg-[#0055B3] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/40 disabled:opacity-45`
- **Dark Editorial Pill Button:** `inline-flex items-center justify-center rounded-full bg-[#1D1D1F] px-5 h-10 text-[14px] font-medium text-white transition-colors hover:bg-[#2C2C2E] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/40`
- **Secondary Outline Pill:** `inline-flex items-center justify-center rounded-full border border-[#86868B] bg-transparent px-5 h-9 text-[14px] font-medium text-[#1D1D1F] transition-colors hover:bg-[#F5F5F7] hover:border-[#6E6E73] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#0071E3]/40`
- **Inline Chevron Link:** `inline-flex items-center gap-1 text-[14px] font-medium text-[#0066CC] hover:text-[#0055B3] hover:underline group` (with `<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />`)
- **Flat Workspace Card:** `rounded-[14px] border border-[#E5E5EA] bg-white p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]`
- **Sticky Glass Top Bar:** `sticky top-0 z-40 h-12 border-b border-[#D2D2D7]/70 bg-[#F5F5F7]/[0.88] backdrop-blur-xl`
- **Form Input:** `h-[42px] w-full rounded-[10px] border border-[#86868B] bg-white px-3.5 text-[15px] text-[#1D1D1F] placeholder:text-[#6E6E73] hover:border-[#6E6E73] focus:border-[#0071E3] focus:outline-none focus:ring-[3px] focus:ring-[#0071E3]/20`

---

## 15. Pre-Ship Design QA Checklist

Before completing any frontend screen or stage, verify:

- [ ] Matches the alternating `#FFFFFF` / `#F5F5F7` / restrained `#161617` visual calm of this spec.
- [ ] Zero Apple logos, trademarks, or borrowed product copy; zero mock/fabricated academic data.
- [ ] All CTAs use crisp pill geometry (`rounded-full`) with clear Primary vs. Secondary hierarchy.
- [ ] Sticky global top bar (`48px`) and local sub-nav (`52px`) do not clip anchored headings or modals.
- [ ] Typography hierarchy is crisp, tight on headings, comfortable (`15px` / `1.5`) on body text, `tabular-nums` on numbers/dates.
- [ ] Loading, empty (no data), empty (no filter match), validation error, server error, and access-denied states are all implemented cleanly.
- [ ] Tested across mobile (`375px`), tablet (`768px`), desktop (`1280px`), and wide (`1440px+`) without overflow or clipped controls.
- [ ] Full keyboard navigation, visible focus rings, proper form labels, WCAG AA contrast, and reduced-motion support verified.
- [ ] Upload / auth / moderation UI never pretends a backend action persisted when no backend endpoint is connected.
