// ============================================================
// ONBOARDING GUIDE — Hướng dẫn từng bước cho người dùng mới
// ============================================================
// Mục đích: Trang có nhiều ô input, user dễ rối "phải điền ô nào trước".
// Solution: Floating sticky widget góc trái dưới, hiển thị:
//   • Step hiện tại với mô tả cụ thể "phải làm gì"
//   • Nút "Đến ô" → scroll + highlight ô đó
//   • Danh sách 5-6 step ngắn gọn, đánh dấu done/current/pending
//
// Triết lý design:
//   1. Auto-detect step → user không cần next/prev
//   2. Click-to-jump → 1 click là tới ô input
//   3. Dismissable + persistent (localStorage)
//   4. Không cản trở UX user pro (collapse được)
// ============================================================

(function() {
  'use strict';

  const STORAGE_KEY = 'onboarding_dismissed_v1';
  const COLLAPSED_KEY = 'onboarding_collapsed_v1';

  // ★ STEP DEFINITIONS — Khác nhau giữa 1pha và 3pha
  // Page detect: window.location.pathname chứa "1pha" hay "3pha"
  const isPage1Pha = /1pha\.html?$/i.test(window.location.pathname) ||
                     document.title.toLowerCase().includes('1 pha');
  const isPage3Pha = /3pha\.html?$/i.test(window.location.pathname) ||
                     document.title.toLowerCase().includes('3 pha');

  // Định nghĩa step. Mỗi step: id, title, desc, target (selector), checkDone (function)
  // ★ NGUYÊN TẮC TOUCHED-TRACKING:
  //   Các step có default value (dayRatio, panel preset, pin slider) chỉ mark "done"
  //   khi user thực sự tương tác (data-og-touched="yes"). Tránh trường hợp page vừa
  //   load đã hiện 4/6 done dù user chưa làm gì → gây nhầm lẫn.
  function isTouched(selectorOrId) {
    let el;
    if (selectorOrId.startsWith('#') || selectorOrId.startsWith('.') || selectorOrId.startsWith('[')) {
      el = document.querySelector(selectorOrId);
    } else {
      el = document.getElementById(selectorOrId);
    }
    return el && el.dataset && el.dataset.ogTouched === 'yes';
  }
  // Hàm tổng quát: check 1 nhóm element có ít nhất 1 cái touched chưa
  function anyTouched(...selectors) {
    return selectors.some(sel => {
      const els = document.querySelectorAll(sel);
      return Array.from(els).some(el => el.dataset && el.dataset.ogTouched === 'yes');
    });
  }

  const STEPS_1PHA = [
    {
      id: 'bills',
      title: 'Bước 1: Nhập 3 hoá đơn điện gần nhất',
      desc: 'Nhập tiền điện 3 tháng gần nhất ở mục <strong>1. Thông tin tiêu thụ điện</strong>. Hệ thống sẽ tự ước tính kWh từ biểu giá 6 bậc. <strong>Đây là bước BẮT BUỘC</strong>.',
      target: '#bill1',
      required: true,
      checkDone: () => {
        // Có 3 mode: hoadon (bill1-3), dodien (kwh-t1-td), newhouse (nh-kwp)
        const b1 = parseFloat(document.getElementById('bill1')?.value);
        const b2 = parseFloat(document.getElementById('bill2')?.value);
        const b3 = parseFloat(document.getElementById('bill3')?.value);
        const altKwh = parseFloat(document.getElementById('kwh-t1-td')?.value);
        const altNh  = parseFloat(document.getElementById('nh-kwp')?.value);
        return (b1 > 0 && b2 > 0 && b3 > 0) || (altKwh > 0) || (altNh > 0);
      }
    },
    {
      id: 'dayratio',
      title: 'Bước 2: Tỷ lệ dùng điện ban ngày',
      desc: 'Mặc định 0.5 (50%). <strong>Bấm vào ô để chỉnh nếu cần</strong>. Lưu ý: <strong>1 = 100% ban ngày → không cần pin</strong>, 0 = chỉ dùng đêm.',
      target: '#dayRatio',
      optional: true,
      checkDone: () => {
        const el = document.getElementById('dayRatio');
        if (!el || el.offsetParent === null) return true;   // newhouse mode: ô bị ẩn → coi như xong
        return isTouched('#dayRatio');
      }
    },
    {
      id: 'panel',
      title: 'Bước 3: Chọn loại tấm pin',
      desc: 'Mặc định 550W (phổ biến nhất). Có thể đổi sang <strong>450W / 500W / 620W / 670W</strong> ở mục <strong>3. Thông số hệ thống PV</strong>.',
      target: '#panel-presets',
      optional: true,
      checkDone: () => anyTouched('#panel-presets .panel-preset-btn')
    },
    {
      id: 'roof',
      title: 'Bước 4: Diện tích mái nhà (m²)',
      desc: 'Nhập <strong>diện tích mái có thể lắp pin</strong>. Quyết định tối đa số tấm. <em>Có thể bỏ qua nếu mái rất rộng — hệ thống sẽ tự tính theo nhu cầu.</em>',
      target: '#roofArea',
      optional: true,
      checkDone: () => {
        const v = parseFloat(document.getElementById('roofArea')?.value);
        return (isFinite(v) && v > 0) || isTouched('#roofArea');
      }
    },
    {
      id: 'pin-cov',
      title: 'Bước 5: Mức phủ pin chiều tối',
      desc: 'Mặc định 70% (cân bằng tốt). <strong>Bấm 0% / 50% / 100%</strong> ở mục <strong>6. Pin lưu trữ</strong> để xem ảnh hưởng tới chi phí.',
      target: '#pin-slider',
      optional: true,
      checkDone: () => anyTouched('#pin-slider .pin-btn')
    },
    {
      id: 'review',
      title: '🎉 Hoàn tất! Xem kết quả',
      desc: 'Cuộn xuống <strong>Mục 7 (Chi phí)</strong> + <strong>Mục 9 (13 chỉ số tài chính)</strong>. Bấm <strong>Tư vấn qua Zalo</strong> để chuyên gia hỗ trợ chốt cấu hình tốt nhất.',
      target: '#section-payment',
      checkDone: () => false
    }
  ];

  const STEPS_3PHA = [
    {
      id: 'mode',
      title: 'Bước 1: Chọn loại hình điện',
      desc: 'Mặc định <strong>Sản xuất</strong>. Bấm <strong>Kinh doanh</strong> ở mục <strong>0. Loại hình điện 3 pha</strong> nếu bạn là cửa hàng / nhà hàng / văn phòng. Quyết định biểu giá EVN áp dụng.',
      target: '[data-mode="sx"]',
      optional: true,
      // ★ Default đã có 1 mode active (sx) → coi như done. User chỉ cần đổi nếu là KD.
      checkDone: () => document.querySelector('.mode-btn.active') !== null
    },
    {
      id: 'bills',
      title: 'Bước 2: Nhập hoá đơn / sản lượng',
      desc: 'Mục <strong>1. Thông tin tiêu thụ điện</strong>: chọn <strong>Đã có hoá đơn / Đo Ampe / Nhà mới</strong> rồi điền số liệu tương ứng. <strong>Đây là bước BẮT BUỘC</strong>.',
      target: '.bill-mode-btn',
      required: true,
      checkDone: () => {
        const kwh = parseFloat(document.getElementById('kwh-t1-td')?.value);
        const amp = parseFloat(document.getElementById('amp3a')?.value);
        const nh  = parseFloat(document.getElementById('nh-kwp')?.value);
        const vnd = parseFloat(document.getElementById('vnd-t1')?.value);
        return (kwh > 0) || (amp > 0) || (nh > 0) || (vnd > 0);
      }
    },
    {
      id: 'voltage',
      title: 'Bước 3: Kiểm tra cấp điện áp',
      desc: 'Mục <strong>2. Biểu giá điện 3 pha</strong>: mặc định <strong>< 6kV</strong> (đa số DN nhỏ-vừa). Đổi sang <strong>6-22kV / 22-110kV / ≥ 110kV</strong> nếu DN của bạn ở dải cao hơn.',
      target: '#voltage',
      optional: true,
      // ★ Default value đã set → coi như done. User chỉ cần đổi nếu DN có cấp điện cao hơn.
      checkDone: () => {
        const el = document.getElementById('voltage');
        return el && el.value && el.value !== '';
      }
    },
    {
      id: 'dayratio',
      title: 'Bước 4: Tỷ lệ dùng điện ban ngày',
      desc: 'Mặc định 0.7 (70%) phù hợp đa số SX/KD giờ hành chính. <strong>1 = 100% ban ngày → không cần pin</strong>. Bấm vào ô để chỉnh.',
      target: '#dayRatio3',
      optional: true,
      checkDone: () => isTouched('#dayRatio3')
    },
    {
      id: 'panel',
      title: 'Bước 5: Chọn tấm pin + diện tích mái',
      desc: 'Mục <strong>3. Thông số hệ thống PV</strong>: chọn preset (DN khuyến nghị 620W+) và nhập diện tích mái nhà xưởng.',
      target: '#panel-presets',
      optional: true,
      checkDone: () => {
        const a = parseFloat(document.getElementById('roofArea')?.value);
        return anyTouched('#panel-presets .panel-preset-btn') || (isFinite(a) && a > 0);
      }
    },
    {
      id: 'pin-cov',
      title: 'Bước 6: Mức phủ pin chiều tối',
      desc: 'Mục <strong>6. Pin lưu trữ</strong>: SX 24/7 nên chọn 70-90%, KD 8h-22h thường 0-30% là đủ. Mặc định 70%.',
      target: '#pin-slider',
      optional: true,
      checkDone: () => anyTouched('#pin-slider .pin-btn')
    },
    {
      id: 'review',
      title: '🎉 Hoàn tất! Xem kết quả',
      desc: 'Cuộn xuống <strong>Mục 7 (Chi phí)</strong> + <strong>Mục 9 (13 chỉ số)</strong>. 3 phương thức thanh toán có sẵn — bấm <strong>Tư vấn qua Zalo</strong> để được hỗ trợ.',
      target: '#section-payment',
      checkDone: () => false
    }
  ];

  const STEPS = isPage1Pha ? STEPS_1PHA : (isPage3Pha ? STEPS_3PHA : []);
  if (STEPS.length === 0) return;   // Không phải trang main → bỏ qua

  // ============================================================
  // Khởi tạo widget DOM
  // ============================================================
  function buildWidget() {
    // Nếu user đã dismiss thì không hiện
    if (localStorage.getItem(STORAGE_KEY) === 'yes') return null;

    const widget = document.createElement('div');
    widget.className = 'onboarding-guide';
    widget.id = 'onboarding-guide';
    if (localStorage.getItem(COLLAPSED_KEY) === 'yes') {
      widget.classList.add('collapsed');
    }
    widget.innerHTML = `
      <div class="og-header" id="og-header">
        <div class="og-title">
          <span class="og-title-icon">🧭</span>
          <span>Hướng dẫn nhập liệu</span>
          <span class="og-progress-mini" id="og-progress-mini">1/${STEPS.length}</span>
        </div>
        <div class="og-actions">
          <button class="og-btn-collapse" id="og-btn-collapse" title="Thu gọn / mở rộng" aria-label="Thu gọn">−</button>
          <button class="og-btn-close" id="og-btn-close" title="Đóng vĩnh viễn (sẽ không hiện lại)" aria-label="Đóng">×</button>
        </div>
      </div>
      <div class="og-body" id="og-body">
        <div class="og-step-current" id="og-step-current">
          <div class="og-step-label">Bước hiện tại</div>
          <div class="og-step-title" id="og-current-title">—</div>
          <div class="og-step-desc"  id="og-current-desc">—</div>
          <button class="og-jump-btn" id="og-jump-btn">→ Đến ô cần điền</button>
        </div>
        <ul class="og-steps-list" id="og-steps-list"></ul>
      </div>
    `;
    document.body.appendChild(widget);
    return widget;
  }

  // ============================================================
  // Render danh sách step + step hiện tại
  // ============================================================
  let currentStepIdx = 0;

  function detectCurrentStep() {
    // Step hiện tại = step đầu tiên CHƯA done
    for (let i = 0; i < STEPS.length; i++) {
      if (!STEPS[i].checkDone()) return i;
    }
    return STEPS.length - 1;
  }

  function renderState() {
    const widget = document.getElementById('onboarding-guide');
    if (!widget) return;

    currentStepIdx = detectCurrentStep();
    const step = STEPS[currentStepIdx];

    // Update current step block
    const titleEl = document.getElementById('og-current-title');
    const descEl  = document.getElementById('og-current-desc');
    const jumpBtn = document.getElementById('og-jump-btn');
    if (titleEl) titleEl.textContent = step.title;
    if (descEl)  descEl.innerHTML = step.desc;
    if (jumpBtn) {
      jumpBtn.style.display = step.target ? '' : 'none';
    }

    // Update progress
    const doneCount = STEPS.filter(s => s.checkDone()).length;
    const progEl = document.getElementById('og-progress-mini');
    if (progEl) {
      progEl.textContent = (doneCount + 1 > STEPS.length ? STEPS.length : doneCount + 1) + '/' + STEPS.length;
    }

    // Render list
    const listEl = document.getElementById('og-steps-list');
    if (!listEl) return;
    listEl.innerHTML = STEPS.map((s, i) => {
      const done = s.checkDone();
      const isCurrent = i === currentStepIdx && !done;
      const cls = done ? 'done' : (isCurrent ? 'current' : '');
      const marker = done ? '✓' : (i + 1);
      // Title gọn: bỏ "Bước X: " prefix nếu có
      const shortTitle = s.title.replace(/^Bước \d+:\s*/i, '').replace(/^🎉\s*/, '');
      return `
        <li class="og-step-item ${cls}" data-idx="${i}">
          <span class="og-step-marker">${marker}</span>
          <span class="og-step-text">${shortTitle}</span>
        </li>`;
    }).join('');

    // Attach click handlers cho từng item
    listEl.querySelectorAll('.og-step-item').forEach(li => {
      li.addEventListener('click', () => {
        const idx = parseInt(li.dataset.idx);
        if (isFinite(idx)) jumpToStep(idx);
      });
    });
  }

  // ============================================================
  // Action: scroll + highlight target
  // ============================================================
  function jumpToStep(idx) {
    const step = STEPS[idx];
    if (!step || !step.target) return;

    const target = document.querySelector(step.target);
    if (!target) return;

    // Scroll smooth
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });

    // Highlight effect (3 lần)
    setTimeout(() => {
      target.classList.add('og-target-highlight');
      // Focus nếu là input
      if (target.tagName === 'INPUT' || target.tagName === 'SELECT') {
        try { target.focus(); } catch(e) {}
      }
      setTimeout(() => target.classList.remove('og-target-highlight'), 3500);
    }, 400);

    // Track analytics nếu có
    try {
      if (typeof window.trackEvent === 'function') {
        window.trackEvent('onboarding_jump', { step_id: step.id, step_idx: idx });
      }
    } catch(e) {}
  }

  // ============================================================
  // Event handlers
  // ============================================================
  function attachHandlers() {
    const widget = document.getElementById('onboarding-guide');
    if (!widget) return;

    // Toggle collapse khi click header (không phải button)
    const header = document.getElementById('og-header');
    if (header) {
      header.addEventListener('click', (e) => {
        // Không trigger nếu click vào button
        if (e.target.closest('.og-btn-collapse, .og-btn-close')) return;
        toggleCollapse();
      });
    }

    // Nút collapse
    const btnCollapse = document.getElementById('og-btn-collapse');
    if (btnCollapse) {
      btnCollapse.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleCollapse();
      });
    }

    // Nút đóng vĩnh viễn
    const btnClose = document.getElementById('og-btn-close');
    if (btnClose) {
      btnClose.addEventListener('click', (e) => {
        e.stopPropagation();
        if (confirm('Đóng hướng dẫn này? (Bạn có thể bật lại bằng cách xoá cookie/localStorage)')) {
          localStorage.setItem(STORAGE_KEY, 'yes');
          widget.classList.add('hidden');
          setTimeout(() => widget.remove(), 350);
          try {
            if (typeof window.trackEvent === 'function') {
              window.trackEvent('onboarding_dismissed', { step_count_done: STEPS.filter(s => s.checkDone()).length });
            }
          } catch(e) {}
        }
      });
    }

    // Nút "Đến ô"
    const jumpBtn = document.getElementById('og-jump-btn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        jumpToStep(currentStepIdx);
      });
    }
  }

  function toggleCollapse() {
    const widget = document.getElementById('onboarding-guide');
    if (!widget) return;
    const collapsed = widget.classList.toggle('collapsed');
    localStorage.setItem(COLLAPSED_KEY, collapsed ? 'yes' : 'no');
    const btnCollapse = document.getElementById('og-btn-collapse');
    if (btnCollapse) btnCollapse.textContent = collapsed ? '+' : '−';
  }

  // ============================================================
  // INIT
  // ============================================================
  function init() {
    const widget = buildWidget();
    if (!widget) return;
    attachHandlers();
    setupTouchedTracking();
    renderState();

    // Initial collapse button text
    const btnCollapse = document.getElementById('og-btn-collapse');
    if (btnCollapse) {
      btnCollapse.textContent = widget.classList.contains('collapsed') ? '+' : '−';
    }

    // Re-detect step khi user nhập input — debounced
    let updateTimer;
    function scheduleUpdate() {
      clearTimeout(updateTimer);
      updateTimer = setTimeout(renderState, 350);
    }
    document.addEventListener('input',  scheduleUpdate, true);
    document.addEventListener('change', scheduleUpdate, true);
    document.addEventListener('click',  scheduleUpdate, true);
  }

  // ============================================================
  // ★ TOUCHED-TRACKING — đánh dấu data-og-touched="yes" trên element
  // mỗi khi user thực sự tương tác (input/change/click).
  // Cho phép checkDone() phân biệt "default value" vs "user-touched".
  // ============================================================
  function setupTouchedTracking() {
    // Lấy tất cả target unique từ STEPS
    const targets = STEPS.map(s => s.target).filter(Boolean);
    targets.forEach(sel => {
      // Cho mỗi selector, attach listener lên TẤT CẢ matched elements
      const els = document.querySelectorAll(sel);
      els.forEach(el => {
        // Mark touched on input/change for inputs/selects
        ['input', 'change'].forEach(evt => {
          el.addEventListener(evt, () => { el.dataset.ogTouched = 'yes'; }, { passive: true });
        });
        // Mark touched on click for buttons
        if (el.tagName === 'BUTTON' || el.closest('button')) {
          el.addEventListener('click', () => { el.dataset.ogTouched = 'yes'; }, { passive: true });
        }
      });
    });

    // ★ Listener riêng cho dynamic group elements (.panel-preset-btn, .pin-btn, .mode-btn, .bill-mode-btn)
    // Vì các nút này có thể render sau hoặc nhiều cái cùng class
    ['#panel-presets .panel-preset-btn',
     '#pin-slider .pin-btn',
     '.mode-btn',
     '.bill-mode-btn'].forEach(sel => {
      document.querySelectorAll(sel).forEach(btn => {
        btn.addEventListener('click', () => { btn.dataset.ogTouched = 'yes'; }, { passive: true });
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    setTimeout(init, 100);   // Đợi 1 chút cho engine init xong
  }
})();
