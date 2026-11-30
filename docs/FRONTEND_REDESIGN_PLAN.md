# Bostrobilash Frontend Audit & Redesign Plan

## 1. Architectural Overview & Design Principles

Bostrobilash (বস্ত্রবিলাস) is a single-vendor boutique clothing e-commerce platform for Bangladesh.
- **Brand Palette**:
  - Primary Maroon: `#650D23` / `#59051C`
  - Accent Gold: `#D9C29A` / `#C49B55`
  - Secondary Teal: `#079F95`
  - Luxury Matte Black Surface: `#121212`, `#181818`, `#202020`
  - High Contrast Text: `#FFFFFF`, `#F5F5F5`, `#D4D4D4`, `#A3A3A3`
- **Typography**: Bengali-first Hind Siliguri (`--font-bangla`), fallback sans-serif.
- **Storefront Philosophy**:
  - **Guest Checkout Only**: No customer registration, login, profile, or password reset.
  - **Cash on Delivery (COD) Only**: Permanent COD; online advance payments disabled.
  - **Storage**: Cart (`bb_cart_v1`) and wishlist (`bb_wishlist_v1`) stored in browser `localStorage`.
  - **Bilingual Support**: Real-time Bengali (`bn`) & English (`en`) via `react-i18next`.
  - **Strict Admin Scoping**: Admin styling is isolated to `.bb-admin-layout`. Storefront is scoped to `StorefrontLayout`.

---

## 2. Component File Inventory & Exact Paths

| Component / Function | File Path | Current Role / Responsibility |
|---|---|---|
| **Vite Configuration** | `frontend/vite.config.js` | Vite 6 build config with React plugin and API proxy to port 3002. |
| **Package Manifest** | `frontend/package.json` | Dependencies: React 18, Vite 6, Bootstrap 5, Lucide React, i18next, Axios. |
| **Main Entry** | `frontend/src/main.jsx` | React root mounting, Router setup, and CSS import order. |
| **Global Theme CSS** | `frontend/src/styles/variables.css` | Color tokens, spacing, typography, border-radius definitions. |
| **Storefront Scoped Theme** | `frontend/src/styles/storefront-theme.css` | Luxury dark theme (#121212), micro-weave & embroidery background. |
| **Homepage Styles** | `frontend/src/styles/home.css` | Styles for hero banner, product cards, category grids, promo sections. |
| **Component Styles** | `frontend/src/styles/components.css` | Buttons, badges, price displays, modals, skeleton loaders. |
| **Homepage Root** | `frontend/src/pages/Home.jsx` | Fetches homepage data (banners, categories, new arrivals, featured, offers). |
| **Hero Banner** | `frontend/src/components/home/HeroBanner.jsx` | 4-slide full-width carousel with touch swipe, timer autoplay, clone looping. |
| **Product Card** | `frontend/src/components/products/ProductCard.jsx` | Reusable product card with image, wishlist toggle, price, details & Buy Now buttons. |
| **Product Grid** | `frontend/src/components/products/ProductGrid.jsx` | Responsive Bootstrap grid wrapper (`col-6 col-md-4 col-lg-3`). |
| **Special Offers Carousel** | `frontend/src/components/home/SpecialOffers.jsx` | Infinite horizontal looping carousel for discounted products. |
| **Category Section** | `frontend/src/components/home/CategorySection.jsx` | Circular icon / thumbnail category cards with real product fallbacks. |
| **Featured Products** | `frontend/src/components/home/FeaturedProducts.jsx` | Curated product grid section on homepage. |
| **New Arrivals** | `frontend/src/components/home/NewArrivals.jsx` | Latest arrival product grid section on homepage. |
| **Header & Navbar** | `frontend/src/components/layout/Header.jsx` | Sticky glassmorphism header, search bar, navigation links, cart/wishlist counters. |
| **Mobile Bottom Nav** | `frontend/src/components/layout/MobileBottomNav.jsx` | Fixed bottom mobile bar (Home, Shop, Wishlist, Cart, Tracking). |
| **Product Details** | `frontend/src/pages/ProductDetails.jsx` | 3-image gallery, interactive zoom lightbox, variant selection, Buy Now / Add to Cart. |
| **Cart & Wishlist Context** | `frontend/src/context/CartContext.jsx` | Client-side reactive state synced with `localStorage`. |
| **Guest Checkout** | `frontend/src/pages/Checkout.jsx` | Direct COD order placement without authentication. |
| **Order Tracking** | `frontend/src/pages/TrackOrder.jsx` | Order ID & phone lookup for order status and memo retrieval. |
| **Localization Config** | `frontend/src/i18n.js` | i18next setup with English and Bengali dictionary resources. |

---

## 3. Existing Hero Implementation vs. Reference Design Plan

### Existing Implementation (`HeroBanner.jsx`)
- **Structure**: Single track flex container translating `translateX(-${displayIndex * 100}%)`.
- **Slide Content**: Full-width background image (`object-fit: cover` or `contain` for slide 1) with absolute linear gradient dark overlay and left-aligned text container.
- **Controls**: Prev/Next chevron buttons, dot pagination, and Pause/Play toggle.
- **Shortcomings**:
  - Displays one flat image at a time with full-width horizontal sliding.
  - No layered depth, no independent model silhouette animation, and no concurrent product preview synchronization.

### Reference Design Plan (Inspired by The Ayzan)
- **Layered Multi-Model Staging**:
  - 3D visual hierarchy with 3 concurrent visual planes: Background model (scaled down, lower opacity), Inactive secondary model, and Active focal model (scaled up, high contrast).
  - Smooth horizontal glide along X-axis when cycling slides using hardware-accelerated CSS transforms (`translate3d`).
  - Active model subtle scale transition (`scale(1.05)`) with depth shadow.
- **Synchronized Product Preview Carousel (Desktop)**:
  - Vertical thumbnail strip showing upcoming/active boutique outfits synchronized with hero index.
  - Interactive click on thumbnail instantly activates the corresponding model.
- **Synchronized Product Information Card (Mobile)**:
  - Floating bottom frosted glass card showing outfit title, category, starting price, and direct "এখনই কিনুন" / "কালেকশন দেখুন" CTA.
- **Controls & Accessibility**:
  - Autoplay (5s) with pause on hover/focus.
  - Native touch swipe support (`touchstart`, `touchmove`, `touchend`).
  - Strict `prefers-reduced-motion` compliance: replaces slide/scale transforms with instant opacity crossfades.

---

## 4. Existing Product Card Implementation vs. Premium Card Plan

### Existing Implementation (`ProductCard.jsx`)
- **Layout**: Outer container with `3:4` aspect-ratio image box, circular top-right wishlist button, body with category, 2-line title, price, and two stacked full-width buttons ("বিস্তারিত দেখুন" and "এখনই কিনুন").
- **Limitations**:
  - Plain rectangular shape with sharp inner borders.
  - Dual stacked rectangular buttons consume vertical height on mobile viewports.
  - No color swatches displayed on the listing card.
  - Static percentage/amount discount badges are absent on cards with sale prices.

### Reference Design Plan (Premium Product Card)
- **Portrait Presentation & Outer Container**:
  - Rounded outer container (`border-radius: 12px` to `16px`) with soft glass/dark border (`#333333` / hover `#D9C29A`).
  - Tall portrait ratio (`3:4` or `4:5`) highlighting fabric drape and embroidery borders.
- **Dynamic Discount Badge**:
  - Pill badge at top-left calculating exact savings (e.g. "১২% ছাড়" or "৳৫৫০ ছাড়" / bilingual support).
- **Interactive Quick-Cart Action**:
  - Circular quick-action floating button (gold accent `#D9C29A` with dark icon) positioned on the image or bottom row, triggering direct cart addition or `QuickBuyModal` for variant selection.
- **Color Swatches Display**:
  - Small circular color swatches below the image reflecting active product variants (e.g. Maroon, Emerald, Gold, Midnight Black) with active hover preview.
- **Wishlist Integration**:
  - Floating circular glass button with animated fill state and micro-bounce on click.
- **Pricing & Typography**:
  - Current sale price in highlighted gold (`#E5C890`), original regular price crossed out in muted gray (`#A3A3A3`).

---

## 5. Asset Audit

### Available Media in Project
- `frontend/public/brand/`:
  - `logo.png` (1752x897, RGBA with transparency) — Official brand logo.
  - `3D Logo.png` (1568x1003, RGB) — High-res 3D brand logo.
  - `amadergolpo.png` (1254x1254, RGB) — Brand story craft photography.
- `frontend/public/product/`:
  - `saree.png` (792x1100, RGB) — Authentic model wearing Maroon/Gold Saree.
  - `saree2.png` (416x609, RGB) — Model in Teal/Mustard Saree.
  - `saree3.png` (792x1100, RGB) — Model in Saree variant.
  - `3pcs.png` (867x1300, RGB) — Authentic model wearing Three-piece outfit.
  - `3pcs 2.png` (640x960, RGB) — Model wearing Embroidered Three-piece.
  - `3pcs3.png` (800x1000, RGB) — Model wearing Festive Three-piece.
  - `2pcs.png` (750x1124, RGB) — Model wearing Casual Two-piece.
  - `2 pcs.png` (1024x1536, RGB) — High-res Model wearing Two-piece.
  - `borka.png` (1000x1500, RGB) — Model wearing Abaya/Borka.
  - `borka2.png` (1000x1500, RGB) — Model wearing Abaya variant.
- `frontend/public/banner1.png` (2172x724, RGB) — Wide branded horizontal banner.
- `frontend/public/images/`:
  - `embroidery-pattern.svg` (11.6KB) — Authentic Bengali white thread Nakshi Kantha pattern.
  - `grain-noise.svg` — Tactile surface noise.
  - Placeholders: `hero-banner.svg`, `category-placeholder.svg`, `product-placeholder.svg`, `promo-banner.svg`.

### Photography Suitability & Findings
- **High Quality**: All existing model photos are authentic boutique fashion photography with proper fabric color, embroidery, and Bengali apparel styling.
- **Transparency Status**:
  - **No transparent PNG/WebP cutouts currently exist**. All model photos are 8-bit RGB with intact photographic backgrounds.
  - For multi-layered model depth staging in the animated hero, either:
    1. Cutout transparent silhouettes of the models can be extracted while preserving original fabrics, or
    2. Framed depth layering (layered portrait frames with staggered elevations and Z-index scales) can be applied to preserve the authentic original studio backgrounds without altering image data.
  - In strict compliance with constraints: **Do not generate, replace, or modify product photographs, and preserve actual fabric colors, embroidery, saree borders, and product design.**

---

## 6. Components to Reuse vs. Components to Modify

### Reusable As-Is (Zero or Minimal Changes)
- `frontend/src/context/CartContext.jsx` — Cart & Wishlist logic with `localStorage` persistence.
- `frontend/src/components/common/Price.jsx` — Poisha to BDT formatting with Bengali numerals.
- `frontend/src/components/common/Container.jsx` — Responsive container wrapper.
- `frontend/src/components/common/BrandLogo.jsx` — Official logo renderer.
- `frontend/src/components/common/LanguageSwitcher.jsx` — Bilingual switcher.
- `frontend/src/components/products/QuickBuyModal.jsx` — Variant selector modal.
- `frontend/src/services/*` — API client and data services.
- `frontend/src/admin/*` — Admin panel components (must remain untouched).

### Components Requiring Modification
1. `frontend/src/components/home/HeroBanner.jsx`:
   - Refactor into multi-layered model slider with active/background staging, synchronized vertical product preview on desktop, floating mobile info card, and smooth CSS transforms.
2. `frontend/src/components/products/ProductCard.jsx`:
   - Modernize outer container to rounded portrait card with dynamic discount badge, color swatches preview, circular quick-cart button, and sleek hover depth.
3. `frontend/src/components/home/SpecialOffers.jsx` & `FeaturedProducts.jsx`:
   - Adapt to updated card dimensions, ensuring seamless carousel scrolling and grid alignment.
4. `frontend/src/styles/home.css` & `frontend/src/styles/components.css`:
   - Add styling rules for layered hero models, vertical preview strip, mobile hero card, product card swatches, and circular quick-cart button.

---

## 7. Potential Compatibility Risks & Mitigation Strategies

| Risk Area | Specific Challenge | Mitigation Strategy |
|---|---|---|
| **Animation Performance** | Multi-layer sliding images can cause jank on low-end mobile devices. | Use only GPU-accelerated CSS properties (`transform: translate3d`, `opacity`, `will-change: transform`). Avoid animating layout properties (`top`, `left`, `width`, `margin`). |
| **Accessibility (A11y)** | Continuous movement can disorient vestibular-sensitive users. | Strictly enforce `@media (prefers-reduced-motion: reduce)` in CSS and React to convert sliding animations to gentle instant cross-fades. Include pause button. |
| **Touch Swiping vs Page Scrolling** | Horizontal model swipe can accidentally intercept vertical document scroll on touch devices. | Track directional delta: only trigger slide navigation if `|deltaX| > 45px` AND `|deltaX| > |deltaY|`. |
| **Model Cutout Transparency** | Original images are solid RGB with backgrounds. | Support elegant framed portrait cards with stacked depth / drop-shadows so authentic backgrounds remain completely natural, or stage transparent cutouts without altering original product images. |
| **Bilingual Text Shifts** | Bengali text can have slightly different vertical rhythm or line heights compared to English. | Use fluid flexbox containers with minimum heights and standard line-clamp to prevent card layout breakage when switching languages. |
| **Guest COD Preservation** | Redesigning cards and quick-cart might bypass variant validation. | Maintain existing `QuickBuyModal` integration: single-variant adds/checks out immediately, multi-variant opens modal smoothly. |

---

## 8. Recommended Implementation Sequence

```
Phase 1: STEP 01 — Frontend Audit & Redesign Planning (COMPLETED)
└── Deep audit of components, assets, styling, and build verification.

Phase 2: STEP 02 — Premium Product Card & Collection Presentation (COMPLETED)
├── Refactor ProductCard.jsx with rounded portrait container, discount badge, color swatches, circular quick-cart.
├── Update QuickBuyModal.jsx with dual Add to Bag and Buy Now actions and color syncing.
├── Update styling in home.css, storefront-theme.css, and global.css.
└── Verify across 9 viewports (320px–1920px), carousel compatibility, and build verification.

Phase 3: STEP 03 — Animated Multi-Layered Fashion Hero
├── Implement multi-layered model stage (active model scale, background models).
├── Build synchronized desktop vertical preview carousel and mobile floating info card.
├── Implement touch swipe, autoplay/pause controls, and reduced-motion fallback.
└── Optimize CSS transitions and layout stability.

Phase 4: STEP 04 — Collection Carousels & Interactive Presentation
├── Harmonize SpecialOffers, NewArrivals, and CategorySection carousels with new styling.
└── Ensure consistent margins, hover effects, and responsive breakpoints.

Phase 5: STEP 05 — Verification & Production Build Validation
├── Test on mobile (360px–414px), tablet (768px–1024px), desktop (1280px–1920px).
├── Test Bengali & English language switching.
├── Test guest COD checkout end-to-end.
└── Verify clean production build (`npm run build`).
```

---

## 9. Current Local Build Status
- **Tool**: Vite v6.1.0 / React 18.3.1
- **Build Command**: `cd frontend && npm run build`
- **Result**: **PASS** (Zero syntax or compilation errors; generated `dist/` in 3.19s).

---

## 10. STEP 02: Premium Reusable Product Card Implementation Summary

### Completed Enhancements
1. **Outer Container & Visual Hierarchy**:
   - Upgraded `.bb-product-card` with an outer border radius of `22px` (`18px` on mobile), matte black surface (`var(--store-surface, #181818)`), and subtle border (`rgba(255, 255, 255, 0.08)`).
   - Removed the stacked full-width rectangular buttons ("বিস্তারিত দেখুন" and "এখনই কিনুন") from the visual layout.
   - Smooth hover elevation (`translateY(-4px)`), gold border accent (`rgba(217, 194, 154, 0.45)`), and depth shadow (`box-shadow: 0 14px 30px rgba(0, 0, 0, 0.55)`).
2. **Portrait Image Container**:
   - Maintained clean `3:4` portrait aspect ratio with rounded inner container (`16px`, `13px` on mobile) and delicate padding.
   - Subtle image scale transition on hover (`scale(1.04)`) with lazy loading.
3. **Dynamic Discount Calculation**:
   - Calculates genuine discount percentage: `Math.round(((regularPrice - salePrice) / regularPrice) * 100)`.
   - Displays luxury deep maroon pill badge (`.bb-product-discount-badge`) at top-left only when `regularPrice > salePrice` and product is in stock.
   - Bilingual support: Bengai (`১২% ছাড়`) and English (`-12%`).
4. **Color Swatches Area**:
   - Renders available valid colors from product variant metadata with actual hex codes (`v.colorCode`).
   - Clean floating glass pill near the bottom of the portrait image.
   - Allows selecting color variant on the card, which highlights the active swatch with a gold ring and switches to variant-specific images when present.
   - Automatically hidden when no valid color variants exist.
5. **Circular Quick-Cart & Buy Now Integration**:
   - Compact circular quick-cart button (38px, luxury gold `#D9C29A` with dark shopping bag icon) placed on the right of the price section.
   - Single-variant or option-less products add directly to cart with immediate checkmark feedback (`Check` icon for 1.8s) without redirecting.
   - Products requiring size/color selection smoothly open `QuickBuyModal` with preselected color.
   - Enhanced `QuickBuyModal` with dual "ব্যাগে যুক্ত করুন" (Add to Bag) and "এখনই কিনুন" (Buy Now) buttons, preserving both guest checkout and quick shopping bag flows.
   - Access to full product details is preserved by clicking the product image or title.
6. **Consumer Verification & Responsiveness**:
   - Verified across `Home.jsx`, `FeaturedProducts.jsx`, `NewArrivals.jsx`, `SpecialOffers.jsx`, `Shop.jsx`, `Category.jsx`, `Search.jsx`, and `ProductDetails.jsx`.
   - Grid targets met: Mobile 2 per row (`col-6`), Tablet 3 per row (`col-md-4`), Desktop 4 per row (`col-lg-3`).
   - Clean headless Chrome verification across 9 viewports (320px, 360px, 390px, 430px, 768px, 1024px, 1280px, 1440px, 1920px) with zero application errors.

