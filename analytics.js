// ============================================================
// ANALYTICS — Google Analytics 4 + Microsoft Clarity + Custom Events
// ============================================================
// HƯỚNG DẪN SETUP:
//   1. Đăng ký GA4 → lấy "Measurement ID" dạng G-XXXXXXXXXX
//      https://analytics.google.com → Admin → Data Streams → Web → Add stream
//   2. Đăng ký Clarity → lấy "Project ID" dạng abcd1234ef
//      https://clarity.microsoft.com → New project
//   3. Thay 2 giá trị bên dưới (GA4_ID và CLARITY_ID)
//   4. Deploy GitHub → đợi 30 phút → check dashboard
// ============================================================

(function() {
  'use strict';

  // ============================================================
  // ★ THAY 2 GIÁ TRỊ NÀY SAU KHI ĐĂNG KÝ TÀI KHOẢN
  // ============================================================
  const GA4_ID = 'G-XXXXXXXXXX';        // ← Thay bằng GA4 Measurement ID
  const CLARITY_ID = 'XXXXXXXXXX';      // ← Thay bằng Clarity Project ID
  // ============================================================

  // ============================================================
  // PUBLIC API — Định nghĩa SỚM để luôn khả dụng
  // ============================================================
  window.optOutAnalytics = function() {
    if (window.localStorage) window.localStorage.setItem('analytics_opt_out', '1');
    alert('Đã tắt theo dõi analytics. Tải lại trang để áp dụng.');
  };
  window.optInAnalytics = function() {
    if (window.localStorage) window.localStorage.removeItem('analytics_opt_out');
    alert('Đã bật lại analytics. Tải lại trang để áp dụng.');
  };
  // No-op stub mặc định — sẽ override sau khi GA4/Clarity load
  window.trackEvent = window.trackEvent || function() {};

  // Bỏ qua analytics nếu user opt-out hoặc đang ở localhost
  const isLocalhost = /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/.test(window.location.hostname);
  const userOptOut = window.localStorage && window.localStorage.getItem('analytics_opt_out') === '1';
  if (isLocalhost || userOptOut) {
    console.log('[Analytics] Skipped (localhost or opt-out)');
    return;
  }

  // Bỏ qua nếu chưa thay placeholder
  if (GA4_ID === 'G-XXXXXXXXXX' || CLARITY_ID === 'XXXXXXXXXX') {
    console.warn('[Analytics] Chưa cấu hình GA4_ID hoặc CLARITY_ID trong analytics.js');
    return;
  }

  // ============================================================
  // 1) GOOGLE ANALYTICS 4 (gtag.js)
  // ============================================================
  const ga4Script = document.createElement('script');
  ga4Script.async = true;
  ga4Script.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
  document.head.appendChild(ga4Script);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', GA4_ID, {
    // Anonymize IP để tuân thủ GDPR/Vietnam PDP Law
    'anonymize_ip': true,
    // Tự động track scroll, outbound link, file download (built-in của GA4)
    'send_page_view': true
  });

  // ============================================================
  // 2) MICROSOFT CLARITY (heatmap + session replay)
  // ============================================================
  (function(c, l, a, r, i, t, y) {
    c[a] = c[a] || function() { (c[a].q = c[a].q || []).push(arguments) };
    t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', CLARITY_ID);

  // ============================================================
  // 3) HELPER — track event ở cả 2 platform cùng lúc
  // ============================================================
  window.trackEvent = function(eventName, params) {
    params = params || {};
    try {
      // Gửi tới GA4
      if (typeof gtag === 'function') {
        gtag('event', eventName, params);
      }
      // Gửi tới Clarity (custom tag)
      if (typeof window.clarity === 'function') {
        for (const key in params) {
          if (Object.prototype.hasOwnProperty.call(params, key)) {
            window.clarity('set', key, String(params[key]));
          }
        }
        window.clarity('event', eventName);
      }
    } catch (e) {
      console.error('[Analytics] trackEvent error:', e);
    }
  };

  // ============================================================
  // 4) AUTO-TRACK — Theo dõi tự động các sự kiện quan trọng
  // ============================================================
  document.addEventListener('DOMContentLoaded', function() {
    setupAutoTracking();
  });
  // Nếu DOMContentLoaded đã fire, chạy ngay
  if (document.readyState !== 'loading') {
    setTimeout(setupAutoTracking, 0);
  }

  function setupAutoTracking() {
    // ----- A) Click vào nút Zalo (conversion quan trọng nhất) -----
    document.querySelectorAll('.btn-unlock, [onclick*="openZaloModal"], a[href*="zalo.me"]').forEach(function(el) {
      el.addEventListener('click', function() {
        window.trackEvent('zalo_click', {
          'page': document.title,
          'section': el.closest('.section')?.querySelector('h2')?.textContent?.slice(0, 30) || 'unknown'
        });
      });
    });

    // ----- A2) Payment method cards (Mục 8 - phương thức thanh toán) -----
    // Lưu ý: openZaloPayment() trong HTML cũng đã track 'payment_method_click'
    //        riêng — đây là backup auto-track theo class CSS, an toàn double-fire
    //        không ảnh hưởng vì gtag/clarity dedupe theo timestamp
    document.querySelectorAll('.payment-card').forEach(function(el) {
      el.addEventListener('click', function() {
        let method = 'unknown';
        if (el.classList.contains('payment-card-cash'))        method = 'cash';
        else if (el.classList.contains('payment-card-installment')) method = 'installment';
        else if (el.classList.contains('payment-card-esco'))   method = 'esco';
        window.trackEvent('payment_card_view_click', {
          'method': method,
          'page': window.location.pathname.split('/').pop() || 'index'
        });
      });
    });

    // ----- B) Click bill mode (hoadon / dodien / newhouse) -----
    document.querySelectorAll('.bill-mode-btn').forEach(function(el) {
      el.addEventListener('click', function() {
        const mode = el.dataset.mode || el.textContent.trim();
        window.trackEvent('bill_mode_change', { 'mode': mode });
      });
    });

    // ----- C) Click panel preset (550W vs 620W vs ...) -----
    document.querySelectorAll('#panel-presets .panel-preset-btn').forEach(function(el) {
      el.addEventListener('click', function() {
        window.trackEvent('panel_preset_click', {
          'watt': el.dataset.watt,
          'area': el.dataset.area
        });
      });
    });

    // ----- D) Click RTE preset -----
    document.querySelectorAll('#rte-presets .rte-preset-btn').forEach(function(el) {
      el.addEventListener('click', function() {
        window.trackEvent('rte_preset_click', { 'rte': el.dataset.rte });
      });
    });

    // ----- E) Click pin coverage slider -----
    document.querySelectorAll('#pin-slider .pin-btn').forEach(function(el) {
      el.addEventListener('click', function() {
        window.trackEvent('pin_coverage_click', { 'coverage': el.dataset.cov });
      });
    });

    // ----- F) Click bill coverage slider -----
    document.querySelectorAll('#bill-coverage-slider .bill-cov-btn').forEach(function(el) {
      el.addEventListener('click', function() {
        if (el.disabled) return;
        window.trackEvent('bill_coverage_click', { 'pct': el.dataset.pct });
      });
    });

    // ----- G) Bill input — track khi user thực sự nhập (debounced) -----
    let billDebounce;
    ['bill1', 'bill2', 'bill3', 'kwh-t1-td', 'amp1', 'amp3a', 'vnd-t1', 'nh-kwp'].forEach(function(id) {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', function() {
        clearTimeout(billDebounce);
        billDebounce = setTimeout(function() {
          if (el.value && parseFloat(el.value) > 0) {
            window.trackEvent('first_input', {
              'field': id,
              'page': window.location.pathname.split('/').pop() || 'index'
            });
          }
        }, 1500);
      }, { once: true });   // Chỉ track LẦN ĐẦU mỗi field
    });

    // ----- H) Section visibility — track section nào user xem -----
    if ('IntersectionObserver' in window) {
      const sectionObserver = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            const h2 = entry.target.querySelector('h2');
            const title = h2 ? h2.textContent.trim().slice(0, 40) : 'unknown';
            window.trackEvent('section_view', { 'section_title': title });
            sectionObserver.unobserve(entry.target);   // Track chỉ 1 lần per section
          }
        });
      }, { threshold: 0.3 });   // Khi 30% section vào viewport
      document.querySelectorAll('.section').forEach(function(s) { sectionObserver.observe(s); });
    }

    // ----- I) Time on page (gửi khi user rời trang) -----
    const startTime = Date.now();
    window.addEventListener('beforeunload', function() {
      const seconds = Math.round((Date.now() - startTime) / 1000);
      // Phân loại: bounce <10s, browse 10-60s, engaged >60s
      let engagement = 'bounce';
      if (seconds >= 60) engagement = 'engaged';
      else if (seconds >= 10) engagement = 'browse';
      window.trackEvent('time_on_page', { 'seconds': seconds, 'engagement': engagement });
    });

    // ----- J) Unlock success (sau khi nhập đúng password) -----
    // Hook vào hàm setUnlocked nếu có
    if (typeof window.setUnlocked === 'function') {
      const originalUnlock = window.setUnlocked;
      window.setUnlocked = function() {
        window.trackEvent('unlock_success', {
          'page': document.title,
          'time_to_unlock': Math.round((Date.now() - startTime) / 1000)
        });
        return originalUnlock.apply(this, arguments);
      };
    }

    // ----- K) Voltage select (3pha only) -----
    const voltageEl = document.getElementById('voltage');
    if (voltageEl) {
      voltageEl.addEventListener('change', function() {
        window.trackEvent('voltage_change', { 'voltage': voltageEl.value });
      });
    }

    // ----- L) Region select -----
    const regionEl = document.getElementById('region');
    if (regionEl) {
      regionEl.addEventListener('change', function() {
        window.trackEvent('region_change', { 'region': regionEl.value });
      });
    }

    console.log('[Analytics] Setup complete — tracking', document.querySelectorAll('.section').length, 'sections');
  }
})();
