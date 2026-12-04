/* ==========================================================================
   TRISYS EXPRESS - INTERACTIVE ENGINE
   Handles tab switching, package selection, country lookups, instant quotes,
   live tracking simulations, modal dialogs, toasts and scroll animations.
   ========================================================================== */

document.documentElement.classList.add('js');

// 2-Way Real-time Customer -> Admin Live Broadcast Engine
function broadcastCustomerActivity(detail) {
  try {
    const payload = {
      type: 'CUSTOMER_ACTIVITY',
      timestamp: Date.now(),
      iso: new Date().toISOString(),
      ...detail
    };
    if (typeof window !== 'undefined') {
      if ('BroadcastChannel' in window) {
        try {
          const bc = new BroadcastChannel('trisys_sync_channel');
          bc.postMessage(payload);
          bc.close();
        } catch (_) {}
      }
      try {
        localStorage.setItem('trisys_last_customer_event', JSON.stringify(payload));
      } catch (_) {}
    }
  } catch (_) {}
}

// SVG Flag Helper — accurate, lightweight inline flags (3:2 canvas, 24 x 16)
const FLAG_UNION_JACK = (x, y, w, h) => `
  <svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 60 30" preserveAspectRatio="none">
    <rect width="60" height="30" fill="#012169"/>
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" stroke-width="6"/>
    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" stroke-width="2.4"/>
    <path d="M30,0 V30 M0,15 H60" stroke="#FFFFFF" stroke-width="10"/>
    <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" stroke-width="6"/>
  </svg>`;

// 5-point star centred at (cx, cy) with outer radius r
const FLAG_STAR = (cx, cy, r, fill, extra = '') => {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rad = (Math.PI / 5) * i - Math.PI / 2;
    const len = i % 2 === 0 ? r : r * 0.42;
    pts.push(`${(cx + len * Math.cos(rad)).toFixed(2)},${(cy + len * Math.sin(rad)).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}" ${extra}/>`;
};

const FLAG_ART = {
  // India: saffron / white / green + Ashoka Chakra
  IN: `
    <rect width="24" height="5.34" fill="#FF9933"/>
    <rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/>
    <rect y="10.66" width="24" height="5.34" fill="#138808"/>
    <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" stroke-width="0.45"/>
    <circle cx="12" cy="8" r="0.45" fill="#000080"/>
    <path d="M12 5.9V10.1M9.9 8H14.1M10.5 6.5L13.5 9.5M13.5 6.5L10.5 9.5" stroke="#000080" stroke-width="0.25"/>`,

  // United States: 13 stripes + canton with stars
  US: (() => {
    const s = 16 / 13;
    let stripes = '';
    for (let i = 1; i < 13; i += 2) stripes += `<rect y="${(i * s).toFixed(3)}" width="24" height="${s.toFixed(3)}" fill="#FFFFFF"/>`;
    let stars = '';
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < (r % 2 ? 5 : 6); c++) {
        const cx = (r % 2 ? 1.6 : 0.8) + c * 1.6;
        stars += `<circle cx="${cx.toFixed(2)}" cy="${(0.9 + r * 1.65).toFixed(2)}" r="0.32" fill="#FFFFFF"/>`;
      }
    }
    return `<rect width="24" height="16" fill="#B22234"/>${stripes}
      <rect width="9.6" height="${(7 * s).toFixed(3)}" fill="#3C3B6E"/>${stars}`;
  })(),

  // United Kingdom: Union Jack
  GB: FLAG_UNION_JACK(0, 0, 24, 16),

  // Canada: red bars + maple leaf
  CA: `
    <rect width="24" height="16" fill="#FFFFFF"/>
    <rect width="6" height="16" fill="#D80621"/>
    <rect x="18" width="6" height="16" fill="#D80621"/>
    <polygon fill="#D80621" points="12,3 12.9,4.8 13.8,4.4 13.5,6.7 14.9,5.3 15.2,6.1 16.5,5.8 16.1,7.2 16.7,7.5 14.7,9.2 14.9,10 12.25,9.7 12.25,12.6 11.75,12.6 11.75,9.7 9.1,10 9.3,9.2 7.3,7.5 7.9,7.2 7.5,5.8 8.8,6.1 9.1,5.3 10.5,6.7 10.2,4.4 11.1,4.8"/>`,

  // United Arab Emirates
  AE: `
    <rect width="24" height="5.34" fill="#00732F"/>
    <rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/>
    <rect y="10.66" width="24" height="5.34" fill="#000000"/>
    <rect width="6" height="16" fill="#FF0000"/>`,

  // Australia: Union Jack canton, Commonwealth Star, Southern Cross
  AU: `
    <rect width="24" height="16" fill="#012169"/>
    ${FLAG_UNION_JACK(0, 0, 12, 8)}
    ${FLAG_STAR(6, 12, 1.8, '#FFFFFF')}
    ${FLAG_STAR(18, 13.4, 1.1, '#FFFFFF')}
    ${FLAG_STAR(18, 3, 1.1, '#FFFFFF')}
    ${FLAG_STAR(15, 7, 1.1, '#FFFFFF')}
    ${FLAG_STAR(21.2, 6.2, 1.1, '#FFFFFF')}
    ${FLAG_STAR(19.6, 9, 0.6, '#FFFFFF')}`,

  // Germany
  DE: `
    <rect width="24" height="5.34" fill="#000000"/>
    <rect y="5.33" width="24" height="5.34" fill="#DD0000"/>
    <rect y="10.66" width="24" height="5.34" fill="#FFCE00"/>`,

  // Singapore: crescent + 5 stars
  SG: `
    <rect width="24" height="8" fill="#EF3340"/>
    <rect y="8" width="24" height="8" fill="#FFFFFF"/>
    <circle cx="5" cy="4" r="2.6" fill="#FFFFFF"/>
    <circle cx="6.1" cy="4" r="2.5" fill="#EF3340"/>
    ${FLAG_STAR(8.2, 2.3, 0.55, '#FFFFFF')}
    ${FLAG_STAR(6.9, 3.3, 0.55, '#FFFFFF')}
    ${FLAG_STAR(9.5, 3.3, 0.55, '#FFFFFF')}
    ${FLAG_STAR(7.4, 4.9, 0.55, '#FFFFFF')}
    ${FLAG_STAR(9, 4.9, 0.55, '#FFFFFF')}`,

  // France
  FR: `
    <rect width="8" height="16" fill="#002395"/>
    <rect x="8" width="8" height="16" fill="#FFFFFF"/>
    <rect x="16" width="8" height="16" fill="#ED2939"/>`,

  // Saudi Arabia: green with Shahada (stylised) and sword
  SA: `
    <rect width="24" height="16" fill="#006C35"/>
    <path d="M6.5 6.2c1 .8 1.8-.6 2.8.2s1.8-.6 2.8.2 1.8-.6 2.8.2 1.8-.6 2.8.2" fill="none" stroke="#FFFFFF" stroke-width="0.7" stroke-linecap="round"/>
    <path d="M7 7.9h10" stroke="#FFFFFF" stroke-width="0.5" stroke-linecap="round"/>
    <path d="M6.5 10.6H17.2l.8-.5M7.6 10.1v1" stroke="#FFFFFF" stroke-width="0.6" stroke-linecap="round" fill="none"/>`,

  // New Zealand: Union Jack canton + 4 red stars outlined in white
  NZ: `
    <rect width="24" height="16" fill="#012169"/>
    ${FLAG_UNION_JACK(0, 0, 12, 8)}
    ${FLAG_STAR(18, 13, 1.2, '#C8102E', 'stroke="#FFFFFF" stroke-width="0.35"')}
    ${FLAG_STAR(18, 3.4, 1.1, '#C8102E', 'stroke="#FFFFFF" stroke-width="0.35"')}
    ${FLAG_STAR(15.4, 7.3, 1.05, '#C8102E', 'stroke="#FFFFFF" stroke-width="0.35"')}
    ${FLAG_STAR(20.8, 6.6, 0.95, '#C8102E', 'stroke="#FFFFFF" stroke-width="0.35"')}`,

  // Japan
  JP: `
    <rect width="24" height="16" fill="#FFFFFF"/>
    <circle cx="12" cy="8" r="4.8" fill="#BC002D"/>`,

  // Netherlands
  NL: `
    <rect width="24" height="5.34" fill="#AE1C28"/>
    <rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/>
    <rect y="10.66" width="24" height="5.34" fill="#21468B"/>`,

  // Italy
  IT: `
    <rect width="8" height="16" fill="#009246"/>
    <rect x="8" width="8" height="16" fill="#FFFFFF"/>
    <rect x="16" width="8" height="16" fill="#CE2B37"/>`,

  // Malaysia: 14 stripes, blue canton, yellow crescent + 14-point star
  MY: (() => {
    const s = 16 / 14;
    let stripes = '';
    for (let i = 1; i < 14; i += 2) stripes += `<rect y="${(i * s).toFixed(3)}" width="24" height="${s.toFixed(3)}" fill="#FFFFFF"/>`;
    return `<rect width="24" height="16" fill="#CC0001"/>${stripes}
      <rect width="12" height="${(8 * s).toFixed(3)}" fill="#010066"/>
      <circle cx="4.4" cy="4.57" r="3" fill="#FFCC00"/>
      <circle cx="5.3" cy="4.57" r="2.5" fill="#010066"/>
      ${FLAG_STAR(8.6, 4.57, 1.9, '#FFCC00')}`;
  })(),

  // Ireland
  IE: `
    <rect width="8" height="16" fill="#169B62"/>
    <rect x="8" width="8" height="16" fill="#FFFFFF"/>
    <rect x="16" width="8" height="16" fill="#FF883E"/>`,

  // Spain: red / yellow (double) / red + simplified coat of arms
  ES: `
    <rect width="24" height="16" fill="#AA151B"/>
    <rect y="4" width="24" height="8" fill="#F1BF00"/>
    <rect x="5.2" y="5.8" width="2.6" height="3.4" rx="0.6" fill="#AA151B"/>
    <rect x="5.2" y="5.8" width="1.3" height="1.7" fill="#C8B100"/>
    <rect x="4.6" y="5.6" width="0.5" height="4" fill="#C8B100"/>
    <rect x="7.9" y="5.6" width="0.5" height="4" fill="#C8B100"/>`,

  // Qatar: maroon with 9-point white serrated band
  QA: (() => {
    const h = 16 / 9;
    let d = 'M0 0H6.4';
    for (let i = 0; i < 9; i++) d += `L9 ${(i * h + h / 2).toFixed(3)}L6.4 ${((i + 1) * h).toFixed(3)}`;
    d += 'H0Z';
    return `<rect width="24" height="16" fill="#8A1538"/><path d="${d}" fill="#FFFFFF"/>`;
  })(),

  // Kuwait: green / white / red + black trapezoid
  KW: `
    <rect width="24" height="5.34" fill="#007A3D"/>
    <rect y="5.33" width="24" height="5.34" fill="#FFFFFF"/>
    <rect y="10.66" width="24" height="5.34" fill="#CE1126"/>
    <polygon points="0,0 6,5.33 6,10.67 0,16" fill="#000000"/>`,

  // Oman: red hoist band, white / red / green, white emblem
  OM: `
    <rect width="24" height="16" fill="#DB161B"/>
    <rect x="6.5" width="17.5" height="5.34" fill="#FFFFFF"/>
    <rect x="6.5" y="10.66" width="17.5" height="5.34" fill="#008000"/>
    <path d="M1.8 1.6L4.6 4.4M4.6 1.6L1.8 4.4" stroke="#FFFFFF" stroke-width="0.55" stroke-linecap="round"/>
    <circle cx="3.2" cy="3" r="0.7" fill="#FFFFFF"/>`
};

function getFlagSvg(code) {
  const art = FLAG_ART[code] || `
    <rect width="24" height="16" fill="#E2E8F0"/>
    <circle cx="12" cy="8" r="4" fill="#94A3B8"/>`;
  return `<svg viewBox="0 0 24 16" class="flag-svg" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true">${art}</svg>`;
}

// Global State
const appState = {
  activeTab: 'quote',
  currentTab: 'quote',
  packageType: 'document',
  selectedPackage: 'document',
  fromCountry: { code: 'IN', name: 'India', flagSvg: getFlagSvg('IN') },
  toCountry: { code: 'GB', name: 'United Kingdom', flagSvg: getFlagSvg('GB') },
  activeSelectingField: 'from', // 'from' or 'to'
  weight: '1',
  weightUnit: 'kg',
  error: '',
  isSubmitting: false,
  isUpdatingQuote: false,
  isUpdatingRates: false,
  lastFocused: null,
  serviceDetails: {
    documentCategory: 'Academic Transcripts & University Certificates',
    documentQty: 1,
    parcelCategory: 'Personal Gifts, Clothing & Apparel',
    parcelQty: 1,
    medicineType: 'Allopathic Prescription Medicines (Licensed Rx)',
    medicineSupplyDays: 30,
    medicinePackaging: 'Standard Tamper-Evident Blister / Bottle Box',
    prescriptionConfirmed: false,
    ecommerceServiceOption: 'Cross-Border Express D2C (3-5 Business Days)',
    ecommerceCustomsMode: 'DDU - Delivered Duty Unpaid',
    ecommerceQty: 1,
    bulkCargoType: 'Palletized Commercial Goods',
    bulkHandlingReq: 'Standard Palletized / Forklift Handling',
    bulkIncoterms: 'Door-to-Door Commercial Express (DAP / DDP)',
    bulkPalletQty: 1,
    otherCategory: 'Excess / Unaccompanied Baggage & Suitcases',
    otherQty: 1,
    otherNotes: '',
    length: '',
    width: '',
    height: ''
  }
};

// Popular Worldwide Destinations
const supportedCountries = [
  { code: 'IN', name: 'India', zone: 'South Asia' },
  { code: 'US', name: 'United States', zone: 'North America' },
  { code: 'GB', name: 'United Kingdom', zone: 'Europe' },
  { code: 'CA', name: 'Canada', zone: 'North America' },
  { code: 'AE', name: 'United Arab Emirates', zone: 'Middle East' },
  { code: 'AU', name: 'Australia', zone: 'Oceania' },
  { code: 'DE', name: 'Germany', zone: 'Europe' },
  { code: 'SG', name: 'Singapore', zone: 'Southeast Asia' },
  { code: 'FR', name: 'France', zone: 'Europe' },
  { code: 'SA', name: 'Saudi Arabia', zone: 'Middle East' },
  { code: 'NZ', name: 'New Zealand', zone: 'Oceania' },
  { code: 'JP', name: 'Japan', zone: 'East Asia' },
  { code: 'NL', name: 'Netherlands', zone: 'Europe' },
  { code: 'IT', name: 'Italy', zone: 'Europe' },
  { code: 'MY', name: 'Malaysia', zone: 'Southeast Asia' },
  { code: 'IE', name: 'Ireland', zone: 'Europe' },
  { code: 'ES', name: 'Spain', zone: 'Europe' },
  { code: 'QA', name: 'Qatar', zone: 'Middle East' },
  { code: 'KW', name: 'Kuwait', zone: 'Middle East' },
  { code: 'OM', name: 'Oman', zone: 'Middle East' }
];

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  initSharedSiteFooter();
  initAuthSession();
  applyUrlParamsToState();
  updateCountryUI();
  renderCountryDropdownList();
  renderDestinationsGrid();
  setupMobileNav();
  setupTabs();
  setupPackageRadiogroup();
  setupNavigation();
  setupSearch();
  setupNavbarShadow();
  setupScrollReveal();
  setupGlobalKeys();
  initDedicatedPage();
  renderInlineServiceContextStrip();

  window.addEventListener('popstate', () => {
    initSharedSiteFooter();
    applyUrlParamsToState();
    updateCountryUI();
    refreshDedicatedPage();
    renderInlineServiceContextStrip();
  });

  window.addEventListener('pageshow', (e) => {
    appState.isSubmitting = false;
    appState.isUpdatingQuote = false;
    appState.isUpdatingRates = false;
    const submitBtn = document.querySelector('#tabQuote .btn-quote');
    if (submitBtn) submitBtn.disabled = false;
    if (e && e.persisted) {
      applyUrlParamsToState();
      updateCountryUI();
      refreshDedicatedPage();
      renderInlineServiceContextStrip();
    }
  });
});

/* --------------------------------------------------------------------------
   Shared Public Site Footer Component
   -------------------------------------------------------------------------- */
function scrollToTopSmoothly() {
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function getSharedSiteFooterCardHtml() {
  const currentYear = Math.max(2026, new Date().getFullYear());
  return `
    <div class="footer-card">

      <!-- Band 1: Ruby Red Worldwide Shipping Banner -->
      <div class="footer-promo-band" role="region" aria-label="Worldwide Shipping Promotion">
        <div class="footer-promo-left">
          <div class="footer-promo-globe" aria-hidden="true">
            <svg fill="none" stroke="currentColor" stroke-width="1.5" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="9.5"></circle>
              <line stroke-linecap="round" x1="2.5" x2="21.5" y1="12" y2="12"></line>
              <ellipse cx="12" cy="12" rx="4.5" ry="9.5"></ellipse>
              <path d="M4.5 7.2C6.8 8.6 9.3 9.3 12 9.3C14.7 9.3 17.2 8.6 19.5 7.2" stroke-linecap="round"></path>
              <path d="M4.5 16.8C6.8 15.4 9.3 14.7 12 14.7C14.7 14.7 17.2 15.4 19.5 16.8" stroke-linecap="round"></path>
            </svg>
          </div>
          <span class="footer-promo-divider" aria-hidden="true"></span>
          <div class="footer-promo-text">
            <h2 class="footer-promo-title">Ship to 200+ Countries Worldwide</h2>
            <p class="footer-promo-sub">
              <span>Competitive rates</span>
              <span aria-hidden="true">•</span>
              <span>Door-to-Door Delivery</span>
              <span aria-hidden="true">•</span>
              <span>Customs Support</span>
            </p>
          </div>
        </div>
        <button type="button" class="footer-promo-btn" onclick="openCountriesModal()">
          <span>View Countries</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>

      <!-- Band 2: Clean White 5-Column Navigation Grid -->
      <div class="footer-main">

        <!-- Column 1: Brand Overview & Direct Support -->
        <div class="footer-brand-col">
          <a href="/" class="footer-logo" title="TRISYS EXPRESS">
            <img src="/assets/trisys_logo_transparent.png" alt="TRISYS EXPRESS" class="footer-logo-img">
          </a>
          <p class="footer-desc">
            International courier services from India for documents, parcels, medicines and commercial cargo.
          </p>

          <div class="footer-contact-inline">
            <a href="tel:+911800000000" class="footer-inline-action">
              <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M3.5 4.5A1.5 1.5 0 0 1 5 3h2.2a1 1 0 0 1 .95.68l.85 2.55a1 1 0 0 1-.27 1.04L7.3 8.7a11.05 11.05 0 0 0 4 4l1.43-1.43a1 1 0 0 1 1.04-.27l2.55.85a1 1 0 0 1 .68.95V15a1.5 1.5 0 0 1-1.5 1.5A13 13 0 0 1 3.5 4.5Z"/></svg>
              <span>Call Support</span>
            </a>
            <span class="footer-inline-sep" aria-hidden="true"></span>
            <a href="mailto:support@trisysexpress.com" class="footer-inline-action">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="M3 5.5l7 5 7-5" stroke-linecap="round" stroke-linejoin="round"/></svg>
              <span>Email Support</span>
            </a>
          </div>
        </div>

        <!-- Column 2: Ship & Track -->
        <nav class="footer-nav-col" aria-label="Ship and Track links">
          <h3 class="footer-col-title">SHIP &amp; TRACK</h3>
          <ul class="footer-link-list">
            <li><a href="/quote" class="footer-link">Get Instant Quote</a></li>
            <li><a href="/schedule-pickup" class="footer-link">Schedule Pickup</a></li>
            <li><a href="/track" class="footer-link footer-link-accent">Track Shipment</a></li>
            <li><a href="/rates" class="footer-link">International Rates</a></li>
          </ul>
        </nav>

        <!-- Column 3: Our Services -->
        <nav class="footer-nav-col" aria-label="Shipping Services links">
          <h3 class="footer-col-title">OUR SERVICES</h3>
          <ul class="footer-link-list">
            <li><a href="/document-courier" class="footer-link">Document Courier</a></li>
            <li><a href="/parcel-shipping" class="footer-link">Parcel Shipping</a></li>
            <li><a href="/medicine-courier" class="footer-link">Medicine Courier</a></li>
            <li><a href="/ecommerce-logistics" class="footer-link">E-commerce Logistics</a></li>
            <li><a href="/bulk-commercial" class="footer-link">Bulk &amp; Commercial</a></li>
          </ul>
        </nav>

        <!-- Column 4: For Business -->
        <nav class="footer-nav-col" aria-label="Business Solutions links">
          <h3 class="footer-col-title">FOR BUSINESS</h3>
          <ul class="footer-link-list">
            <li><a href="/business/volume-discounts" class="footer-link" data-footer-biz="volume-discounts">Volume Discounts</a></li>
            <li><a href="/business/ecommerce-integrations" class="footer-link" data-footer-biz="ecommerce-integrations">E-commerce Integrations</a></li>
            <li><a href="/business/account-manager" class="footer-link" data-footer-biz="account-manager">Dedicated Account Manager</a></li>
            <li><a href="/business/register" class="footer-link footer-link-accent" data-footer-biz="register">Open Business Account →</a></li>
          </ul>
        </nav>

        <!-- Column 5: Help & Compliance -->
        <nav class="footer-nav-col" aria-label="Help and Support links">
          <h3 class="footer-col-title">HELP &amp; COMPLIANCE</h3>
          <ul class="footer-link-list">
            <li><a href="/help/faqs" class="footer-link" data-footer-help="faqs">Frequently Asked Questions</a></li>
            <li><a href="/help/customs-documents" class="footer-link" data-footer-help="customs">Customs &amp; KYC Guide</a></li>
            <li><a href="/help/contact-support" class="footer-link" data-footer-help="contact">Customer Support</a></li>
            <li><a href="https://wa.me/911800000000" target="_blank" rel="noopener" class="footer-link">WhatsApp Live Desk</a></li>
          </ul>
        </nav>

      </div>

      <!-- Band 3: Popular Shipping Destinations -->
      <div class="footer-corridors">
        <span class="footer-corridors-label">Popular Shipping Destinations</span>
        <div class="footer-corridors-tags">
          <a href="/quote?to=United%20States" class="corridor-tag">United States</a>
          <a href="/quote?to=United%20Kingdom" class="corridor-tag">United Kingdom</a>
          <a href="/quote?to=Canada" class="corridor-tag">Canada</a>
          <a href="/quote?to=United%20Arab%20Emirates" class="corridor-tag">UAE (Dubai)</a>
          <a href="/quote?to=Australia" class="corridor-tag">Australia</a>
          <a href="/quote?to=Germany" class="corridor-tag">Germany</a>
          <a href="/quote?to=Singapore" class="corridor-tag">Singapore</a>
        </div>
      </div>

      <!-- Band 4: Dark Charcoal Copyright & Legal Bar -->
      <div class="footer-bottom">
        <p class="footer-copy">
          &copy; <span id="footerCurrentYear">${currentYear}</span> <strong>Trisys Express</strong>
        </p>
        <div class="footer-bottom-links">
          <a href="/help/faqs" class="footer-bottom-link" data-footer-help="faqs">Terms of Carriage</a>
          <span class="footer-dot" aria-hidden="true">•</span>
          <a href="/help/contact-support" class="footer-bottom-link" data-footer-help="contact">Privacy &amp; KYC Policy</a>
          <span class="footer-dot" aria-hidden="true">•</span>
          <a href="#top" class="footer-back-top" onclick="event.preventDefault(); scrollToTopSmoothly();" aria-label="Back to top">
            Back to Top ↑
          </a>
        </div>
      </div>

    </div>
  `;
}

function initSharedSiteFooter() {
  const path = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
  const isHomePage = path === '/' || path === '/index.html';

  const existingFooters = Array.from(document.querySelectorAll('footer.site-footer'));
  if (!isHomePage) {
    existingFooters.forEach(f => {
      f.hidden = true;
      f.innerHTML = '';
    });
    return;
  }

  let footer = existingFooters[0];
  // Remove any accidental duplicate footers
  for (let i = 1; i < existingFooters.length; i++) {
    existingFooters[i].remove();
  }

  if (!footer) {
    footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.id = 'sharedSiteFooter';
    footer.setAttribute('role', 'contentinfo');
    footer.setAttribute('aria-label', 'Site Footer');
    const mainEl = document.querySelector('main');
    if (mainEl && mainEl.parentNode) {
      mainEl.insertAdjacentElement('afterend', footer);
    } else {
      document.body.appendChild(footer);
    }
  } else {
    footer.id = 'sharedSiteFooter';
    footer.hidden = false;
  }

  footer.innerHTML = getSharedSiteFooterCardHtml();

  if (!footer.dataset.boundEvents) {
    footer.dataset.boundEvents = 'true';
    footer.addEventListener('click', (e) => {
      const bizLink = e.target.closest('[data-footer-biz]');
      if (bizLink && document.getElementById('bizMainContent')) {
        e.preventDefault();
        switchBusinessSection(bizLink.dataset.footerBiz, true);
        scrollToTopSmoothly();
        return;
      }
      const helpLink = e.target.closest('[data-footer-help]');
      if (helpLink && document.getElementById('helpMainContent')) {
        e.preventDefault();
        switchHelpSection(helpLink.dataset.footerHelp, true);
        scrollToTopSmoothly();
      }
    });
  }
}

/* --------------------------------------------------------------------------
   Toast (non-blocking replacement for alert())
   -------------------------------------------------------------------------- */
let toastTimer = null;

function showToast(message, duration = 3800) {
  const toast = document.getElementById('toast') || document.getElementById('toastNotification');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

/* --------------------------------------------------------------------------
   Modals (shared open/close with focus return, Esc & scroll lock)
   -------------------------------------------------------------------------- */
function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  appState.lastFocused = document.activeElement;
  modal.classList.add('active');
  document.body.classList.add('modal-open');

  // Focus first useful control once the dialog is visible
  setTimeout(() => {
    const candidates = modal.querySelectorAll('input:not([type="hidden"]), .rate-card, .country-option, .biz-item');
    const target = Array.from(candidates).find(el => el.offsetParent !== null);
    if (target) {
      target.focus();
    } else {
      // Focus the dialog itself (no visible ring) so keyboard users start inside it
      const dialog = modal.querySelector('.modal-card');
      dialog.setAttribute('tabindex', '-1');
      dialog.focus();
    }
  }, 60);
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  modal.classList.remove('active');

  if (!document.querySelector('.modal-overlay.active')) {
    document.body.classList.remove('modal-open');
  }
  if (appState.lastFocused && typeof appState.lastFocused.focus === 'function') {
    appState.lastFocused.focus();
  }
}

function setupGlobalKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const open = document.querySelectorAll('.modal-overlay.active');
    if (open.length) {
      closeModal(open[open.length - 1].id);
      return;
    }
    if (document.querySelector('.nav-dropdown.open')) {
      const trigger = document.querySelector('.nav-dropdown.open .has-dropdown');
      closeAllDropdowns();
      if (trigger) trigger.focus();
      return;
    }
    closeMobileNav();
  });
}

/* --------------------------------------------------------------------------
   Booking card tabs
   -------------------------------------------------------------------------- */
function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('.quote-tab'));

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => navigateTabRoute(tab.dataset.tab));

    // Arrow-key navigation between tabs (WAI-ARIA tabs pattern)
    tab.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (e.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (e.key === 'Home') next = tabs[0];
      if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        next.focus();
        navigateTabRoute(next.dataset.tab);
      }
    });
  });
}

function isDedicatedServiceRoute() {
  const currentPath = (window.location.pathname.replace(/\/+$/, '') || '/').toLowerCase();
  return [
    '/document-courier',
    '/document',
    '/parcel-shipping',
    '/parcel',
    '/medicine-courier',
    '/medicine',
    '/ecommerce-logistics',
    '/ecommerce',
    '/bulk-commercial',
    '/bulk',
    '/other-services',
    '/specialized-cargo',
    '/other'
  ].includes(currentPath);
}

function navigateTabRoute(tabName) {
  switchMainTab(tabName);
  const pageType = document.body?.dataset?.page || '';
  const currentPath = (window.location.pathname.replace(/\/+$/, '') || '/').toLowerCase();

  if (tabName === 'quote') {
    const isAlreadyOnQuoteRoute =
      pageType === 'quote' &&
      !isDedicatedServiceRoute() &&
      ['/quote', '/quote-result', '/quote.html', '/quote-result.html'].includes(currentPath);

    if (isAlreadyOnQuoteRoute) {
      renderDedicatedQuotePage();
      const quoteCard = document.querySelector('#quoteMainContent .quote-card') || document.getElementById('standardQuoteSection');
      if (quoteCard) quoteCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const weightInput = document.getElementById('weightInput');
      if (weightInput) setTimeout(() => weightInput.focus({ preventScroll: true }), 220);
      return;
    }
    window.location.href = buildQuoteUrl('/quote');
    return;
  }

  if (tabName === 'rates') {
    if (pageType === 'rates' || currentPath === '/rates' || currentPath === '/rates.html') {
      renderDedicatedRatesPage();
      return;
    }
    window.location.href = buildQuoteUrl('/rates');
    return;
  }

  if (tabName === 'track') {
    if (pageType === 'track' || currentPath === '/track' || currentPath === '/track.html') {
      const input = document.getElementById('trackingInput');
      if (input) input.focus();
      return;
    }
    window.location.href = buildQuoteUrl('/track');
    return;
  }

  if (tabName === 'pickup') {
    if (pageType === 'pickup' || currentPath === '/schedule-pickup' || currentPath === '/pickup' || currentPath === '/pickup.html') {
      const nameInput = document.getElementById('senderName');
      if (nameInput) nameInput.focus();
      return;
    }
    window.location.href = buildQuoteUrl('/schedule-pickup');
    return;
  }

  window.location.href = buildQuoteUrl('/');
}

/* --------------------------------------------------------------------------
   Main navigation: dropdowns, actions, active state
   -------------------------------------------------------------------------- */
const POPULAR_DESTINATIONS = ['US', 'GB', 'CA', 'AE', 'AU', 'DE', 'SG', 'SA'];

function setupNavigation() {
  const menu = document.getElementById('navMenu');
  if (!menu) return;

  renderNavCountries();

  // Dropdown triggers: click to toggle (works for touch, keyboard and mobile accordion)
  menu.querySelectorAll('.nav-dropdown > .has-dropdown').forEach(trigger => {
    const dropdown = trigger.parentElement;

    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const willOpen = !dropdown.classList.contains('open');
      closeAllDropdowns(willOpen ? dropdown : null);
      setDropdown(dropdown, willOpen);
    });

    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        closeAllDropdowns(dropdown);
        setDropdown(dropdown, true);
        const first = dropdown.querySelector('.dropdown-panel a, .dropdown-panel button');
        if (first) first.focus();
      }
    });

    // Desktop hover keeps aria-expanded in sync with what the user sees
    dropdown.addEventListener('mouseenter', () => {
      if (isDesktopNav()) {
        closeAllDropdowns(dropdown);
        setDropdown(dropdown, true);
      }
    });
    dropdown.addEventListener('mouseleave', () => {
      if (isDesktopNav()) setDropdown(dropdown, false);
    });

    // Arrow keys and activation inside a panel
    dropdown.querySelector('.dropdown-panel').addEventListener('keydown', (e) => {
      const items = Array.from(dropdown.querySelectorAll('.dropdown-panel a, .dropdown-panel button'));
      if (!items.length) return;
      const i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(i + 1) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(i - 1 + items.length) % items.length].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (e.key === ' ' && document.activeElement && dropdown.contains(document.activeElement)) {
        e.preventDefault();
        document.activeElement.click();
      }
    });
  });

  // Every actionable link inside the menu
  menu.addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link || !menu.contains(link)) return;

    const { tab, service, modal, country, help, helpPage } = link.dataset;
    const nav = link.dataset.nav;

    closeAllDropdowns();
    closeMobileNav();

    if (nav === 'home') {
      const homeEl = document.getElementById('home');
      if (homeEl) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        setActiveNav('home');
      } else {
        e.preventDefault();
        window.location.href = '/';
      }
    } else if (tab) {
      e.preventDefault();
      goToTab(tab);
    } else if (service) {
      e.preventDefault();
      e.stopPropagation();
      navigateToServicePage(service);
    } else if (helpPage || help) {
      e.preventDefault();
      e.stopPropagation();
      navigateToHelpPage(helpPage || help);
    } else if (country) {
      e.preventDefault();
      const c = supportedCountries.find(x => x.code === country);
      if (c) {
        appState.toCountry = { code: c.code, name: c.name, flagSvg: getFlagSvg(c.code) };
        updateCountryUI();
        if (document.getElementById('ship')) {
          switchMainTab('quote');
          document.getElementById('ship').scrollIntoView({ behavior: 'smooth', block: 'center' });
          showToast(`Destination set to ${c.name}`);
        } else {
          window.location.href = buildQuoteUrl('/quote');
        }
      }
    } else if (modal) {
      e.preventDefault();
      openModal(modal);
      if (help) scrollHelpTo(help);
    }
  });

  // Close dropdowns when clicking anywhere else
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-dropdown')) closeAllDropdowns();
  });

  setupScrollSpy();
}

function isDesktopNav() {
  return window.matchMedia('(min-width: 1241px) and (hover: hover)').matches;
}

function setDropdown(dropdown, open) {
  dropdown.classList.toggle('open', open);
  const trigger = dropdown.querySelector('.has-dropdown');
  if (trigger) trigger.setAttribute('aria-expanded', String(open));
}

function closeAllDropdowns(except = null) {
  document.querySelectorAll('.nav-dropdown.open').forEach(d => {
    if (d !== except) setDropdown(d, false);
  });
}

function renderNavCountries() {
  const grid = document.getElementById('navCountries');
  if (!grid) return;
  grid.innerHTML = POPULAR_DESTINATIONS.map(code => {
    const c = supportedCountries.find(x => x.code === code);
    return `<a href="#ship" class="dd-country" data-country="${c.code}">
      <span class="flag-icon">${getFlagSvg(c.code)}</span>
      <span>${c.name}</span>
    </a>`;
  }).join('');
}

// Open a booking tab and navigate to its dedicated page
function goToTab(tab) {
  navigateTabRoute(tab);
}

function highlightServiceCard(service) {
  const cards = document.querySelectorAll('.service-card');
  const order = ['document', 'parcel', 'medicine', 'ecommerce', 'bulk'];
  const card = cards[order.indexOf(service)];
  if (!card) return;
  card.classList.add('is-highlighted');
  setTimeout(() => card.classList.remove('is-highlighted'), 2200);
}

function scrollHelpTo(section) {
  setTimeout(() => {
    const target = document.getElementById(`help-${section}`);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 120);
}

function setActiveNav(key) {
  document.querySelectorAll('#navMenu > .nav-item, #navMenu > .nav-dropdown').forEach(el => {
    const isActive = el.dataset.nav === key;
    const item = el.classList.contains('nav-dropdown') ? el.querySelector('.nav-item') : el;
    item.classList.toggle('active', isActive);
    if (isActive) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
  });
}

// Highlight Home / Services while scrolling
function setupScrollSpy() {
  if (!('IntersectionObserver' in window)) return;
  const sections = [
    { el: document.getElementById('home'), key: 'home' },
    { el: document.getElementById('services'), key: 'services' }
  ].filter(s => s.el);

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const match = sections.find(s => s.el === entry.target);
      if (!match) return;
      // In the hero, reflect the booking tab in use (Track / Rates / Ship)
      if (match.key === 'home') {
        const tabNav = { quote: 'home', pickup: 'ship', track: 'track', rates: 'rates' };
        setActiveNav(tabNav[appState.currentTab] || 'home');
        return;
      }
      setActiveNav(match.key);
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  sections.forEach(s => observer.observe(s.el));
}

// Switch Main Booking Card Tabs
function switchMainTab(tabName) {
  appState.activeTab = tabName;
  appState.currentTab = tabName;

  const panes = {
    quote: 'tabQuote',
    track: 'tabTrack',
    pickup: 'tabPickup',
    rates: 'tabRates'
  };

  document.querySelectorAll('.quote-tab').forEach(t => {
    const isActive = t.dataset.tab === tabName;
    t.classList.toggle('active', isActive);
    t.setAttribute('aria-selected', String(isActive));
    t.tabIndex = isActive ? 0 : -1;
    if (isActive) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });

  Object.entries(panes).forEach(([key, id]) => {
    const pane = document.getElementById(id);
    if (!pane) return;
    const isActive = key === tabName;
    pane.classList.toggle('active', isActive);
    pane.hidden = !isActive;
  });

  // Keep the navbar highlight in sync with the booking tab
  const tabNav = { quote: 'home', pickup: 'ship', track: 'track', rates: 'rates' };
  setActiveNav(tabNav[tabName] || 'home');
}

/* --------------------------------------------------------------------------
   Quote form controls
   -------------------------------------------------------------------------- */
// Select Package Type in Quote Form
function normalizePackageTypeId(raw) {
  const val = String(raw || 'document').trim().toLowerCase();
  if (val === 'bulk_cargo' || val === 'bulkcargo' || val === 'commercial') return 'bulk';
  if (val === 'e-commerce' || val === 'ecom') return 'ecommerce';
  return ['document', 'parcel', 'medicine', 'ecommerce', 'bulk', 'other'].includes(val) ? val : 'document';
}

function syncSharedQuoteFormFields(fromType, toType) {
  if (!fromType || !toType || fromType === toType) return;

  const getVal = (id) => (document.getElementById(id)?.value || '').trim();
  const setIfEmptyOrSync = (id, val) => {
    const el = document.getElementById(id);
    if (el && val) el.value = val;
  };

  let sharedName = '';
  let sharedEmail = '';
  let sharedPhone = '';
  let sharedCompany = '';
  let sharedPickup = '';
  let sharedDelivery = '';

  if (fromType === 'ecommerce') {
    sharedName = getVal('ecomContactName');
    sharedEmail = getVal('ecomEmail');
    sharedPhone = getVal('ecomPhone');
    sharedCompany = getVal('ecomStoreName');
    sharedPickup = getVal('ecomPickupAddress');
    sharedDelivery = getVal('ecomDeliveryAddress');
  } else if (fromType === 'bulk') {
    sharedName = getVal('bulkContactPerson');
    sharedEmail = getVal('bulkEmail');
    sharedPhone = getVal('bulkPhone');
    sharedCompany = getVal('bulkCompanyName');
    sharedPickup = getVal('bulkPickupAddress');
    sharedDelivery = getVal('bulkDeliveryAddress');
  } else {
    sharedName = getVal('stdQuoteSenderName');
    sharedEmail = getVal('stdQuoteEmail');
    sharedPhone = getVal('stdQuotePhone');
  }

  if (toType === 'ecommerce') {
    setIfEmptyOrSync('ecomContactName', sharedName);
    setIfEmptyOrSync('ecomEmail', sharedEmail);
    setIfEmptyOrSync('ecomPhone', sharedPhone);
    setIfEmptyOrSync('ecomStoreName', sharedCompany);
    setIfEmptyOrSync('ecomPickupAddress', sharedPickup);
    setIfEmptyOrSync('ecomDeliveryAddress', sharedDelivery);
  } else if (toType === 'bulk') {
    setIfEmptyOrSync('bulkContactPerson', sharedName);
    setIfEmptyOrSync('bulkEmail', sharedEmail);
    setIfEmptyOrSync('bulkPhone', sharedPhone);
    setIfEmptyOrSync('bulkCompanyName', sharedCompany);
    setIfEmptyOrSync('bulkPickupAddress', sharedPickup);
    setIfEmptyOrSync('bulkDeliveryAddress', sharedDelivery);
  } else {
    setIfEmptyOrSync('stdQuoteSenderName', sharedName);
    setIfEmptyOrSync('stdQuoteEmail', sharedEmail);
    setIfEmptyOrSync('stdQuotePhone', sharedPhone);
  }
}

function selectPackageType(type, buttonElement, shouldNavigate = true, options = {}) {
  const normalizedType = normalizePackageTypeId(type);
  const previousType = appState.selectedPackage;
  appState.packageType = normalizedType;
  appState.selectedPackage = normalizedType;

  const hiddenPkgInput = document.getElementById('selectedPackageInput');
  if (hiddenPkgInput) hiddenPkgInput.value = normalizedType;

  document.querySelectorAll('.pkg-btn').forEach(btn => {
    const isMatch = btn === buttonElement || (!buttonElement && btn.dataset.type === normalizedType) || btn.dataset.type === normalizedType;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-checked', String(isMatch));
    btn.tabIndex = isMatch ? 0 : -1;
  });

  // Reset stale error/confirmation states when switching between services
  setQuoteInlineError('');
  ['quoteSubpageFormError', 'stdQuoteFormError', 'ecomFormError', 'bulkFormError', 'ratesFormError'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.hidden = true;
      el.textContent = '';
    }
  });
  if (previousType && previousType !== normalizedType) {
    syncSharedQuoteFormFields(previousType, normalizedType);
    ['stdQuoteConfirmationBox', 'ecomConfirmationBox', 'bulkConfirmationBox'].forEach(id => {
      const box = document.getElementById(id);
      if (box) box.hidden = true;
    });
    document.querySelectorAll('.has-field-error').forEach(el => {
      el.classList.remove('has-field-error');
      el.removeAttribute('aria-invalid');
    });
  }

  // Revalidate current weight against newly selected service rules
  const check = validateQuoteInputs();
  if (!check.valid) {
    setQuoteInlineError(check.error);
  }

  const pageType = document.body?.dataset?.page || '';
  const serviceRoute = SERVICE_ROUTE_MAP[normalizedType] || '/quote';

  if (shouldNavigate) {
    if (pageType === 'quote') {
      const targetUrl = buildQuoteUrl(serviceRoute);
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== targetUrl) {
        window.history.pushState({ packageType: normalizedType }, '', targetUrl);
      }
      if (typeof renderDedicatedQuotePage === 'function') renderDedicatedQuotePage();
      if (typeof renderInlineServiceContextStrip === 'function') renderInlineServiceContextStrip();
      return;
    }
    if (pageType === 'rates') {
      const targetRatesUrl = buildQuoteUrl('/rates');
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== targetRatesUrl) {
        window.history.pushState({ packageType: normalizedType }, '', targetRatesUrl);
      }
      if (typeof renderDedicatedRatesPage === 'function') renderDedicatedRatesPage();
      if (typeof renderInlineServiceContextStrip === 'function') renderInlineServiceContextStrip();
      return;
    }
    const targetUrl = buildQuoteUrl(serviceRoute);
    window.location.href = targetUrl;
    return;
  }

  if (!options.skipRefresh && typeof refreshDedicatedPage === 'function') {
    refreshDedicatedPage();
  }
  if (!options.skipRefresh && typeof renderInlineServiceContextStrip === 'function') {
    renderInlineServiceContextStrip();
  }
}

function setupPackageRadiogroup() {
  const buttons = Array.from(document.querySelectorAll('.pkg-btn'));
  if (!buttons.length) return;
  buttons.forEach((btn, idx) => {
    const isChecked = btn.classList.contains('active');
    btn.tabIndex = isChecked ? 0 : -1;
    btn.addEventListener('keydown', (e) => {
      let next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        next = buttons[(idx + 1) % buttons.length];
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        next = buttons[(idx - 1 + buttons.length) % buttons.length];
      } else if (e.key === 'Home') {
        next = buttons[0];
      } else if (e.key === 'End') {
        next = buttons[buttons.length - 1];
      }
      if (next) {
        e.preventDefault();
        next.focus();
        const isDedicatedSubpage = Boolean(document.body?.dataset?.page);
        selectPackageType(next.dataset.type, next, isDedicatedSubpage);
      }
    });
  });
}

// Swap Origin & Destination
function swapCountries() {
  const temp = appState.fromCountry;
  appState.fromCountry = appState.toCountry;
  appState.toCountry = temp;
  updateCountryUI();

  const btn = document.querySelector('.swap-btn');
  if (btn) btn.classList.toggle('is-spinning');
  if (typeof refreshDedicatedPage === 'function') refreshDedicatedPage();
  if (typeof renderInlineServiceContextStrip === 'function') renderInlineServiceContextStrip();
}

function updateCountryUI() {
  const fromFlag = document.getElementById('fromFlag');
  const fromName = document.getElementById('fromCountryName');
  const toFlag = document.getElementById('toFlag');
  const toName = document.getElementById('toCountryName');

  if (fromFlag) fromFlag.innerHTML = appState.fromCountry.flagSvg;
  if (fromName) fromName.textContent = appState.fromCountry.name;
  if (toFlag) toFlag.innerHTML = appState.toCountry.flagSvg;
  if (toName) toName.textContent = appState.toCountry.name;
}

function setQuoteInlineError(message = '') {
  appState.error = message;
  const weightInput = document.getElementById('weightInput');
  const weightBox = weightInput ? weightInput.closest('.weight-input-box') : null;
  let errorEl = document.getElementById('quoteFormError');

  if (!errorEl) {
    const tabQuote = document.getElementById('tabQuote');
    if (tabQuote) {
      errorEl = document.createElement('p');
      errorEl.id = 'quoteFormError';
      errorEl.className = 'quote-inline-error';
      errorEl.setAttribute('role', 'alert');
      errorEl.setAttribute('aria-live', 'polite');
      tabQuote.appendChild(errorEl);
    }
  }

  ['quoteFormError', 'quoteSubpageFormError', 'ratesFormError'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = message;
      el.hidden = !message;
    }
  });

  if (weightInput) {
    if (message) weightInput.setAttribute('aria-invalid', 'true');
    else weightInput.removeAttribute('aria-invalid');
  }

  if (weightBox) {
    weightBox.classList.toggle('has-error', Boolean(message));
  }
}

function handleWeightInput(rawValue) {
  const weightInput = document.getElementById('weightInput');
  const trimmed = String(rawValue ?? (weightInput ? weightInput.value : '')).trim();
  appState.weight = trimmed;

  const check = validateQuoteInputs();
  if (check.valid) {
    setQuoteInlineError('');
    ['ecomWeight', 'bulkTotalWeight', 'pickupWeightInput'].forEach(id => {
      const el = document.getElementById(id);
      if (el && document.activeElement !== el) {
        el.value = String(appState.weight);
      }
    });
  } else {
    setQuoteInlineError(check.error);
  }

  if (typeof refreshDedicatedPage === 'function') refreshDedicatedPage();
  if (typeof updateInlineServiceLiveRateBanner === 'function') updateInlineServiceLiveRateBanner();
}

// Toggle lb <-> kg and sync all unit selectors
function toggleWeightUnit() {
  appState.weightUnit = appState.weightUnit === 'lb' ? 'kg' : 'lb';
  const unitEl = document.getElementById('currentWeightUnit');
  if (unitEl) unitEl.textContent = appState.weightUnit;
  ['ecomWeightUnit', 'bulkWeightUnit', 'pickupWeightUnit'].forEach(id => {
    const sel = document.getElementById(id);
    if (sel) sel.value = appState.weightUnit;
  });
  const check = validateQuoteInputs();
  setQuoteInlineError(check.valid ? '' : check.error);
  if (typeof refreshDedicatedPage === 'function') refreshDedicatedPage();
  if (typeof updateInlineServiceLiveRateBanner === 'function') updateInlineServiceLiveRateBanner();
}

/* --------------------------------------------------------------------------
   Country picker
   -------------------------------------------------------------------------- */
// Open Country Selector Modal
function toggleCountryDropdown(field) {
  appState.activeSelectingField = field;
  document.getElementById('countryModalTitle').textContent =
    field === 'from' ? 'Select Origin Country' : 'Select Destination Country';
  document.getElementById('countrySearchInput').value = '';
  renderCountryDropdownList('');
  openModal('countryDropdownModal');
}

// Render Supported Countries List (All Countries, No Scrollbars, No Pagination)
function renderCountryDropdownList(filter = '') {
  const list = document.getElementById('countryList');
  if (!list) return;
  list.innerHTML = '';

  const query = filter.trim().toLowerCase();
  const current = appState.activeSelectingField === 'from' ? appState.fromCountry : appState.toCountry;

  const filtered = supportedCountries.filter(c =>
    c.name.toLowerCase().includes(query) ||
    c.code.toLowerCase().includes(query) ||
    c.zone.toLowerCase().includes(query)
  );

  if (!filtered.length) {
    list.innerHTML = `<p class="country-empty">No countries match "${escapeHtml(filter)}"</p>`;
    return;
  }

  filtered.forEach(country => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'country-option' + (current && current.code === country.code ? ' is-selected' : '');
    item.innerHTML = `
      <span class="flag-icon">${getFlagSvg(country.code)}</span>
      <span class="country-name">${country.name}</span>
      <span class="country-code">${country.zone}</span>
    `;
    item.addEventListener('click', () => selectCountry(country));
    list.appendChild(item);
  });
}

function filterCountries() {
  renderCountryDropdownList(document.getElementById('countrySearchInput').value);
}

function selectCountry(country) {
  const countryObj = {
    code: country.code,
    name: country.name,
    flagSvg: getFlagSvg(country.code)
  };

  if (appState.activeSelectingField === 'from') {
    appState.fromCountry = countryObj;
  } else {
    appState.toCountry = countryObj;
  }
  updateCountryUI();
  closeModal('countryDropdownModal');
  const check = validateQuoteInputs();
  setQuoteInlineError(check.valid ? '' : check.error);
  if (typeof refreshDedicatedPage === 'function') refreshDedicatedPage();
  if (typeof renderInlineServiceContextStrip === 'function') renderInlineServiceContextStrip();
}

/* --------------------------------------------------------------------------
   URL Parameters, Page Navigation & Sharing
   -------------------------------------------------------------------------- */
function findCountryByNameOrCode(val) {
  if (!val) return null;
  const q = val.trim().toLowerCase();
  return supportedCountries.find(
    c => c.name.toLowerCase() === q || c.code.toLowerCase() === q
  ) || null;
}

function applyUrlParamsToState() {
  const params = new URLSearchParams(window.location.search);

  const fromParam = params.get('from');
  if (fromParam) {
    const c = findCountryByNameOrCode(fromParam);
    if (c) appState.fromCountry = { code: c.code, name: c.name, flagSvg: getFlagSvg(c.code) };
  }

  const toParam = params.get('to');
  if (toParam) {
    const c = findCountryByNameOrCode(toParam);
    if (c) appState.toCountry = { code: c.code, name: c.name, flagSvg: getFlagSvg(c.code) };
  }

  const pathSlug = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase();
  const pathServiceMap = {
    '/medicine-courier': 'medicine',
    '/medicine': 'medicine',
    '/ecommerce-logistics': 'ecommerce',
    '/ecommerce': 'ecommerce',
    '/bulk-commercial': 'bulk',
    '/bulk': 'bulk',
    '/document-courier': 'document',
    '/document': 'document',
    '/parcel-shipping': 'parcel',
    '/parcel': 'parcel',
    '/other-services': 'other',
    '/specialized-cargo': 'other',
    '/other': 'other'
  };

  const pkg = params.get('type') || params.get('pkg') || pathServiceMap[pathSlug] || 'document';
  if (pkg && ['document', 'parcel', 'medicine', 'other', 'ecommerce', 'bulk'].includes(pkg.toLowerCase())) {
    appState.packageType = pkg.toLowerCase();
    appState.selectedPackage = pkg.toLowerCase();
    const pkgBtn = document.querySelector(`.pkg-btn[data-type="${appState.selectedPackage}"]`);
    selectPackageType(appState.selectedPackage, pkgBtn, false, { skipRefresh: true });
  }

  const rawWeight = params.get('weight');
  const explicitUnit = params.get('unit');
  if (rawWeight) {
    const match = rawWeight.trim().match(/^([0-9]*\.?[0-9]+)\s*(lb|kg)?$/i);
    if (match) {
      const parsedNum = parseFloat(match[1]);
      const parsedUnit = (match[2] || explicitUnit || appState.weightUnit || 'kg').toLowerCase();
      if (Number.isFinite(parsedNum) && parsedNum > 0) {
        appState.weight = String(parsedNum);
        const weightInput = document.getElementById('weightInput');
        if (weightInput) weightInput.value = appState.weight;
      }
      if (parsedUnit === 'lb' || parsedUnit === 'kg') {
        appState.weightUnit = parsedUnit;
        const unitEl = document.getElementById('currentWeightUnit');
        if (unitEl) unitEl.textContent = parsedUnit;
      }
    }
  } else if (explicitUnit && (explicitUnit === 'kg' || explicitUnit === 'lb')) {
    appState.weightUnit = explicitUnit;
    const unitEl = document.getElementById('currentWeightUnit');
    if (unitEl) unitEl.textContent = explicitUnit;
  }

  const qtyParam = parseInt(params.get('qty') || '', 10);
  if (Number.isFinite(qtyParam) && qtyParam >= 1 && appState.serviceDetails) {
    const activePkg = appState.selectedPackage || 'document';
    if (activePkg === 'document') appState.serviceDetails.documentQty = qtyParam;
    else if (activePkg === 'parcel') appState.serviceDetails.parcelQty = qtyParam;
    else if (activePkg === 'ecommerce') appState.serviceDetails.ecommerceQty = qtyParam;
    else if (activePkg === 'bulk') appState.serviceDetails.bulkPalletQty = qtyParam;
    else if (activePkg === 'other') appState.serviceDetails.otherQty = qtyParam;
  }

  const lParam = parseFloat(params.get('length') || '');
  const wParam = parseFloat(params.get('width') || '');
  const hParam = parseFloat(params.get('height') || '');
  if (Number.isFinite(lParam) && lParam > 0 && Number.isFinite(wParam) && wParam > 0 && Number.isFinite(hParam) && hParam > 0 && appState.serviceDetails) {
    appState.serviceDetails.length = String(lParam);
    appState.serviceDetails.width = String(wParam);
    appState.serviceDetails.height = String(hParam);
  }

  const awb = params.get('awb');
  if (awb) {
    const trackingInput = document.getElementById('trackingInput');
    if (trackingInput) trackingInput.value = awb;
  }

  const address = params.get('address');
  if (address) {
    const addrInput = document.getElementById('pickupAddress');
    if (addrInput) addrInput.value = address;
  }

  const slot = params.get('slot');
  if (slot) {
    const slotInput = document.getElementById('pickupSlot');
    if (slotInput) slotInput.value = slot;
  }

  const tab = params.get('tab');
  if (tab && ['quote', 'track', 'pickup', 'rates'].includes(tab)) {
    setTimeout(() => switchMainTab(tab), 20);
  }
}

function buildQuoteUrl(page = '/quote') {
  const weightInput = document.getElementById('weightInput');
  const rawWeight = weightInput ? String(weightInput.value).trim() : String(appState.weight || '1').trim();
  const cleanNumeric = rawWeight.replace(/(lb|kg)$/i, '').trim() || '1';
  const unit = appState.weightUnit || 'kg';
  const pkgType = appState.selectedPackage || appState.packageType || 'document';
  const sd = appState.serviceDetails || {};

  let qty = 1;
  if (pkgType === 'document') qty = Math.max(1, parseInt(sd.documentQty || '1', 10) || 1);
  else if (pkgType === 'parcel') qty = Math.max(1, parseInt(sd.parcelQty || '1', 10) || 1);
  else if (pkgType === 'ecommerce') qty = Math.max(1, parseInt(sd.ecommerceQty || '1', 10) || 1);
  else if (pkgType === 'bulk') qty = Math.max(1, parseInt(sd.bulkPalletQty || '1', 10) || 1);
  else if (pkgType === 'other') qty = Math.max(1, parseInt(sd.otherQty || '1', 10) || 1);

  const query = [
    `from=${encodeURIComponent(appState.fromCountry.name)}`,
    `to=${encodeURIComponent(appState.toCountry.name)}`,
    `type=${encodeURIComponent(pkgType)}`,
    `weight=${encodeURIComponent(cleanNumeric)}`,
    `unit=${encodeURIComponent(unit)}`
  ];
  if (qty > 1) query.push(`qty=${encodeURIComponent(String(qty))}`);
  if (pkgType !== 'document' && sd.length && sd.width && sd.height) {
    query.push(`length=${encodeURIComponent(String(sd.length))}`);
    query.push(`width=${encodeURIComponent(String(sd.width))}`);
    query.push(`height=${encodeURIComponent(String(sd.height))}`);
  }
  return `${page}?${query.join('&')}`;
}

const PACKAGE_WEIGHT_LIMITS_KG = {
  document: 5,
  parcel: 70,
  medicine: 70,
  ecommerce: 70,
  bulk: 5000,
  other: 100
};

function validateQuoteInputs() {
  const weightInput = document.getElementById('weightInput');
  const rawVal = weightInput ? String(weightInput.value).trim() : String(appState.weight).trim();
  const numVal = Number(rawVal);
  const pkgType = (appState.selectedPackage || appState.packageType || 'document').toLowerCase();

  if (!appState.fromCountry || !appState.fromCountry.name) {
    return { valid: false, error: 'Please select an origin country.' };
  }
  if (!appState.toCountry || !appState.toCountry.name) {
    return { valid: false, error: 'Please select a destination country.' };
  }
  if (appState.fromCountry.name.toLowerCase() === appState.toCountry.name.toLowerCase()) {
    return {
      valid: false,
      error: `Origin and destination cannot both be ${appState.fromCountry.name}. Please select two different countries.`
    };
  }
  if (!['document', 'parcel', 'medicine', 'ecommerce', 'bulk', 'other'].includes(pkgType)) {
    return { valid: false, error: 'Please select a valid package type.' };
  }
  if (weightInput && weightInput.validity && weightInput.validity.badInput) {
    return { valid: false, error: 'Please enter a valid numeric weight greater than 0.' };
  }
  if (rawVal === '' || !/^\d+(\.\d+)?$/.test(rawVal) || !Number.isFinite(numVal) || isNaN(numVal) || numVal <= 0) {
    return { valid: false, error: 'Please enter a valid positive numeric weight greater than 0.' };
  }
  if (!['lb', 'kg'].includes(appState.weightUnit)) {
    return { valid: false, error: 'Please select a valid weight unit (lb or kg).' };
  }

  const actualKg = appState.weightUnit === 'lb' ? +(numVal * 0.453592).toFixed(2) : numVal;
  const maxKg = PACKAGE_WEIGHT_LIMITS_KG[pkgType] || 70;
  const maxLb = +(maxKg * 2.20462).toFixed(1);
  if (actualKg > maxKg) {
    const pkgLabel = (PACKAGE_TYPE_CONFIG[pkgType] && PACKAGE_TYPE_CONFIG[pkgType].label) || pkgType;
    return {
      valid: false,
      error: `${pkgLabel} shipments support up to ${maxKg} kg (${maxLb} lb). Please enter a lower weight or switch to Parcel / Bulk & Cargo.`
    };
  }

  appState.weight = String(numVal);
  return { valid: true, error: '' };
}

function navigateToQuotePage() {
  if (appState.isSubmitting) return;

  const check = validateQuoteInputs();
  if (!check.valid) {
    setQuoteInlineError(check.error);
    const weightInput = document.getElementById('weightInput');
    if (weightInput) weightInput.focus();
    return;
  }

  setQuoteInlineError('');
  appState.isSubmitting = true;
  const submitBtn = document.querySelector('#tabQuote .btn-quote');
  if (submitBtn) submitBtn.disabled = true;

  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  const routePath = SERVICE_ROUTE_MAP[pkgType] || '/quote';
  window.location.href = buildQuoteUrl(routePath);
}

function navigateToTrackPage() {
  const input = document.getElementById('trackingInput');
  const awb = (input && input.value.trim()) || '';
  if (awb) {
    window.location.href = `/track?awb=${encodeURIComponent(awb)}`;
  } else {
    window.location.href = '/track';
  }
}

function navigateToPickupPage() {
  const addrEl = document.getElementById('pickupAddress');
  const slotEl = document.getElementById('pickupSlot');
  const address = (addrEl && addrEl.value.trim()) || '';
  const slot = (slotEl && slotEl.value.trim()) || '';
  const base = buildQuoteUrl('/schedule-pickup');
  const extra = [];
  if (address) extra.push(`address=${encodeURIComponent(address)}`);
  if (slot) extra.push(`slot=${encodeURIComponent(slot)}`);
  window.location.href = extra.length ? `${base}&${extra.join('&')}` : base;
}

function navigateToRatesPage() {
  window.location.href = buildQuoteUrl('/rates');
}

const PACKAGE_TYPE_CONFIG = {
  document: {
    label: 'Document',
    serviceName: 'Document Courier',
    badge: 'Document Courier Service',
    pageTitle: 'Document Courier — International Shipping Quote | TRISYS EXPRESS',
    heading: 'Document Shipping Quote',
    subtitle: 'International courier handling for legal contracts, academic transcripts, certificates, and business correspondence.',
    checklist: [
      'Accepted items: Printed documents, certificates, contracts, academic records, and non-negotiable papers.',
      'Packaging standard: Tamper-evident, moisture-resistant Trisys Express document envelope.',
      'Customs requirement: Non-commercial document declaration (no commercial invoice required for paper-only envelopes).'
    ]
  },
  parcel: {
    label: 'Parcel',
    serviceName: 'Parcel Shipping',
    badge: 'International Parcel Shipping',
    pageTitle: 'Parcel Shipping — International Shipping Quote | TRISYS EXPRESS',
    heading: 'Parcel Shipping Quote',
    subtitle: 'Door-to-door international parcel shipping for personal gifts, apparel, retail goods, and commercial samples.',
    checklist: [
      'Accepted items: Apparel, personal gifts, boxed merchandise, electronics (subject to IATA battery rules), and household goods.',
      'Packaging standard: Double-walled corrugated box with internal cushioning and sealed seams.',
      'Customs requirement: Itemized packing list, shipper KYC ID, and proforma/commercial invoice.'
    ]
  },
  medicine: {
    label: 'Medicine',
    serviceName: 'Medicine Courier',
    badge: 'Compliant Prescription Shipping',
    pageTitle: 'Medicine Courier — Compliant Prescription Shipping | TRISYS EXPRESS',
    heading: 'Medicine Shipping Quote',
    subtitle: 'Compliant international pharmaceutical courier for prescription medications and personal healthcare supplies.',
    checklist: [
      'Accepted items: Licensed allopathic, ayurvedic, and homeopathic prescription medications for personal use.',
      'Documentation required: Valid doctor prescription, original pharmacy bill with batch/expiry, and shipper KYC.',
      'Packaging standard: Insulated protective packaging for temperature-sensitive or fragile blister/bottle packs.'
    ]
  },
  ecommerce: {
    label: 'E-commerce Logistics',
    serviceName: 'E-commerce Logistics',
    badge: 'Cross-Border Store Fulfilment',
    pageTitle: 'E-commerce Logistics — Cross-Border Store Fulfilment | TRISYS EXPRESS',
    heading: 'E-commerce Logistics & Cross-Border Store Fulfilment',
    subtitle: 'End-to-end cross-border parcel shipping, D2C store fulfilment, CSB-V export clearance, and international returns for online brands.',
    checklist: [
      'Supported store channels: Shopify, WooCommerce, Amazon Global, eBay, custom storefronts, and CSV bulk order manifests.',
      'Export clearance: CSB-IV and CSB-V commercial export filing with LUT/GST zero-rated invoice support and DDU/DDP delivery options.',
      'Chargeable weight rule: Calculated as the greater of actual scale weight or volumetric weight (Length × Width × Height cm ÷ 5000).'
    ]
  },
  bulk: {
    label: 'Bulk & Commercial',
    serviceName: 'Bulk & Commercial',
    badge: 'B2B Cargo & Pallets',
    pageTitle: 'Bulk & Commercial — B2B Cargo & Pallets | TRISYS EXPRESS',
    heading: 'Bulk & Commercial B2B Cargo & Pallet Shipping',
    subtitle: 'Custom B2B air and sea-air freight solutions for palletized commercial cargo, master cartons, industrial equipment, and wholesale exports.',
    checklist: [
      'Accepted freight: Euro/standard pallets, skids, wooden crates, master cartons, machinery, textiles, and commercial consignments.',
      'Commercial customs brokerage: Complete IEC, AD Code, Commercial Invoice, Packing List, Certificate of Origin, and Shipping Bill handling.',
      'Equipment & handling: Forklift/tail-lift pickup, stackable/non-stackable pallet transport, and EXW/FOB/DAP/DDP Incoterms support.'
    ]
  },
  other: {
    label: 'Other',
    serviceName: 'Specialized Cargo',
    badge: 'Specialized & Custom Cargo',
    pageTitle: 'Specialized & Custom Cargo Quote | TRISYS EXPRESS',
    heading: 'Specialized & Custom Cargo Quote',
    subtitle: 'Custom international logistics for oversized items, excess baggage, unaccompanied luggage, and specialized shipments.',
    checklist: [
      'Accepted items: Excess baggage, musical instruments, sports gear, artwork, and multi-box household relocations.',
      'Dimensional check: Volumetric weight is evaluated alongside actual scale weight for oversized cartons.',
      'Customs requirement: Detailed contents declaration and destination-specific import clearance documentation.'
    ]
  }
};

function getShareablePageUrl() {
  const baseOrigin = (appState.publicBaseUrl || window.location.origin || '').replace(/\/+$/, '');
  const pathAndSearch = `${window.location.pathname || '/'}${window.location.search || ''}`;
  return `${baseOrigin}${pathAndSearch}`;
}

const ADMIN_ACCESS_CACHE_KEY = 'trisys_admin_access_cfg_v1';

function getCachedAdminAccessConfig() {
  try {
    const raw = localStorage.getItem(ADMIN_ACCESS_CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function showAdminAccessOverlay(id, title, message, showHomeBtn = false) {
  let overlay = document.getElementById(id);
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = id;
    overlay.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,0.88);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:24px;';
    document.body.appendChild(overlay);
  }
  overlay.innerHTML = `
    <div style="max-width:480px;width:100%;background:#FFFFFF;border-radius:16px;padding:32px;text-align:center;box-shadow:0 24px 48px rgba(0,0,0,0.3);">
      <div style="width:52px;height:52px;border-radius:50%;background:#FEF2F2;color:#DC2626;display:inline-flex;align-items:center;justify-content:center;font-size:24px;margin-bottom:14px;">🔒</div>
      <h2 style="font-size:20px;font-weight:800;color:#0F172A;margin:0 0 10px 0;">${escapeHtml(title)}</h2>
      <p style="font-size:14px;color:#475569;line-height:1.55;margin:0 0 20px 0;">${escapeHtml(message)}</p>
      ${showHomeBtn ? `<a href="/" style="display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 20px;background:#EA1D25;color:#FFFFFF;border-radius:8px;font-weight:700;font-size:13.5px;text-decoration:none;">Return to Home</a>` : ''}
    </div>
  `;
}

function removeAdminAccessOverlay(id) {
  const el = document.getElementById(id);
  if (el) el.remove();
}

function applyAdminAccessControls(configData) {
  if (!configData || typeof configData !== 'object') return;
  const pathname = (window.location.pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return;

  appState.adminConfig = configData;
  try {
    localStorage.setItem(ADMIN_ACCESS_CACHE_KEY, JSON.stringify({
      maintenanceMode: Boolean(configData.maintenanceMode),
      accessControl: configData.accessControl || {},
      cmsPages: configData.cmsPages || [],
      disabledCountries: configData.disabledCountries || []
    }));
  } catch (_) {}

  // 1. Maintenance mode check
  if (configData.maintenanceMode) {
    showAdminAccessOverlay(
      'trisysMaintenanceOverlay',
      'Scheduled Maintenance in Progress',
      'The Trisys Express customer portal is temporarily paused by the administrator for maintenance. Please check back shortly.',
      false
    );
    return;
  } else {
    removeAdminAccessOverlay('trisysMaintenanceOverlay');
  }

  // 2. CMS Page Published / Unpublished access control
  const cmsPages = Array.isArray(configData.cmsPages) ? configData.cmsPages : [];
  const matchedPage = cmsPages.find(p => {
    const slug = String(p.slug || '').replace(/\/+$/, '').toLowerCase() || '/';
    return slug === pathname || (slug !== '/' && pathname.startsWith(slug + '/'));
  });
  if (matchedPage && String(matchedPage.status || 'Published').toLowerCase() !== 'published') {
    showAdminAccessOverlay(
      'trisysCmsBlockedOverlay',
      `${matchedPage.title || 'Page'} Temporarily Unavailable`,
      'This section has been temporarily disabled by the Trisys Express administrator. Please return to the home page or contact support.',
      pathname !== '/'
    );
  } else {
    removeAdminAccessOverlay('trisysCmsBlockedOverlay');
  }

  // 3. Re-evaluate navbar lock & guest access when Admin changes requireLoginForInnerPages
  const requireLogin = configData.accessControl?.requireLoginForInnerPages !== false;
  if (typeof renderAuthNavbarState === 'function') {
    renderAuthNavbarState();
  }
  if (!requireLogin) {
    applyNavbarAuthLockState(true);
  } else if (!getStoredAuthUser() && !isPublicGuestRoute(window.location.pathname)) {
    enforceCustomerAuthGate();
  }
}

async function verifyCustomerSessionWithServer() {
  const user = getStoredAuthUser();
  if (!user || !user.email) return;
  try {
    const qs = new URLSearchParams({ email: user.email, id: user.id || '' });
    const res = await fetch(`/api/auth/session?${qs.toString()}`, {
      headers: getCustomerAuthHeaders(false)
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) {
      if (!data.valid) {
        saveAuthUser(null);
        const msg = data.reason || 'Your account access has been restricted by the administrator.';
        showToast(msg);
        if (!isPublicGuestRoute(window.location.pathname)) {
          setTimeout(() => {
            window.location.href = `/login?reason=access_restricted&msg=${encodeURIComponent(msg)}`;
          }, 900);
        }
      } else if (data.user) {
        // Keep local user profile synced with any Admin edits (name, phone, status)
        const merged = { ...user, ...data.user };
        if (JSON.stringify(merged) !== JSON.stringify(user)) {
          saveAuthUser(merged);
        }
      }
    }
  } catch (_) {}
}

function initCustomerAdminSyncListener() {
  const handleAdminUpdate = () => {
    fetchBackendRuntimeConfig();
    verifyCustomerSessionWithServer();
    if (typeof window.refreshCustomerPortalTasks === 'function') {
      window.refreshCustomerPortalTasks();
    }
  };
  if ('BroadcastChannel' in window) {
    try {
      const bc = new BroadcastChannel('trisys_sync_channel');
      bc.onmessage = (event) => {
        if (event.data && event.data.type === 'ADMIN_ACCESS_UPDATE') {
          handleAdminUpdate();
        }
      };
    } catch (_) {}
  }
  window.addEventListener('storage', (e) => {
    if (e.key === 'trisys_last_admin_event' && e.newValue) {
      handleAdminUpdate();
    }
  });
}

async function fetchBackendRuntimeConfig() {
  try {
    const res = await fetch('/api/config');
    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) {
      if (data.publicBaseUrl) {
        appState.publicBaseUrl = String(data.publicBaseUrl).replace(/\/+$/, '');
      }
      appState.carrierRateApiConfigured = Boolean(data.carrierRateApiConfigured);
      appState.carrierTrackingApiConfigured = Boolean(data.carrierTrackingApiConfigured);
      applyAdminAccessControls(data);
      const shareInput = document.getElementById('shareUrlInput');
      if (shareInput) shareInput.value = getShareablePageUrl();
    }
  } catch (_) {
    // Non-blocking config lookup
  }
}

function copyTextWithFallback(text, inputEl) {
  return new Promise(async resolve => {
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(text);
        resolve(true);
        return;
      }
    } catch (_) {
      // Fallback below
    }

    try {
      if (inputEl) {
        inputEl.focus();
        inputEl.select();
        inputEl.setSelectionRange(0, text.length);
        if (document.execCommand('copy')) {
          resolve(true);
          return;
        }
      }
      const tempArea = document.createElement('textarea');
      tempArea.value = text;
      tempArea.style.position = 'fixed';
      tempArea.style.opacity = '0';
      tempArea.style.pointerEvents = 'none';
      document.body.appendChild(tempArea);
      tempArea.focus();
      tempArea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(tempArea);
      resolve(Boolean(copied));
    } catch (_) {
      resolve(false);
    }
  });
}

async function shareCurrentPageLink(customTitle, customText) {
  const shareUrl = getShareablePageUrl();
  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) {
    shareInput.value = shareUrl;
    shareInput.focus();
    shareInput.select();
    try {
      shareInput.setSelectionRange(0, shareUrl.length);
    } catch (_) {}
  }

  const copyBtn = document.querySelector('.share-toolbar .btn-share-action[onclick*="shareCurrentPageLink"]');
  const copied = await copyTextWithFallback(shareUrl, shareInput);

  if (copied) {
    if (copyBtn) {
      if (!copyBtn.dataset.origLabel) {
        copyBtn.dataset.origLabel = copyBtn.textContent.trim() || 'Copy Link';
      }
      copyBtn.textContent = '✓ Copied!';
      copyBtn.classList.add('copied');
      clearTimeout(copyBtn._copyTimer);
      copyBtn._copyTimer = setTimeout(() => {
        copyBtn.textContent = copyBtn.dataset.origLabel || 'Copy Link';
        copyBtn.classList.remove('copied');
      }, 2200);
    }
    showToast(`Copied link: ${shareUrl}`);
    return;
  }

  showToast('Unable to copy link automatically — please press Ctrl+C on the highlighted Shareable Link field.');
}

function shareViaWhatsApp() {
  const shareUrl = getShareablePageUrl();
  const pkgLabel = (PACKAGE_TYPE_CONFIG[appState.selectedPackage] && PACKAGE_TYPE_CONFIG[appState.selectedPackage].label) || 'Document';
  const summary = `Trisys Express Shipping (${appState.fromCountry.name} to ${appState.toCountry.name} • ${pkgLabel} • ${appState.weight} ${appState.weightUnit}): ${shareUrl}`;
  const text = encodeURIComponent(summary);
  window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer');
}

function shareViaEmail() {
  const shareUrl = getShareablePageUrl();
  const pkgLabel = (PACKAGE_TYPE_CONFIG[appState.selectedPackage] && PACKAGE_TYPE_CONFIG[appState.selectedPackage].label) || 'Document';
  const subject = encodeURIComponent(
    `${document.title || 'Trisys Express Shipping'} (${appState.fromCountry.name} to ${appState.toCountry.name})`
  );
  const body = encodeURIComponent(
    `Here are the shipping details from Trisys Express:\n\nRoute: ${appState.fromCountry.name} to ${appState.toCountry.name}\nService / Package Type: ${pkgLabel}\nWeight: ${appState.weight} ${appState.weightUnit}\n\nShareable Link:\n${shareUrl}`
  );
  window.location.href = `mailto:?subject=${subject}&body=${body}`;
}

function syncUrlWithCurrentForm() {
  const pageType = document.body?.dataset?.page || '';
  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  let currentPath = window.location.pathname || '/quote';
  if (pageType === 'quote' && isDedicatedServiceRoute()) {
    currentPath = SERVICE_ROUTE_MAP[pkgType] || currentPath;
  }
  const url = buildQuoteUrl(currentPath);
  window.history.replaceState({ packageType: pkgType }, '', url);
  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) {
    shareInput.value = getShareablePageUrl();
    if (!shareInput.dataset.copyBound) {
      shareInput.dataset.copyBound = '1';
      shareInput.title = 'Click to select & copy link';
      shareInput.addEventListener('click', () => {
        shareCurrentPageLink();
      });
    }
  }
}

function initDedicatedPage() {
  fetchBackendRuntimeConfig();
  const pageType = document.body.dataset.page;
  if (!pageType) return;

  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) {
    shareInput.value = getShareablePageUrl();
    if (!shareInput.dataset.copyBound) {
      shareInput.dataset.copyBound = '1';
      shareInput.title = 'Click to select & copy link';
      shareInput.addEventListener('click', () => {
        shareCurrentPageLink();
      });
    }
  }

  // Ensure the correct top widget tab is marked active on direct load / refresh
  const pageToTab = { quote: 'quote', track: 'track', pickup: 'pickup', rates: 'rates' };
  const activeTab = pageToTab[pageType] || 'quote';
  document.querySelectorAll('.quote-tab').forEach(t => {
    const isMatch = t.dataset.tab === activeTab;
    t.classList.toggle('active', isMatch);
    t.setAttribute('aria-selected', String(isMatch));
  });

  if (pageType === 'quote') {
    renderDedicatedQuotePage();
  } else if (pageType === 'track') {
    renderDedicatedTrackPage();
  } else if (pageType === 'pickup') {
    renderDedicatedPickupPage();
  } else if (pageType === 'rates') {
    renderDedicatedRatesPage();
  } else if (pageType === 'business') {
    renderDedicatedBusinessPage();
  } else if (pageType === 'help') {
    renderDedicatedHelpPage();
  }
}

function refreshDedicatedPage() {
  const pageType = document.body.dataset.page;
  if (pageType === 'quote') renderDedicatedQuotePage();
  if (pageType === 'rates') renderDedicatedRatesPage();
  if (pageType === 'pickup') renderDedicatedPickupPage();
  if (pageType === 'business') renderDedicatedBusinessPage();
  if (pageType === 'help') renderDedicatedHelpPage();
}

function renderDedicatedQuotePage() {
  const weightInput = document.getElementById('weightInput');
  const rawW = weightInput ? String(weightInput.value).trim() : String(appState.weight || '1').trim();
  const parsedW = parseFloat(rawW);
  const weight = Number.isFinite(parsedW) && parsedW > 0 ? parsedW : (parseFloat(appState.weight) > 0 ? parseFloat(appState.weight) : 1);
  const unit = appState.weightUnit || 'kg';
  const pkgType = (appState.selectedPackage || appState.packageType || 'document').toLowerCase();
  const from = appState.fromCountry;
  const to = appState.toCountry;
  const pkgInfo = PACKAGE_TYPE_CONFIG[pkgType] || PACKAGE_TYPE_CONFIG.document;
  const pkgName = pkgInfo.label;
  const isServiceView = isDedicatedServiceRoute();

  const hiddenPkgInput = document.getElementById('selectedPackageInput');
  if (hiddenPkgInput) hiddenPkgInput.value = pkgType;

  syncUrlWithCurrentForm();

  if (isServiceView) {
    if (pkgInfo.pageTitle) {
      document.title = pkgInfo.pageTitle;
    }
  } else {
    document.title = `Get a Quote — ${pkgInfo.serviceName || pkgName} | TRISYS EXPRESS`;
  }

  const breadcrumbParent = document.getElementById('subpageBreadcrumbParent');
  const breadcrumbSep = document.getElementById('subpageBreadcrumbSep');
  const breadcrumbCurrent = document.getElementById('subpageBreadcrumbCurrent');
  if (breadcrumbParent) breadcrumbParent.hidden = !isServiceView;
  if (breadcrumbSep) breadcrumbSep.hidden = !isServiceView;
  if (breadcrumbCurrent) {
    breadcrumbCurrent.textContent = isServiceView
      ? (pkgInfo.serviceName || pkgInfo.heading)
      : 'Get a Quote';
  }

  const badgeEl = document.getElementById('quotePackageBadge');
  if (badgeEl) {
    badgeEl.textContent = isServiceView
      ? (pkgInfo.badge || 'Package-Specific Quote Request')
      : `Instant International Quote • ${pkgInfo.badge || pkgName}`;
  }

  const headingEl = document.getElementById('quotePackageHeading');
  if (headingEl) {
    headingEl.textContent = pkgInfo.heading;
  }

  const subtitleEl = document.getElementById('quotePackageSubtitle');
  if (subtitleEl) subtitleEl.textContent = pkgInfo.subtitle;

  // Highlight active navigation item: Ship -> Get a Quote on /quote, or Services on service routes
  if (isServiceView) {
    setActiveNav('services');
    document.querySelectorAll('#dd-ship .dropdown-link').forEach(link => {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    });
    document.querySelectorAll('#dd-services .dropdown-link').forEach(link => {
      const isSelected = link.dataset.service === pkgType;
      link.classList.toggle('active', isSelected);
      if (isSelected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  } else {
    setActiveNav('ship');
    document.querySelectorAll('#dd-ship .dropdown-link').forEach(link => {
      const isQuoteLink = link.dataset.tab === 'quote';
      link.classList.toggle('active', isQuoteLink);
      if (isQuoteLink) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    document.querySelectorAll('#dd-services .dropdown-link').forEach(link => {
      link.classList.remove('active');
      link.removeAttribute('aria-current');
    });
  }

  // Ensure package type radio button on the page reflects pkgType
  document.querySelectorAll('.pkg-btn').forEach(btn => {
    const isMatch = btn.dataset.type === pkgType;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-checked', String(isMatch));
    btn.tabIndex = isMatch ? 0 : -1;
  });

  const routeTitle = document.getElementById('quotePageRouteTitle');
  if (routeTitle) {
    routeTitle.innerHTML = `
      <span class="route-pill"><span class="flag-icon">${from.flagSvg}</span> ${escapeHtml(from.name)}</span>
      <span class="route-arrow">➔</span>
      <span class="route-pill"><span class="flag-icon">${to.flagSvg}</span> ${escapeHtml(to.name)}</span>
    `;
  }

  const metaSummary = document.getElementById('quotePageMeta');
  if (metaSummary) {
    metaSummary.textContent = `Service: ${pkgInfo.serviceName || pkgName} • Weight: ${weight} ${unit} • Route: ${from.name} to ${to.name}`;
  }

  const detailsBox = document.getElementById('submittedQuoteDetails');
  if (detailsBox) {
    detailsBox.innerHTML = `
      <div class="summary-row"><span>From Country</span><strong>${escapeHtml(from.name)} (${escapeHtml(from.code)})</strong></div>
      <div class="summary-row"><span>To Country</span><strong>${escapeHtml(to.name)} (${escapeHtml(to.code)})</strong></div>
      <div class="summary-row"><span>Selected Service / Package Type</span><strong>${escapeHtml(pkgName)} (${escapeHtml(pkgType)})</strong></div>
      <div class="summary-row"><span>Entered Weight</span><strong>${escapeHtml(String(weight))}</strong></div>
      <div class="summary-row"><span>Weight Unit</span><strong>${escapeHtml(unit)}</strong></div>
    `;
  }

  const checklistBox = document.getElementById('packageSpecificChecklist');
  if (checklistBox) {
    checklistBox.innerHTML = pkgInfo.checklist
      .map(item => `<li><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="M4 10l4 4 8-8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>${escapeHtml(item)}</li>`)
      .join('');
  }

  // Toggle and populate dedicated service sections for E-commerce Logistics, Bulk & Commercial, and Standard Quote
  const ecomSection = document.getElementById('ecommerceServiceSection');
  const bulkSection = document.getElementById('bulkServiceSection');
  const stdSection = document.getElementById('standardQuoteSection');

  if (ecomSection) {
    const showEcom = pkgType === 'ecommerce';
    ecomSection.hidden = !showEcom;
    if (showEcom) {
      const originInput = document.getElementById('ecomOriginCountry');
      const destInput = document.getElementById('ecomDestCountry');
      const weightField = document.getElementById('ecomWeight');
      const unitField = document.getElementById('ecomWeightUnit');
      if (originInput) originInput.value = from.name;
      if (destInput) destInput.value = to.name;
      if (weightField && Number.isFinite(parsedW) && parsedW > 0) weightField.value = String(weight);
      if (unitField) unitField.value = unit;
      updateEcommerceEstimateSummary();
    }
  }

  if (bulkSection) {
    const showBulk = pkgType === 'bulk';
    bulkSection.hidden = !showBulk;
    if (showBulk) {
      const originInput = document.getElementById('bulkOriginCountry');
      const destInput = document.getElementById('bulkDestCountry');
      const weightField = document.getElementById('bulkTotalWeight');
      const unitField = document.getElementById('bulkWeightUnit');
      if (originInput) originInput.value = from.name;
      if (destInput) destInput.value = to.name;
      if (weightField && Number.isFinite(parsedW) && parsedW > 0) weightField.value = String(weight);
      if (unitField) unitField.value = unit;
      updateBulkEstimateSummary();
    }
  }

  if (stdSection) {
    const showStd = pkgType !== 'ecommerce' && pkgType !== 'bulk';
    stdSection.hidden = !showStd;
    if (showStd) {
      const formBadge = document.getElementById('stdQuoteFormBadge');
      const formHeading = document.getElementById('stdQuoteFormHeading');
      const docRow = document.getElementById('stdQuoteDocumentRow');
      const parcelRow = document.getElementById('stdQuoteParcelRow');
      const otherRow = document.getElementById('stdQuoteOtherRow');
      const medRow = document.getElementById('stdQuoteMedicineComplianceRow');
      const dimRow = document.getElementById('stdQuoteDimensionsRow');
      const notesLabel = document.getElementById('stdQuoteNotesLabel');
      const notesInput = document.getElementById('stdQuoteNotes');

      if (formBadge) formBadge.textContent = pkgInfo.badge || 'Verified Shipping Quote';
      if (formHeading) formHeading.textContent = `Request Verified ${pkgName} Quote`;
      if (docRow) docRow.hidden = pkgType !== 'document';
      if (parcelRow) parcelRow.hidden = pkgType !== 'parcel';
      if (otherRow) otherRow.hidden = pkgType !== 'other';
      if (medRow) medRow.hidden = pkgType !== 'medicine';
      if (dimRow) dimRow.hidden = pkgType === 'document';

      if (notesLabel) {
        notesLabel.textContent = pkgType === 'other'
          ? 'Detailed Shipment & Contents Description * (Required for Other)'
          : 'Contents Description & Special Instructions';
      }
      if (notesInput) {
        const placeholders = {
          document: 'e.g. Sealed university transcripts, notarized legal contracts, apostille certificates',
          parcel: 'e.g. Personal clothing gifts, household non-perishables, retail samples',
          medicine: 'e.g. 60-day personal supply of prescribed blood pressure & diabetes tablets',
          other: 'Describe exact item type, packaging, dimensions, and special handling requirements (Required)'
        };
        notesInput.placeholder = placeholders[pkgType] || placeholders.parcel;
        notesInput.required = pkgType === 'other';
      }
      updateStandardQuoteCalcSummary();
    }
  }

  const pickupLinks = document.querySelectorAll('.js-proceed-pickup-link');
  pickupLinks.forEach(link => {
    link.href = buildQuoteUrl('/schedule-pickup');
  });

  const ratesLinks = document.querySelectorAll('.js-compare-rates-link');
  ratesLinks.forEach(link => {
    link.href = buildQuoteUrl('/rates');
  });

  renderInlineServiceContextStrip();
}

function syncInlineServiceField(fieldKey, rawVal) {
  if (!appState.serviceDetails) appState.serviceDetails = {};
  const sd = appState.serviceDetails;

  const setElVal = (id, v) => {
    const el = document.getElementById(id);
    if (el && document.activeElement !== el) el.value = v;
  };
  const setElChecked = (id, v) => {
    const el = document.getElementById(id);
    if (el) el.checked = Boolean(v);
  };

  if (fieldKey === 'documentCategory') {
    sd.documentCategory = String(rawVal || '');
    setElVal('stdQuoteDocumentCategory', sd.documentCategory);
  } else if (fieldKey === 'documentQty') {
    sd.documentQty = rawVal;
    setElVal('stdQuoteEnvelopeQty', rawVal);
  } else if (fieldKey === 'parcelCategory') {
    sd.parcelCategory = String(rawVal || '');
    setElVal('stdQuoteParcelCategory', sd.parcelCategory);
  } else if (fieldKey === 'parcelQty') {
    sd.parcelQty = rawVal;
    setElVal('stdQuoteParcelQty', rawVal);
  } else if (fieldKey === 'medicineType') {
    sd.medicineType = String(rawVal || '');
    setElVal('stdQuoteMedicineType', sd.medicineType);
  } else if (fieldKey === 'medicineSupplyDays') {
    sd.medicineSupplyDays = rawVal;
    setElVal('stdQuoteMedicineSupplyDays', rawVal);
  } else if (fieldKey === 'medicinePackaging') {
    sd.medicinePackaging = String(rawVal || '');
    setElVal('stdQuoteMedicinePackaging', sd.medicinePackaging);
  } else if (fieldKey === 'prescriptionConfirmed') {
    sd.prescriptionConfirmed = Boolean(rawVal);
    setElChecked('stdQuotePrescriptionCheck', sd.prescriptionConfirmed);
  } else if (fieldKey === 'ecommerceServiceOption') {
    sd.ecommerceServiceOption = String(rawVal || '');
    setElVal('ecomServiceOption', sd.ecommerceServiceOption);
  } else if (fieldKey === 'ecommerceCustomsMode') {
    sd.ecommerceCustomsMode = String(rawVal || '');
    setElVal('ecomCustomsMode', sd.ecommerceCustomsMode);
  } else if (fieldKey === 'ecommerceQty') {
    sd.ecommerceQty = rawVal;
    setElVal('ecomParcelQty', rawVal);
  } else if (fieldKey === 'bulkCargoType') {
    sd.bulkCargoType = String(rawVal || '');
    setElVal('bulkCargoType', sd.bulkCargoType);
  } else if (fieldKey === 'bulkHandlingReq') {
    sd.bulkHandlingReq = String(rawVal || '');
    setElVal('bulkHandlingReq', sd.bulkHandlingReq);
  } else if (fieldKey === 'bulkIncoterms') {
    sd.bulkIncoterms = String(rawVal || '');
    setElVal('bulkIncoterms', sd.bulkIncoterms);
  } else if (fieldKey === 'bulkPalletQty') {
    sd.bulkPalletQty = rawVal;
    setElVal('bulkPalletQty', rawVal);
  } else if (fieldKey === 'otherCategory') {
    sd.otherCategory = String(rawVal || '');
    setElVal('stdQuoteOtherCategory', sd.otherCategory);
  } else if (fieldKey === 'otherQty') {
    sd.otherQty = rawVal;
    setElVal('stdQuoteOtherQty', rawVal);
  } else if (fieldKey === 'otherNotes') {
    sd.otherNotes = String(rawVal || '');
    setElVal('stdQuoteNotes', sd.otherNotes);
  } else if (fieldKey === 'length') {
    sd.length = String(rawVal ?? '').trim();
    ['stdQuoteLength', 'ecomLength', 'bulkLength', 'ratesLengthInput'].forEach(id => {
      if (sd.length !== '') setElVal(id, sd.length);
    });
  } else if (fieldKey === 'width') {
    sd.width = String(rawVal ?? '').trim();
    ['stdQuoteWidth', 'ecomWidth', 'bulkWidth', 'ratesWidthInput'].forEach(id => {
      if (sd.width !== '') setElVal(id, sd.width);
    });
  } else if (fieldKey === 'height') {
    sd.height = String(rawVal ?? '').trim();
    ['stdQuoteHeight', 'ecomHeight', 'bulkHeight', 'ratesHeightInput'].forEach(id => {
      if (sd.height !== '') setElVal(id, sd.height);
    });
  }

  setQuoteInlineError('');
  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  if (pkgType === 'ecommerce') updateEcommerceEstimateSummary();
  else if (pkgType === 'bulk') updateBulkEstimateSummary();
  else updateStandardQuoteCalcSummary();

  if (document.body?.dataset?.page === 'rates' && typeof renderDedicatedRatesPage === 'function') {
    renderDedicatedRatesPage();
  }
  updateInlineServiceLiveRateBanner();
}

function renderInlineServiceContextStrip() {
  const strip = document.getElementById('quoteServiceContextStrip');
  if (!strip) return;

  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  const pkgInfo = PACKAGE_TYPE_CONFIG[pkgType] || PACKAGE_TYPE_CONFIG.document;
  const rulesInfo = RATES_PACKAGE_RULES_UI[pkgType] || RATES_PACKAGE_RULES_UI.document;
  const sd = appState.serviceDetails || {};

  // Read current main form values if available so both stay in sync
  const readVal = (id, fallback) => {
    const el = document.getElementById(id);
    return el && el.value !== undefined && el.value !== '' ? el.value : fallback;
  };
  const readChecked = (id, fallback) => {
    const el = document.getElementById(id);
    return el ? Boolean(el.checked) : Boolean(fallback);
  };

  let fieldsHtml = '';
  if (pkgType === 'document') {
    const docCat = readVal('stdQuoteDocumentCategory', sd.documentCategory);
    const docQty = readVal('stdQuoteEnvelopeQty', sd.documentQty || 1);
    sd.documentCategory = docCat;
    sd.documentQty = docQty;
    fieldsHtml = `
      <div class="quote-strip-field">
        <label for="inlineDocCategory">Document Classification</label>
        <select id="inlineDocCategory" class="quote-strip-input" onchange="syncInlineServiceField('documentCategory', this.value)">
          ${[
            'Academic Transcripts & University Certificates',
            'Legal Contracts, Deeds & Power of Attorney',
            'Banking, Financial & Tax Paperwork',
            'Visa, Passport & Immigration Documents',
            'Corporate & Commercial Correspondence'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${docCat === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field is-compact">
        <label for="inlineDocQty">Envelopes / Packets</label>
        <input type="number" id="inlineDocQty" class="quote-strip-input" value="${escapeHtml(String(docQty))}" min="1" max="20" step="1" oninput="syncInlineServiceField('documentQty', this.value)">
      </div>
    `;
  } else if (pkgType === 'parcel') {
    const pCat = readVal('stdQuoteParcelCategory', sd.parcelCategory);
    const pQty = readVal('stdQuoteParcelQty', sd.parcelQty || 1);
    const lVal = readVal('stdQuoteLength', sd.length || '');
    const wVal = readVal('stdQuoteWidth', sd.width || '');
    const hVal = readVal('stdQuoteHeight', sd.height || '');
    sd.parcelCategory = pCat;
    sd.parcelQty = pQty;
    fieldsHtml = `
      <div class="quote-strip-field">
        <label for="inlineParcelCategory">Parcel Goods Category</label>
        <select id="inlineParcelCategory" class="quote-strip-input" onchange="syncInlineServiceField('parcelCategory', this.value)">
          ${[
            'Personal Gifts, Clothing & Apparel',
            'Household Goods & Non-Perishable Items',
            'Consumer Electronics & Accessories (Non-DG)',
            'Commercial Samples & Prototypes',
            'Books & Printed Merchandise'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${pCat === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field is-compact">
        <label for="inlineParcelQty">Packages / Boxes</label>
        <input type="number" id="inlineParcelQty" class="quote-strip-input" value="${escapeHtml(String(pQty))}" min="1" max="50" step="1" oninput="syncInlineServiceField('parcelQty', this.value)">
      </div>
      <div class="quote-strip-field is-dims">
        <label>Dimensions L × W × H (cm, Optional)</label>
        <div class="quote-strip-dims-row">
          <input type="number" id="inlineDimLength" class="quote-strip-input" placeholder="L" min="1" step="0.5" value="${escapeHtml(String(lVal))}" aria-label="Length cm" oninput="syncInlineServiceField('length', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimWidth" class="quote-strip-input" placeholder="W" min="1" step="0.5" value="${escapeHtml(String(wVal))}" aria-label="Width cm" oninput="syncInlineServiceField('width', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimHeight" class="quote-strip-input" placeholder="H" min="1" step="0.5" value="${escapeHtml(String(hVal))}" aria-label="Height cm" oninput="syncInlineServiceField('height', this.value)">
        </div>
      </div>
    `;
  } else if (pkgType === 'medicine') {
    const mType = readVal('stdQuoteMedicineType', sd.medicineType);
    const mDays = readVal('stdQuoteMedicineSupplyDays', sd.medicineSupplyDays || 30);
    const mPkg = readVal('stdQuoteMedicinePackaging', sd.medicinePackaging);
    const rxOk = readChecked('stdQuotePrescriptionCheck', sd.prescriptionConfirmed);
    sd.medicineType = mType;
    sd.medicineSupplyDays = mDays;
    sd.medicinePackaging = mPkg;
    sd.prescriptionConfirmed = rxOk;
    fieldsHtml = `
      <div class="quote-strip-field">
        <label for="inlineMedicineType">Medicine Category</label>
        <select id="inlineMedicineType" class="quote-strip-input" onchange="syncInlineServiceField('medicineType', this.value)">
          ${[
            'Allopathic Prescription Medicines (Licensed Rx)',
            'Ayurvedic / Herbal Formulations (Sealed Retail Pack)',
            'Homeopathic Medicines (Doctor Prescribed)',
            'Temperature-Sensitive / Cold-Chain Biologics (2°C–8°C)',
            'Narcotic / Psychotropic / Controlled Substances (Prohibited)'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${mType === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field is-compact">
        <label for="inlineMedicineDays">Supply Days (1–90)</label>
        <input type="number" id="inlineMedicineDays" class="quote-strip-input" value="${escapeHtml(String(mDays))}" min="1" max="90" step="1" oninput="syncInlineServiceField('medicineSupplyDays', this.value)">
      </div>
      <div class="quote-strip-field">
        <label for="inlineMedicinePkg">Medical Packaging</label>
        <select id="inlineMedicinePkg" class="quote-strip-input" onchange="syncInlineServiceField('medicinePackaging', this.value)">
          ${[
            'Standard Tamper-Evident Blister / Bottle Box',
            'Insulated Thermal Cold-Pack Box (Gel Packs)',
            'Shock-Proof Glass Vial Cushioning'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${mPkg === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <label class="quote-strip-check">
        <input type="checkbox" id="inlineMedicineRxCheck" ${rxOk ? 'checked' : ''} onchange="syncInlineServiceField('prescriptionConfirmed', this.checked)">
        <span>Valid Doctor's Rx &amp; Pharmacy Invoice</span>
      </label>
    `;
  } else if (pkgType === 'ecommerce') {
    const eOpt = readVal('ecomServiceOption', sd.ecommerceServiceOption);
    const eCust = readVal('ecomCustomsMode', sd.ecommerceCustomsMode);
    const eQty = readVal('ecomParcelQty', sd.ecommerceQty || 1);
    const lVal = readVal('ecomLength', sd.length || '20');
    const wVal = readVal('ecomWidth', sd.width || '15');
    const hVal = readVal('ecomHeight', sd.height || '10');
    sd.ecommerceServiceOption = eOpt;
    sd.ecommerceCustomsMode = eCust;
    sd.ecommerceQty = eQty;
    fieldsHtml = `
      <div class="quote-strip-field">
        <label for="inlineEcomOption">Fulfilment Service Mode</label>
        <select id="inlineEcomOption" class="quote-strip-input" onchange="syncInlineServiceField('ecommerceServiceOption', this.value)">
          ${[
            'Cross-Border Express D2C (3-5 Business Days)',
            'Economy Tracked e-Packet (6-9 Business Days)',
            '3PL Split-Inventory & Store Fulfilment',
            'Marketplace FBA / Overseas Hub Replenishment'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${eOpt === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field">
        <label for="inlineEcomCustoms">Customs Mode</label>
        <select id="inlineEcomCustoms" class="quote-strip-input" onchange="syncInlineServiceField('ecommerceCustomsMode', this.value)">
          ${[
            'DDU - Delivered Duty Unpaid',
            'DDP - Delivered Duty Paid (Prepaid Duties)',
            'CSB-V Commercial Export (GST Refund)'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${eCust === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field is-compact">
        <label for="inlineEcomQty">Order Parcels</label>
        <input type="number" id="inlineEcomQty" class="quote-strip-input" value="${escapeHtml(String(eQty))}" min="1" step="1" oninput="syncInlineServiceField('ecommerceQty', this.value)">
      </div>
      <div class="quote-strip-field is-dims">
        <label>Parcel Size L × W × H (cm)</label>
        <div class="quote-strip-dims-row">
          <input type="number" id="inlineDimLength" class="quote-strip-input" placeholder="L" min="1" step="0.5" value="${escapeHtml(String(lVal))}" aria-label="Length cm" oninput="syncInlineServiceField('length', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimWidth" class="quote-strip-input" placeholder="W" min="1" step="0.5" value="${escapeHtml(String(wVal))}" aria-label="Width cm" oninput="syncInlineServiceField('width', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimHeight" class="quote-strip-input" placeholder="H" min="1" step="0.5" value="${escapeHtml(String(hVal))}" aria-label="Height cm" oninput="syncInlineServiceField('height', this.value)">
        </div>
      </div>
    `;
  } else if (pkgType === 'bulk') {
    const bCargo = readVal('bulkCargoType', sd.bulkCargoType);
    const bInco = readVal('bulkIncoterms', sd.bulkIncoterms);
    const bQty = readVal('bulkPalletQty', sd.bulkPalletQty || 1);
    const lVal = readVal('bulkLength', sd.length || '20');
    const wVal = readVal('bulkWidth', sd.width || '15');
    const hVal = readVal('bulkHeight', sd.height || '10');
    sd.bulkCargoType = bCargo;
    sd.bulkIncoterms = bInco;
    sd.bulkPalletQty = bQty;
    fieldsHtml = `
      <div class="quote-strip-field">
        <label for="inlineBulkCargoType">Commercial Cargo Type</label>
        <select id="inlineBulkCargoType" class="quote-strip-input" onchange="syncInlineServiceField('bulkCargoType', this.value)">
          ${[
            'Palletized Commercial Goods',
            'Loose Master Cartons / Boxes',
            'Industrial Machinery & Spare Parts',
            'Textiles, Garments & Apparel Bulk',
            'Pharmaceutical & Healthcare Bulk',
            'Raw Materials & Commercial Samples'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${bCargo === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field">
        <label for="inlineBulkIncoterms">Freight Mode / Incoterms</label>
        <select id="inlineBulkIncoterms" class="quote-strip-input" onchange="syncInlineServiceField('bulkIncoterms', this.value)">
          ${[
            'Door-to-Door Commercial Express (DAP / DDP)',
            'Airport-to-Airport Priority Air Cargo (FCA / CPT)',
            'Consolidated B2B Air Freight',
            'Scheduled Contract Logistics'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${bInco === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field is-compact">
        <label for="inlineBulkQty">Pallets / Units</label>
        <input type="number" id="inlineBulkQty" class="quote-strip-input" value="${escapeHtml(String(bQty))}" min="1" step="1" oninput="syncInlineServiceField('bulkPalletQty', this.value)">
      </div>
      <div class="quote-strip-field is-dims">
        <label>Unit / Pallet L × W × H (cm)</label>
        <div class="quote-strip-dims-row">
          <input type="number" id="inlineDimLength" class="quote-strip-input" placeholder="L" min="1" step="1" value="${escapeHtml(String(lVal))}" aria-label="Length cm" oninput="syncInlineServiceField('length', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimWidth" class="quote-strip-input" placeholder="W" min="1" step="1" value="${escapeHtml(String(wVal))}" aria-label="Width cm" oninput="syncInlineServiceField('width', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimHeight" class="quote-strip-input" placeholder="H" min="1" step="1" value="${escapeHtml(String(hVal))}" aria-label="Height cm" oninput="syncInlineServiceField('height', this.value)">
        </div>
      </div>
    `;
  } else {
    const oCat = readVal('stdQuoteOtherCategory', sd.otherCategory);
    const oQty = readVal('stdQuoteOtherQty', sd.otherQty || 1);
    const oNotes = readVal('stdQuoteNotes', sd.otherNotes || '');
    const lVal = readVal('stdQuoteLength', sd.length || '');
    const wVal = readVal('stdQuoteWidth', sd.width || '');
    const hVal = readVal('stdQuoteHeight', sd.height || '');
    sd.otherCategory = oCat;
    sd.otherQty = oQty;
    sd.otherNotes = oNotes;
    fieldsHtml = `
      <div class="quote-strip-field">
        <label for="inlineOtherCategory">Specialized Shipment Category</label>
        <select id="inlineOtherCategory" class="quote-strip-input" onchange="syncInlineServiceField('otherCategory', this.value)">
          ${[
            'Excess / Unaccompanied Baggage & Suitcases',
            'Musical Instruments & Studio Equipment',
            'Sports Equipment & Bicycles',
            'Artwork, Antiques & Fragile Collectibles',
            'Household Relocation Cartons',
            'Custom / Specialized Consignment'
          ].map(opt => `<option value="${escapeHtml(opt)}" ${oCat === opt ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>
      </div>
      <div class="quote-strip-field is-compact">
        <label for="inlineOtherQty">Pieces / Cartons</label>
        <input type="number" id="inlineOtherQty" class="quote-strip-input" value="${escapeHtml(String(oQty))}" min="1" max="50" step="1" oninput="syncInlineServiceField('otherQty', this.value)">
      </div>
      <div class="quote-strip-field">
        <label for="inlineOtherNotes">Shipment Description</label>
        <input type="text" id="inlineOtherNotes" class="quote-strip-input" placeholder="Describe item type &amp; handling..." value="${escapeHtml(String(oNotes))}" oninput="syncInlineServiceField('otherNotes', this.value)">
      </div>
      <div class="quote-strip-field is-dims">
        <label>Dimensions L × W × H (cm, Optional)</label>
        <div class="quote-strip-dims-row">
          <input type="number" id="inlineDimLength" class="quote-strip-input" placeholder="L" min="1" step="0.5" value="${escapeHtml(String(lVal))}" aria-label="Length cm" oninput="syncInlineServiceField('length', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimWidth" class="quote-strip-input" placeholder="W" min="1" step="0.5" value="${escapeHtml(String(wVal))}" aria-label="Width cm" oninput="syncInlineServiceField('width', this.value)">
          <span>×</span>
          <input type="number" id="inlineDimHeight" class="quote-strip-input" placeholder="H" min="1" step="0.5" value="${escapeHtml(String(hVal))}" aria-label="Height cm" oninput="syncInlineServiceField('height', this.value)">
        </div>
      </div>
    `;
  }

  strip.hidden = false;
  strip.innerHTML = `
    <div class="quote-service-strip-head">
      <div class="quote-service-strip-title">
        <span class="quote-service-strip-badge">${escapeHtml(pkgInfo.serviceName || pkgInfo.label)}</span>
        <span>${escapeHtml(rulesInfo.note)}</span>
      </div>
      <div class="quote-service-strip-rate" id="inlineServiceLiveRatePill">
        <span>Calculating live rate...</span>
      </div>
    </div>
    <div class="quote-service-strip-fields">
      ${fieldsHtml}
    </div>
  `;

  updateInlineServiceLiveRateBanner();
}

async function updateInlineServiceLiveRateBanner() {
  const pill = document.getElementById('inlineServiceLiveRatePill');
  if (!pill) return;

  const check = validateQuoteInputs();
  if (!check.valid) {
    pill.innerHTML = `<span style="color:var(--primary-red); font-weight:600;">${escapeHtml(check.error)}</span>`;
    return;
  }

  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  const pkgInfo = PACKAGE_TYPE_CONFIG[pkgType] || PACKAGE_TYPE_CONFIG.document;
  const weightInput = document.getElementById('weightInput');
  const weight = weightInput ? parseFloat(weightInput.value) : parseFloat(appState.weight) || 1;
  const unit = appState.weightUnit || 'kg';
  const sd = appState.serviceDetails || {};

  let qty = 1;
  if (pkgType === 'document') qty = Math.max(1, parseInt(document.getElementById('inlineDocQty')?.value || document.getElementById('stdQuoteEnvelopeQty')?.value || sd.documentQty || '1', 10) || 1);
  else if (pkgType === 'parcel') qty = Math.max(1, parseInt(document.getElementById('inlineParcelQty')?.value || document.getElementById('stdQuoteParcelQty')?.value || sd.parcelQty || '1', 10) || 1);
  else if (pkgType === 'ecommerce') qty = Math.max(1, parseInt(document.getElementById('inlineEcomQty')?.value || document.getElementById('ecomParcelQty')?.value || sd.ecommerceQty || '1', 10) || 1);
  else if (pkgType === 'bulk') qty = Math.max(1, parseInt(document.getElementById('inlineBulkQty')?.value || document.getElementById('bulkPalletQty')?.value || sd.bulkPalletQty || '1', 10) || 1);
  else if (pkgType === 'other') qty = Math.max(1, parseInt(document.getElementById('inlineOtherQty')?.value || document.getElementById('stdQuoteOtherQty')?.value || sd.otherQty || '1', 10) || 1);

  const lRaw = document.getElementById('inlineDimLength')?.value || sd.length || '';
  const wRaw = document.getElementById('inlineDimWidth')?.value || sd.width || '';
  const hRaw = document.getElementById('inlineDimHeight')?.value || sd.height || '';
  const lVal = parseFloat(lRaw);
  const wVal = parseFloat(wRaw);
  const hVal = parseFloat(hRaw);
  const hasDims = pkgType !== 'document' && Number.isFinite(lVal) && lVal > 0 && Number.isFinite(wVal) && wVal > 0 && Number.isFinite(hVal) && hVal > 0;

  try {
    const qs = new URLSearchParams({
      from: appState.fromCountry.name,
      to: appState.toCountry.name,
      type: pkgType,
      weight: String(weight),
      unit,
      qty: String(qty)
    });
    if (hasDims) {
      qs.set('length', String(lVal));
      qs.set('width', String(wVal));
      qs.set('height', String(hVal));
    }
    const res = await fetch(`/api/rates?${qs.toString()}`);
    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok) {
      const q = data.query || {};
      const expressTier = (Array.isArray(data.serviceTiers) && (data.serviceTiers.find(t => t.tierId === 'express') || data.serviceTiers[0])) || null;
      const priceStr = (expressTier && expressTier.priceDisplay) || data.priceDisplay || '';
      const transitStr = (expressTier && expressTier.transitTime) || '';
      pill.innerHTML = `
        <span><strong>${escapeHtml(appState.fromCountry.code)} ➔ ${escapeHtml(appState.toCountry.code)}</strong> • Chargeable: <strong>${q.chargeableWeightKg ?? data.chargeableWeightKg} kg</strong> (${weight} ${escapeHtml(unit)})</span>
        ${priceStr ? `<strong class="rate-price">${escapeHtml(priceStr)}</strong>` : ''}
        ${transitStr ? `<span style="font-size:11px; color:var(--slate-500);">(${escapeHtml(transitStr)})</span>` : ''}
      `;
    } else if (data && data.error) {
      pill.innerHTML = `<span style="color:var(--primary-red); font-weight:600;">${escapeHtml(data.error)}</span>`;
    }
  } catch (_) {
    // Keep non-blocking
  }
}

function validateServiceSpecificQuoteFields(pkgType) {
  const sd = appState.serviceDetails || {};

  if (pkgType === 'document') {
    const qtyEl = document.getElementById('stdQuoteEnvelopeQty') || document.getElementById('inlineDocQty');
    const qty = parseInt(qtyEl ? qtyEl.value : (sd.documentQty || '1'), 10);
    if (!Number.isFinite(qty) || qty < 1) {
      return { valid: false, error: 'Document envelope / packet count must be a whole number of at least 1.', focusEl: qtyEl };
    }
  } else if (pkgType === 'parcel') {
    const qtyEl = document.getElementById('stdQuoteParcelQty') || document.getElementById('inlineParcelQty');
    const qty = parseInt(qtyEl ? qtyEl.value : (sd.parcelQty || '1'), 10);
    if (!Number.isFinite(qty) || qty < 1) {
      return { valid: false, error: 'Number of parcel packages / boxes must be at least 1.', focusEl: qtyEl };
    }
  } else if (pkgType === 'medicine') {
    const typeEl = document.getElementById('stdQuoteMedicineType') || document.getElementById('inlineMedicineType');
    const daysEl = document.getElementById('stdQuoteMedicineSupplyDays') || document.getElementById('inlineMedicineDays');
    const medType = (typeEl ? typeEl.value : (sd.medicineType || '')).toLowerCase();
    const supplyDays = parseInt(daysEl ? daysEl.value : (sd.medicineSupplyDays || '30'), 10);
    if (medType.includes('narcotic') || medType.includes('prohibited') || medType.includes('controlled')) {
      return {
        valid: false,
        error: 'Narcotic, psychotropic, and controlled substances are prohibited for international courier transport.',
        focusEl: typeEl
      };
    }
    if (!Number.isFinite(supplyDays) || supplyDays < 1 || supplyDays > 90) {
      return {
        valid: false,
        error: 'International personal-use medicine shipments support a 1 to 90-day supply limit.',
        focusEl: daysEl
      };
    }
  } else if (pkgType === 'ecommerce') {
    const qtyEl = document.getElementById('ecomParcelQty') || document.getElementById('inlineEcomQty');
    const qty = parseInt(qtyEl ? qtyEl.value : (sd.ecommerceQty || '1'), 10);
    if (!Number.isFinite(qty) || qty < 1) {
      return { valid: false, error: 'E-commerce order parcel quantity must be at least 1.', focusEl: qtyEl };
    }
  } else if (pkgType === 'bulk') {
    const qtyEl = document.getElementById('bulkPalletQty') || document.getElementById('inlineBulkQty');
    const qty = parseInt(qtyEl ? qtyEl.value : (sd.bulkPalletQty || '1'), 10);
    if (!Number.isFinite(qty) || qty < 1) {
      return { valid: false, error: 'Bulk cargo / pallet quantity must be at least 1.', focusEl: qtyEl };
    }
  } else if (pkgType === 'other') {
    const qtyEl = document.getElementById('stdQuoteOtherQty') || document.getElementById('inlineOtherQty');
    const qty = parseInt(qtyEl ? qtyEl.value : (sd.otherQty || '1'), 10);
    if (!Number.isFinite(qty) || qty < 1) {
      return { valid: false, error: 'Number of specialized cargo pieces / cartons must be at least 1.', focusEl: qtyEl };
    }
  }

  // Validate dimensions if any dimension field is populated
  if (pkgType !== 'document') {
    const lenEl =
      (pkgType === 'ecommerce' && document.getElementById('ecomLength')) ||
      (pkgType === 'bulk' && document.getElementById('bulkLength')) ||
      document.getElementById('stdQuoteLength') ||
      document.getElementById('inlineDimLength') ||
      document.getElementById('ratesLengthInput');
    const widEl =
      (pkgType === 'ecommerce' && document.getElementById('ecomWidth')) ||
      (pkgType === 'bulk' && document.getElementById('bulkWidth')) ||
      document.getElementById('stdQuoteWidth') ||
      document.getElementById('inlineDimWidth') ||
      document.getElementById('ratesWidthInput');
    const hgtEl =
      (pkgType === 'ecommerce' && document.getElementById('ecomHeight')) ||
      (pkgType === 'bulk' && document.getElementById('bulkHeight')) ||
      document.getElementById('stdQuoteHeight') ||
      document.getElementById('inlineDimHeight') ||
      document.getElementById('ratesHeightInput');

    const lRaw = (lenEl?.value || '').trim();
    const wRaw = (widEl?.value || '').trim();
    const hRaw = (hgtEl?.value || '').trim();
    if (lRaw || wRaw || hRaw) {
      const l = parseFloat(lRaw);
      const w = parseFloat(wRaw);
      const h = parseFloat(hRaw);
      if (!Number.isFinite(l) || l <= 0 || !Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
        return {
          valid: false,
          error: 'When entering dimensions, Length, Width, and Height (cm) must all be positive numbers greater than 0.',
          focusEl: lenEl
        };
      }
    }
  }

  return { valid: true, error: '', focusEl: null };
}

async function handleUpdateQuoteParameters() {
  if (appState.isUpdatingQuote) return;

  const check = validateQuoteInputs();
  if (!check.valid) {
    setQuoteInlineError(check.error);
    const weightInput = document.getElementById('weightInput');
    if (weightInput) weightInput.focus();
    return;
  }

  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  const svcCheck = validateServiceSpecificQuoteFields(pkgType);
  if (!svcCheck.valid) {
    setQuoteInlineError(svcCheck.error);
    if (svcCheck.focusEl && typeof svcCheck.focusEl.focus === 'function') {
      svcCheck.focusEl.focus();
    }
    return;
  }

  setQuoteInlineError('');
  appState.isUpdatingQuote = true;
  const updateBtn = document.getElementById('updateQuoteBtn');
  const origBtnHtml = updateBtn ? updateBtn.innerHTML : '';
  if (updateBtn) {
    updateBtn.disabled = true;
    updateBtn.innerHTML = '<span>Updating Quote...</span>';
  }

  try {
    renderDedicatedQuotePage();
    renderInlineServiceContextStrip();

    if (pkgType === 'ecommerce') {
      await updateEcommerceEstimateSummary();
    } else if (pkgType === 'bulk') {
      await updateBulkEstimateSummary();
    } else {
      await updateStandardQuoteCalcSummary();
    }
    await updateInlineServiceLiveRateBanner();

    const activeSectionId = pkgType === 'ecommerce'
      ? 'ecommerceServiceSection'
      : (pkgType === 'bulk' ? 'bulkServiceSection' : 'standardQuoteSection');
    const targetSummary = document.getElementById(activeSectionId) || document.getElementById('quotePageRouteTitle');
    if (targetSummary) targetSummary.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    const pkgLabel = (PACKAGE_TYPE_CONFIG[pkgType] && PACKAGE_TYPE_CONFIG[pkgType].label) || pkgType;
    showToast(`Quote calculated & updated for ${pkgLabel} (${appState.weight} ${appState.weightUnit})!`);
  } catch (_) {
    setQuoteInlineError('Unable to reach the rate calculation server. Please try again.');
  } finally {
    appState.isUpdatingQuote = false;
    if (updateBtn) {
      updateBtn.disabled = false;
      updateBtn.innerHTML = origBtnHtml;
    }
  }
}

function matchSelectedServiceTier(tiers, selectedTierText) {
  if (!Array.isArray(tiers) || !tiers.length) return null;
  const sel = String(selectedTierText || '').toLowerCase();
  if (sel.includes('economy')) {
    return tiers.find(t => t.tierId === 'economy' || String(t.name || '').toLowerCase().includes('economy')) || tiers[0];
  }
  if (sel.includes('next flight') || sel.includes('priority') || sel.includes('nfo')) {
    return tiers.find(t => t.tierId === 'nfo' || String(t.name || '').toLowerCase().includes('next flight')) || tiers[0];
  }
  if (sel.includes('express')) {
    return tiers.find(t => t.tierId === 'express' || String(t.name || '').toLowerCase().includes('express')) || tiers[0];
  }
  return tiers.find(t => t.tierId === 'express') || tiers[0];
}

function selectQuoteServiceTier(tierName, targetSelectId = 'stdQuoteServiceTier') {
  const tierSelect = document.getElementById(targetSelectId);
  if (tierSelect && tierName) {
    const options = Array.from(tierSelect.options);
    const match = options.find(opt =>
      opt.value.toLowerCase().includes(tierName.toLowerCase()) ||
      tierName.toLowerCase().includes(opt.value.split('(')[0].trim().toLowerCase()) ||
      (tierName.toLowerCase().includes('economy') && opt.value.toLowerCase().includes('economy')) ||
      (tierName.toLowerCase().includes('next flight') && opt.value.toLowerCase().includes('next flight')) ||
      (tierName.toLowerCase().includes('consolidated') && opt.value.toLowerCase().includes('consolidated')) ||
      (tierName.toLowerCase().includes('express') && opt.value.toLowerCase().includes('express'))
    );
    if (match) {
      tierSelect.value = match.value;
    }
  }
  document.querySelectorAll('.js-quote-tier-card').forEach(card => {
    const isSel = card.dataset.tierName === tierName;
    card.classList.toggle('is-selected', isSel);
  });
  if (targetSelectId === 'stdQuoteServiceTier' && typeof updateStandardQuoteCalcSummary === 'function') {
    updateStandardQuoteCalcSummary();
  }
  showToast(`Selected service tier: ${tierName}`);
}

function renderServiceTierCardsHtml(tiers, targetSelectId = 'stdQuoteServiceTier', selectedTierName = '') {
  if (!Array.isArray(tiers) || !tiers.length) return '';
  const selectedMatch = selectedTierName
    ? tiers.find(t => t.name === selectedTierName)
    : matchSelectedServiceTier(tiers, document.getElementById(targetSelectId)?.value || '');
  const activeName = selectedMatch ? selectedMatch.name : '';
  return `
    <h4 style="font-size:13px; font-weight:700; color:var(--slate-900); margin-bottom:6px;">Calculated Quote Tiers (Click to Select)</h4>
    <div style="display:flex; flex-direction:column; gap:8px;">
      ${tiers.map((tier) => `
        <div class="js-quote-tier-card${tier.name === activeName ? ' is-selected' : ''}" data-tier-name="${escapeHtml(tier.name)}" onclick="selectQuoteServiceTier('${escapeHtml(tier.name)}', '${escapeHtml(targetSelectId)}')">
          <div class="quote-tier-card-top">
            <div class="quote-tier-card-info">
              <strong class="quote-tier-card-title">${escapeHtml(tier.name)}</strong>
              <span class="quote-tier-card-meta">${escapeHtml(tier.carrier || 'International Express Carrier')} • ${escapeHtml(tier.transitTime)}</span>
            </div>
            <div class="quote-tier-card-price">
              <strong class="quote-tier-card-amount">${escapeHtml(tier.priceDisplay || tier.rateStatus)}</strong>
              <span class="quote-tier-card-status">${escapeHtml(tier.rateStatus)}</span>
            </div>
          </div>
          <div class="quote-tier-card-breakdown">
            ${tier.baseFreightInr ? `<span class="quote-tier-card-fees">Base: ₹${Number(tier.baseFreightInr).toLocaleString('en-IN')} + Fuel: ₹${Number(tier.fuelSurchargeInr).toLocaleString('en-IN')} + Clearance: ₹${Number(tier.clearanceFeeInr).toLocaleString('en-IN')}${tier.specialHandlingInr ? ` + Handling: ₹${Number(tier.specialHandlingInr).toLocaleString('en-IN')}` : ''}</span>` : ''}
            <span class="quote-tier-card-pickup">${tier.baseFreightInr ? '• ' : ''}${escapeHtml(tier.pickupMode)}</span>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

async function updateStandardQuoteCalcSummary() {
  const summaryBox = document.getElementById('stdQuoteCalcSummary');
  const servicesListBox = document.getElementById('quoteAvailableServicesList');
  if (!summaryBox) return;

  const weightInput = document.getElementById('weightInput');
  const weight = weightInput && parseFloat(weightInput.value) > 0 ? parseFloat(weightInput.value) : parseFloat(appState.weight) || 1;
  const unit = appState.weightUnit || 'kg';
  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  const pkgLabel = (PACKAGE_TYPE_CONFIG[pkgType] && PACKAGE_TYPE_CONFIG[pkgType].label) || 'Document';
  const perUnitKg = unit === 'lb' ? +(weight * 0.453592).toFixed(2) : +weight.toFixed(2);
  const perUnitLb = unit === 'lb' ? +weight.toFixed(2) : +(weight * 2.20462).toFixed(2);

  let qty = 1;
  let qtyBadge = '';
  let categoryLabel = '';
  let medicineType = '';
  let medicineSupplyDays = 30;
  let medicinePackaging = '';
  if (pkgType === 'document') {
    qty = Math.max(1, parseInt(document.getElementById('stdQuoteEnvelopeQty')?.value || '1', 10) || 1);
    const docCat = document.getElementById('stdQuoteDocumentCategory')?.value || 'Academic Transcripts & University Certificates';
    qtyBadge = `${qty} env.`;
    categoryLabel = docCat;
  } else if (pkgType === 'parcel') {
    qty = Math.max(1, parseInt(document.getElementById('stdQuoteParcelQty')?.value || '1', 10) || 1);
    const pCat = document.getElementById('stdQuoteParcelCategory')?.value || 'Personal Gifts, Clothing & Apparel';
    qtyBadge = `${qty} box${qty > 1 ? 'es' : ''}`;
    categoryLabel = pCat;
  } else if (pkgType === 'medicine') {
    medicineType = document.getElementById('stdQuoteMedicineType')?.value || 'Allopathic Prescription Medicines (Licensed Rx)';
    medicineSupplyDays = Math.max(1, parseInt(document.getElementById('stdQuoteMedicineSupplyDays')?.value || '30', 10) || 30);
    medicinePackaging = document.getElementById('stdQuoteMedicinePackaging')?.value || 'Standard Tamper-Evident Blister / Bottle Box';
    qtyBadge = `${medicineSupplyDays}-day supply`;
    categoryLabel = medicineType.split('(')[0].trim();
  } else if (pkgType === 'other') {
    qty = Math.max(1, parseInt(document.getElementById('stdQuoteOtherQty')?.value || '1', 10) || 1);
    const oCat = document.getElementById('stdQuoteOtherCategory')?.value || 'Custom / Specialized Consignment';
    qtyBadge = `${qty} pc${qty > 1 ? 's' : ''}`;
    categoryLabel = oCat;
  }

  const actualKg = +(perUnitKg * qty).toFixed(2);
  const actualLb = +(perUnitLb * qty).toFixed(2);
  const selectedTierVal = document.getElementById('stdQuoteServiceTier')?.value || 'Express Air Saver (3–5 Business Days)';

  const lVal = parseFloat(document.getElementById('stdQuoteLength')?.value || '');
  const wVal = parseFloat(document.getElementById('stdQuoteWidth')?.value || '');
  const hVal = parseFloat(document.getElementById('stdQuoteHeight')?.value || '');
  const hasDims = pkgType !== 'document' && lVal > 0 && wVal > 0 && hVal > 0;
  const divisor = pkgType === 'bulk' ? 6000 : 5000;
  const volKg = hasDims ? +((lVal * wVal * hVal * qty) / divisor).toFixed(2) : null;
  const chargeableKg = volKg !== null ? +Math.max(actualKg, volKg).toFixed(2) : actualKg;
  const billedBasis = (volKg !== null && volKg > actualKg) ? 'Volumetric' : 'Actual';

  const weightDetailStr = qty > 1
    ? `${chargeableKg} kg (${billedBasis} • ${qty} × ${weight} ${escapeHtml(unit)})`
    : (volKg !== null
      ? `${chargeableKg} kg (${billedBasis} Wt billed)`
      : (unit === 'kg' && Number(chargeableKg) === Number(weight)
        ? `${chargeableKg} kg`
        : `${chargeableKg} kg (${weight} ${escapeHtml(unit)})`));

  summaryBox.innerHTML = `
    <div class="summary-row"><span>Corridor</span><strong>${escapeHtml(appState.fromCountry.name)} ➔ ${escapeHtml(appState.toCountry.name)}</strong></div>
    <div class="summary-row"><span>Service &amp; Chargeable Wt</span><strong>${escapeHtml(pkgLabel)}${qtyBadge ? ` (${escapeHtml(qtyBadge)})` : ''} • ${weightDetailStr}</strong></div>
    ${categoryLabel ? `<div class="summary-row"><span>Details</span><strong>${escapeHtml(categoryLabel)}</strong></div>` : ''}
    ${medicinePackaging ? `<div class="summary-row"><span>Medical Packaging</span><strong>${escapeHtml(medicinePackaging)}</strong></div>` : ''}
    ${volKg !== null ? `<div class="summary-row"><span>Weight Comparison</span><strong>Actual: ${actualKg} kg | Vol: ${volKg} kg (${qty}×${lVal}×${wVal}×${hVal}÷${divisor})</strong></div>` : ''}
    <div class="summary-row"><span>Selected Tier</span><strong>${escapeHtml(selectedTierVal)}</strong></div>
    <div class="summary-row total"><span>Chargeable Weight</span><strong>${chargeableKg} kg (${actualLb} lb)</strong></div>
  `;

  const weightCheck = validateQuoteInputs();
  if (!weightCheck.valid) {
    if (servicesListBox) {
      servicesListBox.innerHTML = `<p class="quote-inline-error">${escapeHtml(weightCheck.error)}</p>`;
    }
    return;
  }

  if (servicesListBox) {
    try {
      const qs = new URLSearchParams({
        from: appState.fromCountry.name,
        to: appState.toCountry.name,
        type: pkgType,
        weight: String(weight),
        unit,
        qty: String(qty)
      });
      if (hasDims) {
        qs.set('length', String(lVal));
        qs.set('width', String(wVal));
        qs.set('height', String(hVal));
      }
      if (pkgType === 'medicine') {
        qs.set('medicineType', medicineType);
        qs.set('medicinePackaging', medicinePackaging);
        qs.set('medicineSupplyDays', String(medicineSupplyDays));
      }
      const res = await fetch(`/api/rates?${qs.toString()}`);
      const data = await res.json().catch(() => null);
      if (res.ok && data && data.ok && Array.isArray(data.serviceTiers)) {
        const q = data.query || {};
        const activeTier = matchSelectedServiceTier(data.serviceTiers, selectedTierVal);
        if (activeTier && activeTier.priceDisplay) {
          const shortZone = q.zone ? String(q.zone).split('(')[0].replace(/•.*$/, '').trim() : '';
          const chgKg = q.chargeableWeightKg || chargeableKg;
          const srvActualKg = q.actualWeightKg || actualKg;
          const srvVolKg = (q.volumetricWeightKg !== null && q.volumetricWeightKg !== undefined) ? q.volumetricWeightKg : volKg;
          const srvBasis = (srvVolKg !== null && Number(srvVolKg) > Number(srvActualKg)) ? 'Volumetric' : 'Actual';
          const wtStr = qty > 1
            ? `${chgKg} kg (${srvBasis} • ${qty} × ${weight} ${escapeHtml(unit)})`
            : (srvVolKg !== null
              ? `${chgKg} kg (${srvBasis} Wt billed)`
              : (unit === 'kg' && Number(chgKg) === Number(weight)
                ? `${chgKg} kg`
                : `${chgKg} kg (${weight} ${escapeHtml(unit)})`));
          summaryBox.innerHTML = `
            <div class="summary-row"><span>Corridor</span><strong>${escapeHtml(appState.fromCountry.name)} ➔ ${escapeHtml(appState.toCountry.name)}${shortZone ? ` (${escapeHtml(shortZone)})` : ''}</strong></div>
            <div class="summary-row"><span>Service &amp; Chargeable Wt</span><strong>${escapeHtml(pkgLabel)}${qtyBadge ? ` (${escapeHtml(qtyBadge)})` : ''} • ${wtStr}</strong></div>
            ${categoryLabel ? `<div class="summary-row"><span>Details</span><strong>${escapeHtml(categoryLabel)}</strong></div>` : ''}
            ${medicinePackaging ? `<div class="summary-row"><span>Medical Packaging</span><strong>${escapeHtml(medicinePackaging)}${activeTier.specialHandlingInr ? ` (+₹${Number(activeTier.specialHandlingInr).toLocaleString('en-IN')})` : ''}</strong></div>` : ''}
            ${srvVolKg !== null ? `<div class="summary-row"><span>Weight Comparison</span><strong>Actual: ${srvActualKg} kg | Vol: ${srvVolKg} kg (${qty}×${lVal}×${wVal}×${hVal}÷${divisor})</strong></div>` : ''}
            <div class="summary-row"><span>Selected Tier</span><strong>${escapeHtml(activeTier.name)} (${escapeHtml(activeTier.transitTime)})</strong></div>
            <div class="summary-row total"><span>Estimated Quote (${escapeHtml(activeTier.name)})</span><strong style="color:var(--primary-red); font-size:1.05rem;">${escapeHtml(activeTier.priceDisplay)}</strong></div>
          `;
        }
        servicesListBox.innerHTML = renderServiceTierCardsHtml(data.serviceTiers, 'stdQuoteServiceTier', activeTier ? activeTier.name : '');
      } else if (data && data.error) {
        servicesListBox.innerHTML = `<p class="quote-inline-error">${escapeHtml(data.error)}</p>`;
      }
    } catch (_) {
      // Non-blocking tier preview
    }
  }
}

async function submitStandardQuoteForm() {
  if (appState.isSubmittingStdQuote) return;

  const check = validateQuoteInputs();
  const errorBox = document.getElementById('stdQuoteFormError');
  const confirmBox = document.getElementById('stdQuoteConfirmationBox');
  const submitBtn = document.getElementById('stdQuoteSubmitBtn');

  const fail = (el, msg) => {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = msg;
    }
    if (confirmBox) confirmBox.hidden = true;
    if (el) {
      el.classList.add('has-field-error');
      el.focus();
    }
  };

  if (!check.valid) {
    return fail(document.getElementById('weightInput'), check.error);
  }

  const nameEl = document.getElementById('stdQuoteSenderName');
  const phoneEl = document.getElementById('stdQuotePhone');
  const emailEl = document.getElementById('stdQuoteEmail');
  const tierEl = document.getElementById('stdQuoteServiceTier');
  const lenEl = document.getElementById('stdQuoteLength');
  const widEl = document.getElementById('stdQuoteWidth');
  const hgtEl = document.getElementById('stdQuoteHeight');
  const docCatEl = document.getElementById('stdQuoteDocumentCategory');
  const envQtyEl = document.getElementById('stdQuoteEnvelopeQty');
  const parcelCatEl = document.getElementById('stdQuoteParcelCategory');
  const parcelQtyEl = document.getElementById('stdQuoteParcelQty');
  const otherCatEl = document.getElementById('stdQuoteOtherCategory');
  const otherQtyEl = document.getElementById('stdQuoteOtherQty');
  const medTypeEl = document.getElementById('stdQuoteMedicineType');
  const medDaysEl = document.getElementById('stdQuoteMedicineSupplyDays');
  const medPkgEl = document.getElementById('stdQuoteMedicinePackaging');
  const rxCheckEl = document.getElementById('stdQuotePrescriptionCheck');
  const notesEl = document.getElementById('stdQuoteNotes');

  [nameEl, phoneEl, emailEl, lenEl, widEl, hgtEl, envQtyEl, parcelQtyEl, otherQtyEl, medTypeEl, medDaysEl, notesEl].forEach(
    el => el && el.classList.remove('has-field-error')
  );

  const senderName = (nameEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const serviceTier = (tierEl?.value || 'Express Air Saver (3–5 Business Days)').trim();
  const notes = (notesEl?.value || '').trim();
  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');

  if (!senderName) return fail(nameEl, 'Please enter your full name.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid mobile or WhatsApp number (at least 7 digits).');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(emailEl, 'Please enter a valid email address.');

  let parcelQty = 1;
  let documentCategory = null;
  let parcelCategory = null;
  let medicineType = null;
  let medicineSupplyDays = null;
  let medicinePackaging = null;
  let otherCategory = null;

  if (pkgType === 'document') {
    documentCategory = (docCatEl?.value || 'Academic Transcripts & University Certificates').trim();
    parcelQty = parseInt(envQtyEl?.value || '1', 10);
    if (!Number.isFinite(parcelQty) || parcelQty < 1) {
      return fail(envQtyEl, 'Envelope / packet count must be at least 1.');
    }
  } else if (pkgType === 'parcel') {
    parcelCategory = (parcelCatEl?.value || 'Personal Gifts, Clothing & Apparel').trim();
    parcelQty = parseInt(parcelQtyEl?.value || '1', 10);
    if (!Number.isFinite(parcelQty) || parcelQty < 1) {
      return fail(parcelQtyEl, 'Number of packages / boxes must be at least 1.');
    }
  } else if (pkgType === 'medicine') {
    medicineType = (medTypeEl?.value || 'Allopathic Prescription Medicines (Licensed Rx)').trim();
    medicineSupplyDays = parseInt(medDaysEl?.value || '30', 10);
    medicinePackaging = (medPkgEl?.value || 'Standard Tamper-Evident Blister / Bottle Box').trim();
    if (medicineType.toLowerCase().includes('narcotic') || medicineType.toLowerCase().includes('prohibited') || medicineType.toLowerCase().includes('controlled')) {
      return fail(medTypeEl, 'Narcotic, psychotropic, and controlled substances are strictly prohibited for international courier transport under NDPS and IATA regulations.');
    }
    if (!Number.isFinite(medicineSupplyDays) || medicineSupplyDays < 1 || medicineSupplyDays > 90) {
      return fail(medDaysEl, 'International personal-use medicine shipments are restricted to a 1 to 90-day supply under customs and drug control regulations.');
    }
    if (!rxCheckEl || !rxCheckEl.checked) {
      return fail(rxCheckEl, "For Medicine Courier shipments, please confirm that you hold a valid doctor's prescription and pharmacy tax invoice.");
    }
  } else if (pkgType === 'other') {
    otherCategory = (otherCatEl?.value || 'Custom / Specialized Consignment').trim();
    parcelQty = parseInt(otherQtyEl?.value || '1', 10);
    if (!Number.isFinite(parcelQty) || parcelQty < 1) {
      return fail(otherQtyEl, 'Number of pieces / cartons must be at least 1.');
    }
    if (notes.length < 5) {
      return fail(notesEl, "For 'Other' specialized shipments, please enter a detailed description of the contents (at least 5 characters).");
    }
  }

  const lRaw = (lenEl?.value || '').trim();
  const wRaw = (widEl?.value || '').trim();
  const hRaw = (hgtEl?.value || '').trim();
  let length = null;
  let width = null;
  let height = null;
  if (pkgType !== 'document' && (lRaw || wRaw || hRaw)) {
    length = parseFloat(lRaw);
    width = parseFloat(wRaw);
    height = parseFloat(hRaw);
    if (!Number.isFinite(length) || length <= 0 || !Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
      return fail(lenEl, 'When entering package dimensions, Length, Width, and Height (cm) must all be positive numbers.');
    }
  }

  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  appState.isSubmittingStdQuote = true;
  const origBtn = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Saving Quote Request...</span>';
  }

  try {
    const res = await fetch('/api/quotes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderName,
        email,
        phone,
        originCountry: appState.fromCountry.name,
        destCountry: appState.toCountry.name,
        packageType: pkgType,
        parcelQty,
        weight: parseFloat(appState.weight) || 1,
        weightUnit: appState.weightUnit || 'kg',
        length,
        width,
        height,
        serviceTier,
        documentCategory,
        parcelCategory,
        medicineType,
        medicineSupplyDays,
        medicinePackaging,
        prescriptionConfirmed: pkgType === 'medicine' ? Boolean(rxCheckEl?.checked) : null,
        otherCategory,
        notes
      })
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Server returned status ${res.status}. Please check your inputs.`);
    }

    const q = data.quote;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner" style="margin-top:14px;">
          <strong>Shipping Quote Request Saved — Reference: ${escapeHtml(q.quoteId)}${q.priceDisplay ? ` • Estimated Quote: ${escapeHtml(q.priceDisplay)}` : ''}</strong>
          <p style="margin-top:6px;">
            Sender <b>${escapeHtml(q.senderName)}</b> (${escapeHtml(q.email)} • ${escapeHtml(q.phone)}) —
            <b>${escapeHtml(q.packageTypeLabel)}</b> from <b>${escapeHtml(q.originCountry)}</b> to <b>${escapeHtml(q.destCountry)}</b>
            via <b>${escapeHtml(q.serviceTier)}</b>.
          </p>
          <p style="margin-top:6px;">
            Entered Weight: <b>${q.weight} ${escapeHtml(q.weightUnit)}</b> • Chargeable Weight: <b>${q.chargeableWeightKg} kg</b>${q.priceDisplay ? ` • Tariff Estimate: <b style="color:var(--primary-red);">${escapeHtml(q.priceDisplay)}</b>` : ''} • Status: <b>${escapeHtml(q.status)}</b>.
          </p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">
            <a href="/track?awb=${encodeURIComponent(q.quoteId)}" class="btn btn-primary btn-sm">Track Quote Reference (${escapeHtml(q.quoteId)}) →</a>
            <a href="${buildQuoteUrl('/schedule-pickup')}" class="btn btn-outline btn-sm">Schedule Doorstep Pickup →</a>
          </div>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Quote request ${q.quoteId} saved!`);
    broadcastCustomerActivity({
      action: 'quote_requested',
      ref: q.quoteId,
      customer: q.senderName,
      route: `${q.originCountry} ➔ ${q.destCountry}`,
      details: `${q.packageTypeLabel} (${q.chargeableWeightKg} kg)`
    });
  } catch (_) {
    fail(null, 'Unable to reach the backend server to save your quote request. Please try again.');
  } finally {
    appState.isSubmittingStdQuote = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtn;
    }
  }
}

function handleServiceWeightField(serviceType, rawValue) {
  const trimmed = String(rawValue || '').trim();
  const num = parseFloat(trimmed);
  if (Number.isFinite(num) && num > 0) {
    appState.weight = String(num);
    const mainWeightInput = document.getElementById('weightInput');
    if (mainWeightInput) mainWeightInput.value = String(num);
    syncUrlWithCurrentForm();
  }
  if (serviceType === 'ecommerce') updateEcommerceEstimateSummary();
  if (serviceType === 'bulk') updateBulkEstimateSummary();
}

function handleServiceUnitField(serviceType, rawUnit) {
  const unit = String(rawUnit || 'kg').toLowerCase() === 'lb' ? 'lb' : 'kg';
  appState.weightUnit = unit;
  const unitBadge = document.getElementById('currentWeightUnit');
  if (unitBadge) unitBadge.textContent = unit;
  syncUrlWithCurrentForm();
  if (serviceType === 'ecommerce') updateEcommerceEstimateSummary();
  if (serviceType === 'bulk') updateBulkEstimateSummary();
}

function handleServiceCountryField(serviceType) {
  const originEl = serviceType === 'ecommerce'
    ? document.getElementById('ecomOriginCountry')
    : document.getElementById('bulkOriginCountry');
  const destEl = serviceType === 'ecommerce'
    ? document.getElementById('ecomDestCountry')
    : document.getElementById('bulkDestCountry');

  if (originEl && originEl.value.trim()) {
    const matchedFrom = findCountryByNameOrCode(originEl.value.trim());
    if (matchedFrom) {
      appState.fromCountry = { code: matchedFrom.code, name: matchedFrom.name, flagSvg: getFlagSvg(matchedFrom.code) };
    }
  }
  if (destEl && destEl.value.trim()) {
    const matchedTo = findCountryByNameOrCode(destEl.value.trim());
    if (matchedTo) {
      appState.toCountry = { code: matchedTo.code, name: matchedTo.name, flagSvg: getFlagSvg(matchedTo.code) };
    }
  }
  updateCountryUI();
  syncUrlWithCurrentForm();
  if (serviceType === 'ecommerce') updateEcommerceEstimateSummary();
  if (serviceType === 'bulk') updateBulkEstimateSummary();
}

async function updateEcommerceEstimateSummary() {
  const summaryBox = document.getElementById('ecomCalcSummary');
  if (!summaryBox) return;

  const origin = (document.getElementById('ecomOriginCountry')?.value || appState.fromCountry.name).trim();
  const dest = (document.getElementById('ecomDestCountry')?.value || appState.toCountry.name).trim();
  const qty = Math.max(1, parseInt(document.getElementById('ecomParcelQty')?.value || '1', 10) || 1);
  const weight = Math.max(0.1, parseFloat(document.getElementById('ecomWeight')?.value || appState.weight || '1') || 1);
  const unit = (document.getElementById('ecomWeightUnit')?.value || appState.weightUnit || 'kg').toLowerCase();
  const length = Math.max(1, parseFloat(document.getElementById('ecomLength')?.value || '20') || 20);
  const width = Math.max(1, parseFloat(document.getElementById('ecomWidth')?.value || '15') || 15);
  const height = Math.max(1, parseFloat(document.getElementById('ecomHeight')?.value || '10') || 10);
  const serviceOption = document.getElementById('ecomServiceOption')?.value || 'Cross-Border Express D2C (3-5 Business Days)';
  const customsMode = document.getElementById('ecomCustomsMode')?.value || 'DDU - Delivered Duty Unpaid';

  let actualKg = unit === 'lb' ? +(weight * 0.453592).toFixed(2) : +weight.toFixed(2);
  let totalVolKg = +(((length * width * height) / 5000) * qty).toFixed(2);
  let chargeableKg = +Math.max(actualKg, totalVolKg).toFixed(2);
  let priceDisplay = '';
  let serviceTiers = [];

  const weightCheck = validateQuoteInputs();
  if (weightCheck.valid) {
    try {
      const res = await fetch(`/api/rates?from=${encodeURIComponent(origin)}&to=${encodeURIComponent(dest)}&type=ecommerce&weight=${encodeURIComponent(weight)}&unit=${encodeURIComponent(unit)}&length=${encodeURIComponent(length)}&width=${encodeURIComponent(width)}&height=${encodeURIComponent(height)}&qty=${encodeURIComponent(qty)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          actualKg = data.actualWeightKg;
          totalVolKg = data.volumetricWeightKg;
          chargeableKg = data.chargeableWeightKg;
          priceDisplay = data.priceDisplay || '';
          serviceTiers = Array.isArray(data.serviceTiers) ? data.serviceTiers : [];
        }
      }
    } catch (_) {}
  }

  summaryBox.innerHTML = `
    <div class="summary-row"><span>Fulfilment Corridor</span><strong>${escapeHtml(origin)} ➔ ${escapeHtml(dest)}</strong></div>
    <div class="summary-row"><span>Service Option</span><strong>${escapeHtml(serviceOption)}</strong></div>
    <div class="summary-row"><span>Customs Mode</span><strong>${escapeHtml(customsMode)}</strong></div>
    <div class="summary-row"><span>Parcel Quantity &amp; Dimensions</span><strong>${qty} × (${length}×${width}×${height} cm)</strong></div>
    <div class="summary-row"><span>Actual Weight</span><strong>${weight} ${escapeHtml(unit)} (${actualKg} kg)</strong></div>
    <div class="summary-row"><span>Volumetric Weight (L×W×H×Qty÷5000)</span><strong>${totalVolKg} kg</strong></div>
    <div class="summary-row"><span>Estimated Chargeable Weight</span><strong>${chargeableKg} kg</strong></div>
    ${priceDisplay ? `<div class="summary-row total"><span>Estimated D2C Fulfilment Tariff</span><strong style="color:var(--primary-red);font-size:16px;">${escapeHtml(priceDisplay)}</strong></div>` : ''}
  `;

  const tierListEl = document.getElementById('ecomAvailableServicesList');
  if (tierListEl && serviceTiers.length > 0) {
    tierListEl.innerHTML = renderServiceTierCardsHtml(serviceTiers, 'ecomServiceOption');
  }
}

async function submitEcommerceServiceForm() {
  if (appState.isSubmittingEcommerce) return;

  const fields = {
    storeName: document.getElementById('ecomStoreName'),
    contactName: document.getElementById('ecomContactName'),
    email: document.getElementById('ecomEmail'),
    phone: document.getElementById('ecomPhone'),
    originCountry: document.getElementById('ecomOriginCountry'),
    destCountry: document.getElementById('ecomDestCountry'),
    pickupAddress: document.getElementById('ecomPickupAddress'),
    deliveryAddress: document.getElementById('ecomDeliveryAddress'),
    parcelQty: document.getElementById('ecomParcelQty'),
    weight: document.getElementById('ecomWeight'),
    weightUnit: document.getElementById('ecomWeightUnit'),
    length: document.getElementById('ecomLength'),
    width: document.getElementById('ecomWidth'),
    height: document.getElementById('ecomHeight'),
    serviceOption: document.getElementById('ecomServiceOption'),
    customsMode: document.getElementById('ecomCustomsMode'),
    platform: document.getElementById('ecomPlatform'),
    notes: document.getElementById('ecomNotes')
  };

  const errorBox = document.getElementById('ecomFormError');
  const confirmBox = document.getElementById('ecomConfirmationBox');
  const submitBtn = document.getElementById('ecomSubmitBtn');

  Object.values(fields).forEach(el => {
    if (el) {
      el.classList.remove('has-field-error');
      el.removeAttribute('aria-invalid');
    }
  });

  const failValidation = (fieldEl, msg) => {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = msg;
    }
    if (confirmBox) confirmBox.hidden = true;
    if (fieldEl) {
      fieldEl.classList.add('has-field-error');
      fieldEl.setAttribute('aria-invalid', 'true');
      fieldEl.focus();
    }
  };

  const storeName = (fields.storeName?.value || '').trim();
  const contactName = (fields.contactName?.value || '').trim();
  const email = (fields.email?.value || '').trim();
  const phone = (fields.phone?.value || '').trim();
  const originCountry = (fields.originCountry?.value || '').trim();
  const destCountry = (fields.destCountry?.value || '').trim();
  const pickupAddress = (fields.pickupAddress?.value || '').trim();
  const deliveryAddress = (fields.deliveryAddress?.value || '').trim();
  const parcelQty = parseInt(fields.parcelQty?.value || '', 10);
  const weight = parseFloat(fields.weight?.value || '');
  const weightUnit = (fields.weightUnit?.value || 'kg').trim().toLowerCase();
  const length = parseFloat(fields.length?.value || '');
  const width = parseFloat(fields.width?.value || '');
  const height = parseFloat(fields.height?.value || '');
  const serviceOption = (fields.serviceOption?.value || '').trim();
  const customsMode = (fields.customsMode?.value || '').trim();
  const platform = (fields.platform?.value || '').trim();
  const notes = (fields.notes?.value || '').trim();

  if (!storeName) return failValidation(fields.storeName, 'Please enter your Store or Brand Name.');
  if (!contactName) return failValidation(fields.contactName, 'Please enter the Contact Person Name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return failValidation(fields.email, 'Please enter a valid business email address.');
  if (phone.replace(/\D/g, '').length < 7) return failValidation(fields.phone, 'Please enter a valid phone or WhatsApp number (at least 7 digits).');
  if (!originCountry) return failValidation(fields.originCountry, 'Please enter the shipment origin country.');
  if (!destCountry) return failValidation(fields.destCountry, 'Please enter the destination country.');
  if (!pickupAddress) return failValidation(fields.pickupAddress, 'Please enter the origin pickup warehouse or street address.');
  if (!deliveryAddress) return failValidation(fields.deliveryAddress, 'Please enter the destination delivery address or postal zone.');
  if (!Number.isFinite(parcelQty) || parcelQty < 1) return failValidation(fields.parcelQty, 'Parcel quantity must be a whole number of at least 1.');
  if (!Number.isFinite(weight) || weight <= 0) return failValidation(fields.weight, 'Parcel weight must be a positive number greater than 0.');
  if (!Number.isFinite(length) || length <= 0) return failValidation(fields.length, 'Parcel length (cm) must be greater than 0.');
  if (!Number.isFinite(width) || width <= 0) return failValidation(fields.width, 'Parcel width (cm) must be greater than 0.');
  if (!Number.isFinite(height) || height <= 0) return failValidation(fields.height, 'Parcel height (cm) must be greater than 0.');

  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  appState.isSubmittingEcommerce = true;
  const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Fulfilment Request...</span>';
  }

  try {
    const response = await fetch('/api/service-enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceType: 'ecommerce',
        storeName,
        contactName,
        email,
        phone,
        originCountry,
        destCountry,
        pickupAddress,
        deliveryAddress,
        parcelQty,
        weight,
        weightUnit,
        length,
        width,
        height,
        serviceOption,
        customsMode,
        platform,
        notes
      })
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data || !data.ok) {
      const serverErr = (data && data.error) || `Server returned status ${response.status}. Please check your inputs and try again.`;
      failValidation(null, serverErr);
      return;
    }

    const rec = data.enquiry;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>E-commerce Fulfilment Enquiry Recorded — Reference: ${escapeHtml(rec.enquiryId)}</strong>
          <p style="margin-top:6px;">
            Store <b>${escapeHtml(rec.storeName)}</b> (${escapeHtml(rec.contactName)} • ${escapeHtml(rec.email)}) —
            <b>${rec.parcelQty} parcel(s)</b> from <b>${escapeHtml(rec.originCountry)}</b> (${escapeHtml(rec.pickupAddress)})
            to <b>${escapeHtml(rec.destCountry)}</b> (${escapeHtml(rec.deliveryAddress)}) via <b>${escapeHtml(rec.serviceOption)}</b> (${escapeHtml(rec.customsMode)}).
          </p>
          <p style="margin-top:6px;">
            Calculated Chargeable Weight: <b>${rec.chargeableWeightKg} kg</b> (Actual: ${rec.actualWeightKg} kg • Volumetric: ${rec.volumetricWeightKg} kg)${rec.priceDisplay ? ` • Estimated Fulfilment Tariff: <b style="color:var(--primary-red);">${escapeHtml(rec.priceDisplay)}</b>` : ''}.
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`E-commerce enquiry ${rec.enquiryId} saved!`);
    broadcastCustomerActivity({
      action: 'service_enquiry',
      ref: rec.enquiryId,
      customer: rec.contactName || rec.storeName,
      route: `${rec.originCountry} ➔ ${rec.destCountry}`,
      details: `E-commerce Logistics (${rec.parcelQty} parcels)`
    });
  } catch (err) {
    failValidation(null, 'Unable to reach the server to submit your E-commerce Logistics enquiry. Your entered details have been preserved—please try again.');
  } finally {
    appState.isSubmittingEcommerce = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHtml;
    }
  }
}

async function updateBulkEstimateSummary() {
  const summaryBox = document.getElementById('bulkCalcSummary');
  if (!summaryBox) return;

  const origin = (document.getElementById('bulkOriginCountry')?.value || appState.fromCountry.name).trim();
  const dest = (document.getElementById('bulkDestCountry')?.value || appState.toCountry.name).trim();
  const qty = Math.max(1, parseInt(document.getElementById('bulkPalletQty')?.value || '1', 10) || 1);
  const weight = Math.max(0.1, parseFloat(document.getElementById('bulkTotalWeight')?.value || appState.weight || '1') || 1);
  const unit = (document.getElementById('bulkWeightUnit')?.value || appState.weightUnit || 'kg').toLowerCase();
  const length = Math.max(1, parseFloat(document.getElementById('bulkLength')?.value || '20') || 20);
  const width = Math.max(1, parseFloat(document.getElementById('bulkWidth')?.value || '15') || 15);
  const height = Math.max(1, parseFloat(document.getElementById('bulkHeight')?.value || '10') || 10);
  const cargoType = document.getElementById('bulkCargoType')?.value || 'Palletized Commercial Goods';
  const handlingReq = document.getElementById('bulkHandlingReq')?.value || 'Standard Palletized / Forklift Handling';
  const incoterms = document.getElementById('bulkIncoterms')?.value || 'Door-to-Door Commercial Express (DAP / DDP)';

  let actualKg = unit === 'lb' ? +(weight * 0.453592).toFixed(2) : +weight.toFixed(2);
  const totalVolumeCbm = +((length * width * height * qty) / 1000000).toFixed(3);
  let volumetricKg = +((length * width * height * qty) / 6000).toFixed(2);
  let chargeableKg = +Math.max(actualKg, volumetricKg).toFixed(2);
  let priceDisplay = '';
  let serviceTiers = [];

  const weightCheck = validateQuoteInputs();
  if (weightCheck.valid) {
    try {
      const res = await fetch(`/api/rates?from=${encodeURIComponent(origin)}&to=${encodeURIComponent(dest)}&type=bulk&weight=${encodeURIComponent(weight)}&unit=${encodeURIComponent(unit)}&length=${encodeURIComponent(length)}&width=${encodeURIComponent(width)}&height=${encodeURIComponent(height)}&qty=${encodeURIComponent(qty)}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          actualKg = data.actualWeightKg;
          volumetricKg = data.volumetricWeightKg;
          chargeableKg = data.chargeableWeightKg;
          priceDisplay = data.priceDisplay || '';
          serviceTiers = Array.isArray(data.serviceTiers) ? data.serviceTiers : [];
        }
      }
    } catch (_) {}
  }

  summaryBox.innerHTML = `
    <div class="summary-row"><span>Freight Corridor</span><strong>${escapeHtml(origin)} ➔ ${escapeHtml(dest)}</strong></div>
    <div class="summary-row"><span>Cargo Type</span><strong>${escapeHtml(cargoType)}</strong></div>
    <div class="summary-row"><span>Handling &amp; Mode</span><strong>${escapeHtml(handlingReq)} • ${escapeHtml(incoterms)}</strong></div>
    <div class="summary-row"><span>Pallet / Unit Qty &amp; Size</span><strong>${qty} × (${length}×${width}×${height} cm)</strong></div>
    <div class="summary-row"><span>Total Cubic Volume (CBM)</span><strong>${totalVolumeCbm} m³</strong></div>
    <div class="summary-row"><span>Actual Gross Weight</span><strong>${weight} ${escapeHtml(unit)} (${actualKg} kg)</strong></div>
    <div class="summary-row"><span>Air Freight Volumetric Weight</span><strong>${volumetricKg} kg</strong></div>
    <div class="summary-row"><span>Estimated Chargeable Freight Weight</span><strong>${chargeableKg} kg</strong></div>
    ${priceDisplay ? `<div class="summary-row total"><span>Estimated Commercial Freight Tariff</span><strong style="color:var(--primary-red);font-size:16px;">${escapeHtml(priceDisplay)}</strong></div>` : ''}
  `;

  const tierListEl = document.getElementById('bulkAvailableServicesList');
  if (tierListEl && serviceTiers.length > 0) {
    tierListEl.innerHTML = renderServiceTierCardsHtml(serviceTiers, 'bulkIncoterms');
  }
}

async function submitBulkServiceForm() {
  if (appState.isSubmittingBulk) return;

  const fields = {
    companyName: document.getElementById('bulkCompanyName'),
    contactPerson: document.getElementById('bulkContactPerson'),
    email: document.getElementById('bulkEmail'),
    phone: document.getElementById('bulkPhone'),
    originCountry: document.getElementById('bulkOriginCountry'),
    destCountry: document.getElementById('bulkDestCountry'),
    pickupAddress: document.getElementById('bulkPickupAddress'),
    deliveryAddress: document.getElementById('bulkDeliveryAddress'),
    palletQty: document.getElementById('bulkPalletQty'),
    totalWeight: document.getElementById('bulkTotalWeight'),
    weightUnit: document.getElementById('bulkWeightUnit'),
    length: document.getElementById('bulkLength'),
    width: document.getElementById('bulkWidth'),
    height: document.getElementById('bulkHeight'),
    cargoType: document.getElementById('bulkCargoType'),
    handlingReq: document.getElementById('bulkHandlingReq'),
    incoterms: document.getElementById('bulkIncoterms'),
    pickupDate: document.getElementById('bulkPickupDate'),
    specialNotes: document.getElementById('bulkSpecialNotes')
  };

  const errorBox = document.getElementById('bulkFormError');
  const confirmBox = document.getElementById('bulkConfirmationBox');
  const submitBtn = document.getElementById('bulkSubmitBtn');

  Object.values(fields).forEach(el => {
    if (el) {
      el.classList.remove('has-field-error');
      el.removeAttribute('aria-invalid');
    }
  });

  const failValidation = (fieldEl, msg) => {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = msg;
    }
    if (confirmBox) confirmBox.hidden = true;
    if (fieldEl) {
      fieldEl.classList.add('has-field-error');
      fieldEl.setAttribute('aria-invalid', 'true');
      fieldEl.focus();
    }
  };

  const companyName = (fields.companyName?.value || '').trim();
  const contactPerson = (fields.contactPerson?.value || '').trim();
  const email = (fields.email?.value || '').trim();
  const phone = (fields.phone?.value || '').trim();
  const originCountry = (fields.originCountry?.value || '').trim();
  const destCountry = (fields.destCountry?.value || '').trim();
  const pickupAddress = (fields.pickupAddress?.value || '').trim();
  const deliveryAddress = (fields.deliveryAddress?.value || '').trim();
  const palletQty = parseInt(fields.palletQty?.value || '', 10);
  const totalWeight = parseFloat(fields.totalWeight?.value || '');
  const weightUnit = (fields.weightUnit?.value || 'kg').trim().toLowerCase();
  const length = parseFloat(fields.length?.value || '');
  const width = parseFloat(fields.width?.value || '');
  const height = parseFloat(fields.height?.value || '');
  const cargoType = (fields.cargoType?.value || '').trim();
  const handlingReq = (fields.handlingReq?.value || '').trim();
  const incoterms = (fields.incoterms?.value || '').trim();
  const pickupDate = (fields.pickupDate?.value || '').trim();
  const specialNotes = (fields.specialNotes?.value || '').trim();

  if (!companyName) return failValidation(fields.companyName, 'Please enter your Business or Company Name.');
  if (!contactPerson) return failValidation(fields.contactPerson, 'Please enter the Business Contact Person.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return failValidation(fields.email, 'Please enter a valid business contact email address.');
  if (phone.replace(/\D/g, '').length < 7) return failValidation(fields.phone, 'Please enter a valid business phone number (at least 7 digits).');
  if (!originCountry) return failValidation(fields.originCountry, 'Please enter the shipment origin country.');
  if (!destCountry) return failValidation(fields.destCountry, 'Please enter the shipment destination country.');
  if (!pickupAddress) return failValidation(fields.pickupAddress, 'Please enter the origin pickup warehouse or factory address.');
  if (!deliveryAddress) return failValidation(fields.deliveryAddress, 'Please enter the destination consignee or facility address.');
  if (!Number.isFinite(palletQty) || palletQty < 1) return failValidation(fields.palletQty, 'Cargo or pallet quantity must be at least 1.');
  if (!Number.isFinite(totalWeight) || totalWeight <= 0) return failValidation(fields.totalWeight, 'Total shipment weight must be a positive number greater than 0.');
  if (!Number.isFinite(length) || length <= 0) return failValidation(fields.length, 'Unit/pallet length (cm) must be greater than 0.');
  if (!Number.isFinite(width) || width <= 0) return failValidation(fields.width, 'Unit/pallet width (cm) must be greater than 0.');
  if (!Number.isFinite(height) || height <= 0) return failValidation(fields.height, 'Unit/pallet height (cm) must be greater than 0.');

  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  appState.isSubmittingBulk = true;
  const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Freight Quotation...</span>';
  }

  try {
    const response = await fetch('/api/service-enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceType: 'bulk',
        companyName,
        contactPerson,
        email,
        phone,
        originCountry,
        destCountry,
        pickupAddress,
        deliveryAddress,
        palletQty,
        totalWeight,
        weightUnit,
        length,
        width,
        height,
        cargoType,
        handlingReq,
        incoterms,
        pickupDate,
        specialNotes
      })
    });

    const data = await response.json().catch(() => null);
    if (!response.ok || !data || !data.ok) {
      const serverErr = (data && data.error) || `Server returned status ${response.status}. Please check your inputs and try again.`;
      failValidation(null, serverErr);
      return;
    }

    const rec = data.enquiry;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Bulk &amp; Commercial Freight Enquiry Recorded — Reference: ${escapeHtml(rec.enquiryId)}</strong>
          <p style="margin-top:6px;">
            Company <b>${escapeHtml(rec.companyName)}</b> (${escapeHtml(rec.contactPerson)} • ${escapeHtml(rec.email)}) —
            <b>${rec.palletQty} pallet/cargo unit(s)</b> (${escapeHtml(rec.cargoType)}) from <b>${escapeHtml(rec.originCountry)}</b> (${escapeHtml(rec.pickupAddress)})
            to <b>${escapeHtml(rec.destCountry)}</b> (${escapeHtml(rec.deliveryAddress)}) under <b>${escapeHtml(rec.incoterms)}</b>.
          </p>
          <p style="margin-top:6px;">
            Total Volume: <b>${rec.totalVolumeCbm} CBM</b> • Chargeable Weight: <b>${rec.chargeableWeightKg} kg</b> (Actual: ${rec.actualWeightKg} kg • Volumetric: ${rec.volumetricWeightKg} kg)${rec.priceDisplay ? ` • Estimated Commercial Freight Tariff: <b style="color:var(--primary-red);">${escapeHtml(rec.priceDisplay)}</b>` : ''}.
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Bulk freight enquiry ${rec.enquiryId} saved!`);
    broadcastCustomerActivity({
      action: 'service_enquiry',
      ref: rec.enquiryId,
      customer: rec.contactPerson || rec.companyName,
      route: `${rec.originCountry} ➔ ${rec.destCountry}`,
      details: `Bulk Cargo Freight (${rec.chargeableWeightKg} kg)`
    });
  } catch (err) {
    failValidation(null, 'Unable to reach the server to submit your Bulk & Commercial quotation request. Your entered details have been preserved—please try again.');
  } finally {
    appState.isSubmittingBulk = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalBtnHtml;
    }
  }
}

function renderDedicatedTrackPage() {
  const params = new URLSearchParams(window.location.search);
  const awbParam = (params.get('awb') || '').trim();
  const input = document.getElementById('trackingInput');
  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) {
    shareInput.value = getShareablePageUrl();
    if (!shareInput.dataset.copyBound) {
      shareInput.dataset.copyBound = '1';
      shareInput.title = 'Click to select & copy link';
      shareInput.addEventListener('click', () => {
        shareCurrentPageLink();
      });
    }
  }

  if (input && awbParam) {
    input.value = awbParam;
  }
  if (awbParam) {
    lookupTrackingStatus(awbParam);
  }
  loadCustomerQuickTrackStrip(awbParam);
}

async function loadCustomerQuickTrackStrip(activeAwb) {
  const strip = document.getElementById('customerQuickTrackStrip');
  const user = getStoredAuthUser();
  if (!strip || !user || (!user.email && !user.id)) return;

  try {
    const qs = new URLSearchParams();
    if (user.email) qs.set('email', user.email);
    if (user.id) qs.set('userId', user.id);
    const resp = await fetch(`/api/customer/shipments?${qs.toString()}`);
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok || !Array.isArray(data.shipments) || data.shipments.length === 0) {
      strip.hidden = true;
      return;
    }

    const chipsHtml = data.shipments.slice(0, 8).map(s => {
      const trk = s.trackingNo || '';
      const isSelected = activeAwb && trk.toUpperCase() === activeAwb.toUpperCase();
      return `
        <button type="button" class="track-chip-btn${isSelected ? ' active' : ''}" onclick="selectQuickTrackAwb('${escapeHtml(trk)}')">
          <strong>${escapeHtml(trk)}</strong>
          <span>${escapeHtml(s.toCountry || 'International')} • ${escapeHtml(s.status || 'Booked')}</span>
        </button>
      `;
    }).join('');

    strip.innerHTML = `
      <div class="track-strip-head">
        <span>Your Linked Shipments (${data.shipments.length}) — click to view live tracking:</span>
        <a href="/account" class="track-strip-portal-link">Open Customer Portal →</a>
      </div>
      <div class="track-chip-list">${chipsHtml}</div>
    `;
    strip.hidden = false;

    // Auto-load the latest shipment if no AWB was passed in URL
    if (!activeAwb && data.shipments[0]?.trackingNo) {
      selectQuickTrackAwb(data.shipments[0].trackingNo);
    }
  } catch (_) {
    // Non-blocking
  }
}

function selectQuickTrackAwb(awb) {
  const input = document.getElementById('trackingInput');
  if (input) input.value = awb;
  document.querySelectorAll('#customerQuickTrackStrip .track-chip-btn').forEach(btn => {
    const code = btn.querySelector('strong')?.textContent || '';
    btn.classList.toggle('active', code.toUpperCase() === String(awb).toUpperCase());
  });
  lookupTrackingStatus(awb);
}

async function lookupTrackingStatus(optionalAwb) {
  const input = document.getElementById('trackingInput');
  const awb = (optionalAwb !== undefined ? String(optionalAwb) : (input ? input.value : '')).trim();
  const statusContainer = document.getElementById('trackResultContainer');
  const errorBox = document.getElementById('trackErrorBox');
  const detailsBox = document.getElementById('trackDetailsContent');
  const apiBanner = document.getElementById('trackApiBanner');
  const apiBannerTitle = document.getElementById('trackApiBannerTitle');
  const apiBannerText = document.getElementById('trackApiBannerText');
  const badgeEl = document.getElementById('trackRecordTypeBadge');

  if (!awb || awb.length < 4 || !/^[A-Za-z0-9\-]+$/.test(awb)) {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = 'Please enter a valid Airway Bill (AWB) or Trisys Reference Number (at least 4 alphanumeric characters, e.g. TRISYS-PKP-123456).';
    }
    if (detailsBox) detailsBox.hidden = true;
    if (input) input.focus();
    return;
  }

  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  const normalizedAwb = awb.toUpperCase();
  const currentPath = window.location.pathname || '/track';
  window.history.replaceState({}, '', `${currentPath}?awb=${encodeURIComponent(normalizedAwb)}`);
  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) {
    shareInput.value = getShareablePageUrl();
    if (!shareInput.dataset.copyBound) {
      shareInput.dataset.copyBound = '1';
      shareInput.title = 'Click to select & copy link';
      shareInput.addEventListener('click', () => {
        shareCurrentPageLink();
      });
    }
  }

  const awbDisplay = document.getElementById('trackAwbNumber');
  if (awbDisplay) awbDisplay.textContent = normalizedAwb;
  if (statusContainer) statusContainer.hidden = false;

  if (detailsBox) {
    detailsBox.hidden = false;
    detailsBox.innerHTML = `<p style="color:var(--slate-600); font-size:0.92rem;">Querying tracking database for <strong>${escapeHtml(normalizedAwb)}</strong>...</p>`;
  }

  try {
    const res = await fetch(`/api/track?awb=${encodeURIComponent(normalizedAwb)}`);
    const data = await res.json().catch(() => null);

    if (!res.ok || !data || !data.ok) {
      if (detailsBox) detailsBox.hidden = true;
      if (errorBox) {
        errorBox.hidden = false;
        errorBox.textContent = (data && data.error) || `Unable to retrieve tracking information (status ${res.status}).`;
      }
      return;
    }

    if (data.found) {
      if (badgeEl) badgeEl.textContent = data.recordType || 'Verified Shipment Record';
      const events = Array.isArray(data.events) ? data.events : [];
      if (detailsBox) {
        detailsBox.hidden = false;
        detailsBox.innerHTML = `
          <div class="pickup-order-summary" style="margin-bottom:16px;">
            <div class="summary-row"><span>Tracking / Reference ID</span><strong>${escapeHtml(data.awb)}</strong></div>
            <div class="summary-row"><span>Record Type</span><strong>${escapeHtml(data.recordType || 'Shipment')}</strong></div>
            <div class="summary-row"><span>Current Status</span><strong style="color:var(--primary-red);">${escapeHtml(data.status || 'Pending')}</strong></div>
            <div class="summary-row"><span>Origin ➔ Destination</span><strong>${escapeHtml(data.originCountry || 'India')} ➔ ${escapeHtml(data.destCountry || 'International')}</strong></div>
            <div class="summary-row"><span>Package &amp; Weight</span><strong>${escapeHtml(String(data.packageType || 'Document'))} • ${escapeHtml(String(data.weight || '1'))} ${escapeHtml(data.weightUnit || 'kg')}${data.chargeableWeightKg ? ` (Chargeable: ${escapeHtml(String(data.chargeableWeightKg))} kg)` : ''}</strong></div>
            ${data.pickupDate ? `<div class="summary-row"><span>Scheduled Pickup Slot</span><strong>${escapeHtml(data.pickupDate)} • ${escapeHtml(data.pickupTimeSlot || '')}</strong></div>` : ''}
            ${data.pickupAddress ? `<div class="summary-row"><span>Pickup Location</span><strong>${escapeHtml(data.pickupAddress)}</strong></div>` : ''}
            <div class="summary-row"><span>Estimated Delivery / Service</span><strong>${escapeHtml(data.estimatedDelivery || 'Subject to carrier uplift')}</strong></div>
          </div>
          ${events.length ? `
            <h4 style="font-size:14px; font-weight:700; color:var(--slate-900); margin-bottom:10px;">Recorded Activity Timeline</h4>
            <div style="display:flex; flex-direction:column; gap:10px;">
              ${events.map(ev => `
                <div style="padding:12px 14px; border-left:3px solid var(--primary-red); background:#f8fafc; border-radius:0 10px 10px 0;">
                  <div style="display:flex; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:12px; color:var(--slate-500);">
                    <span>${escapeHtml(ev.timestamp ? new Date(ev.timestamp).toLocaleString() : 'Recorded')}</span>
                    <span>${escapeHtml(ev.location || '')}</span>
                  </div>
                  <strong style="display:block; color:var(--slate-900); margin-top:3px; font-size:13.5px;">${escapeHtml(ev.status || '')}</strong>
                  <p style="margin:4px 0 0; font-size:13px; color:var(--slate-700);">${escapeHtml(ev.description || '')}</p>
                </div>
              `).join('')}
            </div>
          ` : ''}
        `;
      }
      if (apiBanner) {
        apiBanner.style.background = '#f0fdf4';
        apiBanner.style.borderColor = '#bbf7d0';
      }
      if (apiBannerTitle) {
        apiBannerTitle.style.color = '#15803d';
        apiBannerTitle.textContent = 'Verified Shipment Record Found';
      }
      if (apiBannerText) {
        apiBannerText.textContent = `Showing real-time stored details and scan milestones for ${normalizedAwb} from the Trisys Express backend database.`;
      }
      showToast(`Tracking details loaded for ${normalizedAwb}`);
    } else {
      if (badgeEl) badgeEl.textContent = 'Shipment Tracking Lookup';
      if (detailsBox) {
        detailsBox.hidden = false;
        detailsBox.innerHTML = `
          <div class="pickup-order-summary">
            <div class="summary-row"><span>Queried Reference / AWB</span><strong>${escapeHtml(normalizedAwb)}</strong></div>
            <div class="summary-row"><span>Database Match</span><strong>No matching shipment, pickup (TRISYS-PKP-*), or quote (TRISYS-QTE-*) found</strong></div>
            <div class="summary-row"><span>Tracking Database Status</span><strong style="color:#15803d;">Connected &amp; Online</strong></div>
          </div>
        `;
      }
      if (apiBanner) {
        apiBanner.style.background = '#fff5f5';
        apiBanner.style.borderColor = '#fecaca';
      }
      if (apiBannerTitle) {
        apiBannerTitle.style.color = 'var(--primary-red)';
        apiBannerTitle.textContent = 'No Matching Shipment Found';
      }
      if (apiBannerText) {
        apiBannerText.textContent = data.message || `No shipment or pickup record was found for '${normalizedAwb}'. Please check your tracking number or try TRX123456789.`;
      }
    }
  } catch (_) {
    if (detailsBox) detailsBox.hidden = true;
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = 'Unable to reach the tracking server. Please check your connection and try again.';
    }
  }
}

function renderDedicatedPickupPage() {
  const params = new URLSearchParams(window.location.search);
  const weight = params.get('weight') || appState.weight || '1';
  const unit = params.get('unit') || appState.weightUnit || 'kg';
  const pkg = (params.get('type') || params.get('pkg') || appState.selectedPackage || 'document').toLowerCase();
  const pkgLabel = (PACKAGE_TYPE_CONFIG[pkg] && PACKAGE_TYPE_CONFIG[pkg].label) || 'Document';

  const originInput = document.getElementById('pickupOriginCountry');
  const destInput = document.getElementById('pickupDestCountry');
  if (originInput && !originInput.dataset.userEdited) {
    originInput.value = appState.fromCountry.name;
  }
  if (destInput && !destInput.dataset.userEdited) {
    destInput.value = appState.toCountry.name;
  }

  const pkgSelect = document.getElementById('pickupPackageType');
  if (pkgSelect && ['document', 'parcel', 'medicine', 'ecommerce', 'bulk', 'other'].includes(pkg)) {
    pkgSelect.value = pkg;
  }

  const weightInputEl = document.getElementById('pickupWeightInput');
  if (weightInputEl && !weightInputEl.dataset.userEdited) {
    weightInputEl.value = String(weight);
  }

  const unitSelectEl = document.getElementById('pickupWeightUnit');
  if (unitSelectEl && !unitSelectEl.dataset.userEdited && (unit === 'kg' || unit === 'lb')) {
    unitSelectEl.value = unit;
  }

  const weightField = document.getElementById('pickupWeightDisplay');
  if (weightField) {
    weightField.value = `${weight} ${unit}`;
  }

  const dateEl = document.getElementById('pickupDate');
  if (dateEl && !dateEl.value) {
    const todayIso = new Date().toISOString().split('T')[0];
    dateEl.value = todayIso;
    dateEl.min = todayIso;
  }

  const summaryEl = document.getElementById('pickupOrderSummary');
  if (summaryEl) {
    const numW = parseFloat(weight) || 1;
    const actualKg = unit === 'lb' ? +(numW * 0.453592).toFixed(2) : +numW.toFixed(2);
    summaryEl.innerHTML = `
      <div class="summary-row"><span>Origin Country</span><strong>${escapeHtml(appState.fromCountry.name)} (${escapeHtml(appState.fromCountry.code)})</strong></div>
      <div class="summary-row"><span>Destination Country</span><strong>${escapeHtml(appState.toCountry.name)} (${escapeHtml(appState.toCountry.code)})</strong></div>
      <div class="summary-row"><span>Package Type</span><strong>${escapeHtml(pkgLabel)} (${escapeHtml(pkg)})</strong></div>
      <div class="summary-row"><span>Weight &amp; Unit</span><strong>${escapeHtml(String(weight))} ${escapeHtml(unit)} (${actualKg} kg)</strong></div>
    `;
  }
  syncUrlWithCurrentForm();
}

function syncPickupFieldsToState() {
  const originInput = document.getElementById('pickupOriginCountry');
  const destInput = document.getElementById('pickupDestCountry');
  const pkgSelect = document.getElementById('pickupPackageType');
  const weightInputEl = document.getElementById('pickupWeightInput');
  const unitSelectEl = document.getElementById('pickupWeightUnit');

  if (originInput && originInput.value.trim()) {
    originInput.dataset.userEdited = 'true';
    const foundFrom = findCountryByNameOrCode(originInput.value.trim());
    if (foundFrom) {
      appState.fromCountry = { code: foundFrom.code, name: foundFrom.name, flagSvg: getFlagSvg(foundFrom.code) };
    } else {
      appState.fromCountry = { code: 'IN', name: originInput.value.trim(), flagSvg: getFlagSvg('IN') };
    }
  }
  if (destInput && destInput.value.trim()) {
    destInput.dataset.userEdited = 'true';
    const foundTo = findCountryByNameOrCode(destInput.value.trim());
    if (foundTo) {
      appState.toCountry = { code: foundTo.code, name: foundTo.name, flagSvg: getFlagSvg(foundTo.code) };
    } else {
      appState.toCountry = { code: 'GB', name: destInput.value.trim(), flagSvg: getFlagSvg('GB') };
    }
  }
  if (pkgSelect && pkgSelect.value) {
    appState.selectedPackage = pkgSelect.value;
    appState.packageType = pkgSelect.value;
  }
  if (weightInputEl && parseFloat(weightInputEl.value) > 0) {
    weightInputEl.dataset.userEdited = 'true';
    appState.weight = String(parseFloat(weightInputEl.value));
  }
  if (unitSelectEl && (unitSelectEl.value === 'kg' || unitSelectEl.value === 'lb')) {
    unitSelectEl.dataset.userEdited = 'true';
    appState.weightUnit = unitSelectEl.value;
  }

  const pkg = (appState.selectedPackage || 'document').toLowerCase();
  const pkgLabel = (PACKAGE_TYPE_CONFIG[pkg] && PACKAGE_TYPE_CONFIG[pkg].label) || 'Document';
  const weight = appState.weight || '1';
  const unit = appState.weightUnit || 'kg';
  const numW = parseFloat(weight) || 1;
  const actualKg = unit === 'lb' ? +(numW * 0.453592).toFixed(2) : +numW.toFixed(2);

  const weightField = document.getElementById('pickupWeightDisplay');
  if (weightField) weightField.value = `${weight} ${unit}`;

  const summaryEl = document.getElementById('pickupOrderSummary');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="summary-row"><span>Origin Country</span><strong>${escapeHtml(appState.fromCountry.name)} (${escapeHtml(appState.fromCountry.code)})</strong></div>
      <div class="summary-row"><span>Destination Country</span><strong>${escapeHtml(appState.toCountry.name)} (${escapeHtml(appState.toCountry.code)})</strong></div>
      <div class="summary-row"><span>Package Type</span><strong>${escapeHtml(pkgLabel)} (${escapeHtml(pkg)})</strong></div>
      <div class="summary-row"><span>Weight &amp; Unit</span><strong>${escapeHtml(String(weight))} ${escapeHtml(unit)} (${actualKg} kg)</strong></div>
    `;
  }
  syncUrlWithCurrentForm();
}

async function submitDedicatedPickupForm() {
  if (appState.isSubmittingPickup) return;

  const nameEl = document.getElementById('senderName');
  const phoneEl = document.getElementById('senderPhone');
  const emailEl = document.getElementById('senderEmail');
  const addressEl = document.getElementById('pickupAddress');
  const originEl = document.getElementById('pickupOriginCountry');
  const destEl = document.getElementById('pickupDestCountry');
  const dateEl = document.getElementById('pickupDate');
  const slotEl = document.getElementById('pickupSlot');
  const pkgEl = document.getElementById('pickupPackageType');
  const weightEl = document.getElementById('pickupWeightInput');
  const unitEl = document.getElementById('pickupWeightUnit');
  const notesEl = document.getElementById('pickupSpecialInstructions');
  const errorBox = document.getElementById('pickupFormError');
  const confirmBox = document.getElementById('pickupConfirmationBox');
  const submitBtn = document.getElementById('pickupSubmitBtn');

  [nameEl, phoneEl, emailEl, addressEl, originEl, destEl, dateEl, slotEl, weightEl].forEach(el => {
    if (el) el.classList.remove('has-field-error');
  });

  const fail = (el, msg) => {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = msg;
    }
    if (confirmBox) confirmBox.hidden = true;
    if (el) {
      el.classList.add('has-field-error');
      el.focus();
    }
  };

  const senderName = (nameEl?.value || '').trim();
  const senderPhone = (phoneEl?.value || '').trim();
  const senderEmail = (emailEl?.value || '').trim();
  const pickupAddress = (addressEl?.value || '').trim();
  const originCountry = (originEl?.value || appState.fromCountry.name || 'India').trim();
  const destCountry = (destEl?.value || appState.toCountry.name || 'United Kingdom').trim();
  const pickupDate = (dateEl?.value || '').trim();
  const pickupTimeSlot = (slotEl?.value || '').trim();
  const packageType = (pkgEl?.value || appState.selectedPackage || 'document').trim().toLowerCase();
  const weightVal = parseFloat(weightEl ? weightEl.value : appState.weight);
  const weightUnit = (unitEl?.value || appState.weightUnit || 'kg').trim().toLowerCase();
  const specialInstructions = (notesEl?.value || '').trim();

  if (!senderName) return fail(nameEl, 'Please enter the Sender Full Name.');
  if (senderPhone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid mobile or WhatsApp contact number (at least 7 digits).');
  if (senderEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(senderEmail)) return fail(emailEl, 'Please enter a valid sender email address (or leave optional email blank).');
  if (!pickupAddress || pickupAddress.length < 5) return fail(addressEl, 'Please enter a complete pickup address including street, city, and PIN/postal code.');
  if (!originCountry) return fail(originEl, 'Please enter the origin country.');
  if (!destCountry) return fail(destEl, 'Please enter the destination country.');
  if (originCountry.toLowerCase() === destCountry.toLowerCase()) return fail(destEl, `Origin and destination cannot both be ${originCountry}.`);
  if (!pickupDate) return fail(dateEl, 'Please select a preferred pickup date.');
  if (!pickupTimeSlot) return fail(slotEl, 'Please select a preferred pickup time slot.');
  if (!Number.isFinite(weightVal) || weightVal <= 0) return fail(weightEl, 'Please enter a valid positive package weight greater than 0.');

  const actualKg = weightUnit === 'lb' ? +(weightVal * 0.453592).toFixed(2) : weightVal;
  const maxKg = PACKAGE_WEIGHT_LIMITS_KG[packageType] || 70;
  if (actualKg > maxKg) {
    return fail(weightEl, `Selected package type supports up to ${maxKg} kg. Your entered weight (${actualKg} kg) exceeds this limit.`);
  }

  if (errorBox) {
    errorBox.hidden = true;
    errorBox.textContent = '';
  }

  syncPickupFieldsToState();

  appState.isSubmittingPickup = true;
  const origBtn = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Scheduling Pickup Request...</span>';
  }

  try {
    const res = await fetch('/api/pickups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderName,
        senderPhone,
        senderEmail,
        pickupAddress,
        originCountry,
        destCountry,
        pickupDate,
        pickupTimeSlot,
        packageType,
        weight: weightVal,
        weightUnit,
        specialInstructions
      })
    });

    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Server returned status ${res.status}. Pickup request could not be saved.`);
    }

    const pkp = data.pickup;
    const statusRefInput = document.getElementById('pickupStatusRefInput');
    if (statusRefInput) statusRefInput.value = pkp.pickupRef;

    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner" style="margin-top:14px;">
          <strong>Doorstep Pickup Request Scheduled — Reference: ${escapeHtml(pkp.pickupRef)}</strong>
          <p style="margin-top:6px;">
            Sender <b>${escapeHtml(pkp.senderName)}</b> (${escapeHtml(pkp.senderPhone)}) at <b>${escapeHtml(pkp.pickupAddress)}</b> —
            Scheduled for <b>${escapeHtml(pkp.pickupDate)}</b> (${escapeHtml(pkp.pickupTimeSlot)}).
          </p>
          <p style="margin-top:6px;">
            Route: <b>${escapeHtml(pkp.originCountry)} ➔ ${escapeHtml(pkp.destCountry)}</b> • Package: <b>${escapeHtml(pkp.packageTypeLabel)}</b> (${pkp.weight} ${escapeHtml(pkp.weightUnit)}, chargeable ${pkp.chargeableWeightKg} kg) • Status: <b>${escapeHtml(pkp.status)}</b>.
          </p>
          <div style="display:flex; gap:10px; flex-wrap:wrap; margin-top:10px;">
            <a href="/track?awb=${encodeURIComponent(pkp.pickupRef)}" class="btn btn-primary btn-sm">Track Pickup Reference (${escapeHtml(pkp.pickupRef)}) →</a>
            <button type="button" class="btn btn-outline btn-sm" onclick="lookupPickupRequestStatus('${escapeHtml(pkp.pickupRef)}')">View Pickup Status in Sidebar</button>
          </div>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Pickup request ${pkp.pickupRef} scheduled!`);
    broadcastCustomerActivity({
      action: 'pickup_booked',
      ref: pkp.pickupRef,
      customer: pkp.senderName,
      route: `${pkp.originCountry} ➔ ${pkp.destCountry}`,
      details: `${pkp.packageTypeLabel} (${pkp.weight} ${pkp.weightUnit})`
    });
  } catch (_) {
    fail(null, 'Unable to reach the backend server to schedule your pickup. Please try again.');
  } finally {
    appState.isSubmittingPickup = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtn;
    }
  }
}

async function lookupPickupRequestStatus(optionalRef) {
  const refInput = document.getElementById('pickupStatusRefInput');
  const errEl = document.getElementById('pickupStatusError');
  const resBox = document.getElementById('pickupStatusResultBox');
  const ref = (optionalRef !== undefined ? String(optionalRef) : (refInput ? refInput.value : '')).trim().toUpperCase();

  if (!ref) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Please enter a valid Pickup Reference ID (e.g. TRISYS-PKP-XXXXXX).';
    }
    if (resBox) resBox.hidden = true;
    return;
  }

  if (errEl) {
    errEl.hidden = true;
    errEl.textContent = '';
  }

  try {
    const res = await fetch(`/api/pickups/status?ref=${encodeURIComponent(ref)}`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data || !data.ok) {
      if (resBox) resBox.hidden = true;
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = (data && data.error) || 'Pickup reference not found.';
      }
      return;
    }
    const p = data.pickup;
    if (resBox) {
      resBox.hidden = false;
      resBox.innerHTML = `
        <div class="pickup-order-summary" style="font-size:12.5px;">
          <div class="summary-row"><span>Reference ID</span><strong>${escapeHtml(p.pickupRef)}</strong></div>
          <div class="summary-row"><span>Status</span><strong style="color:var(--primary-red);">${escapeHtml(p.status)}</strong></div>
          <div class="summary-row"><span>Sender</span><strong>${escapeHtml(p.senderName)} (${escapeHtml(p.senderPhone)})</strong></div>
          <div class="summary-row"><span>Pickup Slot</span><strong>${escapeHtml(p.pickupDate)} • ${escapeHtml(p.pickupTimeSlot)}</strong></div>
          <div class="summary-row"><span>Corridor</span><strong>${escapeHtml(p.originCountry)} ➔ ${escapeHtml(p.destCountry)} (${escapeHtml(p.packageTypeLabel)}, ${p.weight} ${escapeHtml(p.weightUnit)})</strong></div>
        </div>
      `;
    }
  } catch (_) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Unable to query pickup status right now.';
    }
  }
}

const RATES_PACKAGE_RULES_UI = {
  document: {
    title: 'Document Courier Rules:',
    note: 'Non-negotiable documents, contracts, academic transcripts & certificates up to 5 kg (11 lb) per envelope.',
    showDimensions: false
  },
  parcel: {
    title: 'Parcel Shipping Rules:',
    note: 'Personal gifts, excess baggage & commercial samples up to 70 kg (154 lb) per piece. Volumetric divisor: L × W × H (cm) ÷ 5000.',
    showDimensions: true
  },
  medicine: {
    title: 'Medicine Courier Compliance:',
    note: "Prescription & OTC pharmaceuticals up to 90-day personal supply (max 70 kg). Requires valid Doctor's Prescription & Pharmacy Invoice.",
    showDimensions: true
  },
  ecommerce: {
    title: 'E-commerce Logistics Rules:',
    note: 'Cross-border D2C store parcels & CSB-V commercial exports up to 70 kg per parcel. Volumetric divisor: L × W × H (cm) ÷ 5000.',
    showDimensions: true
  },
  bulk: {
    title: 'Bulk & Commercial Cargo Rules:',
    note: 'Palletized commercial freight, skids & master cartons up to 5,000 kg. Air cargo volumetric divisor: L × W × H (cm) ÷ 6000.',
    showDimensions: true
  },
  other: {
    title: 'Specialized Cargo Rules:',
    note: 'Fragile, oversized, or custom-classified consignments up to 100 kg. Volumetric divisor: L × W × H (cm) ÷ 5000.',
    showDimensions: true
  }
};

function updateRatesPackageContextUI(pkgType) {
  const bar = document.getElementById('ratesPackageContextBar');
  const titleEl = document.getElementById('ratesPkgRuleTitle');
  const textEl = document.getElementById('ratesPkgRuleText');
  const dimGroup = document.getElementById('ratesDimensionsGroup');
  if (!bar) return;

  const info = RATES_PACKAGE_RULES_UI[pkgType] || RATES_PACKAGE_RULES_UI.document;
  bar.hidden = false;
  if (titleEl) titleEl.textContent = info.title;
  if (textEl) textEl.textContent = info.note;
  if (dimGroup) dimGroup.hidden = !info.showDimensions;
}

async function handleUpdateRatesParameters() {
  if (appState.isUpdatingRates) return;

  const check = validateQuoteInputs();
  if (!check.valid) {
    setQuoteInlineError(check.error);
    const weightInput = document.getElementById('weightInput');
    if (weightInput) weightInput.focus();
    return;
  }

  const pkgType = normalizePackageTypeId(appState.selectedPackage || appState.packageType || 'document');
  const svcCheck = validateServiceSpecificQuoteFields(pkgType);
  if (!svcCheck.valid) {
    setQuoteInlineError(svcCheck.error);
    if (svcCheck.focusEl && typeof svcCheck.focusEl.focus === 'function') {
      svcCheck.focusEl.focus();
    }
    return;
  }

  setQuoteInlineError('');
  appState.isUpdatingRates = true;
  const updateBtn = document.getElementById('updateRatesBtn');
  const origBtnHtml = updateBtn ? updateBtn.innerHTML : '';
  if (updateBtn) {
    updateBtn.disabled = true;
    updateBtn.innerHTML = '<span>Updating Quote...</span>';
  }

  try {
    await renderDedicatedRatesPage(true);
    await updateInlineServiceLiveRateBanner();
    showToast('Rate query parameters updated!');
  } finally {
    appState.isUpdatingRates = false;
    if (updateBtn) {
      updateBtn.disabled = false;
      updateBtn.innerHTML = origBtnHtml;
    }
  }
}

async function renderDedicatedRatesPage(fromUserAction = false) {
  const weightInput = document.getElementById('weightInput');
  const rawVal = weightInput ? String(weightInput.value).trim() : String(appState.weight || '1').trim();
  const parsedWeight = parseFloat(rawVal);
  const weight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : (parseFloat(appState.weight) > 0 ? parseFloat(appState.weight) : 1);
  const unit = appState.weightUnit || 'kg';
  const pkgType = (appState.selectedPackage || appState.packageType || 'document').toLowerCase();
  const pkgLabel = (PACKAGE_TYPE_CONFIG[pkgType] && PACKAGE_TYPE_CONFIG[pkgType].label) || 'Document';

  updateRatesPackageContextUI(pkgType);

  const check = validateQuoteInputs();
  const errEl = document.getElementById('ratesFormError');
  if (!check.valid) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = check.error;
    }
    return;
  }
  if (errEl && !fromUserAction) {
    errEl.hidden = true;
    errEl.textContent = '';
  }

  syncUrlWithCurrentForm();

  // Update action links on the Rates page to carry current parameters
  const targetServiceRoute = SERVICE_ROUTE_MAP[pkgType] || '/quote';
  document.querySelectorAll('.js-open-quote-with-params').forEach(link => {
    link.href = buildQuoteUrl(targetServiceRoute);
  });
  document.querySelectorAll('.js-proceed-pickup-link').forEach(link => {
    link.href = buildQuoteUrl('/schedule-pickup');
  });

  const actualKg = unit === 'lb' ? +(weight * 0.453592).toFixed(2) : +weight.toFixed(2);
  const actualLb = unit === 'lb' ? +weight.toFixed(2) : +(weight * 2.20462).toFixed(2);

  const summaryEl = document.getElementById('ratesQuerySummary');
  if (summaryEl) {
    summaryEl.innerHTML = `
      <div class="summary-row"><span>Origin Country</span><strong>${escapeHtml(appState.fromCountry.name)} (${escapeHtml(appState.fromCountry.code)})</strong></div>
      <div class="summary-row"><span>Destination Country</span><strong>${escapeHtml(appState.toCountry.name)} (${escapeHtml(appState.toCountry.code)})</strong></div>
      <div class="summary-row"><span>Package Type</span><strong>${escapeHtml(pkgLabel)} (${escapeHtml(pkgType)})</strong></div>
      <div class="summary-row"><span>Entered Weight &amp; Unit</span><strong>${escapeHtml(String(weight))} ${escapeHtml(unit)} (${actualKg} kg / ${actualLb} lb)</strong></div>
    `;
  }

  // Query backend /api/rates for verified service tiers & chargeable weight calculation
  const tiersContainer = document.getElementById('ratesServiceTiersContainer');
  const statusBannerText = document.getElementById('ratesApiStatusText');
  try {
    const qs = new URLSearchParams({
      from: appState.fromCountry.name,
      to: appState.toCountry.name,
      type: pkgType,
      weight: String(weight),
      unit
    });
    const lenRaw = (document.getElementById('ratesLengthInput')?.value || '').trim();
    const widRaw = (document.getElementById('ratesWidthInput')?.value || '').trim();
    const hgtRaw = (document.getElementById('ratesHeightInput')?.value || '').trim();
    if (pkgType !== 'document' && lenRaw && widRaw && hgtRaw) {
      qs.set('length', lenRaw);
      qs.set('width', widRaw);
      qs.set('height', hgtRaw);
    }

    const res = await fetch(`/api/rates?${qs.toString()}`);
    const data = await res.json().catch(() => null);
    if (res.ok && data && data.ok && data.query) {
      const q = data.query;
      if (summaryEl) {
        summaryEl.innerHTML = `
          <div class="summary-row"><span>Origin Country</span><strong>${escapeHtml(appState.fromCountry.name)} (${escapeHtml(appState.fromCountry.code)})</strong></div>
          <div class="summary-row"><span>Destination Country</span><strong>${escapeHtml(appState.toCountry.name)} (${escapeHtml(appState.toCountry.code)})</strong></div>
          <div class="summary-row"><span>Package Type</span><strong>${escapeHtml(q.typeLabel)} (${escapeHtml(q.type)})</strong></div>
          <div class="summary-row"><span>Entered Weight &amp; Unit</span><strong>${escapeHtml(String(q.weight))} ${escapeHtml(q.unit)} (${q.actualWeightKg} kg / ${q.actualWeightLb} lb)</strong></div>
          ${q.volumetricWeightKg !== null ? `<div class="summary-row"><span>Volumetric Weight</span><strong>${q.volumetricWeightKg} kg</strong></div>` : ''}
          <div class="summary-row total"><span>Chargeable Weight</span><strong>${q.chargeableWeightKg} kg (${q.chargeableWeightLb} lb)</strong></div>
        `;
      }
      if (tiersContainer && Array.isArray(data.serviceTiers)) {
        tiersContainer.innerHTML = `
          <h3 style="font-size:15px; font-weight:700; color:var(--slate-900); margin-bottom:10px;">Available Courier &amp; Freight Service Tiers (${escapeHtml(appState.fromCountry.name)} ➔ ${escapeHtml(appState.toCountry.name)})</h3>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:12px;">
            ${data.serviceTiers.map(tier => `
              <div class="js-quote-tier-card js-rates-tier-card" style="border-radius:12px; padding:14px;" onclick="selectRatesTierCard(this)">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
                  <strong style="font-size:14px; color:var(--slate-900);">${escapeHtml(tier.name)}</strong>
                  <span class="api-status-pill" style="font-size:11px;">${escapeHtml(tier.transitTime)}</span>
                </div>
                <p style="font-size:12.5px; color:var(--slate-600); margin:0 0 6px;">
                  ${escapeHtml(tier.pickupMode)} • ${escapeHtml(tier.customsClearance)}
                </p>
                <div style="font-size:12px; color:var(--slate-700); display:flex; justify-content:space-between; align-items:center; border-top:1px dashed var(--slate-200); padding-top:8px; margin-top:6px;">
                  <span>Chargeable: <strong>${tier.chargeableWeightKg} kg</strong></span>
                  <span style="color:var(--primary-red); font-weight:700; font-size:13.5px;">${escapeHtml(tier.priceDisplay || tier.rateStatus)}</span>
                </div>
              </div>
            `).join('')}
          </div>
        `;
      }
      const statusBanner = document.getElementById('ratesApiStatusBanner');
      const statusBannerTitle = document.getElementById('ratesApiStatusTitle');
      if (statusBanner) {
        statusBanner.style.background = '#ecfdf5';
        statusBanner.style.borderColor = '#a7f3d0';
        statusBanner.style.color = '#065f46';
      }
      if (statusBannerTitle) {
        statusBannerTitle.style.color = '#047857';
        statusBannerTitle.textContent = '✓ Live Rates & Route Verified';
      }
      if (statusBannerText && data.statusMessage) {
        statusBannerText.textContent = data.statusMessage;
      }
    } else if (data && data.error) {
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = data.error;
      }
      const statusBanner = document.getElementById('ratesApiStatusBanner');
      const statusBannerTitle = document.getElementById('ratesApiStatusTitle');
      if (statusBanner) {
        statusBanner.style.background = '#fff5f5';
        statusBanner.style.borderColor = '#fecaca';
        statusBanner.style.color = '#991b1b';
      }
      if (statusBannerTitle) {
        statusBannerTitle.style.color = 'var(--primary-red)';
        statusBannerTitle.textContent = 'Rate Verification Notice';
      }
      if (statusBannerText) {
        statusBannerText.textContent = data.error;
      }
    }
  } catch (_) {
    // Non-blocking fallback
  }

  ratesCorridorsPage = 1;
  renderRatesCorridorsTable({ pkgType, pkgLabel, weight, unit, actualKg });
}

let ratesCorridorsPage = 1;
let ratesCorridorsPageSize = 5;
let ratesCorridorsContext = null;

function selectRateCorridorRow(rowEl) {
  document.querySelectorAll('#ratesComparisonBody tr').forEach(tr => {
    tr.classList.toggle('is-clicked-row', tr === rowEl);
  });
}

function selectRatesTierCard(cardEl) {
  document.querySelectorAll('.js-rates-tier-card').forEach(el => {
    el.classList.toggle('is-selected', el === cardEl);
  });
}

function setRatesCorridorsPage(newPage) {
  ratesCorridorsPage = Math.max(1, parseInt(newPage, 10) || 1);
  renderRatesCorridorsTable(ratesCorridorsContext);
}

function setRatesCorridorsPageSize(val) {
  ratesCorridorsPageSize = val === 'all' ? 'all' : Math.max(1, parseInt(val, 10) || 5);
  ratesCorridorsPage = 1;
  renderRatesCorridorsTable(ratesCorridorsContext);
}

function renderRatesCorridorsTable(ctx) {
  const tbody = document.getElementById('ratesComparisonBody');
  if (!tbody) return;

  if (ctx) {
    ratesCorridorsContext = ctx;
  } else if (!ratesCorridorsContext) {
    const weightInput = document.getElementById('weightInput');
    const rawVal = weightInput ? String(weightInput.value).trim() : String(appState.weight || '1').trim();
    const parsedWeight = parseFloat(rawVal);
    const weight = Number.isFinite(parsedWeight) && parsedWeight > 0 ? parsedWeight : 1;
    const unit = appState.weightUnit || 'kg';
    const pkgType = (appState.selectedPackage || appState.packageType || 'document').toLowerCase();
    const pkgLabel = (PACKAGE_TYPE_CONFIG[pkgType] && PACKAGE_TYPE_CONFIG[pkgType].label) || 'Document';
    const actualKg = unit === 'lb' ? +(weight * 0.453592).toFixed(2) : +weight.toFixed(2);
    ratesCorridorsContext = { pkgType, pkgLabel, weight, unit, actualKg };
  }

  const { pkgType, pkgLabel, weight, unit, actualKg } = ratesCorridorsContext;

  // Filter out origin country and keep selected destination at the top
  const allCorridors = supportedCountries
    .filter(c => c.code !== appState.fromCountry.code)
    .sort((a, b) => {
      const aSel = a.code === appState.toCountry.code ? 1 : 0;
      const bSel = b.code === appState.toCountry.code ? 1 : 0;
      return bSel - aSel;
    });

  const total = allCorridors.length;
  const pageSize = ratesCorridorsPageSize === 'all' ? total : ratesCorridorsPageSize;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (ratesCorridorsPage > totalPages) ratesCorridorsPage = totalPages;

  const startIdx = (ratesCorridorsPage - 1) * pageSize;
  const endIdx = Math.min(startIdx + pageSize, total);
  const pageItems = allCorridors.slice(startIdx, endIdx);

  tbody.innerHTML = pageItems.map(c => {
    const query = [
      `from=${encodeURIComponent(appState.fromCountry.name)}`,
      `to=${encodeURIComponent(c.name)}`,
      `type=${encodeURIComponent(pkgType)}`,
      `weight=${encodeURIComponent(String(weight))}`,
      `unit=${encodeURIComponent(unit)}`
    ].join('&');
    const targetServiceRoute = SERVICE_ROUTE_MAP[pkgType] || '/quote';
    const quoteLink = `${targetServiceRoute}?${query}`;
    const isSelectedDest = c.code === appState.toCountry.code;
    return `
      <tr onclick="selectRateCorridorRow(this)">
        <td>
          <div class="rate-country-cell">
            <span class="flag-icon">${getFlagSvg(c.code)}</span>
            <div>
              <strong>${escapeHtml(c.name)}${isSelectedDest ? ' (Selected)' : ''}</strong>
              <small>${escapeHtml(c.zone)}</small>
            </div>
          </div>
        </td>
        <td><strong>${escapeHtml(pkgLabel)}</strong><small>${escapeHtml(String(weight))} ${escapeHtml(unit)} (${actualKg} kg)</small></td>
        <td><span class="api-status-pill">Requires Rate Calculation API</span></td>
        <td>
          <a href="${quoteLink}" class="btn btn-primary btn-sm">Open Route Quote</a>
        </td>
      </tr>
    `;
  }).join('');

  const rangeBadge = document.getElementById('ratesCorridorsRangeBadge');
  if (rangeBadge) {
    rangeBadge.textContent = total > 0 ? `Showing ${startIdx + 1}–${endIdx} of ${total}` : '0 corridors';
  }

  const paginationEl = document.getElementById('ratesCorridorsPagination');
  if (!paginationEl) return;

  if (totalPages <= 1) {
    paginationEl.innerHTML = `
      <div class="pagination-summary">
        Showing all <strong>${total}</strong> supported destination corridors
      </div>
    `;
    return;
  }

  let pageButtonsHtml = '';
  for (let p = 1; p <= totalPages; p++) {
    const isActive = p === ratesCorridorsPage;
    pageButtonsHtml += `
      <button type="button" class="pagination-btn pagination-num ${isActive ? 'active' : ''}" onclick="setRatesCorridorsPage(${p})" aria-label="Page ${p}" ${isActive ? 'aria-current="page"' : ''}>
        ${p}
      </button>
    `;
  }

  paginationEl.innerHTML = `
    <div class="pagination-summary">
      Showing <strong>${startIdx + 1}–${endIdx}</strong> of <strong>${total}</strong> destination corridors (Page ${ratesCorridorsPage} of ${totalPages})
    </div>
    <div class="pagination-controls">
      <button type="button" class="pagination-btn pagination-nav" onclick="setRatesCorridorsPage(${ratesCorridorsPage - 1})" ${ratesCorridorsPage <= 1 ? 'disabled' : ''} aria-label="Previous page">
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M10 12L6 8L10 4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span>Previous</span>
      </button>
      <div class="pagination-numbers">
        ${pageButtonsHtml}
      </div>
      <button type="button" class="pagination-btn pagination-nav" onclick="setRatesCorridorsPage(${ratesCorridorsPage + 1})" ${ratesCorridorsPage >= totalPages ? 'disabled' : ''} aria-label="Next page">
        <span>Next</span>
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M6 4L10 8L6 12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </button>
    </div>
  `;
}

/* --------------------------------------------------------------------------
   Quote calculation
   -------------------------------------------------------------------------- */
function calculateQuote() {
  navigateToQuotePage();
}

function highlightRateCard(element) {
  document.querySelectorAll('.rate-card').forEach(el => el.classList.remove('selected'));
  element.classList.add('selected');
}

function closeQuoteModal() {
  closeModal('quoteResultModal');
}

function proceedToBooking() {
  closeModal('quoteResultModal');
  window.location.href = buildQuoteUrl('/schedule-pickup');
}

/* --------------------------------------------------------------------------
   Tracking & pickup
   -------------------------------------------------------------------------- */
function simulateTracking() {
  navigateToTrackPage();
}

function closeTrackingModal() {
  closeModal('trackingModal');
}

function simulatePickup() {
  navigateToPickupPage();
}

/* --------------------------------------------------------------------------
   Destinations, services, auth, search
   -------------------------------------------------------------------------- */
// Global Destinations Grid Render (All Destinations, No Scrollbars, No Pagination)
function renderDestinationsGrid() {
  const grid = document.getElementById('destinationsGrid');
  if (!grid) return;

  grid.innerHTML = '';
  supportedCountries.forEach(c => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'dest-card';
    card.innerHTML = `
      <span class="flag-icon">${getFlagSvg(c.code)}</span>
      <span>
        <span class="dest-name" style="display:block">${c.name}</span>
        <span class="dest-meta" style="display:block">${c.zone} • 3–5 days</span>
      </span>
    `;
    card.addEventListener('click', () => {
      appState.toCountry = { code: c.code, name: c.name, flagSvg: getFlagSvg(c.code) };
      updateCountryUI();
      closeModal('countriesModal');
      switchMainTab('quote');
      showToast(`Destination set to ${c.name}`);
    });
    grid.appendChild(card);
  });
}

function openCountriesModal() {
  closeMobileNav();
  renderDestinationsGrid();
  openModal('countriesModal');
}

function closeCountriesModal() {
  closeModal('countriesModal');
}

// Services Details
function openServicesModal() {
  openCountriesModal();
}

const SERVICE_ROUTE_MAP = {
  document: '/document-courier',
  parcel: '/parcel-shipping',
  medicine: '/medicine-courier',
  ecommerce: '/ecommerce-logistics',
  bulk: '/bulk-commercial',
  other: '/other-services'
};

function navigateToServicePage(serviceType) {
  const normalized = String(serviceType || 'document').toLowerCase();
  if (!['document', 'parcel', 'medicine', 'ecommerce', 'bulk', 'other'].includes(normalized)) return;

  appState.packageType = normalized;
  appState.selectedPackage = normalized;

  const pkgBtn = document.querySelector(`.pkg-btn[data-type="${normalized}"]`);
  selectPackageType(normalized, pkgBtn, false);

  const routePath = SERVICE_ROUTE_MAP[normalized] || '/quote';
  const targetUrl = buildQuoteUrl(routePath);
  window.location.href = targetUrl;
}

function openServiceDetail(serviceType) {
  navigateToServicePage(serviceType);
}

// Auth Modal & Business Solutions Navigation
const BUSINESS_SOLUTIONS_CONFIG = {
  'volume-discounts': {
    route: '/business/volume-discounts',
    title: 'Volume Discounts — Business Shipping Programme | TRISYS EXPRESS',
    breadcrumb: 'Volume Discounts',
    badge: 'Corporate Volume Programme',
    heading: 'Volume Discounts Programme',
    subtitle: 'Tiered commercial shipping brackets based on your expected monthly shipments and cumulative chargeable weight.'
  },
  'ecommerce-integrations': {
    route: '/business/ecommerce-integrations',
    title: 'E-commerce Integrations — Shopify & WooCommerce | TRISYS EXPRESS',
    breadcrumb: 'E-commerce Integrations',
    badge: 'Store Plugins & Fulfilment API',
    heading: 'E-commerce Store Integrations',
    subtitle: 'Connect Shopify, WooCommerce, or custom storefronts for order sync, customs invoice prep, and label generation.'
  },
  'account-manager': {
    route: '/business/account-manager',
    title: 'Dedicated Account Manager — Corporate Support | TRISYS EXPRESS',
    breadcrumb: 'Dedicated Account Manager',
    badge: 'Single Point of Contact',
    heading: 'Dedicated Account Manager',
    subtitle: 'One dedicated logistics specialist for multi-city pickups, export customs clearance, and priority claims.'
  },
  'credit-billing': {
    route: '/business/credit-billing',
    title: 'Credit & Monthly Billing — GST Invoicing | TRISYS EXPRESS',
    breadcrumb: 'Credit & Monthly Billing',
    badge: 'Corporate Invoicing & Credit',
    heading: 'Credit & Monthly Consolidated Billing',
    subtitle: 'Consolidated GST-compliant tax invoicing and structured corporate credit underwriting.'
  },
  'register': {
    route: '/business/register',
    title: 'Open Business Account — Corporate Registration | TRISYS EXPRESS',
    breadcrumb: 'Open Business Account',
    badge: 'Corporate Account Onboarding',
    heading: 'Open a Trisys Express Business Account',
    subtitle: 'Submit your corporate KYC and shipping profile to apply for a verified business shipping account.'
  },
  'admin': {
    route: '/business/admin',
    title: 'Admin Review Portal — Business Submissions | TRISYS EXPRESS',
    breadcrumb: 'Admin Review Portal',
    badge: 'Authorized Administrator Portal',
    heading: 'Business Applications & Enquiries Review',
    subtitle: 'Restricted administrator dashboard to review and update the status of business applications and enquiries.'
  }
};

function navigateBusinessSolution(action) {
  closeModal('businessModal');
  const key = String(action || 'volume-discounts').trim().toLowerCase();

  if (key === 'bulk' || key === 'bulk-commercial') {
    navigateToServicePage('bulk');
    return;
  }

  const cfg = BUSINESS_SOLUTIONS_CONFIG[key] || BUSINESS_SOLUTIONS_CONFIG['volume-discounts'];
  const resolvedKey = BUSINESS_SOLUTIONS_CONFIG[key] ? key : 'volume-discounts';

  if (document.body.dataset.page === 'business') {
    switchBusinessSection(resolvedKey, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } else {
    window.location.href = cfg.route;
  }
}

function resolveBusinessSectionFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const sectionParam = (params.get('section') || '').trim().toLowerCase();
  if (sectionParam && BUSINESS_SOLUTIONS_CONFIG[sectionParam]) {
    return sectionParam;
  }

  const path = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase();
  const pathMap = {
    '/business/volume-discounts': 'volume-discounts',
    '/volume-discounts': 'volume-discounts',
    '/business/ecommerce-integrations': 'ecommerce-integrations',
    '/ecommerce-integrations': 'ecommerce-integrations',
    '/business/account-manager': 'account-manager',
    '/account-manager': 'account-manager',
    '/dedicated-account-manager': 'account-manager',
    '/business/credit-billing': 'credit-billing',
    '/credit-billing': 'credit-billing',
    '/credit-monthly-billing': 'credit-billing',
    '/business/register': 'register',
    '/open-business-account': 'register',
    '/business-account': 'register',
    '/business/admin': 'admin',
    '/admin/business': 'admin'
  };
  return pathMap[path] || 'volume-discounts';
}

function renderDedicatedBusinessPage() {
  const sectionKey = resolveBusinessSectionFromUrl();
  switchBusinessSection(sectionKey, false);
}

function switchBusinessSection(sectionKey, pushHistory = false) {
  if (sectionKey === 'bulk') {
    navigateToServicePage('bulk');
    return;
  }

  const key = BUSINESS_SOLUTIONS_CONFIG[sectionKey] ? sectionKey : 'volume-discounts';
  const cfg = BUSINESS_SOLUTIONS_CONFIG[key];

  if (pushHistory && window.location.pathname !== cfg.route) {
    window.history.pushState({ businessSection: key }, '', cfg.route);
  }

  document.title = cfg.title;
  setActiveNav('business');

  const breadcrumbEl = document.getElementById('bizBreadcrumbCurrent');
  if (breadcrumbEl) breadcrumbEl.textContent = cfg.breadcrumb;

  const badgeEl = document.getElementById('bizHeroBadge');
  if (badgeEl) badgeEl.textContent = cfg.badge;

  const titleEl = document.getElementById('bizHeroTitle');
  if (titleEl) titleEl.textContent = cfg.heading;

  const subEl = document.getElementById('bizHeroSubtitle');
  if (subEl) subEl.textContent = cfg.subtitle;

  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) shareInput.value = window.location.href;

  document.querySelectorAll('#bizSubnavTabs .biz-tab-pill').forEach(pill => {
    const isMatch = pill.dataset.bizSection === key;
    pill.classList.toggle('active', isMatch);
    if (isMatch) pill.setAttribute('aria-current', 'page');
    else pill.removeAttribute('aria-current');
  });

  document.querySelectorAll('.biz-page-section').forEach(sec => {
    sec.hidden = sec.id !== `bizSection-${key}`;
  });

  if (key === 'volume-discounts') {
    updateVolumeBracketPreview();
  }

  const sharedFooter = document.getElementById('sharedSiteFooter');
  if (sharedFooter) {
    sharedFooter.hidden = false;
  }
}

function updateVolumeBracketPreview() {
  const summaryBox = document.getElementById('volumeCalcSummary');
  if (!summaryBox) return;

  const shipments = Math.max(1, parseInt(document.getElementById('volMonthlyShipments')?.value || '75', 10) || 1);
  const avgWeight = Math.max(0.1, parseFloat(document.getElementById('volAvgWeight')?.value || '2.5') || 1);
  const category = document.getElementById('volPrimaryCategory')?.value || 'E-commerce Parcels (CSB-V / D2C)';

  let bracket = 'Tier 1: Starter Business (1–49 shipments/mo)';
  if (shipments >= 500) bracket = 'Tier 4: Enterprise Custom Contract (500+ shipments/mo)';
  else if (shipments >= 200) bracket = 'Tier 3: High-Volume Corporate (200–499 shipments/mo)';
  else if (shipments >= 50) bracket = 'Tier 2: Growth Commercial (50–199 shipments/mo)';

  const totalMonthlyKg = +(shipments * avgWeight).toFixed(2);

  summaryBox.innerHTML = `
    <div class="summary-row"><span>Expected Monthly Shipments</span><strong>${shipments} shipments / mo</strong></div>
    <div class="summary-row"><span>Average Shipment Weight</span><strong>${avgWeight} kg</strong></div>
    <div class="summary-row"><span>Estimated Monthly Volume</span><strong>${totalMonthlyKg} kg / month</strong></div>
    <div class="summary-row"><span>Primary Category</span><strong>${escapeHtml(category)}</strong></div>
    <div class="summary-row total"><span>Qualifying Volume Bracket</span><strong>${escapeHtml(bracket)}</strong></div>
  `;
}

async function submitVolumeDiscountForm() {
  if (appState.isSubmittingVolume) return;
  const companyEl = document.getElementById('volCompanyName');
  const contactEl = document.getElementById('volContactName');
  const emailEl = document.getElementById('volEmail');
  const phoneEl = document.getElementById('volPhone');
  const shipmentsEl = document.getElementById('volMonthlyShipments');
  const weightEl = document.getElementById('volAvgWeight');
  const categoryEl = document.getElementById('volPrimaryCategory');
  const corridorsEl = document.getElementById('volCorridors');
  const notesEl = document.getElementById('volNotes');
  const errorBox = document.getElementById('volFormError');
  const confirmBox = document.getElementById('volConfirmationBox');
  const submitBtn = document.getElementById('volSubmitBtn');

  [companyEl, contactEl, emailEl, phoneEl, shipmentsEl, weightEl, corridorsEl].forEach(el => {
    if (el) el.classList.remove('has-field-error');
  });

  const fail = (el, msg) => {
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = msg; }
    if (confirmBox) confirmBox.hidden = true;
    if (el) { el.classList.add('has-field-error'); el.focus(); }
  };

  const companyName = (companyEl?.value || '').trim();
  const contactName = (contactEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const monthlyShipments = parseInt(shipmentsEl?.value || '', 10);
  const avgWeightKg = parseFloat(weightEl?.value || '');
  const primaryCategory = (categoryEl?.value || '').trim();
  const destinationCorridors = (corridorsEl?.value || '').trim();
  const notes = (notesEl?.value || '').trim();

  if (!companyName) return fail(companyEl, 'Please enter your Business or Company Name.');
  if (!contactName) return fail(contactEl, 'Please enter the Contact Person Name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(emailEl, 'Please enter a valid business email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid contact phone number (at least 7 digits).');
  if (!Number.isFinite(monthlyShipments) || monthlyShipments < 1) return fail(shipmentsEl, 'Expected monthly shipments must be at least 1.');
  if (!Number.isFinite(avgWeightKg) || avgWeightKg <= 0) return fail(weightEl, 'Average weight per shipment (kg) must be greater than 0.');
  if (!destinationCorridors) return fail(corridorsEl, 'Please enter your primary destination countries or corridors.');

  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  appState.isSubmittingVolume = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Volume Pricing Request...</span>';
  }

  try {
    const resp = await fetch('/api/business/volume-discount', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName,
        contactName,
        email,
        phone,
        monthlyShipments,
        avgWeightKg,
        primaryCategory,
        destinationCorridors,
        notes
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Request failed (${resp.status}). Please verify your inputs.`);
    }

    const rec = data.record;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Volume Pricing Request Recorded — Reference: ${escapeHtml(rec.referenceId)} (Status: ${escapeHtml(rec.status)})</strong>
          <p style="margin-top:6px;">
            Company <b>${escapeHtml(rec.companyName)}</b> (${escapeHtml(rec.contactName)} • ${escapeHtml(rec.email)}) —
            <b>${rec.monthlyShipments} shipments/month</b> (~<b>${rec.estimatedMonthlyWeightKg} kg/mo</b>) classified under <b>${escapeHtml(rec.volumeBracket)}</b> for <b>${escapeHtml(rec.destinationCorridors)}</b>.
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Volume pricing request ${rec.referenceId} saved!`);
    broadcastCustomerActivity({
      action: 'business_submission',
      ref: rec.referenceId,
      customer: rec.companyName,
      details: `Volume Discounts (${rec.volumeBracket || 'Tier'})`
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your entered volume details have been preserved—please try again.');
  } finally {
    appState.isSubmittingVolume = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

async function submitIntegrationRequestForm() {
  if (appState.isSubmittingIntegration) return;
  const companyEl = document.getElementById('intCompanyName');
  const contactEl = document.getElementById('intContactName');
  const emailEl = document.getElementById('intEmail');
  const phoneEl = document.getElementById('intPhone');
  const platformEl = document.getElementById('intPlatform');
  const urlEl = document.getElementById('intStoreUrl');
  const ordersEl = document.getElementById('intMonthlyOrders');
  const notesEl = document.getElementById('intNotes');
  const errorBox = document.getElementById('intFormError');
  const confirmBox = document.getElementById('intConfirmationBox');
  const submitBtn = document.getElementById('intSubmitBtn');

  [companyEl, contactEl, emailEl, phoneEl, urlEl].forEach(el => {
    if (el) el.classList.remove('has-field-error');
  });

  const fail = (el, msg) => {
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = msg; }
    if (confirmBox) confirmBox.hidden = true;
    if (el) { el.classList.add('has-field-error'); el.focus(); }
  };

  const companyName = (companyEl?.value || '').trim();
  const contactName = (contactEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const platform = (platformEl?.value || '').trim();
  const storeUrl = (urlEl?.value || '').trim();
  const monthlyOrders = (ordersEl?.value || '').trim();
  const notes = (notesEl?.value || '').trim();
  const features = Array.from(document.querySelectorAll('input[name="intFeature"]:checked')).map(cb => cb.value);

  if (!companyName) return fail(companyEl, 'Please enter your Store or Brand Name.');
  if (!contactName) return fail(contactEl, 'Please enter the Contact Person Name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(emailEl, 'Please enter a valid business email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid phone number (at least 7 digits).');
  if (!storeUrl || !storeUrl.includes('.')) return fail(urlEl, 'Please enter a valid store domain or URL (e.g. https://yourstore.myshopify.com).');
  if (!features.length) return fail(null, 'Please select at least one required integration capability.');

  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  appState.isSubmittingIntegration = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Integration Request...</span>';
  }

  try {
    const resp = await fetch('/api/business/integration-request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName,
        contactName,
        email,
        phone,
        platform,
        storeUrl,
        monthlyOrders,
        features,
        notes
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Request failed (${resp.status}). Please verify your inputs.`);
    }

    const rec = data.record;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Integration Setup Request Recorded — Reference: ${escapeHtml(rec.referenceId)} (Status: ${escapeHtml(rec.status)})</strong>
          <p style="margin-top:6px;">
            Store <b>${escapeHtml(rec.companyName)}</b> on <b>${escapeHtml(rec.platform)}</b> (${escapeHtml(rec.storeUrl)}) —
            Capabilities requested: <b>${escapeHtml(rec.features.join(', '))}</b>.
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Integration request ${rec.referenceId} saved!`);
    broadcastCustomerActivity({
      action: 'business_submission',
      ref: rec.referenceId,
      customer: rec.storeName || rec.contactName,
      details: `E-commerce Integration (${rec.ecommercePlatform || 'Platform'})`
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your store integration details have been preserved—please try again.');
  } finally {
    appState.isSubmittingIntegration = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

async function submitAccountManagerForm() {
  if (appState.isSubmittingAccountManager) return;
  const companyEl = document.getElementById('amCompanyName');
  const contactEl = document.getElementById('amContactName');
  const emailEl = document.getElementById('amEmail');
  const phoneEl = document.getElementById('amPhone');
  const shipmentsEl = document.getElementById('amMonthlyShipments');
  const reqEl = document.getElementById('amRequirements');
  const pickupEl = document.getElementById('amPickupRegions');
  const deliveryEl = document.getElementById('amDeliveryRegions');
  const notesEl = document.getElementById('amNotes');
  const errorBox = document.getElementById('amFormError');
  const confirmBox = document.getElementById('amConfirmationBox');
  const submitBtn = document.getElementById('amSubmitBtn');

  [companyEl, contactEl, emailEl, phoneEl, pickupEl, deliveryEl].forEach(el => {
    if (el) el.classList.remove('has-field-error');
  });

  const fail = (el, msg) => {
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = msg; }
    if (confirmBox) confirmBox.hidden = true;
    if (el) { el.classList.add('has-field-error'); el.focus(); }
  };

  const companyName = (companyEl?.value || '').trim();
  const contactName = (contactEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const monthlyShipments = (shipmentsEl?.value || '').trim();
  const shippingRequirements = (reqEl?.value || '').trim();
  const pickupRegions = (pickupEl?.value || '').trim();
  const deliveryRegions = (deliveryEl?.value || '').trim();
  const notes = (notesEl?.value || '').trim();

  if (!companyName) return fail(companyEl, 'Please enter your Business Name.');
  if (!contactName) return fail(contactEl, "Please enter the Contact Person's Name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(emailEl, 'Please enter a valid business email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid contact phone number (at least 7 digits).');
  if (!pickupRegions) return fail(pickupEl, 'Please enter your pickup cities or regions in India.');
  if (!deliveryRegions) return fail(deliveryEl, 'Please enter your destination delivery regions or countries.');

  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  appState.isSubmittingAccountManager = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Account Manager Request...</span>';
  }

  try {
    const resp = await fetch('/api/business/account-manager', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName,
        contactName,
        email,
        phone,
        monthlyShipments,
        shippingRequirements,
        pickupRegions,
        deliveryRegions,
        notes
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Request failed (${resp.status}). Please verify your inputs.`);
    }

    const rec = data.record;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Dedicated Account Manager Enquiry Recorded — Reference: ${escapeHtml(rec.referenceId)} (Status: ${escapeHtml(rec.status)})</strong>
          <p style="margin-top:6px;">
            Business <b>${escapeHtml(rec.companyName)}</b> (${escapeHtml(rec.contactName)} • ${escapeHtml(rec.email)}) —
            Pickup Regions: <b>${escapeHtml(rec.pickupRegions)}</b> ➔ Delivery Regions: <b>${escapeHtml(rec.deliveryRegions)}</b> (${escapeHtml(rec.shippingRequirements)}).
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Account manager request ${rec.referenceId} saved!`);
    broadcastCustomerActivity({
      action: 'business_submission',
      ref: rec.referenceId,
      customer: rec.companyName || rec.contactName,
      details: 'Dedicated Account Manager Request'
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your entered details have been preserved—please try again.');
  } finally {
    appState.isSubmittingAccountManager = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

async function submitCreditBillingForm() {
  if (appState.isSubmittingCredit) return;
  const companyEl = document.getElementById('crdCompanyName');
  const contactEl = document.getElementById('crdContactName');
  const emailEl = document.getElementById('crdEmail');
  const phoneEl = document.getElementById('crdPhone');
  const gstinEl = document.getElementById('crdGstin');
  const volumeEl = document.getElementById('crdMonthlyVolume');
  const addrEl = document.getElementById('crdBillingAddress');
  const cycleEl = document.getElementById('crdBillingCycle');
  const notesEl = document.getElementById('crdNotes');
  const errorBox = document.getElementById('crdFormError');
  const confirmBox = document.getElementById('crdConfirmationBox');
  const submitBtn = document.getElementById('crdSubmitBtn');

  [companyEl, contactEl, emailEl, phoneEl, gstinEl, addrEl].forEach(el => {
    if (el) el.classList.remove('has-field-error');
  });

  const fail = (el, msg) => {
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = msg; }
    if (confirmBox) confirmBox.hidden = true;
    if (el) { el.classList.add('has-field-error'); el.focus(); }
  };

  const companyName = (companyEl?.value || '').trim();
  const contactName = (contactEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const gstin = (gstinEl?.value || '').trim().toUpperCase();
  const monthlyVolume = (volumeEl?.value || '').trim();
  const billingAddress = (addrEl?.value || '').trim();
  const billingCycle = (cycleEl?.value || '').trim();
  const notes = (notesEl?.value || '').trim();

  if (!companyName) return fail(companyEl, 'Please enter your Company or Business Name.');
  if (!contactName) return fail(contactEl, 'Please enter the Billing Contact Name.');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(emailEl, 'Please enter a valid billing email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid billing phone number (at least 7 digits).');
  if (!/^[0-9A-Z\-]{6,20}$/.test(gstin)) return fail(gstinEl, 'Please enter a valid GSTIN or tax registration number (6–20 alphanumeric characters).');
  if (!billingAddress) return fail(addrEl, 'Please enter your registered business billing address.');

  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  appState.isSubmittingCredit = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Credit Application...</span>';
  }

  try {
    const resp = await fetch('/api/business/credit-application', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName,
        contactName,
        email,
        phone,
        gstin,
        monthlyVolume,
        billingAddress,
        billingCycle,
        notes
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Application failed (${resp.status}). Please verify your inputs.`);
    }

    const rec = data.record;
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Credit &amp; Monthly Billing Application Submitted — Reference: ${escapeHtml(rec.referenceId)} (Status: ${escapeHtml(rec.status)})</strong>
          <p style="margin-top:6px;">
            Company <b>${escapeHtml(rec.companyName)}</b> (GSTIN: <b>${escapeHtml(rec.gstin)}</b> • Contact: ${escapeHtml(rec.contactName)}) —
            Requested Billing Mode: <b>${escapeHtml(rec.billingCycle)}</b>.
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    const lookupRef = document.getElementById('lookupRefId');
    const lookupEmail = document.getElementById('lookupEmail');
    if (lookupRef) lookupRef.value = rec.referenceId;
    if (lookupEmail) lookupEmail.value = rec.email;
    showToast(`Credit application ${rec.referenceId} submitted!`);
    broadcastCustomerActivity({
      action: 'business_submission',
      ref: rec.referenceId,
      customer: rec.companyName || rec.contactName,
      details: `Credit Application (${rec.billingCycle || 'Monthly'})`
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your application details have been preserved—please try again.');
  } finally {
    appState.isSubmittingCredit = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

async function lookupBusinessApplicationStatus() {
  const refEl = document.getElementById('lookupRefId');
  const emailEl = document.getElementById('lookupEmail');
  const errEl = document.getElementById('lookupStatusError');
  const resEl = document.getElementById('lookupStatusResult');

  const ref = (refEl?.value || '').trim().toUpperCase();
  const email = (emailEl?.value || '').trim().toLowerCase();

  if (!ref || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Please enter both your Reference ID (e.g. TRISYS-CRD-XXXXXX) and registered business email.';
    }
    if (resEl) resEl.hidden = true;
    return;
  }

  if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  try {
    const resp = await fetch(`/api/business/application-status?ref=${encodeURIComponent(ref)}&email=${encodeURIComponent(email)}`);
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = (data && data.error) || 'No matching application found.';
      }
      if (resEl) resEl.hidden = true;
      return;
    }
    const rec = data.record;
    const statusClass = 'status-' + String(rec.status || 'Pending').toLowerCase().replace(/\s+/g, '-');
    if (resEl) {
      resEl.hidden = false;
      resEl.innerHTML = `
        <div class="pickup-order-summary">
          <div class="summary-row"><span>Reference ID</span><strong>${escapeHtml(rec.referenceId)}</strong></div>
          <div class="summary-row"><span>Type</span><strong>${escapeHtml(rec.requestTypeLabel || rec.requestType)}</strong></div>
          <div class="summary-row"><span>Company</span><strong>${escapeHtml(rec.companyName)}</strong></div>
          <div class="summary-row"><span>Current Status</span><span class="status-badge ${escapeHtml(statusClass)}">${escapeHtml(rec.status)}</span></div>
          ${rec.adminNotes ? `<div class="summary-row"><span>Admin Review Note</span><strong>${escapeHtml(rec.adminNotes)}</strong></div>` : ''}
        </div>
      `;
    }
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Unable to query application status at this moment.';
    }
  }
}

async function submitBusinessRegistrationForm() {
  if (appState.isSubmittingRegister) return;
  const companyEl = document.getElementById('regCompanyName');
  const typeEl = document.getElementById('regBusinessType');
  const contactEl = document.getElementById('regContactName');
  const emailEl = document.getElementById('regEmail');
  const phoneEl = document.getElementById('regPhone');
  const addrEl = document.getElementById('regAddress');
  const cityEl = document.getElementById('regCity');
  const stateEl = document.getElementById('regState');
  const pinEl = document.getElementById('regPinCode');
  const gstinEl = document.getElementById('regGstin');
  const volEl = document.getElementById('regMonthlyVolume');
  const passEl = document.getElementById('regPassword');
  const confirmPassEl = document.getElementById('regConfirmPassword');
  const termsEl = document.getElementById('regAcceptTerms');
  const errorBox = document.getElementById('regFormError');
  const confirmBox = document.getElementById('regConfirmationBox');
  const submitBtn = document.getElementById('regSubmitBtn');

  [companyEl, typeEl, contactEl, emailEl, phoneEl, addrEl, cityEl, stateEl, pinEl, gstinEl, volEl, passEl, confirmPassEl].forEach(el => {
    if (el) el.classList.remove('has-field-error');
  });

  const fail = (el, msg) => {
    if (errorBox) { errorBox.hidden = false; errorBox.textContent = msg; }
    if (confirmBox) confirmBox.hidden = true;
    if (el) { el.classList.add('has-field-error'); el.focus(); }
  };

  const companyName = (companyEl?.value || '').trim();
  const businessType = (typeEl?.value || '').trim();
  const contactName = (contactEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const address = (addrEl?.value || '').trim();
  const city = (cityEl?.value || '').trim();
  const state = (stateEl?.value || '').trim();
  const pinCode = (pinEl?.value || '').trim();
  const gstin = (gstinEl?.value || '').trim().toUpperCase();
  const monthlyVolume = (volEl?.value || '').trim();
  const preferredServices = Array.from(document.querySelectorAll('input[name="regService"]:checked')).map(cb => cb.value);
  const password = passEl?.value || '';
  const confirmPassword = confirmPassEl?.value || '';
  const acceptTerms = Boolean(termsEl?.checked);

  if (!companyName) return fail(companyEl, 'Please enter your Company or Business Name.');
  if (!businessType) return fail(typeEl, 'Please select your Business Entity Type.');
  if (!contactName) return fail(contactEl, "Please enter the Contact Person's Full Name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(emailEl, 'Please enter a valid business email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid contact phone number (at least 7 digits).');
  if (!address) return fail(addrEl, 'Please enter your Business Street Address.');
  if (!city) return fail(cityEl, 'Please enter your City.');
  if (!state) return fail(stateEl, 'Please enter your State or Province.');
  if (!/^[0-9A-Za-z\-\s]{4,10}$/.test(pinCode)) return fail(pinEl, 'Please enter a valid PIN or postal code (4–10 characters).');
  if (!/^[0-9A-Z\-]{6,20}$/.test(gstin)) return fail(gstinEl, 'Please enter a valid GSTIN or tax registration / IEC number (6–20 alphanumeric characters).');
  if (!monthlyVolume) return fail(volEl, 'Please select your estimated monthly shipment volume.');
  if (!preferredServices.length) return fail(null, 'Please select at least one preferred shipping service.');
  if (password.length < 8) return fail(passEl, 'Portal password must be at least 8 characters long.');
  if (password !== confirmPassword) return fail(confirmPassEl, 'Password and confirmation password do not match.');
  if (!acceptTerms) return fail(termsEl, 'Please accept the Business Terms of Service and Privacy Policy to submit your application.');

  if (errorBox) { errorBox.hidden = true; errorBox.textContent = ''; }
  appState.isSubmittingRegister = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Business Account Application...</span>';
  }

  try {
    const resp = await fetch('/api/business/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName,
        businessType,
        contactName,
        email,
        phone,
        address,
        city,
        state,
        pinCode,
        gstin,
        monthlyVolume,
        preferredServices,
        password,
        confirmPassword,
        acceptTerms
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Registration failed (${resp.status}). Please verify your details.`);
    }

    const acc = data.account;
    if (passEl) passEl.value = '';
    if (confirmPassEl) confirmPassEl.value = '';
    if (confirmBox) {
      confirmBox.hidden = false;
      confirmBox.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Business Account Application Submitted — Reference: ${escapeHtml(acc.referenceId)} (Status: ${escapeHtml(acc.status)})</strong>
          <p style="margin-top:6px;">
            Company <b>${escapeHtml(acc.companyName)}</b> (${escapeHtml(acc.businessType)}) • GSTIN: <b>${escapeHtml(acc.gstin)}</b> •
            Contact: <b>${escapeHtml(acc.contactName)}</b> (${escapeHtml(acc.email)}) • Location: <b>${escapeHtml(acc.city)}, ${escapeHtml(acc.state)} ${escapeHtml(acc.pinCode)}</b>.
          </p>
          <p style="margin-top:6px;">
            Preferred Services: <b>${escapeHtml(acc.preferredServices.join(', '))}</b> • Monthly Volume: <b>${escapeHtml(acc.monthlyVolume)}</b>.
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
          <div style="margin-top:10px; display:flex; gap:10px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline" onclick="openAuthModal('login')">Sign In to Check Application Status</button>
          </div>
        </div>
      `;
      confirmBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Business account application ${acc.referenceId} submitted!`);
    broadcastCustomerActivity({
      action: 'business_submission',
      ref: acc.referenceId,
      customer: acc.companyName,
      details: `Business Account Registration (${acc.businessType})`
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your entered business details have been preserved—please try again.');
  } finally {
    appState.isSubmittingRegister = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

// Admin Review Portal
let adminCachedSubmissions = [];

async function loadAdminSubmissions() {
  const passInput = document.getElementById('adminPasscodeInput');
  const errBox = document.getElementById('adminAuthError');
  const dashBox = document.getElementById('adminDashboardContent');
  const passcode = (passInput?.value || '').trim();

  if (!passcode) {
    if (errBox) {
      errBox.hidden = false;
      errBox.textContent = 'Please enter the Administrator Passcode (X-Admin-Key) to unlock business submissions.';
    }
    return;
  }

  if (errBox) { errBox.hidden = true; errBox.textContent = ''; }
  try {
    const resp = await fetch('/api/admin/business-submissions', {
      headers: { 'X-Admin-Key': passcode }
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      if (errBox) {
        errBox.hidden = false;
        errBox.textContent = (data && data.error) || 'Unauthorized administrator passcode.';
      }
      if (dashBox) dashBox.hidden = true;
      return;
    }

    const combined = [];
    (data.businessAccounts || []).forEach(acc => {
      combined.push({
        referenceId: acc.referenceId,
        requestType: 'business_account',
        requestTypeLabel: 'Business Account Registration',
        companyName: acc.companyName,
        contactInfo: `${acc.contactName} (${acc.email} • ${acc.phone})`,
        details: `${acc.businessType} • GSTIN: ${acc.gstin} • ${acc.city}, ${acc.state} • Vol: ${acc.monthlyVolume}`,
        createdAt: acc.createdAt,
        status: acc.status || 'Pending'
      });
    });
    (data.businessRecords || []).forEach(rec => {
      let detailStr = '';
      if (rec.requestType === 'volume_discount') {
        detailStr = `${rec.monthlyShipments} shipments/mo (${rec.estimatedMonthlyWeightKg} kg/mo) • ${rec.destinationCorridors}`;
      } else if (rec.requestType === 'ecommerce_integration') {
        detailStr = `${rec.platform} (${rec.storeUrl}) • ${(rec.features || []).join(', ')}`;
      } else if (rec.requestType === 'account_manager') {
        detailStr = `${rec.monthlyShipments} • Pickup: ${rec.pickupRegions} ➔ Delivery: ${rec.deliveryRegions}`;
      } else if (rec.requestType === 'credit_billing') {
        detailStr = `GSTIN: ${rec.gstin} • ${rec.billingCycle} • Vol: ${rec.monthlyVolume}`;
      }
      combined.push({
        referenceId: rec.referenceId,
        requestType: rec.requestType,
        requestTypeLabel: rec.requestTypeLabel || rec.requestType,
        companyName: rec.companyName,
        contactInfo: `${rec.contactName} (${rec.email} • ${rec.phone})`,
        details: detailStr,
        createdAt: rec.createdAt,
        status: rec.status || 'Pending'
      });
    });
    (data.serviceEnquiries || []).forEach(enq => {
      combined.push({
        referenceId: enq.enquiryId,
        requestType: 'service_enquiry',
        requestTypeLabel: enq.serviceType === 'bulk' ? 'Bulk & Commercial Cargo Enquiry' : 'E-commerce Fulfilment Enquiry',
        companyName: enq.companyName || enq.storeName || '—',
        contactInfo: `${enq.contactPerson || enq.contactName} (${enq.email} • ${enq.phone})`,
        details: `${enq.originCountry} ➔ ${enq.destCountry} • Chargeable: ${enq.chargeableWeightKg} kg`,
        createdAt: enq.createdAt,
        status: enq.status || 'Pending'
      });
    });
    (data.supportEnquiries || []).forEach(sup => {
      combined.push({
        referenceId: sup.ticketId,
        requestType: 'support_enquiry',
        requestTypeLabel: 'Customer Support Enquiry',
        companyName: sup.companyName || sup.customerName || '—',
        contactInfo: `${sup.customerName} (${sup.email} • ${sup.phone})`,
        details: `${sup.category} • ${sup.subject}`,
        createdAt: sup.createdAt,
        status: sup.status || 'Pending'
      });
    });
    (data.customsDocuments || []).forEach(doc => {
      combined.push({
        referenceId: doc.documentRefId,
        requestType: 'customs_document',
        requestTypeLabel: 'Customs Document Pre-Check',
        companyName: doc.senderName || '—',
        contactInfo: `${doc.senderName} (${doc.email} • ${doc.phone})`,
        details: `${doc.destinationCountry} • ${doc.documentType} (${doc.fileName})`,
        createdAt: doc.createdAt,
        status: doc.status || 'Pending'
      });
    });

    combined.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    adminCachedSubmissions = combined;
    if (dashBox) dashBox.hidden = false;
    renderAdminTables();
  } catch (err) {
    if (errBox) {
      errBox.hidden = false;
      errBox.textContent = 'Unable to load administrator submissions.';
    }
  }
}

function lockAdminDashboard() {
  adminCachedSubmissions = [];
  const passInput = document.getElementById('adminPasscodeInput');
  const dashBox = document.getElementById('adminDashboardContent');
  if (passInput) passInput.value = '';
  if (dashBox) dashBox.hidden = true;
}

function renderAdminTables() {
  const tbody = document.getElementById('adminSubmissionsBody');
  const countEl = document.getElementById('adminTotalCount');
  const filterVal = document.getElementById('adminFilterType')?.value || 'all';
  if (!tbody) return;

  const filtered = filterVal === 'all'
    ? adminCachedSubmissions
    : adminCachedSubmissions.filter(item => item.requestType === filterVal);

  if (countEl) countEl.textContent = String(filtered.length);

  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding:20px; color:var(--slate-500);">No business submissions match the selected filter.</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(item => {
    const statusClass = 'status-' + String(item.status || 'Pending').toLowerCase().replace(/\s+/g, '-');
    const dateShort = item.createdAt ? String(item.createdAt).slice(0, 10) : '—';
    const statuses = ['Pending', 'Under Review', 'Approved', 'Rejected'];
    return `
      <tr>
        <td><strong>${escapeHtml(item.referenceId)}</strong></td>
        <td>${escapeHtml(item.requestTypeLabel)}</td>
        <td><strong>${escapeHtml(item.companyName)}</strong></td>
        <td style="font-size:12.5px;">${escapeHtml(item.contactInfo)}</td>
        <td style="font-size:12.5px;">${escapeHtml(item.details)}</td>
        <td style="white-space:nowrap; font-size:12.5px;">${escapeHtml(dateShort)}</td>
        <td><span class="status-badge ${escapeHtml(statusClass)}">${escapeHtml(item.status)}</span></td>
        <td>
          <div style="display:flex; gap:6px; align-items:center;">
            <select class="standard-input js-admin-status-select" data-ref="${escapeHtml(item.referenceId)}" style="height:34px; font-size:12.5px; padding:0 8px; width:auto;">
              ${statuses.map(s => `<option value="${s}"${s === item.status ? ' selected' : ''}>${s}</option>`).join('')}
            </select>
            <button type="button" class="btn btn-primary" style="padding:6px 10px; font-size:12px;" onclick="updateAdminSubmissionStatus('${escapeHtml(item.referenceId)}')">Save</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

async function updateAdminSubmissionStatus(refId) {
  const passInput = document.getElementById('adminPasscodeInput');
  const passcode = (passInput?.value || '').trim();
  const selectEl = document.querySelector(`.js-admin-status-select[data-ref="${refId}"]`);
  const newStatus = selectEl ? selectEl.value : 'Pending';

  try {
    const resp = await fetch('/api/admin/update-status', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Key': passcode
      },
      body: JSON.stringify({ referenceId: refId, status: newStatus })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      showToast((data && data.error) || 'Failed to update status.');
      return;
    }
    showToast(`Updated ${refId} status to ${newStatus}`);
    await loadAdminSubmissions();
  } catch (err) {
    showToast('Error updating status.');
  }
}

const AUTH_STORAGE_KEY = 'trisys_auth_user_v1';
const AUTH_TOKEN_STORAGE_KEY = 'trisys_auth_token_v1';
let currentAuthMode = 'login';

function getStoredAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '';
  } catch (_) {
    return '';
  }
}

function getCustomerAuthHeaders(includeJson = false) {
  const h = {};
  if (includeJson) h['Content-Type'] = 'application/json';
  const tok = getStoredAuthToken();
  if (tok) h['Authorization'] = `Bearer ${tok}`;
  return h;
}

function getStoredAuthUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email ? parsed : null;
  } catch (e) {
    return null;
  }
}

function saveAuthUser(user, token) {
  try {
    if (user) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
      if (typeof token === 'string' && token) {
        localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
      }
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch (e) {
    // Ignore storage quota / privacy mode errors
  }
  renderAuthNavbarState();
}

function isPublicGuestRoute(pathname) {
  const clean = String(pathname || '/').replace(/\/+$/, '').toLowerCase() || '/';
  if (clean === '/' || clean === '/index.html') return true;
  if (clean === '/admin' || clean.startsWith('/admin/')) return true;
  return ['/login', '/signin', '/signup', '/register', '/account', '/auth.html'].includes(clean);
}

function redirectToLoginForGate(targetUrl) {
  const safeTarget = (targetUrl && targetUrl.startsWith('/') && !targetUrl.startsWith('//')) ? targetUrl : '/';
  const nextParam = (safeTarget && safeTarget !== '/') ? `next=${encodeURIComponent(safeTarget)}&` : '';
  window.location.href = `/login?${nextParam}reason=login_required`;
}

function isLoginRequiredByAdmin() {
  const liveCfg = appState.adminConfig?.accessControl;
  if (liveCfg && typeof liveCfg.requireLoginForInnerPages === 'boolean') {
    return liveCfg.requireLoginForInnerPages;
  }
  const cached = getCachedAdminAccessConfig();
  if (cached?.accessControl && typeof cached.accessControl.requireLoginForInnerPages === 'boolean') {
    return cached.accessControl.requireLoginForInnerPages;
  }
  return true;
}

function enforceCustomerAuthGate() {
  if (!isLoginRequiredByAdmin()) return true;
  if (getStoredAuthUser()) return true;
  if (isPublicGuestRoute(window.location.pathname)) return true;
  const requested = `${window.location.pathname || '/'}${window.location.search || ''}`;
  redirectToLoginForGate(requested);
  return false;
}

// Enforce immediately on script load so protected inner pages redirect right away
enforceCustomerAuthGate();

function logoutAuthUser() {
  saveAuthUser(null);
  showToast('You have been logged out.');
  if (isLoginRequiredByAdmin() && !isPublicGuestRoute(window.location.pathname)) {
    setTimeout(() => { window.location.href = '/'; }, 350);
  }
}

function initAuthSession() {
  initCustomerAdminSyncListener();
  if (!enforceCustomerAuthGate()) return;
  renderAuthNavbarState();
  setupNavbarAuthGateListener();
  verifyCustomerSessionWithServer();
  if (document.body?.dataset?.page === 'auth') {
    initAuthPage();
  }
}

let navbarAuthGateBound = false;
function setupNavbarAuthGateListener() {
  if (navbarAuthGateBound) return;
  const navMenu = document.getElementById('navMenu');
  if (!navMenu) return;
  navbarAuthGateBound = true;

  navMenu.addEventListener('click', (e) => {
    if (!isLoginRequiredByAdmin() || getStoredAuthUser()) return;
    const clickedNav = e.target.closest('.nav-item, .nav-dropdown, .dropdown-link, .dd-footer-link');
    if (!clickedNav) return;

    // Allow Home link without login
    if (clickedNav.matches('[data-nav="home"]') || clickedNav.getAttribute('href') === '/' || clickedNav.getAttribute('href') === '#home') {
      return;
    }

    e.preventDefault();
    e.stopPropagation();
    e.stopImmediatePropagation();

    const href = clickedNav.getAttribute('href');
    const targetUrl = (href && href.startsWith('/')) ? href : '/';
    showToast('Please sign in to access this section.');
    setTimeout(() => redirectToLoginForGate(targetUrl), 350);
  }, true);
}

function applyNavbarAuthLockState(isLoggedIn) {
  const navMenu = document.getElementById('navMenu');
  if (!navMenu) return;
  const unlocked = Boolean(isLoggedIn) || !isLoginRequiredByAdmin();

  const navTargets = navMenu.querySelectorAll(':scope > .nav-item, :scope > .nav-dropdown');
  navTargets.forEach(el => {
    const isHome = el.getAttribute('data-nav') === 'home' || el.getAttribute('href') === '/' || el.getAttribute('href') === '#home';
    if (isHome) {
      el.classList.remove('nav-locked');
      el.removeAttribute('data-locked');
      return;
    }
    if (unlocked) {
      el.classList.remove('nav-locked');
      el.removeAttribute('data-locked');
      el.removeAttribute('title');
    } else {
      el.classList.add('nav-locked');
      el.setAttribute('data-locked', 'true');
      el.setAttribute('title', 'Sign in to unlock navigation');
      el.classList.remove('open');
    }
  });
}

function renderAuthNavbarState() {
  const user = getStoredAuthUser();
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;

  const loginBtn = navActions.querySelector('[data-auth-nav="login"], button[onclick*="openAuthModal(\'login\')"]');
  const signupBtn = navActions.querySelector('[data-auth-nav="signup"], button[onclick*="openAuthModal(\'signup\')"], button[onclick*="navigateBusinessSolution(\'register\')"]');
  const existingPill = navActions.querySelector('.nav-user-pill');
  const existingLogout = navActions.querySelector('.nav-logout-btn');

  if (user) {
    if (loginBtn) loginBtn.hidden = true;
    if (signupBtn) signupBtn.hidden = true;

    const displayName = user.name || user.companyName || user.email.split('@')[0];
    const initials = displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('') || 'U';

    if (existingPill) {
      const av = existingPill.querySelector('.nav-user-avatar');
      const nm = existingPill.querySelector('.nav-user-name');
      if (av) av.textContent = initials;
      if (nm) nm.textContent = displayName;
    } else {
      const mobileToggle = navActions.querySelector('.mobile-toggle');
      const pill = document.createElement('a');
      pill.href = '/account';
      pill.className = 'nav-user-pill';
      pill.title = `${displayName} (${user.email}) — View Account`;
      pill.innerHTML = `<span class="nav-user-avatar">${escapeHtml(initials)}</span><span class="nav-user-name">${escapeHtml(displayName)}</span>`;

      const logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.className = 'btn btn-outline nav-logout-btn';
      logoutBtn.textContent = 'Logout';
      logoutBtn.onclick = logoutAuthUser;

      if (mobileToggle) {
        navActions.insertBefore(pill, mobileToggle);
        navActions.insertBefore(logoutBtn, mobileToggle);
      } else {
        navActions.appendChild(pill);
        navActions.appendChild(logoutBtn);
      }
    }
  } else {
    if (loginBtn) loginBtn.hidden = false;
    if (signupBtn) signupBtn.hidden = false;
    if (existingPill) existingPill.remove();
    if (existingLogout) existingLogout.remove();
  }
  applyNavbarAuthLockState(Boolean(user));
}

function initAuthPage() {
  const signedInView = document.getElementById('authSignedInView');
  const formsWrapper = document.getElementById('authFormsWrapper');
  const tabLogin = document.getElementById('tabBtnLogin');
  const tabSignup = document.getElementById('tabBtnSignup');
  const loginForm = document.getElementById('loginFormPanel');
  const signupForm = document.getElementById('signupFormPanel');
  const switchToSignupBtn = document.getElementById('switchToSignupBtn');
  const switchToLoginBtn = document.getElementById('switchToLoginBtn');
  const pageLogoutBtn = document.getElementById('authPageLogoutBtn');

  function getPostAuthRedirectUrl() {
    const params = new URLSearchParams(window.location.search);
    const next = (params.get('next') || '').trim();
    if (next && next.startsWith('/') && !next.startsWith('//') && !/^\/(login|signin|signup|register|account)/i.test(next)) {
      return next;
    }
    return '/account';
  }

  let customerPortalShipmentsCache = [];

  function cpStatusBadgeClass(status) {
    const s = String(status || '').toLowerCase();
    if (s.includes('deliver') || s.includes('complet')) return 'cp-badge-green';
    if (s.includes('transit') || s.includes('out for') || s.includes('uplift') || s.includes('customs')) return 'cp-badge-blue';
    if (s.includes('cancel') || s.includes('return')) return 'cp-badge-red';
    return 'cp-badge-amber';
  }

  function renderCustomerShipmentsList(filterText = '') {
    const listEl = document.getElementById('cpShipmentsList');
    if (!listEl) return;
    const q = String(filterText || '').trim().toLowerCase();
    const items = q
      ? customerPortalShipmentsCache.filter(s =>
          (s.trackingNo || '').toLowerCase().includes(q) ||
          (s.toCountry || '').toLowerCase().includes(q) ||
          (s.toCity || '').toLowerCase().includes(q) ||
          (s.fromCity || '').toLowerCase().includes(q) ||
          (s.carrier || '').toLowerCase().includes(q) ||
          (s.type || '').toLowerCase().includes(q) ||
          (s.status || '').toLowerCase().includes(q)
        )
      : customerPortalShipmentsCache;

    if (items.length === 0) {
      listEl.innerHTML = q
        ? `<div class="cp-empty-state"><p>No shipments matched "<strong>${escapeHtml(q)}</strong>".</p></div>`
        : `<div class="cp-empty-state">
            <h3>No shipments linked yet</h3>
            <p>Once an admin books a shipment under your email or you schedule a pickup, your AWB and live tracking details will appear here automatically.</p>
            <div style="display:flex; gap:10px; justify-content:center; flex-wrap:wrap; margin-top:12px;">
              <a href="/quote" class="btn btn-primary">Get a Shipping Quote</a>
              <a href="/schedule-pickup" class="btn btn-outline">Schedule Pickup</a>
            </div>
          </div>`;
      return;
    }

    listEl.innerHTML = items.map(s => {
      const trk = s.trackingNo || 'N/A';
      const routeFrom = [s.fromCity, s.fromCountry || 'India'].filter(Boolean).join(', ');
      const routeTo = [s.toCity, s.toCountry].filter(Boolean).join(', ');
      const events = Array.isArray(s.events) ? [...s.events].reverse() : [];
      const timelineHtml = events.length > 0
        ? events.map((ev, idx) => `
            <div class="cp-tl-item${idx === 0 ? ' latest' : ''}">
              <span class="cp-tl-dot" aria-hidden="true"></span>
              <div class="cp-tl-body">
                <div class="cp-tl-top">
                  <strong>${escapeHtml(ev.status || s.status || 'Update')}</strong>
                  <span class="cp-tl-time">${escapeHtml(ev.timestamp || s.date || '')}</span>
                </div>
                ${ev.location ? `<div class="cp-tl-loc">${escapeHtml(ev.location)}</div>` : ''}
                ${ev.description ? `<p class="cp-tl-desc">${escapeHtml(ev.description)}</p>` : ''}
              </div>
            </div>
          `).join('')
        : `<p class="cp-tl-empty">Shipment booked — awaiting initial hub scan.</p>`;

      return `
        <article class="cp-shipment-card">
          <div class="cp-shipment-top">
            <div>
              <div class="cp-awb-row">
                <span class="cp-awb-code">${escapeHtml(trk)}</span>
                <button type="button" class="cp-copy-btn" data-copy-awb="${escapeHtml(trk)}">Copy AWB</button>
                <span class="cp-status-badge ${cpStatusBadgeClass(s.status)}">${escapeHtml(s.status || 'Booked')}</span>
              </div>
              <div class="cp-route-line">
                <span>${escapeHtml(routeFrom)}</span>
                <span class="cp-route-arrow" aria-hidden="true">→</span>
                <span>${escapeHtml(routeTo || 'International')}</span>
              </div>
            </div>
            <div class="cp-shipment-actions">
              <a href="/track?awb=${encodeURIComponent(trk)}" class="btn btn-primary btn-sm">Full Tracking Page →</a>
            </div>
          </div>

          <div class="cp-details-grid">
            <div><span class="cp-detail-label">Shipment Type</span><strong>${escapeHtml(s.type || 'Parcel')}</strong></div>
            <div><span class="cp-detail-label">Weight</span><strong>${escapeHtml(s.weight || (s.weightKg ? `${s.weightKg} kg` : '—'))}</strong></div>
            <div><span class="cp-detail-label">Courier Partner</span><strong>${escapeHtml(s.carrier || 'Trisys Express')}</strong></div>
            <div><span class="cp-detail-label">Freight Amount</span><strong>${s.amountInr ? `₹ ${Number(s.amountInr).toLocaleString('en-IN')}` : '—'}</strong></div>
            <div><span class="cp-detail-label">Booked Date</span><strong>${escapeHtml(s.date || (s.createdAt || '').slice(0, 10) || '—')}</strong></div>
            <div><span class="cp-detail-label">Contact</span><strong>${escapeHtml(s.phone || s.email || '—')}</strong></div>
          </div>

          <div class="cp-tracking-box">
            <div class="cp-tracking-box-title">Live Tracking Activity (${events.length})</div>
            <div class="cp-timeline">${timelineHtml}</div>
          </div>
        </article>
      `;
    }).join('');

    listEl.querySelectorAll('[data-copy-awb]').forEach(btn => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-copy-awb') || '';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).then(() => showToast(`Copied AWB ${code}`)).catch(() => showToast(code));
        } else {
          showToast(code);
        }
      });
    });
  }

  async function loadCustomerPortalShipments(user) {
    const listEl = document.getElementById('cpShipmentsList');
    if (!user || (!user.email && !user.id)) return;
    if (listEl) listEl.innerHTML = '<p class="cp-loading-msg">Loading your shipments &amp; tracking updates...</p>';

    try {
      const qs = new URLSearchParams();
      if (user.email) qs.set('email', user.email);
      if (user.id) qs.set('userId', user.id);
      const resp = await fetch(`/api/customer/shipments?${qs.toString()}`, {
        headers: getCustomerAuthHeaders(false)
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data || !data.ok) {
        if (listEl) listEl.innerHTML = '<div class="cp-empty-state"><p>Could not load shipments right now. Please click Refresh.</p></div>';
        return;
      }

      customerPortalShipmentsCache = Array.isArray(data.shipments) ? data.shipments : [];
      const summary = data.summary || {};
      const setTxt = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val ?? 0); };
      setTxt('cpKpiTotal', summary.total ?? customerPortalShipmentsCache.length);
      setTxt('cpKpiTransit', summary.inTransit ?? 0);
      setTxt('cpKpiPending', summary.pending ?? 0);
      setTxt('cpKpiDelivered', summary.delivered ?? 0);

      const searchInput = document.getElementById('cpShipmentSearch');
      renderCustomerShipmentsList(searchInput ? searchInput.value : '');
    } catch (_) {
      if (listEl) listEl.innerHTML = '<div class="cp-empty-state"><p>Unable to connect to tracking server. Please try again.</p></div>';
    }
  }

  async function loadCustomerPortalTasks() {
    const listEl = document.getElementById('cpTasksList');
    if (!listEl) return;
    const tok = getStoredAuthToken();
    if (!tok) {
      listEl.innerHTML = '<div class="cp-empty-state"><p>Please sign in again to securely view your assigned tasks.</p></div>';
      return;
    }
    listEl.innerHTML = '<p class="cp-loading-msg">Loading your assigned tasks...</p>';
    try {
      const resp = await fetch('/api/customer/tasks', {
        headers: getCustomerAuthHeaders(false)
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data || !data.ok) {
        listEl.innerHTML = `<div class="cp-empty-state"><p>${escapeHtml((data && data.error) || 'Unable to load assigned tasks.')}</p></div>`;
        return;
      }
      const tasks = Array.isArray(data.tasks) ? data.tasks : [];
      const canSubmit = data.customer?.permissions?.canSubmitWork !== false;
      const todayStr = new Date().toISOString().slice(0, 10);

      if (!tasks.length) {
        listEl.innerHTML = '<div class="cp-empty-state"><p>No tasks have been assigned to your account yet. When an administrator assigns work to you, it will appear here automatically.</p></div>';
        return;
      }

      const fmtDmy = (d) => {
        const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
        return m ? `${m[3]}/${m[2]}/${m[1]}` : (d || '—');
      };
      listEl.innerHTML = tasks.map(t => {
        const pct = Math.max(0, Math.min(100, Number(t.progressPct) || 0));
        const isApproved = String(t.status || '').toLowerCase() === 'approved';
        const isOverdue = t.deadline && t.deadline < todayStr && !isApproved;
        const statusColor = isApproved ? '#065F46;background:#D1FAE5;' :
                            t.status === 'Rejected' ? '#991B1B;background:#FEE2E2;' :
                            t.status === 'Submitted' ? '#1E40AF;background:#DBEAFE;' :
                            '#92400E;background:#FEF3C7;';
        return `
          <article class="cp-shipment-item" style="border:1px solid #E2E8F0; border-radius:12px; padding:18px; margin-bottom:14px; background:#FFFFFF;">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:12px; flex-wrap:wrap; margin-bottom:10px;">
              <div>
                <div style="font-size:11.5px; font-weight:700; color:#64748B;">${escapeHtml(t.id)} • Priority: <strong style="color:#0F172A;">${escapeHtml(t.priority || 'Medium')}</strong></div>
                <h3 style="font-size:16px; font-weight:800; color:#0F172A; margin:3px 0 4px 0;">${escapeHtml(t.title)}</h3>
                ${t.description ? `<p style="font-size:13px; color:#475569; margin:0; line-height:1.5;">${escapeHtml(t.description)}</p>` : ''}
              </div>
              <span style="display:inline-flex; align-items:center; padding:4px 12px; border-radius:999px; font-size:12px; font-weight:700; color:${statusColor}">${escapeHtml(t.status || 'Assigned')}</span>
            </div>

            <div style="display:flex; flex-wrap:wrap; gap:16px; font-size:12.5px; color:#475569; margin-bottom:12px;">
              <span><strong>Start Date:</strong> ${escapeHtml(fmtDmy(t.startDate))}</span>
              <span style="${isOverdue ? 'color:#DC2626; font-weight:700;' : ''}"><strong>Deadline:</strong> ${escapeHtml(fmtDmy(t.deadline))}${isOverdue ? ' (Overdue)' : ''}</span>
              <span><strong>Progress:</strong> ${pct}%</span>
            </div>

            <div style="height:8px; background:#E2E8F0; border-radius:999px; overflow:hidden; margin-bottom:12px;">
              <div style="height:100%; width:${pct}%; background:${isApproved ? '#10B981' : '#EA1D25'}; transition:width 0.25s ease;"></div>
            </div>

            ${t.adminFeedback ? `
              <div style="padding:10px 14px; border-radius:8px; background:${t.status === 'Rejected' ? '#FEF2F2' : '#ECFDF5'}; border:1px solid ${t.status === 'Rejected' ? '#FECACA' : '#A7F3D0'}; color:${t.status === 'Rejected' ? '#991B1B' : '#065F46'}; font-size:12.5px; margin-bottom:12px;">
                <strong>Admin Feedback:</strong> ${escapeHtml(t.adminFeedback)}
              </div>
            ` : ''}

            ${!isApproved && canSubmit ? `
              <form onsubmit="event.preventDefault(); submitCustomerTaskUpdate('${escapeHtml(t.id)}', 'In Progress');" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px; padding-top:10px; border-top:1px solid #F1F5F9;">
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:700; color:#475569; margin-bottom:4px;">Progress (%)</label>
                  <input type="number" id="cpTaskProg-${escapeHtml(t.id)}" min="0" max="100" value="${pct}" class="standard-input" style="width:100%; height:36px; padding:0 10px;">
                </div>
                <div>
                  <label style="display:block; font-size:11.5px; font-weight:700; color:#475569; margin-bottom:4px;">Deliverable Link / Reference (Optional)</label>
                  <input type="text" id="cpTaskUrl-${escapeHtml(t.id)}" value="${escapeHtml(t.submissionUrl || '')}" placeholder="Invoice ref, Drive link, or doc ID" class="standard-input" style="width:100%; height:36px; padding:0 10px;">
                </div>
                <div style="grid-column:1 / -1;">
                  <label style="display:block; font-size:11.5px; font-weight:700; color:#475569; margin-bottom:4px;">Work Update / Completion Summary</label>
                  <textarea id="cpTaskNotes-${escapeHtml(t.id)}" rows="2" class="standard-input" style="width:100%; padding:8px 10px;" placeholder="Describe progress or completed work for admin review...">${escapeHtml(t.submissionNotes || '')}</textarea>
                </div>
                <div style="grid-column:1 / -1; display:flex; gap:10px; justify-content:flex-end; flex-wrap:wrap;">
                  <button type="submit" class="btn btn-outline" style="height:36px; padding:0 14px; font-size:12.5px;">Save Progress</button>
                  <button type="button" class="btn btn-primary" style="height:36px; padding:0 16px; font-size:12.5px;" onclick="submitCustomerTaskUpdate('${escapeHtml(t.id)}', 'Submitted')">Submit Completed Work</button>
                </div>
              </form>
            ` : !isApproved ? `<div style="font-size:12px; color:#92400E; background:#FEF3C7; padding:8px 12px; border-radius:8px;">Work submission is currently disabled for your account by the administrator.</div>` : ''}
          </article>
        `;
      }).join('');
    } catch (_) {
      listEl.innerHTML = '<div class="cp-empty-state"><p>Unable to load assigned tasks right now.</p></div>';
    }
  }

  window.refreshCustomerPortalTasks = loadCustomerPortalTasks;
  window.submitCustomerTaskUpdate = async function(taskId, targetStatus) {
    const prog = Number(document.getElementById(`cpTaskProg-${taskId}`)?.value ?? 0);
    const submissionNotes = (document.getElementById(`cpTaskNotes-${taskId}`)?.value || '').trim();
    const submissionUrl = (document.getElementById(`cpTaskUrl-${taskId}`)?.value || '').trim();
    try {
      const resp = await fetch('/api/customer/tasks/update', {
        method: 'POST',
        headers: getCustomerAuthHeaders(true),
        body: JSON.stringify({
          taskId,
          progressPct: prog,
          status: targetStatus,
          submissionNotes,
          submissionUrl
        })
      });
      const data = await resp.json().catch(() => null);
      if (!resp.ok || !data || !data.ok) {
        showToast((data && data.error) || 'Could not update task.');
        return;
      }
      broadcastCustomerActivity({
        action: 'task_update',
        ref: taskId,
        customer: getStoredAuthUser()?.name || 'Customer',
        route: `Task ${targetStatus}`,
        details: `${data.task?.title || taskId} (${data.task?.progressPct || prog}%)`
      });
      showToast(data.message || `Task ${taskId} updated!`);
      loadCustomerPortalTasks();
    } catch (_) {
      showToast('Network error updating task.');
    }
  };

  const refreshTasksBtn = document.getElementById('cpRefreshTasksBtn');
  if (refreshTasksBtn) {
    refreshTasksBtn.addEventListener('click', () => loadCustomerPortalTasks());
  }

  function renderSignedInCard() {
    const user = getStoredAuthUser();
    const portalDash = document.getElementById('customerPortalDashboard');
    const authCard = document.getElementById('authPageCard');

    if (user && portalDash && authCard) {
      portalDash.hidden = false;
      authCard.hidden = true;
      const displayName = user.name || user.companyName || user.email.split('@')[0];
      const initials = displayName.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || 'U';
      const avEl = document.getElementById('cpAccountAvatar');
      const nameEl = document.getElementById('cpAccountName');
      const emailEl = document.getElementById('cpAccountEmail');
      const metaEl = document.getElementById('cpAccountMeta');
      if (avEl) avEl.textContent = initials;
      if (nameEl) nameEl.textContent = displayName;
      if (emailEl) emailEl.textContent = `Login ID: ${user.email}`;
      if (metaEl) {
        const badges = [
          `<span class="auth-meta-pill">${escapeHtml(user.accountType || 'Customer')} Account</span>`,
          user.id ? `<span class="auth-meta-pill">Customer ID: ${escapeHtml(user.id)}</span>` : '',
          user.phone ? `<span class="auth-meta-pill">${escapeHtml(user.phone)}</span>` : '',
          user.status ? `<span class="auth-meta-pill">Status: ${escapeHtml(user.status)}</span>` : ''
        ].filter(Boolean).join('');
        metaEl.innerHTML = badges;
      }
      loadCustomerPortalTasks();
      loadCustomerPortalShipments(user);
      return true;
    }

    if (portalDash) portalDash.hidden = true;
    if (authCard) authCard.hidden = false;
    if (signedInView) signedInView.hidden = true;
    if (formsWrapper) formsWrapper.hidden = false;
    return false;
  }

  const cpLogoutBtn = document.getElementById('cpLogoutBtn');
  if (cpLogoutBtn) {
    cpLogoutBtn.addEventListener('click', () => {
      logoutAuthUser();
      renderSignedInCard();
      setAuthTab('login', false);
    });
  }
  const cpSearchInput = document.getElementById('cpShipmentSearch');
  if (cpSearchInput) {
    cpSearchInput.addEventListener('input', () => renderCustomerShipmentsList(cpSearchInput.value));
  }
  const cpRefreshBtn = document.getElementById('cpRefreshShipmentsBtn');
  if (cpRefreshBtn) {
    cpRefreshBtn.addEventListener('click', () => {
      const user = getStoredAuthUser();
      if (user) loadCustomerPortalShipments(user);
    });
  }

  function setAuthTab(mode, updateHistory = true) {
    const isSignup = mode === 'signup';
    if (tabLogin) {
      tabLogin.classList.toggle('active', !isSignup);
      tabLogin.setAttribute('aria-selected', String(!isSignup));
    }
    if (tabSignup) {
      tabSignup.classList.toggle('active', isSignup);
      tabSignup.setAttribute('aria-selected', String(isSignup));
    }
    if (loginForm) loginForm.hidden = isSignup;
    if (signupForm) signupForm.hidden = !isSignup;

    if (updateHistory) {
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      const nextQuery = next ? `?next=${encodeURIComponent(next)}` : '';
      const targetPath = isSignup ? `/signup${nextQuery}` : `/login${nextQuery}`;
      if (`${window.location.pathname}${window.location.search}` !== targetPath) {
        window.history.replaceState({ authMode: mode }, '', targetPath);
      }
    }
  }

  // Wire Show/Hide password toggles
  document.querySelectorAll('[data-toggle-pass]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.togglePass);
      if (!input) return;
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.textContent = showing ? 'Show' : 'Hide';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  });

  if (tabLogin) tabLogin.addEventListener('click', () => setAuthTab('login'));
  if (tabSignup) tabSignup.addEventListener('click', () => setAuthTab('signup'));
  if (switchToSignupBtn) switchToSignupBtn.addEventListener('click', () => setAuthTab('signup'));
  if (switchToLoginBtn) switchToLoginBtn.addEventListener('click', () => setAuthTab('login'));
  if (pageLogoutBtn) {
    pageLogoutBtn.addEventListener('click', () => {
      logoutAuthUser();
      renderSignedInCard();
      setAuthTab('login', false);
    });
  }

  // Pre-fill email if passed via ?email=... (e.g. from Admin Portal confirmation link)
  const initialEmailParam = (new URLSearchParams(window.location.search).get('email') || '').trim();
  const loginEmailField = document.getElementById('pageLoginEmail');
  if (initialEmailParam && loginEmailField) {
    loginEmailField.value = initialEmailParam;
  }

  // Handle Login submit
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = (document.getElementById('pageLoginEmail')?.value || '').trim();
      const password = document.getElementById('pageLoginPassword')?.value || '';
      const errEl = document.getElementById('pageLoginError');
      const okEl = document.getElementById('pageLoginSuccess');
      const btn = document.getElementById('pageLoginSubmit');

      if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
      if (okEl) { okEl.hidden = true; okEl.textContent = ''; }

      if (!email || !email.includes('@')) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter a valid email address.'; }
        return;
      }
      if (!password) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter your password.'; }
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Signing In...'; }
      try {
        const resp = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data || !data.ok) {
          if (errEl) {
            errEl.hidden = false;
            errEl.textContent = (data && data.error) || 'Invalid email or password.';
          }
          return;
        }
        saveAuthUser(data.user || data.account, data.token || '');
        if (okEl) {
          okEl.hidden = false;
          okEl.textContent = data.message || 'Signed in successfully! Redirecting...';
        }
        showToast(data.message || 'Signed in successfully!');
        setTimeout(() => { window.location.href = getPostAuthRedirectUrl(); }, 700);
      } catch (err) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Unable to connect right now. Please try again.'; }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Sign In'; }
      }
    });
  }

  // Handle Sign Up submit
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = (document.getElementById('pageSignupName')?.value || '').trim();
      const email = (document.getElementById('pageSignupEmail')?.value || '').trim();
      const phone = (document.getElementById('pageSignupPhone')?.value || '').trim();
      const password = document.getElementById('pageSignupPassword')?.value || '';
      const confirmPassword = document.getElementById('pageSignupConfirm')?.value || '';
      const errEl = document.getElementById('pageSignupError');
      const okEl = document.getElementById('pageSignupSuccess');
      const btn = document.getElementById('pageSignupSubmit');

      if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
      if (okEl) { okEl.hidden = true; okEl.textContent = ''; }

      if (name.length < 2) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter your full name (at least 2 characters).'; }
        return;
      }
      if (!email || !email.includes('@')) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter a valid email address.'; }
        return;
      }
      if (password.length < 6) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Password must be at least 6 characters long.'; }
        return;
      }
      if (password !== confirmPassword) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Passwords do not match. Please check and try again.'; }
        return;
      }

      if (btn) { btn.disabled = true; btn.textContent = 'Creating Account...'; }
      try {
        const resp = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, email, phone, password, confirmPassword })
        });
        const data = await resp.json().catch(() => null);
        if (!resp.ok || !data || !data.ok) {
          if (errEl) {
            errEl.hidden = false;
            errEl.textContent = (data && data.error) || 'Unable to create account.';
          }
          return;
        }
        broadcastCustomerActivity({
          action: 'customer_signup',
          ref: data.user?.id || email,
          customer: name,
          route: 'Customer Portal Sign-Up',
          details: data.pendingApproval ? `${email} (Pending Admin Approval)` : `${email} (Active)`
        });
        if (data.pendingApproval) {
          if (okEl) {
            okEl.hidden = false;
            okEl.textContent = data.message || 'Account created! Awaiting administrator approval before sign-in.';
          }
          showToast(data.message || 'Account created! Awaiting administrator approval.');
          return;
        }
        saveAuthUser(data.user, data.token || '');
        if (okEl) {
          okEl.hidden = false;
          okEl.textContent = data.message || 'Account created! Redirecting...';
        }
        showToast(data.message || 'Account created successfully!');
        setTimeout(() => { window.location.href = getPostAuthRedirectUrl(); }, 700);
      } catch (err) {
        if (errEl) { errEl.hidden = false; errEl.textContent = 'Unable to connect right now. Please try again.'; }
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = 'Create Account'; }
      }
    });
  }

  // Initial state
  if (!renderSignedInCard()) {
    const path = (window.location.pathname || '').toLowerCase();
    const params = new URLSearchParams(window.location.search);
    if ((params.get('reason') === 'login_required' || params.get('reason') === 'access_restricted') && formsWrapper && !document.getElementById('authGateNotice')) {
      const notice = document.createElement('div');
      notice.id = 'authGateNotice';
      notice.className = 'auth-gate-notice';
      notice.textContent = params.get('reason') === 'access_restricted'
        ? (params.get('msg') || 'Your account access has been restricted by the administrator. Please contact support.')
        : 'Please sign in or create an account to access Ship, Track, Rates, Services, and all portal features.';
      formsWrapper.insertBefore(notice, formsWrapper.firstChild);
    }
    const initialMode = (path.includes('signup') || path.includes('register') || params.get('mode') === 'signup')
      ? 'signup'
      : 'login';
    setAuthTab(initialMode, false);
  }
}

function openAuthModal(type = 'login') {
  const isSignup = type === 'signup';
  const currentPath = `${window.location.pathname || '/'}${window.location.search || ''}`;
  const isAlreadyAuthPage = /^\/(login|signin|signup|register|account)/i.test(window.location.pathname || '');
  const nextQuery = (!isAlreadyAuthPage && currentPath && currentPath !== '/')
    ? `?next=${encodeURIComponent(currentPath)}`
    : '';
  window.location.href = (isSignup ? '/signup' : '/login') + nextQuery;
}

function closeAuthModal() {
  closeModal('authModal');
}

async function handleAuthSubmit() {
  const nameEl = document.getElementById('authName');
  const emailEl = document.getElementById('authEmail');
  const passEl = document.getElementById('authPassword');
  const errEl = document.getElementById('authModalError');
  const statusBox = document.getElementById('authModalStatusBox');
  const submitBtn = document.getElementById('authSubmitBtn');

  const isSignup = currentAuthMode === 'signup';
  const name = (nameEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const password = passEl?.value || '';

  if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  if (statusBox) { statusBox.hidden = true; statusBox.innerHTML = ''; }

  if (isSignup && name.length < 2) {
    if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter your full name.'; }
    return;
  }
  if (!email || !email.includes('@')) {
    if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter a valid email address.'; }
    return;
  }
  if (isSignup && password.length < 6) {
    if (errEl) { errEl.hidden = false; errEl.textContent = 'Password must be at least 6 characters long.'; }
    return;
  }
  if (!password) {
    if (errEl) { errEl.hidden = false; errEl.textContent = 'Please enter your password.'; }
    return;
  }

  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.textContent = isSignup ? 'Creating Account...' : 'Signing in...';
  }

  try {
    const endpoint = isSignup ? '/api/auth/signup' : '/api/auth/login';
    const bodyPayload = isSignup ? { name, email, password } : { email, password };

    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload)
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = (data && data.error) || (isSignup ? 'Unable to create account.' : 'Invalid email or password.');
      }
      return;
    }

    const user = data.user || data.account;
    if (isSignup) {
      broadcastCustomerActivity({
        action: 'customer_signup',
        ref: user?.id || email,
        customer: name || user?.name || email,
        route: 'Customer Portal Sign-Up',
        details: data.pendingApproval ? `${email} (Pending Admin Approval)` : `${email} (Active)`
      });
    }
    if (user && !data.pendingApproval) {
      saveAuthUser(user, data.token || '');
    }

    if (statusBox) {
      statusBox.hidden = false;
      const label = user?.companyName ? `${user.companyName} (${user.id})` : (user?.name || email);
      const subText = user?.accountType === 'Business'
        ? `Business Account • Status: <b>${escapeHtml(user.status || 'Active')}</b>`
        : `Signed in as <b>${escapeHtml(user?.email || email)}</b>`;
      statusBox.innerHTML = `
        <div class="pickup-confirmed-banner" style="margin-top:4px;">
          <strong>${isSignup ? 'Account Created' : 'Signed In'}: ${escapeHtml(label)}</strong>
          <p style="margin-top:4px; font-size:12.5px;">${subText}</p>
        </div>
      `;
    }

    showToast(data.message || (isSignup ? 'Account created successfully!' : 'Signed in successfully!'));
    setTimeout(() => closeModal('authModal'), 1100);
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Unable to connect right now. Please try again.';
    }
  } finally {
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = isSignup ? 'Create Account' : 'Login';
    }
  }
}

// Search: opens the search panel
function toggleSearch() {
  openSearch();
}

const SEARCH_INDEX = [
  { group: 'Ship', title: 'Get a Quote', sub: 'Instant international rates', action: () => goToTab('quote'), keys: 'quote price cost calculate ship send' },
  { group: 'Ship', title: 'Track Shipment', sub: 'Live status with AWB number', action: () => goToTab('track'), keys: 'track tracking awb status where' },
  { group: 'Ship', title: 'Schedule Pickup', sub: 'Doorstep collection', action: () => goToTab('pickup'), keys: 'pickup collect book slot doorstep' },
  { group: 'Ship', title: 'Find Rates', sub: 'Compare Economy, Express & NFO', action: () => goToTab('rates'), keys: 'rates tariff price compare' },
  { group: 'Services', title: 'Document Courier', sub: 'Certificates, contracts, passports', action: () => openServiceFromSearch('document'), keys: 'document papers certificate passport' },
  { group: 'Services', title: 'Parcel Shipping', sub: 'Personal & business parcels', action: () => openServiceFromSearch('parcel'), keys: 'parcel box package gift' },
  { group: 'Services', title: 'Medicine Courier', sub: 'Compliant prescription shipping', action: () => openServiceFromSearch('medicine'), keys: 'medicine pharma prescription drug' },
  { group: 'Services', title: 'E-commerce Logistics', sub: 'Cross-border store fulfilment', action: () => openServiceFromSearch('ecommerce'), keys: 'ecommerce shopify woocommerce store online' },
  { group: 'Services', title: 'Bulk & Commercial', sub: 'B2B cargo and pallets', action: () => openServiceFromSearch('bulk'), keys: 'bulk commercial cargo b2b pallet freight' },
  { group: 'Help', title: 'Business Solutions', sub: 'Volume pricing & integrations', action: () => openModal('businessModal'), keys: 'business account volume discount' },
  { group: 'Help', title: 'FAQs', sub: 'Answers to common questions', action: () => navigateToHelpPage('faqs'), keys: 'faq help question answers' },
  { group: 'Help', title: 'Customs & Documents', sub: 'What you need to ship abroad', action: () => navigateToHelpPage('customs'), keys: 'customs documents kyc id invoice packing list' },
  { group: 'Help', title: 'Contact Support', sub: '24/7 phone, email & WhatsApp', action: () => navigateToHelpPage('contact'), keys: 'contact support call email whatsapp phone' }
];

function openServiceFromSearch(service) {
  navigateToServicePage(service);
}

let searchResultsCache = [];

function openSearch() {
  closeMobileNav();
  const input = document.getElementById('searchInput');
  input.value = '';
  renderSearchResults('');
  openModal('searchModal');
}

function setupSearch() {
  const input = document.getElementById('searchInput');
  if (!input) return;

  input.addEventListener('input', () => renderSearchResults(input.value));
  input.addEventListener('keydown', (e) => {
    const items = Array.from(document.querySelectorAll('.search-result'));
    const current = items.findIndex(el => el.classList.contains('is-active'));
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!items.length) return;
      const next = e.key === 'ArrowDown'
        ? (current + 1) % items.length
        : (current - 1 + items.length) % items.length;
      items.forEach(el => el.classList.remove('is-active'));
      items[next].classList.add('is-active');
      items[next].scrollIntoView({ block: 'nearest' });
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      runSearchResult(current >= 0 ? current : 0);
    }
  });

  // Ctrl/Cmd + K or "/" opens search from anywhere
  document.addEventListener('keydown', (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName);
    if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !typing)) {
      e.preventDefault();
      openSearch();
    }
  });
}

function renderSearchResults(query) {
  const box = document.getElementById('searchResults');
  const q = query.trim().toLowerCase();
  const results = [];

  // Looks like a tracking number? Offer to track it first
  if (q.length >= 6 && /\d/.test(q) && /^[a-z0-9-]+$/i.test(q)) {
    results.push({
      group: 'Tracking', title: `Track "${query.trim().toUpperCase()}"`, sub: 'Show live shipment status',
      action: () => {
        document.getElementById('trackingInput').value = query.trim().toUpperCase();
        switchMainTab('track');
        simulateTracking();
      }
    });
  }

  const pages = q
    ? SEARCH_INDEX.filter(i => (i.title + ' ' + i.sub + ' ' + i.keys).toLowerCase().includes(q))
    : SEARCH_INDEX.slice(0, 6);
  results.push(...pages);

  const countries = q
    ? supportedCountries.filter(c => c.name.toLowerCase().includes(q) || c.zone.toLowerCase().includes(q) || c.code.toLowerCase() === q)
    : [];
  countries.forEach(c => results.push({
    group: 'Countries', title: c.name, sub: `${c.zone} • Ship from India in 3–5 days`, flag: c.code,
    action: () => {
      appState.toCountry = { code: c.code, name: c.name, flagSvg: getFlagSvg(c.code) };
      updateCountryUI();
      goToTab('quote');
      showToast(`Destination set to ${c.name}`);
    }
  }));

  searchResultsCache = results;

  if (!results.length) {
    box.innerHTML = `<p class="search-empty">No results for "${escapeHtml(query)}". Try a service, a country, or a tracking number.</p>`;
    return;
  }

  let lastGroup = '';
  box.innerHTML = results.map((r, i) => {
    const heading = r.group !== lastGroup ? `<p class="search-group">${r.group}</p>` : '';
    lastGroup = r.group;
    const icon = r.flag
      ? `<span class="flag-icon">${getFlagSvg(r.flag)}</span>`
      : `<span class="search-dot"></span>`;
    return `${heading}<button type="button" class="search-result${i === 0 ? ' is-active' : ''}" data-index="${i}" role="option">
      ${icon}
      <span class="search-text"><strong>${escapeHtml(r.title)}</strong><small>${escapeHtml(r.sub)}</small></span>
      <svg class="search-go" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true"><path d="M3 8H13M9 4L13 8L9 12" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
    </button>`;
  }).join('');

  box.querySelectorAll('.search-result').forEach(btn => {
    btn.addEventListener('click', () => runSearchResult(Number(btn.dataset.index)));
    btn.addEventListener('mouseenter', () => {
      box.querySelectorAll('.search-result').forEach(el => el.classList.remove('is-active'));
      btn.classList.add('is-active');
    });
  });
}

function runSearchResult(index) {
  const result = searchResultsCache[index];
  if (!result) return;
  closeModal('searchModal');
  setTimeout(result.action, 80);
}

/* --------------------------------------------------------------------------
   Layout helpers: mobile nav, sticky navbar, scroll reveal, counters
   -------------------------------------------------------------------------- */
// Mobile Nav Toggle
function setupMobileNav() {
  const toggle = document.getElementById('mobileToggle');
  const menu = document.getElementById('navMenu');
  if (!toggle || !menu) return;

  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('active');
    toggle.setAttribute('aria-expanded', String(open));
  });

  // Close after choosing a link
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMobileNav));

  // Close when clicking outside
  document.addEventListener('click', (e) => {
    if (menu.classList.contains('active') && !menu.contains(e.target) && !toggle.contains(e.target)) {
      closeMobileNav();
    }
  });
}

function closeMobileNav() {
  const toggle = document.getElementById('mobileToggle');
  const menu = document.getElementById('navMenu');
  if (menu) menu.classList.remove('active');
  if (toggle) toggle.setAttribute('aria-expanded', 'false');
  if (typeof closeAllDropdowns === 'function') closeAllDropdowns();
}

function setupNavbarShadow() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  const update = () => navbar.classList.toggle('is-scrolled', window.scrollY > 8);
  update();
  window.addEventListener('scroll', update, { passive: true });
}

function setupScrollReveal() {
  const items = document.querySelectorAll('.reveal');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!('IntersectionObserver' in window) || reduceMotion) {
    items.forEach(el => el.classList.add('is-visible'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      entry.target.querySelectorAll('[data-count]').forEach(animateCounter);
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  items.forEach(el => observer.observe(el));
}

// Count-up animation for numeric stats (e.g. 10,000+)
function animateCounter(el) {
  const target = parseInt(el.dataset.count, 10);
  const suffix = el.dataset.suffix || '';
  if (!target) return;

  const duration = 1400;
  const start = performance.now();

  const tick = (now) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(target * eased).toLocaleString('en-US') + suffix;
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

// Small utility to keep user input out of innerHTML
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

/* ==========================================================================
   HELP CENTRE (FAQs, Customs & Documents, Contact Support)
   ========================================================================== */
const HELP_SECTION_CONFIG = {
  faqs: {
    key: 'faqs',
    path: '/help/faqs',
    pageTitle: 'FAQs — Answers to Common Questions | TRISYS EXPRESS Help Centre',
    breadcrumb: 'FAQs — Answers to Common Questions',
    badge: 'FAQs • Answers to Common Questions',
    heading: 'Frequently Asked Questions (FAQs)',
    subtitle: 'Search verified answers covering shipment creation, domestic & international shipping, live AWB tracking, delivery estimates, volumetric weight, customs clearance, required documents, prohibited items, claims, and business accounts.'
  },
  customs: {
    key: 'customs',
    path: '/help/customs-documents',
    pageTitle: 'Customs & Documents — What You Need to Ship Abroad | TRISYS EXPRESS',
    breadcrumb: 'Customs & Documents — What You Need to Ship Abroad',
    badge: 'Export Compliance & Customs Documentation',
    heading: 'Customs & Documents — What You Need to Ship Abroad',
    subtitle: 'Complete guide to Commercial & Proforma Invoices, Packing Lists, CSB-IV/CSB-V declarations, mandatory Indian KYC, prescription medicine rules, prohibited goods, destination-country notes, downloadable templates, and document pre-check.'
  },
  contact: {
    key: 'contact',
    path: '/help/contact-support',
    pageTitle: 'Contact Support — 24/7 Phone, Email & WhatsApp | TRISYS EXPRESS',
    breadcrumb: 'Contact Support — 24/7 Phone, Email & WhatsApp',
    badge: '24/7 Customer & Customs Support Desk',
    heading: 'Contact Support — 24/7 Phone, Email & WhatsApp',
    subtitle: 'Reach our support desk directly via toll-free phone, email, or WhatsApp, submit a structured support enquiry for shipment tracking, customs holds, pickup rescheduling, or billing, and look up your live ticket status.'
  }
};

const CUSTOMS_COUNTRY_GUIDES = {
  US: {
    country: 'United States (USA)',
    code: 'US',
    corridorSummary: 'Express Air: 3–4 business days • Economy: 6–8 business days • Next Flight Out: 2–3 business days',
    requiredDocs: [
      'Sender KYC: Government Photo ID (Aadhaar / Passport / PAN) for personal shipments; IEC + GSTIN + AD Code for commercial exports.',
      'Invoice: 3 copies of Commercial or Proforma Invoice in USD with 6–8 digit HS codes and country of origin ("Made in India").',
      'Medicines & Food Items: Prescription medicines require Doctor Prescription + Pharmacy Tax Bill; food/dietary supplements require US FDA Prior Notice guidance.'
    ],
    regulatoryNote: 'US CBP Section 321 de minimis threshold generally applies up to USD 800 for eligible non-restricted shipments, subject to commodity-specific CBP/FDA regulations and HS classification.'
  },
  GB: {
    country: 'United Kingdom (UK)',
    code: 'GB',
    corridorSummary: 'Express Air: 3–4 business days • Economy: 6–8 business days • Next Flight Out: 2–3 business days',
    requiredDocs: [
      'Sender KYC: Valid Indian Government Photo ID + signed Proforma/Commercial Invoice in GBP or USD.',
      'B2B & E-commerce: UK recipient EORI number is required for B2B cargo; UK VAT / HMRC rules apply to commercial e-commerce orders.',
      'Packing List: Mandatory for multi-box parcels, student relocations, and commercial consignments.'
    ],
    regulatoryNote: 'UK HMRC assesses import VAT and applicable customs duty based on CIF value, commodity HS code, and whether the shipment is declared as a personal gift, personal effects, or commercial sale.'
  },
  AE: {
    country: 'United Arab Emirates (UAE — Dubai / Abu Dhabi)',
    code: 'AE',
    corridorSummary: 'Express Air: 2–3 business days • Economy: 4–6 business days • Next Flight Out: 1–2 business days',
    requiredDocs: [
      'Sender KYC & Invoice: Government Photo ID + itemized Commercial/Proforma Invoice in AED or USD.',
      'Recipient Details: Active UAE mobile number (+971), P.O. Box or Makani number, and Emirates ID / Trade License for commercial imports.',
      'Medicine Shipments: Strict MOHAP compliance—must include original doctor prescription, hospital/clinic stamp, and pharmacy invoice; controlled psychotropics are prohibited.'
    ],
    regulatoryNote: 'UAE Federal Customs Authority applies standard 5% VAT and GCC customs tariff rules based on declared CIF value and HS tariff heading.'
  },
  CA: {
    country: 'Canada',
    code: 'CA',
    corridorSummary: 'Express Air: 3–5 business days • Economy: 6–8 business days • Next Flight Out: 2–3 business days',
    requiredDocs: [
      'Sender KYC & Invoice: Government Photo ID + detailed Commercial/Proforma Invoice in CAD or USD.',
      'Recipient Contact: Complete Canadian street address, 6-character alphanumeric postal code (e.g. M5V 2T6), and recipient phone/email for CBSA carrier notifications.',
      'Commercial Imports: Canadian Business Number (BN) / CARM registration is required for B2B commercial importers.'
    ],
    regulatoryNote: 'Canada Border Services Agency (CBSA) assesses applicable GST/PST/HST and duties on imported goods above low-value thresholds depending on origin and classification.'
  },
  AU: {
    country: 'Australia',
    code: 'AU',
    corridorSummary: 'Express Air: 4–5 business days • Economy: 6–9 business days • Next Flight Out: 2–3 business days',
    requiredDocs: [
      'Sender KYC & Invoice: Government Photo ID + itemized Commercial/Proforma Invoice in AUD or USD.',
      'Biosecurity & Quarantine Declaration: Strict Australian Border Force (ABF) and DAFF biosecurity rules apply to food, wooden handicrafts, plant products, and seeds.',
      'Medicines: TGA personal importation scheme allows up to 3 months personal supply with a valid doctor prescription and pharmacy bill.'
    ],
    regulatoryNote: 'Australian Border Force (ABF) and DAFF inspect all incoming parcels for biosecurity compliance. Undeclared food, dairy, seeds, or untreated wood face mandatory quarantine seizure.'
  },
  DE: {
    country: 'Germany & European Union (EU)',
    code: 'DE',
    corridorSummary: 'Express Air: 3–4 business days • Economy: 6–8 business days • Next Flight Out: 2–3 business days',
    requiredDocs: [
      'ICS2 Compliance: Accurate 6-digit HS code and detailed plain-English item description are mandatory under EU Import Control System 2 (ICS2).',
      'E-commerce & B2B: Provide IOSS number (for B2C orders ≤ EUR 150) or recipient EORI number + VAT ID for B2B commercial shipments.',
      'Medicines Warning: Several EU member states (including Germany) restrict personal importation of medicines by post/courier unless authorized; contact our customs desk before shipping pharmaceuticals to the EU.'
    ],
    regulatoryNote: 'All shipments into the European Union are subject to import VAT from the first Euro unless cleared via a registered IOSS number, plus customs duty above EUR 150.'
  },
  SG: {
    country: 'Singapore',
    code: 'SG',
    corridorSummary: 'Express Air: 2–3 business days • Economy: 4–6 business days • Next Flight Out: 1–2 business days',
    requiredDocs: [
      'Sender KYC & Invoice: Government Photo ID + itemized Commercial/Proforma Invoice in SGD or USD.',
      'Recipient Address: 6-digit Singapore postal code and active recipient mobile number (+65).',
      'Medicines: Health Sciences Authority (HSA) rules require doctor prescription and pharmacy bill for personal medication up to 3 months supply.'
    ],
    regulatoryNote: 'Singapore Customs applies Goods and Services Tax (GST) on imported low-value and commercial goods in accordance with IRAS/Singapore Customs regulations.'
  },
  SA: {
    country: 'Saudi Arabia (KSA)',
    code: 'SA',
    corridorSummary: 'Express Air: 3–4 business days • Economy: 5–7 business days • Next Flight Out: 2–3 business days',
    requiredDocs: [
      'Sender KYC & Invoice: Government Photo ID + itemized Commercial/Proforma Invoice in SAR or USD.',
      'Recipient National Address & ID: ZATCA customs clearance requires the recipient Saudi National Short Address, active mobile number (+966), and National ID / Iqama number (or CR + VAT number for B2B).',
      'Commercial Cargo: SABER / SALEEM product conformity certificates apply to regulated commercial categories.'
    ],
    regulatoryNote: 'ZATCA (Zakat, Tax and Customs Authority) requires recipient National ID / Iqama verification via SMS link before final customs release in Saudi Arabia.'
  }
};

let activeFaqCategory = 'all';

function normalizeHelpSection(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (s === 'faq' || s === 'faqs') return 'faqs';
  if (s === 'customs' || s === 'customs-documents' || s === 'documents') return 'customs';
  if (s === 'contact' || s === 'contact-support' || s === 'support') return 'contact';
  return 'faqs';
}

function resolveHelpSectionFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const sectionParam = params.get('section') || params.get('tab');
  if (sectionParam) return normalizeHelpSection(sectionParam);

  const path = (window.location.pathname || '').replace(/\/+$/, '').toLowerCase();
  if (path === '/help/customs-documents' || path === '/customs-documents' || path === '/customs') {
    return 'customs';
  }
  if (path === '/help/contact-support' || path === '/contact-support' || path === '/support' || path === '/contact') {
    return 'contact';
  }
  return 'faqs';
}

function navigateToHelpPage(section) {
  const norm = normalizeHelpSection(section);
  const cfg = HELP_SECTION_CONFIG[norm] || HELP_SECTION_CONFIG.faqs;

  closeModal('helpModal');
  closeAllDropdowns();
  closeMobileNav();

  if (document.body.dataset.page === 'help') {
    switchHelpSection(norm, true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return;
  }

  window.location.href = cfg.path;
}

function renderDedicatedHelpPage() {
  const activeSection = resolveHelpSectionFromUrl();
  switchHelpSection(activeSection, false);
  renderCustomsCountryGuide();

  const fileInput = document.getElementById('docFileInput') || document.getElementById('customsDocFile');
  if (fileInput && !fileInput.dataset.bound) {
    fileInput.dataset.bound = 'true';
    fileInput.addEventListener('change', () => onCustomsFileChange(fileInput));
  }
}

function switchHelpSection(section, pushHistory = true) {
  const norm = normalizeHelpSection(section);
  const cfg = HELP_SECTION_CONFIG[norm] || HELP_SECTION_CONFIG.faqs;

  document.title = cfg.pageTitle;

  const breadcrumbEl = document.getElementById('helpBreadcrumbCurrent');
  if (breadcrumbEl) breadcrumbEl.textContent = cfg.breadcrumb;

  const badgeEl = document.getElementById('helpHeroBadge');
  if (badgeEl) badgeEl.textContent = cfg.badge;

  const headingEl = document.getElementById('helpHeroTitle') || document.getElementById('helpHeroHeading');
  if (headingEl) headingEl.textContent = cfg.heading;

  const subtitleEl = document.getElementById('helpHeroSubtitle');
  if (subtitleEl) subtitleEl.textContent = cfg.subtitle;

  ['faqs', 'customs', 'contact'].forEach(key => {
    const secEl = document.getElementById(`helpSection-${key}`);
    if (secEl) secEl.hidden = (key !== norm);
  });

  document.querySelectorAll('#helpSubnavTabs .biz-tab-pill, #helpSectionTabs .biz-tab-pill').forEach(btn => {
    const isMatch = btn.dataset.helpSection === norm;
    btn.classList.toggle('active', isMatch);
    btn.setAttribute('aria-selected', String(isMatch));
  });

  setActiveNav('help');
  document.querySelectorAll('#dd-help .dropdown-link').forEach(link => {
    const linkSec = normalizeHelpSection(link.dataset.helpPage || link.dataset.help);
    const isSelected = linkSec === norm;
    link.classList.toggle('active', isSelected);
    link.classList.toggle('is-selected', isSelected);
    if (isSelected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });

  if (pushHistory && window.location.pathname !== cfg.path) {
    window.history.pushState({ helpSection: norm }, '', cfg.path);
  }
  const shareInput = document.getElementById('shareUrlInput');
  if (shareInput) shareInput.value = window.location.href;
}

window.addEventListener('popstate', () => {
  if (document.body.dataset.page === 'help') {
    const sec = resolveHelpSectionFromUrl();
    switchHelpSection(sec, false);
  }
});

// FAQ Search, Category Filter & Accordion Controls
function selectFaqCategory(category, btnEl) {
  activeFaqCategory = category || 'all';
  document.querySelectorAll('#faqCategoryBar .faq-cat-btn').forEach(btn => {
    btn.classList.toggle('active', btn === btnEl || btn.dataset.faqCat === activeFaqCategory);
  });
  filterFaqItems();
}

function filterFaqItems() {
  const input = document.getElementById('faqSearchInput');
  const query = (input?.value || '').trim().toLowerCase();
  const items = Array.from(document.querySelectorAll('#faqAccordionList .faq-item'));
  const countEl = document.getElementById('faqMatchCount') || document.getElementById('faqVisibleCount');
  const emptyEl = document.getElementById('faqEmptyState');

  let visibleCount = 0;
  items.forEach(item => {
    const cat = item.dataset.faqCat || item.dataset.category || '';
    const catMatch = activeFaqCategory === 'all' || cat === activeFaqCategory;
    const textMatch = !query || item.textContent.toLowerCase().includes(query);
    const show = catMatch && textMatch;
    item.hidden = !show;
    if (show) {
      visibleCount++;
      if (query.length >= 2) {
        item.open = true;
      }
    }
  });

  if (countEl) {
    countEl.textContent = `Showing ${visibleCount} of ${items.length} questions`;
    countEl.dataset.visibleCount = String(visibleCount);
  }
  if (emptyEl) emptyEl.hidden = visibleCount > 0;
}

function toggleAllFaqs(openState) {
  document.querySelectorAll('#faqAccordionList .faq-item').forEach(item => {
    if (!item.hidden) item.open = Boolean(openState);
  });
}

function resetFaqFilters() {
  const input = document.getElementById('faqSearchInput');
  if (input) input.value = '';
  activeFaqCategory = 'all';
  document.querySelectorAll('#faqCategoryBar .faq-cat-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.faqCat === 'all');
  });
  filterFaqItems();
}

// Country-Specific Customs Guide
function renderCustomsCountryGuide() {
  const selectEl = document.getElementById('customsCountrySelect');
  const boxEl = document.getElementById('customsCountryDetails');
  if (!selectEl || !boxEl) return;

  const rawVal = (selectEl.value || 'United Kingdom').trim();
  const nameToCode = {
    'united states': 'US',
    'us': 'US',
    'united kingdom': 'GB',
    'gb': 'GB',
    'united arab emirates': 'AE',
    'ae': 'AE',
    'canada': 'CA',
    'ca': 'CA',
    'australia': 'AU',
    'au': 'AU',
    'germany': 'DE',
    'de': 'DE',
    'singapore': 'SG',
    'sg': 'SG',
    'saudi arabia': 'SA',
    'sa': 'SA'
  };
  const code = nameToCode[rawVal.toLowerCase()] || 'GB';
  const info = CUSTOMS_COUNTRY_GUIDES[code] || CUSTOMS_COUNTRY_GUIDES.GB;

  boxEl.innerHTML = `
    <div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px;">
      <div style="display:flex; align-items:center; gap:10px;">
        <span class="flag-icon">${getFlagSvg(info.code)}</span>
        <strong style="font-size:15px; color:var(--slate-900);">India ➔ ${escapeHtml(info.country)} Customs &amp; Documentation Checklist</strong>
      </div>
      <span class="modal-badge">${escapeHtml(info.corridorSummary)}</span>
    </div>
    <ul class="subpage-checklist" style="margin-bottom:10px;">
      ${info.requiredDocs.map(item => `<li>${escapeHtml(item)}</li>`).join('')}
    </ul>
    <p style="font-size:12.5px; color:var(--slate-600); margin:0;">
      <strong>Destination Customs &amp; Tax Note:</strong> ${escapeHtml(info.regulatoryNote)}
    </p>
  `;
}

function onCustomsFileChange(inputEl) {
  const metaEl = document.getElementById('customsFileMetaText');
  if (!metaEl) return;
  const file = inputEl?.files && inputEl.files[0];
  if (!file) {
    metaEl.hidden = true;
    metaEl.textContent = '';
    return;
  }
  const sizeKb = Math.max(0.1, file.size / 1024).toFixed(1);
  metaEl.hidden = false;
  metaEl.textContent = `Selected file: ${file.name} (${sizeKb} KB)`;
}

async function submitCustomsDocumentForm() {
  if (appState.isSubmittingCustomsDoc) return;

  const senderEl = document.getElementById('docSenderName') || document.getElementById('customsSenderName');
  const emailEl = document.getElementById('docEmail') || document.getElementById('customsSenderEmail');
  const phoneEl = document.getElementById('docPhone') || document.getElementById('customsSenderPhone');
  const countryEl = document.getElementById('docDestCountry') || document.getElementById('customsDestCountry');
  const catEl = document.getElementById('docShipmentCategory') || document.getElementById('customsShipmentCategory');
  const docTypeEl = document.getElementById('docTypeSelect') || document.getElementById('customsDocType');
  const fileEl = document.getElementById('docFileInput') || document.getElementById('customsDocFile');
  const refEl = document.getElementById('docShipmentRef') || document.getElementById('customsShipmentRef');
  const notesEl = document.getElementById('docNotes') || document.getElementById('customsDocNotes');
  const errEl = document.getElementById('docFormError') || document.getElementById('customsDocError');
  const successEl = document.getElementById('docConfirmationBox') || document.getElementById('customsDocSuccess');
  const submitBtn = document.getElementById('docSubmitBtn') || document.getElementById('customsDocSubmitBtn');

  const senderName = (senderEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const destinationCountry = (countryEl?.value || '').trim();
  const shipmentCategory = (catEl?.value || '').trim();
  const documentType = (docTypeEl?.value || '').trim();
  const shipmentRef = (refEl?.value || '').trim();
  const notes = (notesEl?.value || '').trim();

  const fileObj = fileEl?.files && fileEl.files[0];
  const fileName = fileObj ? fileObj.name : (fileEl?.dataset.testFileName || '').trim();
  const fileSizeKb = fileObj ? Math.max(0.1, file.size / 1024) : (parseFloat(fileEl?.dataset.testFileSizeKb || '0') || 12.4);

  const fail = (el, msg) => {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = msg;
    }
    if (el && typeof el.focus === 'function') el.focus();
  };

  if (!senderName) return fail(senderEl, 'Please enter the sender or exporter full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(emailEl, 'Please enter a valid email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid phone or WhatsApp number (at least 7 digits).');
  if (!destinationCountry) return fail(countryEl, 'Please select or enter the destination country.');
  if (!shipmentCategory) return fail(catEl, 'Please select the shipment category.');
  if (!documentType) return fail(docTypeEl, 'Please select the document type being submitted.');
  if (!fileName) return fail(fileEl, 'Please attach a document file (PDF, JPG, PNG, CSV, or DOCX) for pre-check.');

  if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  appState.isSubmittingCustomsDoc = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Document for Pre-Check...</span>';
  }

  try {
    const resp = await fetch('/api/help/customs-document-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        senderName,
        email,
        phone,
        destinationCountry,
        shipmentCategory,
        documentType,
        fileName,
        fileSizeKb,
        shipmentRef,
        notes
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Submission failed (${resp.status}). Please verify your entries.`);
    }

    const rec = data.documentRecord;
    if (successEl) {
      successEl.hidden = false;
      successEl.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Customs Document Pre-Check Logged — Reference: ${escapeHtml(rec.documentRefId)} (Status: ${escapeHtml(rec.status)})</strong>
          <p style="margin-top:6px;">
            Exporter: <b>${escapeHtml(rec.senderName)}</b> (${escapeHtml(rec.email)}) • Destination: <b>${escapeHtml(rec.destinationCountry)}</b> •
            Category: <b>${escapeHtml(rec.shipmentCategory)}</b>
          </p>
          <p style="margin-top:6px;">
            Document: <b>${escapeHtml(rec.documentType)}</b> — File: <b>${escapeHtml(rec.fileName)}</b> (${escapeHtml(String(rec.fileSizeKb))} KB)
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      successEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    showToast(`Customs document ${rec.documentRefId} submitted!`);
    broadcastCustomerActivity({
      action: 'support_submission',
      ref: rec.documentRefId,
      customer: rec.senderName,
      details: `Customs Pre-Check (${rec.documentType})`
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your entered details have been preserved—please try again.');
  } finally {
    appState.isSubmittingCustomsDoc = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

// Contact Support Enquiry & Live Ticket Lookup
function prefillSupportCategory(category, defaultSubject) {
  switchHelpSection('contact', true);
  const catEl = document.getElementById('supCategory');
  const subjEl = document.getElementById('supSubject');
  const cardEl = document.getElementById('supportEnquiryForm');
  const nameEl = document.getElementById('supCustomerName');

  if (catEl && category) catEl.value = category;
  if (subjEl && defaultSubject && !subjEl.value.trim()) subjEl.value = defaultSubject;
  if (cardEl) cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (nameEl) setTimeout(() => nameEl.focus(), 250);
}

async function submitSupportEnquiryForm() {
  if (appState.isSubmittingSupportEnquiry) return;

  const nameEl = document.getElementById('supCustomerName');
  const compEl = document.getElementById('supCompanyName');
  const emailEl = document.getElementById('supEmail');
  const phoneEl = document.getElementById('supPhone');
  const catEl = document.getElementById('supCategory');
  const refEl = document.getElementById('supShipmentRef');
  const subjEl = document.getElementById('supSubject');
  const msgEl = document.getElementById('supMessage');
  const errEl = document.getElementById('supFormError') || document.getElementById('supportEnquiryError');
  const successEl = document.getElementById('supConfirmationBox') || document.getElementById('supportEnquirySuccess');
  const submitBtn = document.getElementById('supSubmitBtn') || document.getElementById('supportEnquirySubmitBtn');

  const customerName = (nameEl?.value || '').trim();
  const companyName = (compEl?.value || '').trim();
  const email = (emailEl?.value || '').trim();
  const phone = (phoneEl?.value || '').trim();
  const category = (catEl?.value || '').trim();
  const shipmentRef = (refEl?.value || '').trim();
  const subject = (subjEl?.value || '').trim();
  const message = (msgEl?.value || '').trim();

  const fail = (el, msg) => {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = msg;
    }
    if (el && typeof el.focus === 'function') el.focus();
  };

  if (!customerName) return fail(nameEl, 'Please enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(emailEl, 'Please enter a valid email address.');
  if (phone.replace(/\D/g, '').length < 7) return fail(phoneEl, 'Please enter a valid phone or WhatsApp number (at least 7 digits).');
  if (!category) return fail(catEl, 'Please select an enquiry category.');
  if (!subject) return fail(subjEl, 'Please enter a brief subject for your support request.');
  if (message.length < 10) return fail(msgEl, 'Please enter a detailed support message (at least 10 characters).');

  if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  appState.isSubmittingSupportEnquiry = true;
  const origHtml = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span>Submitting Support Enquiry...</span>';
  }

  try {
    const resp = await fetch('/api/help/support-enquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customerName,
        companyName,
        email,
        phone,
        category,
        shipmentRef,
        subject,
        message
      })
    });
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      return fail(null, (data && data.error) || `Submission failed (${resp.status}). Please check your entries.`);
    }

    const t = data.ticket;
    if (successEl) {
      successEl.hidden = false;
      successEl.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Support Ticket Created — Reference: ${escapeHtml(t.ticketId)} (Status: ${escapeHtml(t.status)})</strong>
          <p style="margin-top:6px;">
            Customer: <b>${escapeHtml(t.customerName)}</b> (${escapeHtml(t.email)} • ${escapeHtml(t.phone)}) •
            Category: <b>${escapeHtml(t.category)}</b>${t.shipmentRef ? ` • Shipment Ref: <b>${escapeHtml(t.shipmentRef)}</b>` : ''}
          </p>
          <p style="margin-top:6px;">
            Subject: <b>${escapeHtml(t.subject)}</b>
          </p>
          <p style="margin-top:6px;"><em>${escapeHtml(data.message)}</em></p>
        </div>
      `;
      successEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    const lookupIdEl = document.getElementById('supLookupTicketId') || document.getElementById('lookupTicketId');
    const lookupEmailEl = document.getElementById('supLookupEmail') || document.getElementById('lookupTicketEmail');
    if (lookupIdEl) lookupIdEl.value = t.ticketId;
    if (lookupEmailEl) lookupEmailEl.value = t.email;

    showToast(`Support ticket ${t.ticketId} submitted!`);
    broadcastCustomerActivity({
      action: 'support_submission',
      ref: t.ticketId,
      customer: t.customerName,
      details: `Support Ticket (${t.category})`
    });
  } catch (err) {
    fail(null, 'Unable to reach the server. Your entered message has been preserved—please try again.');
  } finally {
    appState.isSubmittingSupportEnquiry = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }
}

async function lookupSupportTicketStatus() {
  const idEl = document.getElementById('supLookupTicketId') || document.getElementById('lookupTicketId');
  const emailEl = document.getElementById('supLookupEmail') || document.getElementById('lookupTicketEmail');
  const errEl = document.getElementById('supLookupError') || document.getElementById('lookupTicketError');
  const resEl = document.getElementById('supLookupResult') || document.getElementById('lookupTicketResult');

  const ticket = (idEl?.value || '').trim().toUpperCase();
  const email = (emailEl?.value || '').trim();

  if (errEl) { errEl.hidden = true; errEl.textContent = ''; }
  if (resEl) { resEl.hidden = true; resEl.innerHTML = ''; }

  if (!ticket) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Please enter your Support Ticket ID (TRISYS-SUP-...) or Customs Document Ref (TRISYS-DOC-...).';
    }
    return;
  }

  try {
    const qs = new URLSearchParams({ ticket });
    if (email) qs.set('email', email);
    const resp = await fetch(`/api/help/support-status?${qs.toString()}`);
    const data = await resp.json().catch(() => null);
    if (!resp.ok || !data || !data.ok) {
      if (errEl) {
        errEl.hidden = false;
        errEl.textContent = (data && data.error) || 'Ticket not found. Please check your reference ID and email.';
      }
      return;
    }

    if (resEl) {
      resEl.hidden = false;
      const rec = data.ticket || data.record || {};
      resEl.innerHTML = `
        <div class="pickup-confirmed-banner">
          <strong>Reference ${escapeHtml(rec.ticketId || rec.documentRefId || ticket)} — Status: ${escapeHtml(rec.status || 'Open')}</strong>
          <p style="margin-top:4px; font-size:12.8px;">
            Category: <b>${escapeHtml(rec.category || rec.documentType || 'Support')}</b> • Subject: <b>${escapeHtml(rec.subject || rec.fileName || '')}</b> • Logged: <b>${escapeHtml(String(rec.createdAt || '').slice(0, 10))}</b>
          </p>
        </div>
      `;
    }
  } catch (err) {
    if (errEl) {
      errEl.hidden = false;
      errEl.textContent = 'Unable to look up ticket status right now. Please try again.';
    }
  }
}
