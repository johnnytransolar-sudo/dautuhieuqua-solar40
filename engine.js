// ============================================================
// SOLAR INVESTMENT CALCULATION ENGINE
// ============================================================

// ============================================================
// ★ MỚI (YC #4): scrollToNextSection — Cuộn mượt sang section kế tiếp
//   Sử dụng: <button class="btn-next-section" onclick="scrollToNextSection(this)">
//   Logic: Tìm .section kế tiếp (skip non-section siblings); nếu không có → no-op.
//   Tránh đặt nút này ở section cuối hoặc trong section đã bị khoá (.section-locked).
// ============================================================
function scrollToNextSection(button) {
  if (!button) return;
  const cur = button.closest('.section');
  if (!cur) return;
  // Tìm next .section, bỏ qua các sibling không phải section
  let next = cur.nextElementSibling;
  while (next && !next.classList.contains('section')) {
    next = next.nextElementSibling;
  }
  if (next) {
    next.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

// ============================================================
// ★ SAFE DOM HELPERS — Tránh crash khi element bị xoá external
//   (vd: DevTools, browser extension, hoặc HTML bị thay đổi runtime)
// ============================================================
function safeSetText(id, text) {
  const el = (typeof document !== 'undefined') ? document.getElementById(id) : null;
  if (el) el.textContent = text;
}
function safeSetHTML(id, html) {
  const el = (typeof document !== 'undefined') ? document.getElementById(id) : null;
  if (el) el.innerHTML = html;
}
function safeSetValue(id, value) {
  const el = (typeof document !== 'undefined') ? document.getElementById(id) : null;
  if (el) el.value = value;
}
function safeAddClass(id, cls) {
  const el = (typeof document !== 'undefined') ? document.getElementById(id) : null;
  if (el && el.classList) el.classList.add(cls);
}
function safeRemoveClass(id, cls) {
  const el = (typeof document !== 'undefined') ? document.getElementById(id) : null;
  if (el && el.classList) el.classList.remove(cls);
}

// Format VND
function fmtVND(v) {
  if (!isFinite(v) || v === null || v === undefined) return '—';
  // ★ Guard: số quá lớn (do bug input) sẽ in dạng "1.23e+52" — bắt sớm để hiển thị "—"
  if (Math.abs(v) >= 1e15) return '—';
  if (Math.abs(v) >= 1e9) return (v/1e9).toFixed(2) + ' tỷ VND';
  if (Math.abs(v) >= 1e6) return (v/1e6).toFixed(1) + ' triệu VND';
  // ★ Số thô — KHÔNG dùng dấu phân cách hàng nghìn
  return Math.round(v) + ' VND';
}

function fmtNum(v, decimals = 0) {
  if (!isFinite(v) || v === null || v === undefined) return '—';
  // ★ Số thô: KHÔNG có dấu phân cách hàng nghìn, dùng dấu chấm cho phần thập phân
  return Number(v).toFixed(decimals);
}

function fmtPercent(v, decimals = 1) {
  if (!isFinite(v) || v === null || v === undefined) return '—';
  return (v * 100).toFixed(decimals) + '%';
}

// ★ Format payback "X năm Y tháng" — chuẩn hoá hiển thị ở mọi nơi
function fmtPayback(yearsFloat) {
  if (yearsFloat === null || yearsFloat === undefined ||
      !isFinite(yearsFloat) || yearsFloat <= 0) {
    return 'Chưa hoà vốn';
  }
  const yrs = Math.floor(yearsFloat);
  const mos = Math.round((yearsFloat - yrs) * 12);
  if (mos === 12) return (yrs + 1) + ' năm';
  if (mos === 0)  return yrs + ' năm';
  if (yrs === 0)  return mos + ' tháng';
  return yrs + ' năm ' + mos + ' tháng';
}

// ============================================================
// ★ THOUSANDS SEPARATOR cho INPUT (vi-VN: dấu chấm)
// Cho phép user nhập tự do, tự fill dấu chấm khi blur, đọc về Number sạch.
// Sử dụng: attachThousandsSeparator(inputElement) - 1 lần khi DOM ready
// ============================================================
function parseLocalizedNumber(str) {
  if (str === null || str === undefined) return 0;
  if (typeof str === 'number') return str;
  // Loại tất cả ký tự không phải số / dấu / âm
  const cleaned = String(str).replace(/[^\d.,\-]/g, '');
  if (cleaned === '' || cleaned === '-') return 0;
  // Strategy: nếu có cả ',' và '.' thì cái xuất hiện sau là decimal separator
  // Còn 1 dấu duy nhất → coi là phần nghìn nếu integer-only, decimal nếu có decimals
  let normalized = cleaned;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma > -1 && lastDot > -1) {
    // Cả 2: dấu sau là decimal, dấu trước là thousands
    if (lastComma > lastDot) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    // Chỉ có ',': nếu sau ',' chỉ có 1-2 chữ số → decimal, ngược lại thousands
    const after = cleaned.length - lastComma - 1;
    // ★ FIX 2025: phần nguyên = "0" hoặc rỗng → CHẮC CHẮN là số thập phân nhỏ
    //   "0,005" = 0.005 (KHÔNG phải 5), ",5" = 0.5
    const beforeC = cleaned.substring(0, lastComma).replace(/^-/, '');
    const intDigitsC = beforeC.replace(/,/g, '');
    if (intDigitsC === '0' || intDigitsC === '') {
      normalized = cleaned.replace(',', '.');
    } else if (after === 1 || after === 2) {
      normalized = cleaned.replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (lastDot > -1) {
    // Chỉ có '.': xử lý tương tự — heuristics
    const after = cleaned.length - lastDot - 1;
    // ★ FIX 2025: phần nguyên = "0" hoặc rỗng → CHẮC CHẮN là số thập phân nhỏ
    //   "0.005" = 0.005 (KHÔNG phải 5), "0.07" = 0.07, ".5" = 0.5
    //   Đây là lỗi cũ làm omPct=0.005 → 5 và discount=0.055 → 55, kéo theo
    //   chi phí O&M tăng 1000× và lãi NH overflow ra 7e+52 tỷ.
    const beforeStr = cleaned.substring(0, lastDot).replace(/^-/, '');
    const intDigits = beforeStr.replace(/\./g, '');
    if (intDigits === '0' || intDigits === '') {
      normalized = cleaned;
    } else if (after === 3 && cleaned.replace('.','').length >= 4) {
      // VD "1.000" → coi như thousands
      normalized = cleaned.replace(/\./g, '');
    } else if (after === 1 || after === 2) {
      // VD "1.5" → decimal
      normalized = cleaned;
    } else {
      // VD "1.000.000" → thousands separator
      normalized = cleaned.replace(/\./g, '');
    }
  }
  const n = parseFloat(normalized);
  return isFinite(n) ? n : 0;
}

function formatThousands(value, decimals) {
  if (!isFinite(value) || value === null || value === undefined || value === 0) return '';
  // ★ Hiển thị số thô — KHÔNG dùng dấu chấm phân cách hàng nghìn
  //   Trước đây format "1.500.000" (vi-VN) → giờ format "1500000" (số thô, dễ đọc và parse)
  if (decimals === undefined || decimals === null) {
    // Tự động: bỏ trailing zeros sau dấu chấm
    if (Number.isInteger(value)) return String(value);
    return String(parseFloat(Number(value).toFixed(4)));
  }
  return Number(value).toFixed(decimals);
}

/**
 * Attach thousands separator behavior cho 1 input element.
 * - Khi user gõ: cho phép gõ tự do
 * - Khi blur: tự format thêm dấu chấm phân cách
 * - Khi focus: KHÔNG cleanup (cho phép edit thoải mái)
 * - getValue: thông qua input.dataset.numericValue hoặc parseLocalizedNumber
 */
function attachThousandsSeparator(input, opts) {
  if (!input || input._tsAttached) return;
  input._tsAttached = true;
  const decimals = (opts && opts.decimals !== undefined) ? opts.decimals : 0;

  // Đổi type=number → text vì number không cho dấu chấm
  if (input.type === 'number') input.type = 'text';
  input.setAttribute('inputmode', 'decimal');

  // Format giá trị ban đầu nếu có
  const initVal = parseLocalizedNumber(input.value);
  if (initVal !== 0 || input.value !== '') {
    input.value = formatThousands(initVal, decimals);
    input.dataset.numericValue = String(initVal);
  } else {
    input.dataset.numericValue = '';
  }

  input.addEventListener('focus', () => {
    // Khi focus: hiển thị giá trị "raw" (không có dấu chấm) cho dễ chỉnh
    const n = parseLocalizedNumber(input.value);
    if (n !== 0) {
      input.value = String(n);
    }
  });

  input.addEventListener('blur', () => {
    const n = parseLocalizedNumber(input.value);
    if (input.value === '' || n === 0) {
      input.value = '';
      input.dataset.numericValue = '';
    } else {
      input.value = formatThousands(n, decimals);
      input.dataset.numericValue = String(n);
    }
  });

  input.addEventListener('input', () => {
    // Trong khi gõ chỉ update dataset (KHÔNG format) để con trỏ ổn định
    input.dataset.numericValue = String(parseLocalizedNumber(input.value));
  });
}

/**
 * Setter giúp set giá trị cho input đã attached, format đúng
 */
function setSeparatedValue(input, value, decimals) {
  if (!input) return;
  if (value === null || value === undefined || value === '' || !isFinite(value)) {
    input.value = '';
    input.dataset.numericValue = '';
    return;
  }
  input.value = formatThousands(value, decimals || 0);
  input.dataset.numericValue = String(value);
}

/**
 * ★ Tự động attach thousands separator cho mọi input có:
 *   - class="ts-money" (decimals=0, dấu chấm)
 *   - class="ts-num" (decimals=auto, hỗ trợ thập phân)
 * Gọi 1 lần khi DOM ready hoặc sau khi inject HTML mới.
 */
function setupThousandsSeparators(root) {
  const ctx = root || document;
  ctx.querySelectorAll('input.ts-money:not([data-ts-attached])').forEach(el => {
    el.setAttribute('data-ts-attached', '1');
    attachThousandsSeparator(el, { decimals: 0 });
  });
  ctx.querySelectorAll('input.ts-num:not([data-ts-attached])').forEach(el => {
    el.setAttribute('data-ts-attached', '1');
    // decimals auto theo step nếu có, mặc định 2
    let decimals = 2;
    if (el.step) {
      const stepStr = String(el.step);
      if (stepStr.indexOf('.') > -1) decimals = stepStr.split('.')[1].length;
      else decimals = 0;
    }
    attachThousandsSeparator(el, { decimals });
  });
}

function fmtYears(v) {
  if (v === null || v === undefined) return '> 30 năm';   // ★ chưa hoà vốn trong vòng đời (default 30y)
  if (!isFinite(v) || v <= 0) return '—';
  // ★ Vô lý lớn → coi như chưa hoà vốn
  if (v > 100) return '> 30 năm';
  const years = Math.floor(v);
  const months = Math.round((v - years) * 12);
  if (years === 0) {
    if (months === 0) return '— năm';
    return months + ' tháng';
  }
  if (months === 0) return years + ' năm';
  if (months === 12) return (years + 1) + ' năm';
  return years + ' năm ' + months + ' tháng';
}

// Safe number from input
function num(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  // ★ Ưu tiên dataset.numericValue (set bởi attachThousandsSeparator)
  if (el.dataset && el.dataset.numericValue !== undefined && el.dataset.numericValue !== '') {
    const dv = parseFloat(el.dataset.numericValue);
    if (isFinite(dv)) return dv;
  }
  // Fallback: parse với hỗ trợ vi-VN (dấu chấm = thousands)
  return parseLocalizedNumber(el.value);
}

function getVal(id) {
  const el = document.getElementById(id);
  return el ? el.value : '';
}

// ============================================================
// BIỂU GIÁ ĐIỆN SINH HOẠT 6 BẬC (QĐ 1279/QĐ-BCT 09/5/2025, chưa VAT)
// Áp dụng từ 10/5/2025
// ============================================================
const TIERS_SINHHOAT = [
  { max: 50,       price: 1984 },   // Bậc 1: 0–50 kWh
  { max: 100,      price: 2050 },   // Bậc 2: 51–100 kWh
  { max: 200,      price: 2380 },   // Bậc 3: 101–200 kWh
  { max: 300,      price: 2998 },   // Bậc 4: 201–300 kWh
  { max: 400,      price: 3350 },   // Bậc 5: 301–400 kWh
  { max: Infinity, price: 3460 }    // Bậc 6: Từ 401 kWh trở lên
];
const VAT_SINHHOAT = 0.08;

function billFromKwh(kwh, tiers, vat) {
  if (kwh <= 0) return 0;
  let remain = kwh, total = 0, prev = 0;
  for (const tier of tiers) {
    const segment = Math.min(remain, tier.max - prev);
    if (segment > 0) {
      total += segment * tier.price;
      remain -= segment;
    }
    prev = tier.max;
    if (remain <= 0) break;
  }
  return total * (1 + vat);
}

function kwhFromBill(bill, tiers, vat) {
  if (bill <= 0) return 0;
  const billNoVat = bill / (1 + vat);
  let accumulated = 0, prev = 0;
  for (const tier of tiers) {
    const tierKwh = tier.max - prev;
    const tierCost = tierKwh * tier.price;
    if (billNoVat - accumulated <= tierCost || tier.max === Infinity) {
      return prev + (billNoVat - accumulated) / tier.price;
    }
    accumulated += tierCost;
    prev = tier.max;
  }
  return prev;
}

// Giá biên (marginal) dựa trên kWh
function marginalPrice(kwh, tiers) {
  let prev = 0;
  for (const tier of tiers) {
    if (kwh <= tier.max) return tier.price;
    prev = tier.max;
  }
  return tiers[tiers.length - 1].price;
}

// ============================================================
// Tách sản lượng điện thành 2 phần: Bậc 1-5 và Bậc 6 (QĐ 1279)
// Mục đích: giúp KH thấy phần "bậc 6" (đắt nhất) có thể cắt được bằng solar
// Bậc 1-5 = 0-400 kWh  ·  Bậc 6 = > 400 kWh
// ============================================================
function splitKwh5n6(kwhMonth) {
  const tier1to5 = Math.min(Math.max(kwhMonth, 0), 400);
  const tier6 = Math.max(0, kwhMonth - 400);
  return { tier1to5, tier6 };
}

// ============================================================
// Tách bậc 6 theo khung giờ ban ngày / chiều tối (giả định phân bố đều)
// Triết lý: Bậc 6 = phần kWh đắt nhất, phân bổ theo tỷ lệ ngày/tối chung.
// → kWh bậc 6 ban ngày = tier6 × dayRatio
// → kWh bậc 6 chiều tối = tier6 × (1 − dayRatio)
// Giúp KH hiểu: phần nào solar cắt được trực tiếp, phần nào cần pin.
// ============================================================
function splitTier6ByDayNight(kwhMonth, dayRatio) {
  const { tier1to5, tier6 } = splitKwh5n6(kwhMonth);
  const dR = Math.min(Math.max(dayRatio || 0, 0), 1);
  return {
    tier1to5,
    tier6,
    tier6Day:   tier6 * dR,
    tier6Night: tier6 * (1 - dR)
  };
}

// ============================================================
// TIER-AWARE SAVINGS CALCULATION (quan trọng - cho slider % phủ hoá đơn)
// ============================================================
// Chiến lược tối ưu: solar cắt điện từ bậc ĐẮT NHẤT xuống bậc RẺ NHẤT.
// Vì bậc 6 (3.737đ/kWh có VAT) >> bậc 1 (2.143đ/kWh), mỗi kWh solar đầu
// tiên tiết kiệm nhiều tiền hơn kWh cuối cùng.
//
// Helper này trả về tổng tiền tiết kiệm khi solar tạo ra `solarKwh` kWh/tháng,
// với tiêu thụ KH là `kwhMonth` kWh/tháng theo biểu giá `tiers`.
// ============================================================
function savingsFromSolarKwh(solarKwh, kwhMonth, tiers, vat) {
  if (solarKwh <= 0 || kwhMonth <= 0) return 0;
  // Tách tiêu thụ thành các segment theo từng bậc (chỉ các bậc KH thực sự đang dùng)
  const segs = [];
  let prev = 0;
  for (const t of tiers) {
    const segKwh = Math.min(Math.max(kwhMonth - prev, 0), t.max - prev);
    if (segKwh > 0) segs.push({ kwh: segKwh, price: t.price * (1 + vat) });
    prev = t.max;
    if (prev >= kwhMonth) break;
  }
  // Sắp xếp giảm dần theo giá → cắt từ bậc đắt nhất trước
  segs.sort((a, b) => b.price - a.price);

  let remaining = solarKwh, savings = 0;
  for (const seg of segs) {
    if (remaining <= 0) break;
    const cut = Math.min(seg.kwh, remaining);
    savings += cut * seg.price;
    remaining -= cut;
  }
  return savings;
}

// ============================================================
// INVERSE: Cần solar tạo ra bao nhiêu kWh/tháng để tiết kiệm đúng `targetSave` VND?
// Dùng để tính scale factor cho slider % phủ hoá đơn.
// Ví dụ (1 pha, 624 kWh/tháng, hoá đơn 2tr):
//   - targetSave = 1tr (50% bill) → solarKwhFromTargetSavings(...) = 269 kWh/tháng
//   - Tức solar cần tạo 269 kWh (chỉ 43% kWh tổng) để tiết kiệm 50% tiền
// ============================================================
function solarKwhFromTargetSavings(targetSave, kwhMonth, tiers, vat) {
  if (targetSave <= 0 || kwhMonth <= 0) return 0;
  const segs = [];
  let prev = 0;
  for (const t of tiers) {
    const segKwh = Math.min(Math.max(kwhMonth - prev, 0), t.max - prev);
    if (segKwh > 0) segs.push({ kwh: segKwh, price: t.price * (1 + vat) });
    prev = t.max;
    if (prev >= kwhMonth) break;
  }
  segs.sort((a, b) => b.price - a.price);

  let remaining = targetSave, solarKwh = 0;
  for (const seg of segs) {
    const segValue = seg.kwh * seg.price;
    if (remaining <= segValue) {
      // Mục tiêu rơi trong segment này → cắt một phần
      solarKwh += remaining / seg.price;
      return solarKwh;
    }
    // Cắt trọn segment, tiếp bậc rẻ hơn
    solarKwh += seg.kwh;
    remaining -= segValue;
  }
  // Trường hợp target vượt toàn bộ bill (hiếm gặp, chỉ khi số liệu lỗi)
  return solarKwh;
}

// ============================================================
// Hệ số an toàn để lựa chọn pin (công thức theo yêu cầu user)
// = Sản lượng điện solar dư sau khi cấp cho tải ban ngày
// = Lượng kWh còn lại để sạc pin mỗi ngày
// Ngưỡng an toàn: ≤ 3.5 kWh/ngày → phù hợp với pin dân dụng phổ biến
// ============================================================
function calcPinSafety(slDay, dayLoadKwh) {
  const excess = (slDay || 0) - (dayLoadKwh || 0);
  return {
    excessKwh: excess,
    isSafe: excess >= 0 && excess <= 3.5,
    isOver: excess > 3.5,
    status: excess < 0 ? 'Thiếu hụt'
          : excess <= 3.5 ? 'An toàn'
          : 'Vượt ngưỡng'
  };
}

// ============================================================
// Arbitrage TOU cho 3 pha: sạc pin giờ thấp điểm, xả giờ cao điểm
// Chỉ có ý nghĩa cho KH 3 pha vì có chênh lệch giá giữa các khung giờ
// ★ rte: tham số RTE (round-trip efficiency) — default 0.95 nếu không truyền
// ============================================================
function calcArbitrage(pinKwh, dod, priceTD, priceCD, vat, rte) {
  if (!pinKwh || pinKwh <= 0) return { savingDay: 0, savingYear: 0, priceDiff: 0 };
  const RTE = (rte !== undefined && rte > 0 && rte <= 1.0) ? rte : 0.95;
  const arbKwhDay = pinKwh * dod * RTE;
  const priceDiff = (priceCD - priceTD) * (1 + vat);  // chênh lệch có VAT
  const savingDay = arbKwhDay * priceDiff;
  return {
    priceDiff,
    arbKwhDay,
    savingDay,
    savingYear: savingDay * 365
  };
}

// ============================================================
// BIỂU GIÁ 3 PHA (QĐ 1279/QĐ-BCT 09/5/2025, chưa VAT)
// Áp dụng từ 10/5/2025
// Format: {sx|kd: {cấp điện áp: {td, bt, cd}}}
// td = thấp điểm (22h-4h) · bt = bình thường · cd = cao điểm (9h30-11h30, 17h-20h)
// ============================================================
const PRICE_3PHA = {
  // Điện SẢN XUẤT (nhà máy, xưởng SX)
  sx: {
    '<6kV':    { td: 1300, bt: 1987, cd: 3640 },
    '6-22kV':  { td: 1234, bt: 1899, cd: 3508 },
    '22-110kV':{ td: 1190, bt: 1833, cd: 3398 },
    '≥110kV':  { td: 1146, bt: 1811, cd: 3266 }
  },
  // Điện KINH DOANH (cửa hàng, nhà hàng, văn phòng)
  // Bảng giá chỉ có 3 cấp: <6kV · 6–22kV · từ 22kV trở lên → ≥110kV áp dụng = 22–110kV
  kd: {
    '<6kV':    { td: 1918, bt: 3152, cd: 5422 },
    '6-22kV':  { td: 1829, bt: 3108, cd: 5202 },
    '22-110kV':{ td: 1609, bt: 2887, cd: 5025 },
    '≥110kV':  { td: 1609, bt: 2887, cd: 5025 }
  }
};
const VAT_3PHA = 0.10;

// ============================================================
// ƯỚC TÍNH SẢN LƯỢNG ĐIỆN TỪ DÒNG ĐIỆN ĐO (A) + THỜI LƯỢNG (giờ/ngày)
// Dùng khi chưa có hoá đơn điện.
// ============================================================
// Điện 1 pha:  P(W) = U × I × cosφ       (U=220V, cosφ≈0.9)
// Điện 3 pha:  P(W) = √3 × U × I × cosφ   (U=380V, cosφ≈0.85)
// → kWh/ngày = P × h / 1000
function estimateKwhFromAmp(phase, amp, hoursPerDay, voltage, cosPhi) {
  if (!amp || amp <= 0 || !hoursPerDay || hoursPerDay <= 0) return 0;
  const U = voltage || (phase === '3pha' ? 380 : 220);
  const pf = cosPhi || (phase === '3pha' ? 0.85 : 0.9);
  const factor = phase === '3pha' ? Math.sqrt(3) : 1;
  const powerW = factor * U * amp * pf;
  return (powerW * hoursPerDay) / 1000;   // kWh/ngày
}

// ============================================================
// ƯỚC TÍNH kWh/ngày CHO 3 PHA KHI ĐO 3 DÒNG ĐIỆN (3 pha riêng biệt)
// Công thức chuẩn cho tải không cân bằng: lấy trung bình dòng 3 pha
// P(W) = √3 × U × I_avg × cosφ với I_avg = (Ia + Ib + Ic) / số pha đo được
// Bỏ qua pha = 0 (trường hợp không đo được pha đó)
// ============================================================
function estimateKwhFromAmp3Lines(ampA, ampB, ampC, hoursPerDay, voltage, cosPhi) {
  const amps = [ampA, ampB, ampC].map(v => parseFloat(v) || 0).filter(v => v > 0);
  if (amps.length === 0 || !hoursPerDay || hoursPerDay <= 0) return { kwhDay: 0, ampAvg: 0 };
  const ampAvg = amps.reduce((a, b) => a + b, 0) / amps.length;
  const U = voltage || 380;
  const pf = cosPhi || 0.85;
  const powerW = Math.sqrt(3) * U * ampAvg * pf;
  return {
    kwhDay: (powerW * hoursPerDay) / 1000,
    ampAvg: ampAvg
  };
}

// ============================================================
// PRESETS CHO DROPDOWN UI
// ============================================================
// PSH theo vùng miền Việt Nam (dữ liệu World Bank Global Solar Atlas + NASA POWER)
const PSH_REGIONS = {
  'nam-bo':        { psh: 5.00, label: 'Nam Bộ (TP.HCM, Đồng Nai, BR-VT)' },
  'nam-trung-bo':  { psh: 5.40, label: 'Nam Trung Bộ (Ninh Thuận, Bình Thuận, Phú Yên)' },
  'tay-nguyen':    { psh: 4.80, label: 'Tây Nguyên (Đắk Lắk, Gia Lai, Lâm Đồng)' },
  'trung-bo':      { psh: 4.30, label: 'Trung Bộ (Huế, Đà Nẵng, Quảng Nam, Nghệ An)' },
  'bac-bo':        { psh: 3.80, label: 'Bắc Bộ (Hà Nội, Hải Phòng, Hạ Long)' }
};

// ============================================================
// ILR → L_clip MAPPING (chuẩn PVsyst P50 Việt Nam)
// ============================================================
// ILR (Inverter Load Ratio) = P_DC / P_AC. Khi ILR > 1, DC lớn hơn AC nên
// vào giữa trưa nắng gắt, biến tần sẽ "gọt bỏ" phần năng lượng thừa (clipping).
// Công thức chuẩn quốc tế (NREL SAM / PVsyst):
//   E_gross = P_DC × PSH × PR × (1 − L_clip)
// Với PR = 0.83 cố định (chuẩn Tier-1 TOPCon/HJT 2024+).
// L_clip phụ thuộc ILR:
//   ILR 1.0 → L_clip 0% (không oversize)
//   ILR 1.1 → L_clip 0.5% (oversize nhẹ)
//   ILR 1.2 → L_clip 2.0% (chuẩn công nghiệp)
//   ILR 1.3 → L_clip 3.5% (oversize vừa)
//   ILR 1.4 → L_clip 5.5% (oversize mạnh)
//   ILR 1.5 → L_clip 8.0% (oversize tối đa hợp lý)
// Nguồn: PVsyst 7.3 manual + NREL PVWatts technical reference.
// ============================================================
const PR_DEFAULT = 0.83;   // Performance Ratio chuẩn Tier-1 (cố định)

function ilrToClipLoss(ilr) {
  if (!isFinite(ilr) || ilr <= 1.0) return 0;
  if (ilr >= 1.5) {
    // Ngoại suy tuyến tính cho ILR > 1.5: thêm 2.5%/0.1 ILR
    return Math.min(0.25, 0.08 + (ilr - 1.5) * 0.025);
  }
  // Nội suy bảng chuẩn PVsyst
  const table = [
    [1.0, 0.000], [1.1, 0.005], [1.2, 0.020],
    [1.3, 0.035], [1.4, 0.055], [1.5, 0.080]
  ];
  for (let i = 0; i < table.length - 1; i++) {
    const [x1, y1] = table[i];
    const [x2, y2] = table[i + 1];
    if (ilr >= x1 && ilr <= x2) {
      return y1 + (y2 - y1) * (ilr - x1) / (x2 - x1);
    }
  }
  return 0.02;  // fallback = 1.2 ILR
}

const ILR_PRESETS = {
  '1.1': { ilr: 1.1, lclip: 0.005, label: 'ILR 1.1 – Clipping 0.5% (oversize nhẹ)' },
  '1.2': { ilr: 1.2, lclip: 0.020, label: 'ILR 1.2 – Clipping 2.0% (chuẩn công nghiệp)' },
  '1.3': { ilr: 1.3, lclip: 0.035, label: 'ILR 1.3 – Clipping 3.5% (oversize vừa)' },
  '1.4': { ilr: 1.4, lclip: 0.055, label: 'ILR 1.4 – Clipping 5.5% (oversize mạnh)' },
  '1.5': { ilr: 1.5, lclip: 0.080, label: 'ILR 1.5 – Clipping 8.0% (oversize tối đa)' }
};

// ============================================================
// TÍNH TOÁN HỆ THỐNG PV (chung) - chuẩn NREL PVWatts + PVsyst
// ============================================================
// ★ CÔNG THỨC CHUẨN QUỐC TẾ (NREL SAM / PVsyst / Helioscope):
//     E_gross_day = P_DC × PSH × PR × (1 − L_clip)
//   Trong đó:
//     P_DC    = tổng công suất tấm pin (kWp)
//     PSH     = giờ nắng hiệu dụng (Peak Sun Hours)
//     PR      = Performance Ratio (hao nhiệt + bụi + dây + biến tần)
//             = 0.83 cố định (chuẩn Tier-1 TOPCon/HJT 2024+)
//     L_clip  = tổn thất clipping do biến tần cắt đỉnh khi ILR > 1
//             = hàm f(ILR): xem bảng `ILR_PRESETS`
// ★ PIN SIZING:
//   C_bat = E_night / (DoD × η_RTE × k_temp)
// ★ USEFUL ENERGY (zero-export VN, không bán EVN):
//   solar → tải ngày → sạc pin → pin × RTE → tải đêm
//   Phần dư bất kỳ = CURTAILED (mất trắng) vì không bán lại lưới
// ★ DEFAULTS (2026): PR=0.83 | L_clip=0.02 (ILR 1.2) | DoD=0.90
//                    η_RTE=0.95 | k_temp=1.0 | ILR=1.20
// ============================================================

// ============================================================
// ★ ECONOMIC SCALING HELPER — Single Source of Truth cho scaleFactor
// ============================================================
// Lý do tồn tại: Trước đây HTML tự tính scaleFactor + tự scale tải rồi
// truyền vào systemSizing. Việc này khiến UI ở Mục 5B bị lệch khỏi
// engine vì UI dùng tải gốc, còn engine dùng tải đã scale → mâu thuẫn
// dung lượng pin hiển thị vs pin engine chọn.
//
// Hợp đồng (Contract) — 2 mode hoạt động:
//
// MODE A — Simple (3 pha): scaleFactor tính trực tiếp từ giá TB
//   Input bắt buộc:
//     - kwhMonth        : tổng tiêu thụ tháng (kWh)
//     - currentBillVat  : tiền hoá đơn TB/tháng có VAT (VND)
//     - priceReplaceVat : giá kWh solar thay thế bình quân (VND/kWh)
//     - billCoverage    : 0.30–1.00 — % tiền user muốn tiết kiệm
//
// MODE B — Pre-computed (1 pha tier-aware): caller tự tính kWh target
//   Input bắt buộc:
//     - kwhMonth        : tổng tiêu thụ tháng (kWh)
//     - solarKwhTarget  : kWh solar caller muốn cắt (đã tính tier-aware)
//   Khi có solarKwhTarget thì applyEconomicScaling bỏ qua mode A.
//
// Output (chung cho cả 2 mode):
//     - scaleFactor     : hệ số thu nhỏ hệ thống [0.05..1.0]
//     - dayLoadScaled   : tải ban ngày sau scale (truyền vào sizing)
//     - nightLoadScaled : tải ban đêm sau scale (TRUYỀN VÀO 5B + sizing)
//     - kwhMonthScaled  : tổng kWh sau scale
//     - solarKwhTarget  : kWh/tháng solar cần tạo để đạt mục tiêu
//
// Ý nghĩa: HTML chỉ gọi 1 lần, lấy nightLoadScaled để hiển thị ở Mục 5B
// và đẩy vào systemSizing. Một nguồn dữ liệu duy nhất.
// ============================================================
function applyEconomicScaling(params) {
  const kwhMonth        = +params.kwhMonth        || 0;
  const dayLoadKwh      = +params.dayLoadKwh      || 0;
  const nightLoadKwh    = +params.nightLoadKwh    || 0;

  let scaleFactor = 1.0;
  let solarKwhTarget = kwhMonth;

  // MODE B — caller đã tính sẵn solarKwhTarget (tier-aware cho 1 pha)
  if (params.solarKwhTarget !== undefined && kwhMonth > 0) {
    solarKwhTarget = +params.solarKwhTarget || kwhMonth;
    scaleFactor   = Math.max(0.05, Math.min(1.0, solarKwhTarget / kwhMonth));
  }
  // MODE A — tính từ giá TB (3 pha)
  else {
    const currentBillVat  = +params.currentBillVat  || 0;
    const priceReplaceVat = +params.priceReplaceVat || 0;
    const billCoverage    = Math.max(0.01, Math.min(1.0, +params.billCoverage || 1.0));
    if (billCoverage < 1.0 && currentBillVat > 0 && priceReplaceVat > 0 && kwhMonth > 0) {
      const targetSave = currentBillVat * billCoverage;
      solarKwhTarget   = targetSave / priceReplaceVat;
      scaleFactor      = Math.max(0.05, Math.min(1.0, solarKwhTarget / kwhMonth));
    }
  }

  return {
    scaleFactor,
    dayLoadScaled:    dayLoadKwh   * scaleFactor,
    nightLoadScaled:  nightLoadKwh * scaleFactor,
    kwhMonthScaled:   kwhMonth     * scaleFactor,
    solarKwhTarget
  };
}

function systemSizing(params) {
  // ===== Các hệ số kỹ thuật (có thể override qua params) =====
  const PR       = params.PR       !== undefined ? params.PR       : PR_DEFAULT;  // 0.83 cố định
  const RTE      = params.RTE      !== undefined ? params.RTE      : 0.95;  // Round-Trip Efficiency
  const kTemp    = params.kTemp    !== undefined ? params.kTemp    : 1.0;   // hệ số nhiệt độ
  const ILR      = params.ILR      !== undefined ? params.ILR      : 1.2;   // Inverter Load Ratio (DC/AC)
  // L_clip: ưu tiên giá trị user nhập tay, nếu không có thì tự suy từ ILR
  const L_clip   = params.L_clip   !== undefined ? params.L_clip   : ilrToClipLoss(ILR);
  const nightCov = params.nightCoverage !== undefined ? params.nightCoverage : 1.0;
  const dod      = params.dod || 0.9;

  // Hệ số năng lượng thực tế thu được/kWp/giờ nắng (đã áp dụng công thức chuẩn)
  const yieldFactor = PR * (1 - L_clip);   // = PR × (1 − L_clip)

  // ===== Giới hạn theo mái =====
  const usableArea = params.roofArea * params.roofRatio;
  // ★ MỚI: Chấp nhận panelArea từ user (chính xác hơn). Nếu không truyền hoặc invalid → fallback theo wattPanel.
  let panelArea;
  if (params.panelArea && isFinite(params.panelArea) && params.panelArea > 0.5 && params.panelArea < 5.0) {
    panelArea = params.panelArea;
  } else {
    // Fallback: ước lượng theo công suất (cell density ~250 W/m² cho pin Mono N-type 2024-2026)
    panelArea = params.wattPanel > 0 ? Math.round((params.wattPanel / 250) * 100) / 100 : 2.45;
  }
  const maxPanelsByRoof = panelArea > 0 ? Math.floor(usableArea / panelArea) : 0;

  // ===== Pin lưu trữ trước (để AC sizing tính kèm) =====
  // C_bat = E_night × coverage / (DoD × η_RTE × k_temp)
  const targetNightKwh = (params.nightLoadKwh || 0) * nightCov;
  const pinKwh = (targetNightKwh > 0 && dod > 0 && RTE > 0 && kTemp > 0)
    ? targetNightKwh / (dod * RTE * kTemp)
    : 0;

  // ===== Công suất AC theo nhu cầu (AC LÀ CHỦ) =====
  // P_AC = (E_day + C_bat × DoD / η_RTE) / (PSH × PR × (1 − L_clip))
  // Sau đó: P_DC = P_AC × ILR
  const energyDenominator = params.sunHours * yieldFactor;   // PSH × PR × (1 − L_clip)
  const loadForSizing = (params.dayLoadKwh || 0) + (pinKwh > 0 ? pinKwh * dod / RTE : 0);
  const acByDemand = energyDenominator > 0 ? loadForSizing / energyDenominator : 0;
  const dcByDemand = acByDemand * ILR;
  const panelsByDemand = params.wattPanel > 0 ? Math.ceil(dcByDemand * 1000 / params.wattPanel) : 0;

  // ===== Số tấm thực tế (min giữa nhu cầu và giới hạn mái) =====
  let actualPanels, actualDC;
  if (params.wattPanel > 0 && maxPanelsByRoof > 0) {
    actualPanels = panelsByDemand > 0 ? Math.min(panelsByDemand, maxPanelsByRoof) : maxPanelsByRoof;
    actualDC = actualPanels * params.wattPanel / 1000;
  } else if (params.wattPanel > 0 && dcByDemand > 0) {
    actualPanels = panelsByDemand;
    actualDC = actualPanels * params.wattPanel / 1000;
  } else {
    actualPanels = 0;
    actualDC = 0;
  }

  // ===== Inverter AC = ceil(DC / ILR) (số nguyên dương — chuẩn thiết kế) =====
  // Nguyên lý: biến tần thực tế chỉ có công suất số nguyên (3, 5, 6, 8, 10, 15, 20 kW...)
  // Phải dùng ceil() để đảm bảo biến tần KHÔNG undersize so với DC × (1/ILR).
  // ILR ≤ 1.3 là chuẩn quốc tế → AC = ceil(DC / 1.2) là an toàn cho mọi điều kiện bức xạ.
  const acInverter = actualDC > 0 ? Math.max(1, Math.ceil(actualDC / ILR)) : 0;

  // ===== Sản lượng điện — CÔNG THỨC CHUẨN =====
  // E_gross_day  = P_DC × PSH × PR × (1 − L_clip)
  // E_gross_year = E_gross_day × 365
  const slDay = actualDC * params.sunHours * yieldFactor;
  const slYear = slDay * 365;

  // Sản lượng dư ban ngày (để sạc pin) - hệ số an toàn
  const excessDay = Math.max(slDay - (params.dayLoadKwh || 0), 0);

  // ===== Chi phí đầu tư =====
  const investPV = actualDC * params.dgPV;
  const investPin = pinKwh * params.dgPin;
  const investKP = investPV;
  const investCP = investPV + investPin;

  return {
    usableArea, panelArea, maxPanelsByRoof,
    acByDemand, dcByDemand, panelsByDemand,
    actualPanels, actualDC, acInverter, slDay, slYear,
    excessDay, pinKwh,
    investPV, investPin, investKP, investCP,
    PR, RTE, kTemp, ILR, L_clip, yieldFactor   // trả về để UI có thể hiển thị
  };
}

// ============================================================
// HIỆU SUẤT HỆ THỐNG 30 NĂM (CHUẨN PVSYST/IEC 61724 - 2024 update)
// ============================================================
// Công thức chuẩn quốc tế cho tấm pin Tier-1 TOPCon/HJT hiện đại:
//   • Year 1 (LID - Light Induced Degradation): suy giảm 2%
//   • Year 2..30: suy giảm linear 0.4%/năm (chuẩn PVsyst P50)
//   → EFF[0] = 0.98, EFF[y] = 0.98 × (1 - 0.004×y)  với y từ 1..29
//   → EFF[29] (năm 30) ≈ 0.867
// So với EFF cũ (kết thúc 0.53 năm 30): EFF mới HỢP LÝ HƠN với hệ hiện đại 2024+.
// File cũ dùng EFF kiểu hệ 2015-2018, đánh giá hệ 2024+ thấp ~30%.
// ============================================================
const EFF = (() => {
  const arr = [0.98]; // LID năm 1
  for (let y = 1; y < 30; y++) arr.push(Math.max(0.98 * (1 - 0.004 * y), 0.5));
  return arr;
})();

// ============================================================
// HELPER: Tính giá trung bình có trọng số của kWh solar (tier-aware)
// ============================================================
// Lý do: priceBase cố định = giá biên bậc cao nhất không đúng cho nhiều năm,
// vì khi solar cắt hết bậc 6, năm sau KH không còn dùng bậc 6 nữa.
// Giá TB thực tế = tổng tiết kiệm / kWh solar dùng (tier-aware).
// Với 3 pha không có tier → trả về priceReplaceVat (flat).
// ============================================================
function avgPricePerSolarKwh(solarKwhMonth, kwhMonthCustomer, tiers, vat) {
  if (!solarKwhMonth || solarKwhMonth <= 0) return 0;
  if (!tiers) return 0;  // để caller dùng flat price
  const totalSave = savingsFromSolarKwh(solarKwhMonth, kwhMonthCustomer, tiers, vat);
  return totalSave / solarKwhMonth;
}

// ============================================================
// ★ DOWNSIZING ANALYSIS — PHÂN TÍCH GIẢM CÔNG SUẤT GÓI FINAL
// ============================================================
// Bài toán: User đã có gói Final (DC, AC, Pin) nhưng vì lý do khách quan
// (ngân sách hẹp, mái không đủ, giai đoạn đầu tư) muốn giảm công suất.
// Vấn đề hóc búa: với biểu giá luỹ tiến, % giảm DC ≠ % giảm tiền tiết kiệm.
//
// Triết lý "Vô ngã":
//   - Sản lượng giảm tuyến tính với DC (linear)
//   - Tiền tiết kiệm giảm phi tuyến (concave) vì solar luôn cắt từ Bậc 6 → 1
//   - Bậc thang nhảy ngưỡng: chỉ tới một DC ngưỡng nhất định mới mất hết Bậc 6
//
// Đầu ra:
//   - 5 chỉ số Δ (kWh / tiền / phủ hoá đơn / vốn / payback)
//   - Hiệu quả biên η = Δvốn cắt / Δtiền tiết kiệm mất
//   - Sweet spot: DC tối ưu vừa đủ cắt sạch Bậc 6
//   - Khuyến nghị 4 cấp dựa trên η
//
// 1pha (TIERS): full tier-aware top-down cutting
// 3pha (TOU): không có bậc, dùng giá trung bình BT+CĐ (priceReplaceVat)
// ============================================================

/**
 * Phân tích downsizing chi tiết
 * @param {object} final - {dc, ac, pin, slYear, savingsYear, invest}
 * @param {object} newCfg - {dc, ac, pin}
 * @param {object} ctx - {kwhMonth, dayRatio, sunHours, PR, dgPV, dgPin,
 *                        tiers, vat, dod, RTE, priceFlat (cho 3pha)}
 * @returns {object}
 */
function analyzeDownsizing(final, newCfg, ctx) {
  // Validation
  if (!final || !newCfg || !ctx) return null;
  if (!(newCfg.dc > 0) || !(ctx.sunHours > 0) || !(ctx.PR > 0)) return null;

  const PR = ctx.PR;
  const RTE = ctx.RTE || 0.95;
  const dod = ctx.dod || 0.9;
  const isTier = ctx.tiers && ctx.tiers.length > 0;

  // ===== 1. Sản lượng mới (linear với DC) =====
  const slDayNew = newCfg.dc * ctx.sunHours * PR;
  const slMonthNew = slDayNew * 30;
  const slYearNew = slDayNew * 365;

  // ===== 2. Tải ban ngày & Effective =====
  const dayLoadDay = (ctx.kwhMonth || 0) * (ctx.dayRatio || 0.5) / 30;
  const nightLoadDay = (ctx.kwhMonth || 0) * (1 - (ctx.dayRatio || 0.5)) / 30;
  const directDay = Math.min(slDayNew, dayLoadDay);
  const excess = Math.max(0, slDayNew - dayLoadDay);
  const pinUsable = (newCfg.pin || 0) * dod;
  const batteryDay = Math.min(excess * RTE, pinUsable, nightLoadDay);
  const effectiveDay = directDay + batteryDay;
  const effectiveMonth = effectiveDay * 30;
  const effectiveYear = effectiveDay * 365;

  // ===== 3. Tiết kiệm — TIER-AWARE (1pha) hoặc TIME-AWARE TOP-DOWN (3pha) =====
  let savingsMonthNew, savingsYearNew, billOriginal;
  if (isTier) {
    // 1pha: top-down qua biểu giá bậc thang
    savingsMonthNew = savingsFromSolarKwh(effectiveMonth, ctx.kwhMonth, ctx.tiers, ctx.vat);
    billOriginal = savingsFromSolarKwh(ctx.kwhMonth, ctx.kwhMonth, ctx.tiers, ctx.vat);
  } else if (ctx.priceCD !== undefined && ctx.priceBT !== undefined && ctx.kwhCDMonth !== undefined) {
    // ★ 3pha TIME-AWARE (BẢN VÁ: TÍNH ĐÚNG LỢI NHUẬN ARBITRAGE CỦA BESS)
    const priceCDVAT = ctx.priceCD * (1 + ctx.vat);
    const priceBTVAT = ctx.priceBT * (1 + ctx.vat);
    const priceTDVAT = (ctx.priceTD || 0) * (1 + ctx.vat);

    const kwhCD = ctx.kwhCDMonth || 0;
    const kwhBT = ctx.kwhBTMonth || 0;
    const kwhTD = ctx.kwhTDMonth || 0;

    // 1. Solar trực tiếp cover ban ngày: ưu tiên CĐ, dư sang BT
    let savDirect = 0;
    let remainingDirect = directDay * 30;

    const cutCD_direct = Math.min(remainingDirect, kwhCD);
    savDirect += cutCD_direct * priceCDVAT;
    remainingDirect -= cutCD_direct;

    const cutBT_direct = Math.min(remainingDirect, kwhBT);
    savDirect += cutBT_direct * priceBTVAT;
    remainingDirect -= cutBT_direct;

    // Tải còn lại sau khi Solar ban ngày đã gánh
    const remKwhCD = Math.max(0, kwhCD - cutCD_direct);
    const remKwhBT = Math.max(0, kwhBT - cutBT_direct);

    // 2. Tính toán chi phí sạc pin (Arbitrage)
    const solarChargeDay = Math.min(excess, pinUsable / RTE);
    const gridChargeDay = (pinUsable > 0) ? Math.max(0, (pinUsable / RTE) - solarChargeDay) : 0;
    const gridChargeCostMonth = gridChargeDay * 30 * priceTDVAT;

    // 3. Pin xả ra: Cover CĐ (tối) còn dư, sau đó đến BT. Tuyệt đối không xả TĐ.
    const batteryMonth = Math.min(pinUsable, nightLoadDay) * 30;
    let remainingBattery = batteryMonth;

    const cutCD_pin = Math.min(remainingBattery, remKwhCD);
    const savBatteryCD = cutCD_pin * priceCDVAT;
    remainingBattery -= cutCD_pin;

    const cutBT_pin = Math.min(remainingBattery, remKwhBT);
    const savBatteryBT = cutBT_pin * priceBTVAT;
    remainingBattery -= cutBT_pin;

    // Tiết kiệm từ pin = Doanh thu xả (CĐ, BT) - Chi phí sạc (TĐ)
    const savBatteryNet = savBatteryCD + savBatteryBT - gridChargeCostMonth;

    savingsMonthNew = savDirect + Math.max(0, savBatteryNet);
    billOriginal = kwhCD * priceCDVAT + kwhBT * priceBTVAT + kwhTD * priceTDVAT;
  } else {
    // FALLBACK 3pha: nếu không có chi tiết khung giờ → dùng priceFlat (cách cũ)
    const price = ctx.priceFlat || 0;
    savingsMonthNew = effectiveMonth * price;
    billOriginal = (ctx.kwhMonth || 0) * price;
  }
  savingsYearNew = savingsMonthNew * 12;

  // ===== 4. Vốn mới =====
  const dgPV = ctx.dgPV || 0;
  const dgPin = ctx.dgPin || 0;
  const investNew = newCfg.dc * dgPV + (newCfg.pin || 0) * dgPin;

  // ===== 5. Δ so với Final =====
  const finalSlYear = final.slYear > 0 ? final.slYear : 1;
  const finalSavingsYear = final.savingsYear > 0 ? final.savingsYear : 1;
  const finalInvest = final.invest > 0 ? final.invest : 1;

  const deltaKwh = (slYearNew - final.slYear) / finalSlYear;
  const deltaSavings = (savingsYearNew - final.savingsYear) / finalSavingsYear;
  const deltaInvest = (investNew - final.invest) / finalInvest;
  const newCoverage = billOriginal > 0 ? savingsMonthNew / billOriginal : 0;
  const finalCoverage = billOriginal > 0
    ? (final.savingsYear / 12) / billOriginal : 0;
  const deltaCoverage = newCoverage - finalCoverage;

  // ===== 6. Hiệu quả biên (η = vốn cắt / tiền tiết kiệm mất) =====
  // dInvest > 0 → giảm vốn (đúng case downsizing)
  // dSavings > 0 → mất tiết kiệm
  const dInvest = final.invest - investNew;
  const dSavings = final.savingsYear - savingsYearNew;

  // 4 trường hợp η:
  //   case 1: dInvest > 0 và dSavings > 0   → η = dInvest / dSavings (chính)
  //   case 2: dInvest > 0 và dSavings <= 0  → η = ∞ (cắt vốn mà ko mất tiết kiệm)
  //   case 3: dInvest <= 0 và dSavings > 0  → η = 0 (tăng vốn mà mất tiết kiệm — vô lý)
  //   case 4: dInvest <= 0 và dSavings <= 0 → η = NaN (không phải downsizing)
  let marginalEff;
  if (dInvest > 0 && dSavings > 0) {
    marginalEff = dInvest / dSavings;
  } else if (dInvest > 0 && dSavings <= 0) {
    marginalEff = 999;  // sentinel "infinity" — sẽ hiển thị thành "♾️ Tối ưu"
  } else if (dInvest <= 0 && dSavings > 0) {
    marginalEff = 0;
  } else {
    marginalEff = NaN;
  }

  // ===== 7. Phân loại khuyến nghị (4 cấp) =====
  let label, color, advice, icon;
  if (!isFinite(marginalEff) || isNaN(marginalEff)) {
    label = 'KHÔNG ÁP DỤNG';
    color = '#6b7280';
    icon = '⚠️';
    advice = 'Cấu hình mới không phải là downsizing (vốn không giảm).';
  } else if (marginalEff >= 999) {
    label = 'TỐI ƯU TUYỆT ĐỐI';
    color = '#15803d';
    icon = '⭐';
    advice = 'Cắt giảm vốn mà KHÔNG mất tiết kiệm — nên thực hiện ngay.';
  } else if (marginalEff >= 2.0) {
    label = 'CỰC HIỆU QUẢ';
    color = '#15803d';
    icon = '🌟';
    advice = 'Mỗi 1đ vốn cắt chỉ mất ' + (1/marginalEff).toFixed(2) +
             'đ tiết kiệm. KHUYẾN NGHỊ thực hiện cắt giảm này.';
  } else if (marginalEff >= 1.2) {
    label = 'HIỆU QUẢ';
    color = '#16a34a';
    icon = '✅';
    advice = 'Cắt giảm hiệu quả — có thể thực hiện nếu cần tiết kiệm vốn. ' +
             'Mỗi 1đ vốn cắt chỉ mất ' + (1/marginalEff).toFixed(2) + 'đ tiết kiệm.';
  } else if (marginalEff >= 0.8) {
    label = 'TRUNG LẬP';
    color = '#f59e0b';
    icon = '⚖️';
    advice = 'Trade-off cân bằng — 1đ vốn cắt mất ~1đ tiết kiệm. Cân nhắc nhu cầu thực tế.';
  } else if (marginalEff > 0) {
    label = 'GÂY THIỆT HẠI';
    color = '#dc2626';
    icon = '⛔';
    advice = 'KHÔNG NÊN cắt giảm — mỗi 1đ vốn cắt mất ' + (1/marginalEff).toFixed(2) +
             'đ tiết kiệm. Hiệu quả vốn còn lại cao, giữ nguyên gói Final.';
  } else {
    label = 'BẤT LỢI';
    color = '#dc2626';
    icon = '⛔';
    advice = 'Cấu hình mới gây mất tiết kiệm mà không tiết kiệm vốn. Không nên áp dụng.';
  }

  // ===== 8. Sweet spot (DC tối ưu) =====
  let dcSweetSpot = 0;
  let sweetSpotNote = '';
  if (isTier && ctx.kwhMonth > 0 && ctx.dayRatio > 0) {
    const tier6Kwh = Math.max(0, ctx.kwhMonth - 400);
    if (tier6Kwh > 0) {
      // DC* = tier6 ban ngày / (PSH × PR × 30 ngày)
      // Chỉ tính cho phần ngày vì pin có giới hạn dung lượng
      const tier6DayKwh = tier6Kwh * ctx.dayRatio;
      dcSweetSpot = tier6DayKwh / (ctx.sunHours * PR * 30);
      sweetSpotNote = 'DC vừa đủ cắt sạch Bậc 6 ban ngày (không cần pin)';
    } else {
      sweetSpotNote = 'Hộ không có Bậc 6 — sweet spot không xác định';
    }
  } else if (!isTier && ctx.kwhMonth > 0 && ctx.dayRatio > 0) {
    // ★ 3pha SWEET SPOT mới — DC vừa đủ cắt sạch CĐ (giờ cao điểm) ban ngày.
    // Lý do: CĐ là giờ đắt nhất → cắt CĐ trước = tối ưu tiết kiệm/đồng vốn.
    // Phần CĐ ban ngày (9h30–11h30) ≈ 50% tổng kWh CĐ (estimate); BT chiếm phần còn lại.
    if (ctx.kwhCDMonth !== undefined && ctx.kwhCDMonth > 0) {
      // Có chi tiết khung giờ → tính chính xác
      const kwhCDDayPortion = ctx.kwhCDMonth * 0.5; // ≈ 50% CĐ là khung sáng (trùng nắng)
      dcSweetSpot = kwhCDDayPortion / (ctx.sunHours * PR * 30);
      sweetSpotNote = 'DC vừa đủ cắt sạch CĐ (giờ cao điểm) ban ngày — tối ưu tiết kiệm/vốn';
    } else {
      // Fallback: ước lượng — CĐ + BT trùng nắng ≈ 70% × dayRatio × kWh
      const dayKwh = ctx.kwhMonth * ctx.dayRatio;
      dcSweetSpot = dayKwh / (ctx.sunHours * PR * 30);
      sweetSpotNote = 'DC vừa đủ phủ tải ban ngày (BT+CĐ) — chưa có chi tiết khung giờ';
    }
  }

  // ===== 9. Payback so sánh =====
  const paybackNew = savingsYearNew > 0 ? investNew / savingsYearNew : Infinity;
  const paybackFinal = final.savingsYear > 0 ? final.invest / final.savingsYear : Infinity;
  const paybackImprove = paybackFinal - paybackNew;  // dương = cải thiện (rút ngắn)

  return {
    new: {
      ac: newCfg.ac, dc: newCfg.dc, pin: newCfg.pin || 0,
      slYear: slYearNew,
      slMonth: slMonthNew,
      slDay: slDayNew,
      effectiveYear: effectiveYear,
      savingsMonth: savingsMonthNew,
      savingsYear: savingsYearNew,
      invest: investNew,
      coverage: newCoverage,
      payback: paybackNew
    },
    delta: {
      kwh: deltaKwh,
      savings: deltaSavings,
      coverage: deltaCoverage,
      coverageNew: newCoverage,
      coverageFinal: finalCoverage,
      invest: deltaInvest,
      payback: paybackImprove,
      kwhAbs: slYearNew - final.slYear,
      savingsAbs: savingsYearNew - final.savingsYear,
      investAbs: investNew - final.invest
    },
    marginalEff,
    label, color, advice, icon,
    sweetSpot: {
      dc: dcSweetSpot,
      ac: dcSweetSpot > 0 && newCfg.dc > 0 && newCfg.ac > 0
            ? dcSweetSpot * newCfg.ac / newCfg.dc : 0,
      note: sweetSpotNote
    },
    isTier
  };
}

/**
 * Phân tích từng bậc bị tác động khi giảm DC (chỉ cho 1pha)
 * @param {number} solarKwhFinal - sản lượng hữu dụng/tháng của gói Final
 * @param {number} solarKwhNew   - sản lượng hữu dụng/tháng của gói Mới
 * @param {number} kwhMonth      - tiêu thụ/tháng của hộ
 * @param {Array}  tiers         - bảng bậc thang
 * @returns {Array} - mỗi bậc: {tier, segKwh, before, after, diff, status}
 */
function analyzeTierImpact(solarKwhFinal, solarKwhNew, kwhMonth, tiers) {
  if (!tiers || tiers.length === 0) return [];
  const result = [];
  let remFinal = solarKwhFinal, remNew = solarKwhNew;

  // Đi từ bậc cao nhất xuống thấp (top-down) — đúng logic solar cắt
  // Tiers thường có format [{max:50, price:1984}, {max:100,price:2050}, ...]
  // Cần sort theo price desc — bậc 6 trước
  const tiersWithSeg = [];
  let prev = 0;
  for (const t of tiers) {
    const segKwh = Math.min(Math.max(kwhMonth - prev, 0), t.max - prev);
    if (segKwh > 0) {
      tiersWithSeg.push({
        max: t.max,
        price: t.price,
        label: t.label || `Bậc ${tiersWithSeg.length + 1}`,
        segKwh
      });
    }
    prev = t.max;
  }
  // Sort giảm dần theo giá để cắt từ Bậc 6 (đắt nhất) xuống
  tiersWithSeg.sort((a, b) => b.price - a.price);

  for (const t of tiersWithSeg) {
    const cutFinal = Math.min(t.segKwh, Math.max(remFinal, 0));
    const cutNew = Math.min(t.segKwh, Math.max(remNew, 0));
    remFinal -= cutFinal;
    remNew -= cutNew;

    let status, statusLabel, statusColor;
    if (cutFinal === 0 && cutNew === 0) {
      status = 'untouched'; statusLabel = 'Không cắt'; statusColor = '#9ca3af';
    } else if (cutNew >= cutFinal * 0.99) {
      status = 'kept'; statusLabel = 'Giữ nguyên ✅'; statusColor = '#16a34a';
    } else if (cutNew >= cutFinal * 0.5) {
      status = 'reduced'; statusLabel = 'Giảm một phần ⚠️'; statusColor = '#f59e0b';
    } else if (cutNew > 0) {
      status = 'partial'; statusLabel = 'Mất phần lớn ⚠️'; statusColor = '#ea580c';
    } else {
      status = 'lost'; statusLabel = 'Mất hoàn toàn ❌'; statusColor = '#dc2626';
    }

    result.push({
      tier: t.label,
      segKwh: t.segKwh,
      price: t.price,
      before: cutFinal,
      after: cutNew,
      diff: cutFinal - cutNew,
      status, statusLabel, statusColor
    });
  }
  return result;
}

/**
 * ★ Phân tích từng khung giờ bị tác động khi giảm DC (cho 3pha — TIME-AWARE)
 * Solar 3pha cắt theo nguyên lý chuẩn quốc tế:
 *   - CĐ trước (giá đắt nhất, trùng nắng 9h30-11h30)
 *   - Sang BT (phần lớn trùng nắng)
 *   - KHÔNG cắt TĐ trực tiếp (đêm không có nắng) — chỉ pin xả mới cover TĐ
 *
 * @param {number} directDayFinal - kWh ban ngày solar trực tiếp gói Final/tháng
 * @param {number} directDayNew   - kWh ban ngày solar trực tiếp gói Mới/tháng
 * @param {number} batteryMonthFinal - kWh pin xả gói Final/tháng (cover TĐ)
 * @param {number} batteryMonthNew   - kWh pin xả gói Mới/tháng
 * @param {object} kwhByTime - {CD, BT, TD} kWh tải/tháng theo khung giờ
 * @param {object} prices    - {priceCDVAT, priceBTVAT, priceTDVAT}
 * @returns {Array} mỗi khung: {timeSlot, segKwh, price, before, after, diff, status, statusLabel, statusColor}
 */
function analyze3phaTimeImpact(directDayFinal, directDayNew, batteryMonthFinal, batteryMonthNew, kwhByTime, prices) {
  if (!kwhByTime || !prices) return [];
  const result = [];

  // Gom chung công lực của hệ thống (Solar ban ngày + Pin xả ban đêm)
  // Nguyên lý: Tổng lực lượng này sẽ gánh Cao Điểm trước, Bình Thường sau.
  let remFinal = directDayFinal + batteryMonthFinal;
  let remNew = directDayNew + batteryMonthNew;

  const cutSequence = [
    { label: 'CĐ – Cao điểm (9h30-11h30, 17h-20h)', kwh: kwhByTime.CD || 0, price: prices.priceCDVAT },
    { label: 'BT – Bình thường (4h-9h30, 11h30-17h, 20h-22h)', kwh: kwhByTime.BT || 0, price: prices.priceBTVAT }
  ];

  // Xử lý cắt khung CĐ và BT
  for (const slot of cutSequence) {
    const cutFinal = Math.min(slot.kwh, Math.max(remFinal, 0));
    const cutNew = Math.min(slot.kwh, Math.max(remNew, 0));
    remFinal -= cutFinal;
    remNew -= cutNew;

    let status, statusLabel, statusColor;
    if (cutFinal === 0 && cutNew === 0) {
      status = 'untouched'; statusLabel = 'Không cắt'; statusColor = '#9ca3af';
    } else if (cutNew >= cutFinal * 0.99) {
      status = 'kept'; statusLabel = 'Giữ nguyên ✅'; statusColor = '#16a34a';
    } else if (cutNew >= cutFinal * 0.5) {
      status = 'reduced'; statusLabel = 'Giảm một phần ⚠️'; statusColor = '#f59e0b';
    } else if (cutNew > 0) {
      status = 'partial'; statusLabel = 'Mất phần lớn ⚠️'; statusColor = '#ea580c';
    } else {
      status = 'lost'; statusLabel = 'Mất hoàn toàn ❌'; statusColor = '#dc2626';
    }

    result.push({
      timeSlot: slot.label,
      segKwh: slot.kwh,
      price: slot.price,
      before: cutFinal,
      after: cutNew,
      diff: cutFinal - cutNew,
      status, statusLabel, statusColor
    });
  }

  // Khung TĐ luôn giữ nguyên do ta sử dụng điện lưới Thấp Điểm để sạc pin chứ không xả pin thay thế
  result.push({
    timeSlot: 'TĐ – Thấp điểm (22h-4h)',
    segKwh: kwhByTime.TD || 0,
    price: prices.priceTDVAT,
    before: 0,
    after: 0,
    diff: 0,
    status: 'untouched', statusLabel: 'Không cắt (Dùng sạc pin)', statusColor: '#9ca3af'
  });

  return result;
}

// ============================================================
// DÒNG TIỀN 30 NĂM (CHUẨN IEC 61724 - có PIN REPLACEMENT)
// ============================================================
// Thay đổi so với phiên bản cũ:
//  • Bỏ `degrad` riêng (đã có trong EFF → tránh double-counting).
//    Sản lượng năm y = slYear × EFF[y-1]
//  • Thêm `pinReplacement`: {year, cost} - năm thay pin + chi phí thay (đã giảm lạm phát).
//    Mặc định pin LFP thay năm 15 với chi phí = giá pin × (1 - 0.03)^15
//  • Trong bảng dòng tiền, năm thay pin sẽ cộng thêm chi phí (costs tăng).
// ============================================================
function buildCashflow(scenario, slYear, priceBase, invest, omPct, degrad, escal, life, discount, customerAnnualKwh, customerAvgPrice, pinReplacement) {
  const cashflows = [-invest];
  const revenues = [0];
  const costs = [invest];
  const outputs = [0];
  const effs = [0];
  const prices = [0];
  const cumulative = [-invest];
  const noSolarBills = [0];
  const noSolarCumul = [0];
  const replacementFlags = [false];  // Đánh dấu năm có thay pin
  const hasNoSolar = (customerAnnualKwh > 0) && (customerAvgPrice > 0);

  const replaceYear = pinReplacement && pinReplacement.year > 0 ? pinReplacement.year : 0;
  const replaceCost = pinReplacement && pinReplacement.cost > 0 ? pinReplacement.cost : 0;

  for (let yr = 1; yr <= life; yr++) {
    // Sản lượng năm y: slYear × EFF[y-1] (KHÔNG nhân degrad nữa - tránh double-count)
    const eff = yr <= EFF.length ? EFF[yr - 1] : Math.max(EFF[EFF.length-1] - 0.01 * (yr - EFF.length), 0.5);
    const sl = slYear * eff;

    // Giá điện: năm 1 = base, năm 2+ = năm trước × (1+escal)
    let price;
    if (yr === 1) price = priceBase;
    else price = prices[yr - 1] * (1 + escal);

    const revenue = sl * price;
    let omCost = yr === 1 ? 0 : invest * omPct; // Year 1 không O&M

    // Thêm chi phí thay pin vào năm replaceYear
    const isReplaceYear = (replaceYear > 0 && yr === replaceYear);
    if (isReplaceYear) omCost += replaceCost;

    const netCF = revenue - omCost;

    outputs.push(sl);
    effs.push(eff);
    prices.push(price);
    revenues.push(revenue);
    costs.push(omCost);
    cashflows.push(netCF);
    cumulative.push(cumulative[yr - 1] + netCF);
    replacementFlags.push(isReplaceYear);

    if (hasNoSolar) {
      const billYr = customerAnnualKwh * (customerAvgPrice * Math.pow(1 + escal, yr - 1));
      noSolarBills.push(billYr);
      noSolarCumul.push(noSolarCumul[yr - 1] + billYr);
    } else {
      noSolarBills.push(0);
      noSolarCumul.push(0);
    }
  }

  // Payback (simple): interpolation an toàn
  // - Nếu cashflows[i] > 0 và cumulative[i] >= 0: interpolate
  // - Nếu hết life mà cumulative < 0: payback = null (sẽ hiển thị "> X năm")
  let payback = null;
  for (let i = 1; i < cumulative.length; i++) {
    if (cumulative[i] >= 0) {
      const prev = cumulative[i - 1];
      const curr = cashflows[i];
      // Tránh chia 0
      if (curr > 0) {
        payback = (i - 1) + Math.abs(prev) / curr;
      } else {
        payback = i;  // exact year
      }
      break;
    }
  }
  // ★ Fallback: nếu cumulative cuối kỳ vẫn âm → ước lượng payback dựa trên cashflow cuối
  if (payback === null && cumulative[cumulative.length - 1] < 0 && cashflows[cashflows.length - 1] > 0) {
    // Linear extrapolation
    const lastCum = cumulative[cumulative.length - 1];
    const lastCF = cashflows[cashflows.length - 1];
    const extraYears = Math.abs(lastCum) / lastCF;
    payback = life + extraYears;
    if (payback > 999) payback = null;  // Quá vô lý → đánh dấu null
  }

  // NPV
  let npv = 0;
  for (let i = 0; i <= life; i++) {
    npv += cashflows[i] / Math.pow(1 + discount, i);
  }

  // IRR — bisection
  const irr = calculateIRR(cashflows);

  // Discounted Payback
  let discCum = 0, discPayback = null;
  const pvFlows = [], discCumArr = [];
  for (let i = 0; i <= life; i++) {
    const pv = cashflows[i] / Math.pow(1 + discount, i);
    pvFlows.push(pv);
    discCum += pv;
    discCumArr.push(discCum);
    if (discPayback === null && i > 0 && discCum >= 0) {
      const prevCum = discCumArr[i - 1];
      discPayback = (i - 1) + Math.abs(prevCum) / pv;
    }
  }

  return {
    outputs, effs, prices, revenues, costs, cashflows, cumulative,
    pvFlows, discCumArr, replacementFlags,
    noSolarBills, noSolarCumul, hasNoSolar,
    payback, npv, irr, discPayback,
    totalRevenue: revenues.reduce((a,b) => a+b, 0),
    totalCost: costs.reduce((a,b) => a+b, 0),
    finalCum: cumulative[cumulative.length - 1]
  };
}

// IRR using bisection (more robust than Newton)
function calculateIRR(cashflows) {
  const npvFunc = (rate) => cashflows.reduce((sum, cf, i) => sum + cf / Math.pow(1 + rate, i), 0);
  // Check if IRR exists: first CF negative, sum positive
  if (cashflows[0] >= 0 || cashflows.reduce((a,b)=>a+b,0) <= 0) return 0;

  let low = -0.99, high = 10;
  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    const val = npvFunc(mid);
    if (Math.abs(val) < 1) return mid;
    if (val > 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

// ============================================================
// 13 CHỈ SỐ TÀI CHÍNH (hỗ trợ pinReplacement)
// ============================================================
function calc13Indicators(slYear, priceBase, invest, omPct, degrad, escal, life, discount, firstYearRevenue, customerAnnualKwh, customerAvgPrice, pinReplacement) {
  const cf = buildCashflow(null, slYear, priceBase, invest, omPct, degrad, escal, life, discount, customerAnnualKwh, customerAvgPrice, pinReplacement);

  const baseOM = invest * omPct * (life - 1); // years 2..life
  const replaceCost = pinReplacement && pinReplacement.cost > 0 ? pinReplacement.cost : 0;
  const totalOM = baseOM + replaceCost;  // Tổng CP bảo trì + thay pin (nếu có)

  const lcoe = cf.outputs.reduce((a,b) => a+b, 0) > 0
    ? (invest + totalOM) / cf.outputs.reduce((a,b) => a+b, 0)
    : 0;

  const totalSavings = cf.totalRevenue;
  const totalCosts = invest + totalOM;
  const bcr = totalCosts > 0 ? totalSavings / totalCosts : 0;

  // Lãi NH theo vòng đời (mặc định 30 năm)
  const bankInterest = invest * (Math.pow(1 + discount, life) - 1);
  const solarProfit = cf.finalCum;
  const gap = solarProfit - bankInterest;
  const multiplier = bankInterest > 0 ? solarProfit / bankInterest : 0;

  // Giá hoà vốn
  const totalOutput = cf.outputs.reduce((a,b) => a+b, 0);
  const breakEvenPrice = totalOutput > 0 ? invest / totalOutput : 0;

  const roi = invest > 0 ? (firstYearRevenue - invest * omPct) / invest : 0;

  return {
    payback: cf.payback,
    roi: roi,
    lcoe: lcoe,
    bcr: bcr,
    profit25: solarProfit,
    npv: cf.npv,
    irr: cf.irr,
    discPayback: cf.discPayback,
    bankInterest: bankInterest,
    solarProfit: solarProfit,
    gap: gap,
    multiplier: multiplier,
    breakEvenPrice: breakEvenPrice,
    cashflow: cf
  };
}

// ============================================================
// RENDER 13 KPI CARDS — PHÂN NHÓM ĐỂ NGƯỜI DÙNG PHỔ THÔNG DỄ HIỂU
// Nhóm A: "Nhìn 1 phát biết nên đầu tư không" (Payback, ROI, LCOE, BCR)
// Nhóm B: "Chuyên sâu tài chính" (NPV, IRR, Discounted Payback, Lợi nhuận)
// Nhóm C: "So sánh với gửi ngân hàng" (Lãi NH, Solar, Chênh lệch, Gấp, Giá hoà vốn)
// ============================================================
const KPI_META = [
  { num: '①', icon: '⏱️', group: 'Nhìn phát hiểu ngay', name: 'Payback – Hoàn vốn đơn giản',
    meaning: '<strong>Mất bao lâu để lấy lại tiền đã bỏ ra.</strong> Ví dụ Payback = 5 năm nghĩa là sau 5 năm tiền tiết kiệm tiền điện cộng lại sẽ <strong>bằng đúng số tiền đầu tư ban đầu</strong>. Những năm sau đó là <strong>lãi ròng</strong>. Càng ngắn càng tốt.' },
  { num: '②', icon: '📈', group: 'Nhìn phát hiểu ngay', name: 'ROI – Lợi suất đầu tư/năm',
    meaning: '<strong>100 đồng bỏ vào, 1 năm đẻ ra bao nhiêu đồng.</strong> Ví dụ ROI 18% nghĩa là cứ 100 triệu đầu tư thì mỗi năm tiết kiệm tiền điện ~18 triệu. So với gửi tiết kiệm ngân hàng 5-6%/năm → <strong>solar lợi hơn ~3 lần</strong>.' },
  { num: '③', icon: '💡', group: 'Nhìn phát hiểu ngay', name: 'LCOE – Giá tự sản xuất 1 kWh',
    meaning: 'Mỗi số điện solar bạn tự tạo ra <strong>tốn bao nhiêu đồng</strong> (đã tính cả tiền mua hệ + bảo trì 30 năm). So với giá mua EVN ~3.000-4.000đ/kWh, <strong>solar chỉ tốn ~1.000-1.500đ/kWh</strong> → rẻ hơn 2-3 lần.' },
  { num: '④', icon: '💎', group: 'Nhìn phát hiểu ngay', name: 'BCR – Tỷ số lợi ích/chi phí',
    meaning: '<strong>1 đồng bỏ ra, 30 năm sau thu về bao nhiêu đồng.</strong> Ví dụ BCR = 5 nghĩa là đầu tư 100 triệu → thu về 500 triệu tiền tiết kiệm (qua 30 năm). <strong>BCR > 2 là đáng đầu tư, > 4 là rất tốt</strong>.' },
  { num: '⑤', icon: '🏆', group: 'Chuyên sâu tài chính', name: 'Lợi nhuận ròng 30 năm',
    meaning: '<strong>Tổng tiền LÃI THẬT sau 30 năm</strong> (đã trừ vốn đầu tư + bảo trì + thay pin). Đây là số tiền bạn thực sự "bỏ túi" so với không làm gì. Thường gấp 5-10 lần vốn ban đầu.' },
  { num: '⑥', icon: '📊', group: 'Chuyên sâu tài chính', name: 'NPV – Giá trị hiện tại ròng',
    meaning: '<strong>Tổng lợi nhuận 30 năm quy về giá trị hôm nay.</strong> Vì 1 triệu năm 2055 không có giá trị bằng 1 triệu năm nay (do lạm phát, cơ hội đầu tư khác). Nếu <strong>NPV > 0 → dự án đáng làm</strong>. Càng cao càng tốt.' },
  { num: '⑦', icon: '🎯', group: 'Chuyên sâu tài chính', name: 'IRR – Tỷ suất hoàn vốn nội bộ',
    meaning: '<strong>Solar trả lãi ngầm bao nhiêu %/năm</strong> (giống lãi gửi ngân hàng nhưng tính bằng tiết kiệm điện). IRR 15% nghĩa là solar cho lãi thực 15%/năm. <strong>So với lãi gửi NH 5-6%, nếu IRR > 10% là rất hấp dẫn</strong>.' },
  { num: '⑧', icon: '⏳', group: 'Chuyên sâu tài chính', name: 'Discounted Payback – Hoàn vốn có chiết khấu',
    meaning: 'Giống Payback ① nhưng <strong>đã tính tới lạm phát & cơ hội đầu tư khác</strong>. Thường dài hơn Payback đơn giản 1-2 năm vì tiền tương lai "nhẹ hơn" tiền hiện tại. Đây là con số <strong>sát thực tế hơn</strong>.' },
  { num: '⑨', icon: '🏦', group: 'So với gửi ngân hàng', name: 'Lãi gửi ngân hàng 30 năm',
    meaning: 'Nếu KHÔNG làm solar mà đem số tiền đó <strong>gửi tiết kiệm NH 30 năm (lãi kép)</strong> thì được bao nhiêu. Dùng để so sánh với Solar: xem đầu tư nào lãi hơn.' },
  { num: '⑩', icon: '☀️', group: 'So với gửi ngân hàng', name: 'Lợi nhuận Solar 30 năm',
    meaning: 'Lặp lại chỉ số ⑤ cho <strong>dễ so sánh trực tiếp</strong> với lãi ngân hàng ở chỉ số ⑨ ngay cạnh đó.' },
  { num: '⑪', icon: '💰', group: 'So với gửi ngân hàng', name: 'Chênh lệch Solar – Ngân hàng',
    meaning: '<strong>Solar lãi HƠN gửi NH bao nhiêu tiền (sau 30 năm).</strong> Nếu dương → solar tốt hơn, âm → NH tốt hơn. Với hệ hiện đại, solar thường lãi hơn NH vài trăm triệu đến vài tỷ.' },
  { num: '⑫', icon: '🚀', group: 'So với gửi ngân hàng', name: 'Solar gấp Ngân hàng (lần)',
    meaning: '<strong>Solar đẻ tiền gấp bao nhiêu lần gửi tiết kiệm.</strong> Ví dụ 2.5 lần = đầu tư solar lãi gấp 2.5 lần đem cùng số tiền đó gửi NH. <strong>> 1 = solar thắng, > 2 = solar thắng đậm</strong>.' },
  { num: '⑬', icon: '⚖️', group: 'So với gửi ngân hàng', name: 'Giá điện hoà vốn (VND/kWh)',
    meaning: '<strong>Giá điện EVN tối thiểu để dự án không lỗ.</strong> Nếu EVN bán > giá này → chắc chắn có lãi. Ví dụ giá hoà vốn 1.000đ, EVN bán 3.500đ → lãi gấp 3.5 lần. Giá EVN càng tăng, solar càng lãi.' }
];

function renderKPI(container, kpiKP, kpiCP) {
  const fmt = {
    payback: (v) => fmtYears(v),
    roi: (v) => fmtPercent(v, 1),
    lcoe: (v) => fmtNum(v, 0) + ' đ/kWh',
    bcr: (v) => fmtNum(v, 2) + ' lần',
    profit25: (v) => fmtVND(v),
    npv: (v) => fmtVND(v),
    irr: (v) => fmtPercent(v, 1),
    discPayback: (v) => fmtYears(v),
    bankInterest: (v) => fmtVND(v),
    solarProfit: (v) => fmtVND(v),
    gap: (v) => fmtVND(v),
    multiplier: (v) => fmtNum(v, 2) + ' lần',
    breakEvenPrice: (v) => fmtNum(v, 0) + ' đ/kWh'
  };
  const keys = ['payback','roi','lcoe','bcr','profit25','npv','irr','discPayback',
                'bankInterest','solarProfit','gap','multiplier','breakEvenPrice'];

  // Nếu không có dữ liệu, hiển thị placeholder thân thiện
  if (!kpiCP && !kpiKP) {
    container.innerHTML = '<div class="kpi-placeholder">📊 <strong>Điền đủ thông tin ở các bước trên</strong> để xem 13 chỉ số tài chính. <br><span style="font-size:13px; opacity:0.8;">Bạn đang còn thiếu công suất tấm pin hoặc dữ liệu tiêu thụ.</span></div>';
    return;
  }

  // Tạo quick summary ở đầu (highlight 4 KPI quan trọng nhất)
  const quickKPI = kpiCP || kpiKP;
  // ★ FIX: Detect "phương án có pin" vs "không pin"
  // Nếu cả 2 KPI giống hệt nhau (về payback) → pin = 0 → chỉ có 1 phương án PV
  // Heuristic: payback chênh < 0.001 năm = đồng nhất → no-pin scenario
  const isNoPinScenario = (kpiCP && kpiKP &&
                            isFinite(kpiCP.payback) && isFinite(kpiKP.payback) &&
                            Math.abs(kpiCP.payback - kpiKP.payback) < 0.001) ||
                          (!kpiCP && kpiKP);
  const summaryLabel = isNoPinScenario
    ? '(phương án PV không kèm pin lưu trữ)'
    : '(phương án có pin lưu trữ)';
  let quickHtml = '';
  if (quickKPI) {
    // ★ Đoạn phụ giải thích payback rõ ràng ngay dưới giá trị
    const payVal = quickKPI.payback;
    let payHint = '';
    if (payVal === null || payVal === undefined || !isFinite(payVal) || payVal <= 0 || payVal > 100) {
      payHint = '<div class="kpi-quick-sub" style="color:#dc2626;">⚠️ Chưa hoà vốn trong vòng đời 30 năm</div>';
    } else if (payVal <= 5) {
      payHint = '<div class="kpi-quick-sub" style="color:#16a34a;">✅ Cực kỳ nhanh — đầu tư rất hấp dẫn</div>';
    } else if (payVal <= 7) {
      payHint = '<div class="kpi-quick-sub" style="color:#16a34a;">✅ Tốt — sau mốc này 100% là lãi ròng</div>';
    } else if (payVal <= 10) {
      payHint = '<div class="kpi-quick-sub" style="color:#f59e0b;">🆗 Khả thi — cân nhắc dòng tiền</div>';
    } else {
      payHint = '<div class="kpi-quick-sub" style="color:#f59e0b;">⚠️ Hơi dài — nên xem lại quy mô</div>';
    }

    quickHtml = `
      <div class="kpi-quick-summary">
        <div class="kpi-quick-title">🎯 <strong>Tóm tắt hiệu quả đầu tư</strong> ${summaryLabel}</div>
        <div class="kpi-quick-grid">
          <div class="kpi-quick-item">
            <div class="kpi-quick-icon">⏱️</div>
            <div class="kpi-quick-label">Hoàn vốn sau</div>
            <div class="kpi-quick-val">${fmt.payback(quickKPI.payback)}</div>
            ${payHint}
          </div>
          <div class="kpi-quick-item">
            <div class="kpi-quick-icon">📈</div>
            <div class="kpi-quick-label">Lãi/năm (ROI)</div>
            <div class="kpi-quick-val">${fmt.roi(quickKPI.roi)}</div>
          </div>
          <div class="kpi-quick-item">
            <div class="kpi-quick-icon">🏆</div>
            <div class="kpi-quick-label">Lợi nhuận 30 năm</div>
            <div class="kpi-quick-val">${fmt.profit25(quickKPI.profit25)}</div>
          </div>
          <div class="kpi-quick-item">
            <div class="kpi-quick-icon">🚀</div>
            <div class="kpi-quick-label">Gấp gửi NH</div>
            <div class="kpi-quick-val">${fmt.multiplier(quickKPI.multiplier)}</div>
          </div>
        </div>
      </div>`;
  }

  // Group KPI by category
  const groups = {};
  KPI_META.forEach((meta, i) => {
    if (!groups[meta.group]) groups[meta.group] = [];
    groups[meta.group].push({ meta, index: i });
  });

  // ★ FIX: render giá trị từng cột — để formatter quyết định null hiển thị thế nào
  //   (vd: fmt.payback(null) → "> 30 năm", fmt.lcoe(null) → "—")
  //   Trước đây kiểm tra "vKP !== null ? fmt(...) : '—'" làm payback hiển thị "—"
  //   trong khi summary card lại hiển thị "> 30 năm" → KHÔNG NHẤT QUÁN.
  const renderVal = (kpi, key) => {
    if (!kpi) return '—';
    return fmt[key](kpi[key]);
  };

  let groupsHtml = '';
  Object.keys(groups).forEach(groupName => {
    groupsHtml += `<div class="kpi-group-title">${groupName}</div><div class="kpi-grid-inner">`;
    groups[groupName].forEach(({ meta, index }) => {
      const key = keys[index];
      groupsHtml += `
        <div class="kpi-card">
          <div class="kpi-header">
            <span class="kpi-number">${meta.icon} ${meta.num}</span>
            <span class="kpi-name">${meta.name}</span>
          </div>
          <div class="kpi-values">
            <div class="kpi-col">
              <div class="label">Không pin</div>
              <div class="value">${renderVal(kpiKP, key)}</div>
            </div>
            <div class="kpi-col">
              <div class="label">Có pin</div>
              <div class="value">${renderVal(kpiCP, key)}</div>
            </div>
          </div>
          <div class="kpi-meaning">${meta.meaning}</div>
        </div>
      `;
    });
    groupsHtml += `</div>`;
  });

  container.innerHTML = quickHtml + groupsHtml;
}

// ============================================================
// CASHFLOW TABLE RENDER — THÂN THIỆN NGƯỜI DÙNG PHỔ THÔNG
// Có thêm: summary card phía trên + chú giải màu + tooltip cột
// + Payback năm + tháng (chính xác hơn cho tư vấn)
// + Tổng thu 10 năm (mốc trung hạn — dễ ra quyết định hơn 30 năm)
// ============================================================
function renderCashflowTable(container, cf, life) {
  const years = Array.from({length: life + 1}, (_, i) => i);

  // ====== TÍNH PAYBACK CHÍNH XÁC THEO NĂM + THÁNG (linear interpolation) ======
  // Nếu cumulative[k-1] < 0 và cumulative[k] >= 0:
  //   payback = (k - 1) + |cumulative[k-1]| / cashflow[k]   (đơn vị: năm)
  let breakevenYear = -1;
  let paybackPrecise = -1;   // dạng float năm.tháng
  for (let i = 1; i < cf.cumulative.length; i++) {
    if (cf.cumulative[i] >= 0) {
      breakevenYear = i;
      const cashFlowK = cf.cashflows[i];
      if (cashFlowK > 0) {
        const fraction = Math.abs(cf.cumulative[i - 1]) / cashFlowK;
        paybackPrecise = (i - 1) + Math.min(Math.max(fraction, 0), 1);
      } else {
        paybackPrecise = i;
      }
      break;
    }
  }
  // Format payback: "X năm Y tháng"
  let paybackText = 'Chưa hoà vốn';
  let paybackSubtext = '';
  let paybackColor = '#dc2626';  // đỏ mặc định khi chưa hoà vốn
  if (paybackPrecise > 0) {
    const yrs = Math.floor(paybackPrecise);
    const mos = Math.round((paybackPrecise - yrs) * 12);
    if (mos === 12) {
      paybackText = (yrs + 1) + ' năm';
    } else if (mos === 0) {
      paybackText = yrs + ' năm';
    } else {
      paybackText = yrs + ' năm ' + mos + ' tháng';
    }
    if (paybackPrecise <= 5)       { paybackColor = '#16a34a'; paybackSubtext = 'Cực kỳ nhanh ✅'; }
    else if (paybackPrecise <= 7)  { paybackColor = '#16a34a'; paybackSubtext = 'Tốt ✅'; }
    else if (paybackPrecise <= 10) { paybackColor = '#f59e0b'; paybackSubtext = 'Khả thi 🆗'; }
    else                            { paybackColor = '#f59e0b'; paybackSubtext = 'Hơi dài ⚠️'; }
  } else {
    paybackSubtext = 'Trong vòng đời ' + life + ' năm';
  }

  // ====== SUMMARY CARD PHÍA TRÊN (thân thiện người dùng phổ thông) ======
  const totalRev = cf.totalRevenue || 0;
  const finalProfit = cf.finalCum || 0;
  const firstYearSaving = cf.revenues[1] || 0;

  // ★ MỚI: Tổng thu 10 năm = sum revenues[1..10]
  let totalRev10y = 0;
  const upper10 = Math.min(10, cf.revenues.length - 1);
  for (let i = 1; i <= upper10; i++) {
    totalRev10y += cf.revenues[i] || 0;
  }

  let summaryHtml = `
    <div class="cashflow-summary">
      <div class="cfs-row cfs-highlight cfs-row-5">
        <div class="cfs-item">
          <div class="cfs-icon">🎯</div>
          <div class="cfs-label">Hoà vốn sau</div>
          <div class="cfs-val" style="color:${paybackColor};">${paybackText}</div>
          <div class="cfs-sub" style="font-size:11px; color:${paybackColor}; opacity:0.85; margin-top:2px;">${paybackSubtext}</div>
        </div>
        <div class="cfs-item">
          <div class="cfs-icon">💰</div>
          <div class="cfs-label">Tiết kiệm năm 1</div>
          <div class="cfs-val">${fmtVND(firstYearSaving)}</div>
        </div>
        <div class="cfs-item">
          <div class="cfs-icon">📅</div>
          <div class="cfs-label">Tổng thu 10 năm</div>
          <div class="cfs-val">${fmtVND(totalRev10y)}</div>
        </div>
        <div class="cfs-item">
          <div class="cfs-icon">🏆</div>
          <div class="cfs-label">Tổng thu ${life} năm</div>
          <div class="cfs-val">${fmtVND(totalRev)}</div>
        </div>
        <div class="cfs-item cfs-item-primary">
          <div class="cfs-icon">✨</div>
          <div class="cfs-label">Lãi ròng ${life} năm</div>
          <div class="cfs-val">${fmtVND(finalProfit)}</div>
        </div>
      </div>
    </div>
  `;

  let html = summaryHtml + '<div class="cashflow-wrapper"><table class="cashflow-table">';

  // Helper: class cho cột theo chỉ số năm
  const colClass = (i) => (breakevenYear > 0 && i >= breakevenYear) ? ' class="col-profit"' : '';

  // Header
  html += '<thead><tr><th>Nội dung</th>';
  years.forEach(y => {
    const cls = (breakevenYear > 0 && y >= breakevenYear) ? ' class="col-profit col-profit-head"' : '';
    const mark = (y === breakevenYear) ? ' 🎯' : '';
    html += `<th${cls}>Năm ${y}${mark}</th>`;
  });
  html += '</tr></thead><tbody>';

  const rows = [
    ['Sản lượng (kWh)', cf.outputs.map(v => fmtNum(v, 0))],
    ['Hiệu suất', cf.effs.map((v,i) => i === 0 ? '—' : fmtPercent(v, 0))],
    ['Giá điện (VND/kWh)', cf.prices.map((v,i) => i === 0 ? '—' : fmtNum(v, 0))],
    ['Doanh thu (VND)', cf.revenues.map(v => fmtVND(v))],
    ['Chi phí (VND)', cf.costs.map((v,i) => {
      const flag = cf.replacementFlags && cf.replacementFlags[i];
      const txt = fmtVND(i === 0 ? -v : -v);
      return flag ? `<span style="color:#b45309;font-weight:bold;" title="Năm thay pin">🔋 ${txt}</span>` : txt;
    })],
    ['Dòng tiền ròng', cf.cashflows.map(v => fmtVND(v))],
  ];
  rows.forEach(([lbl, vals]) => {
    html += `<tr><td>${lbl}</td>` + vals.map((v, i) => `<td${colClass(i)}>${v}</td>`).join('') + '</tr>';
  });
  // Dòng "Cộng dồn" - dùng class riêng + highlight cột hoà vốn
  html += '<tr class="row-highlight"><td>Cộng dồn (Payback)</td>' +
          cf.cumulative.map((v, i) => `<td${colClass(i)}>${fmtVND(v)}</td>`).join('') + '</tr>';
  // Dòng "Luỹ kế hoá đơn nếu KHÔNG dùng solar" — giúp KH so sánh
  if (cf.hasNoSolar) {
    html += '<tr class="row-nosolar"><td>Luỹ kế hoá đơn điện (Nếu KHÔNG dùng ĐMT)</td>' +
            cf.noSolarCumul.map((v, i) => `<td${colClass(i)}>${fmtVND(v)}</td>`).join('') + '</tr>';
  }
  html += '</tbody></table></div>';

  // Legend phía dưới
  if (breakevenYear > 0) {
    html += `<div class="cashflow-legend">🎯 <strong>Hoà vốn chính xác: ${paybackText}</strong> — từ thời điểm này trở đi dự án có lãi ròng (cột nền xanh lá). Càng về sau, tiền tiết kiệm mỗi năm càng tăng do giá điện EVN tăng ~7%/năm.</div>`;
  } else {
    html += `<div class="cashflow-legend" style="background:#fef2f2; border-color:#fca5a5; color:#7f1d1d;">⚠️ <strong>Dự án CHƯA hoà vốn trong vòng đời ${life} năm</strong> — luỹ kế dòng tiền (Cộng dồn) ở cột Năm ${life} vẫn âm. Có thể do: vốn đầu tư quá cao so với sản lượng, hoặc giá điện thực tế thấp hơn dự kiến. Hãy kiểm tra lại các thông số ở mục 5 (O&M, chiết khấu) và mục 7 (chi phí đầu tư).</div>`;
  }
  container.innerHTML = html;
}

// ============================================================
// ★ TOGGLE DOWNSIZING COLLAPSE (Section 6C)
// Mặc định content thu gọn, user bấm để mở rộng. Trạng thái lưu vào localStorage.
// ============================================================
function toggleDownsizingCollapse() {
  const body = document.getElementById('ds-collapsible-body');
  const btn  = document.getElementById('ds-collapse-toggle');
  if (!body || !btn) return;
  const isOpen = body.style.display !== 'none';
  if (isOpen) {
    body.style.display = 'none';
    btn.classList.remove('ds-collapse-open');
    btn.querySelector('.ds-collapse-icon').textContent = '▶';
    btn.querySelector('.ds-collapse-text').textContent = 'Mở rộng phần tinh chỉnh giảm công suất';
    try { localStorage.setItem('ds_collapse_open', '0'); } catch(e) {}
  } else {
    body.style.display = 'block';
    btn.classList.add('ds-collapse-open');
    btn.querySelector('.ds-collapse-icon').textContent = '▼';
    btn.querySelector('.ds-collapse-text').textContent = 'Thu gọn phần tinh chỉnh giảm công suất';
    try { localStorage.setItem('ds_collapse_open', '1'); } catch(e) {}
  }
}
// Khôi phục trạng thái khi page load
(function restoreDsCollapseState() {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', restoreDsCollapseState);
    return;
  }
  try {
    if (localStorage.getItem('ds_collapse_open') === '1') {
      const body = document.getElementById('ds-collapsible-body');
      const btn  = document.getElementById('ds-collapse-toggle');
      if (body && btn) {
        body.style.display = 'block';
        btn.classList.add('ds-collapse-open');
        const icon = btn.querySelector('.ds-collapse-icon');
        const text = btn.querySelector('.ds-collapse-text');
        if (icon) icon.textContent = '▼';
        if (text) text.textContent = 'Thu gọn phần tinh chỉnh giảm công suất';
      }
    }
  } catch(e) {}
})();

// ============================================================
// ★ REACTIVE HIGHLIGHT — flash element khi giá trị thay đổi
// ============================================================
// Dùng cho UX feedback: mỗi khi DOM update do tác động gián tiếp
// (vd: kéo slider Mục 6 → pin Mục 5B đổi), gắn class `flash-update`
// để CSS animation chạy 1 lần. Tự động remove sau animation.
//
// Performance: dùng requestAnimationFrame để đảm bảo class được áp
// đúng frame, tránh batch render bỏ qua animation. Re-trigger an toàn
// nếu flash chồng (force reflow trick).
// ============================================================
function _flashElement(el) {
  if (!el || !el.classList) return;
  // Bước 1: remove class để reset (nếu đang trong flash khác)
  el.classList.remove('flash-update');
  // Bước 2: force reflow → trình duyệt phải apply remove trước khi add lại
  void el.offsetWidth;
  // Bước 3: add class để animation chạy
  el.classList.add('flash-update');
  // Bước 4: tự dọn class sau animation (1 lần, không listener tích lũy)
  const onEnd = () => {
    el.classList.remove('flash-update');
    el.removeEventListener('animationend', onEnd);
  };
  el.addEventListener('animationend', onEnd);
}

// ============================================================
// TOAST NOTIFICATION (dùng chung)
// ============================================================
function showToast(message, type = 'info', duration = 3000) {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = 'toast toast-' + type;
  toast.innerHTML = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('hide');
    setTimeout(() => toast.remove(), 260);
  }, duration);
}

// ============================================================
// TOOLTIP thuật ngữ kỹ thuật — auto-attach theo data attribute
// ============================================================
const TERM_DEFINITIONS = {
  'AC':   'Công suất xoay chiều (Alternating Current). Biến tần chuyển DC từ tấm pin thành AC để dùng cho tải nhà/xưởng. AC luôn là SỐ NGUYÊN dương (vì biến tần thực tế chỉ có 3, 5, 6, 8, 10, 15, 20 kW…). Công thức: AC = ⌈DC ÷ ILR⌉ (làm tròn LÊN để đủ tải, không undersize).',
  'DC':   'Công suất một chiều (Direct Current). Tổng công suất tấm pin cộng lại. DC = AC × ILR để bù cho tấm pin trong thực tế chỉ đạt 80-85% công suất định mức.',
  'kWp':  'Kilowatt-peak. Công suất CỰC ĐẠI của tấm pin tại điều kiện chuẩn (1000 W/m², 25°C). Trong thực tế, sản lượng luôn thấp hơn kWp do thời tiết, góc tấm, nhiệt độ.',
  'DoD':  'Depth of Discharge – Độ sâu xả pin. DoD 90% nghĩa là pin chỉ xả xuống 10% còn lại (giữ 10% để bảo vệ tuổi thọ). Pin LFP cao cấp có thể đạt DoD 95%.',
  'RTE':  'Round-Trip Efficiency – Hiệu suất sạc/xả pin. RTE 95% nghĩa là sạc vào 100 kWh thì xả ra được 95 kWh (mất 5% do toả nhiệt, điện tử).',
  'PR':   'Performance Ratio – Tỷ lệ hiệu suất thực tế (hao nhiệt + bụi + dây + biến tần). Chuẩn quốc tế 2024+: PR = 0.83 cố định cho hệ Tier-1 mới.',
  'PSH':  'Peak Sun Hours – Giờ nắng hiệu dụng/ngày. Nam Bộ ~5.0 giờ, Nam Trung Bộ ~5.4 giờ, Bắc Bộ ~3.8 giờ. Đây là số giờ mà tia nắng đủ mạnh để tấm pin đạt công suất định mức.',
  'ILR':  'Inverter Load Ratio – Tỷ số DC/AC của biến tần. ILR 1.2 là chuẩn công nghiệp: DC lớn hơn AC 20% để bù cho thực tế tấm pin không đạt hết công suất định mức. ILR càng cao → sản lượng càng ổn định nhưng clipping loss càng nhiều.',
  'L_clip': 'Clipping Loss – Tổn thất do biến tần cắt đỉnh giữa trưa khi DC sinh ra nhiều hơn công suất AC của biến tần. Phụ thuộc ILR: 1.1 → 0.5%, 1.2 → 2%, 1.3 → 3.5%, 1.4 → 5.5%, 1.5 → 8%.',
  'LCOE': 'Levelized Cost of Energy – Chi phí tự sản xuất 1 kWh điện (đã tính cả đầu tư + bảo trì + thay pin). So với giá EVN bán 3000-4000đ/kWh, LCOE solar thường chỉ 1000-1500đ/kWh.',
  'NPV':  'Net Present Value – Giá trị hiện tại ròng. Quy tất cả dòng tiền 30 năm về giá trị ngày hôm nay (vì 1 triệu năm 2055 không bằng 1 triệu năm nay). NPV > 0 = đáng đầu tư.',
  'IRR':  'Internal Rate of Return – Tỷ suất hoàn vốn nội bộ. "Lãi suất ngầm" mà dự án solar tạo ra. So với gửi NH 5-6%, nếu IRR > 10% là rất hấp dẫn.',
  'BCR':  'Benefit-Cost Ratio – Tỷ số lợi ích/chi phí. BCR = 5 nghĩa là bỏ 100 triệu, thu về 500 triệu (qua 30 năm). BCR > 2 là đáng đầu tư.',
  'ROI':  'Return on Investment – Lợi suất đầu tư/năm. 100 đồng bỏ vào, 1 năm đẻ ra bao nhiêu đồng. So với gửi NH 5-6%, ROI > 15% là rất tốt.',
  'Payback':'Thời gian hoàn vốn. Mất bao lâu để tiền tiết kiệm cộng lại bằng đúng số tiền đầu tư. Càng ngắn càng tốt, thường 4-7 năm cho hệ solar + BESS VN.',
  'Curtailment': 'Sản lượng solar bỏ đi / lãng phí. Xảy ra khi solar tạo ra nhiều hơn nhu cầu tải + pin có thể sạc. Vì không bán điện cho EVN nên phần dư = mất trắng.',
  'BESS': 'Battery Energy Storage System – Hệ thống lưu trữ điện bằng pin. Dùng để phủ nhu cầu tối (16h-8h) hoặc arbitrage (sạc rẻ/xả cao điểm cho DN 3 pha).',
};
function initTooltips() {
  // Tìm mọi element có data-term và set data-tooltip từ dictionary
  document.querySelectorAll('[data-term]').forEach(el => {
    const term = el.dataset.term;
    const def = TERM_DEFINITIONS[term];
    if (def) {
      el.classList.add('term-tooltip');
      el.setAttribute('data-tooltip', def);
    }
  });
}

// ============================================================
// EXPORT PDF REPORT (1 trang A4) — mở tab mới, user dùng Ctrl+P
// ============================================================
// `data` object gồm:
//   title, customerInfo (bill, kwhMonth, region, quality)
//   sys (AC, DC, panels, pin, slYear, invest)
//   savings (month, year)
//   kpiCP (13 KPI object for có-pin scenario)
//   breakevenYear
//   coverageSliderPct
// ============================================================
// ============================================================
// ★ RENDER CASHFLOW CHART (SVG) — Biểu đồ dòng tiền 30 năm
// Dùng trong báo cáo PDF — vẽ:
//   - Đường cộng dồn (cumulative) màu navy chính
//   - Cột doanh thu/năm (bars nhỏ)
//   - Marker mốc hoà vốn (vertical line + label)
//   - Vùng âm (đỏ) trước hoà vốn / vùng dương (xanh) sau hoà vốn
// Trả về SVG string responsive (viewBox), không cần JS lib bên ngoài.
// ============================================================
function renderCashflowChart(cf) {
  if (!cf || !cf.cumulative || cf.cumulative.length < 2) {
    return '<div style="padding:20px;text-align:center;color:#9ca3af;font-size:11px;">Chưa đủ dữ liệu để vẽ biểu đồ.</div>';
  }
  const cumulative = cf.cumulative;
  const revenues = cf.revenues || [];
  const breakevenYear = cf.breakevenYear || -1;
  const life = cf.life || (cumulative.length - 1);

  // Kích thước chart (viewBox)
  const W = 700, H = 320;
  const padL = 60, padR = 30, padT = 30, padB = 40;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  // Min/Max
  const cumMin = Math.min(0, ...cumulative);
  const cumMax = Math.max(0, ...cumulative);
  const cumRange = cumMax - cumMin || 1;

  const revMax = Math.max(0, ...revenues);

  // Functions converting (year, value) → (x, y)
  const xAt = (yr) => padL + (yr / life) * innerW;
  const yAt = (val) => padT + (1 - (val - cumMin) / cumRange) * innerH;
  const yZero = yAt(0);

  // Path cộng dồn
  let cumPath = '';
  cumulative.forEach((v, i) => {
    const x = xAt(i), y = yAt(v);
    cumPath += (i === 0 ? 'M' : 'L') + x.toFixed(1) + ',' + y.toFixed(1) + ' ';
  });

  // Vùng tô (area) cho cumulative — chia 2 phần: trước/sau hoà vốn
  let areaPath = 'M' + xAt(0).toFixed(1) + ',' + yZero.toFixed(1) + ' ';
  cumulative.forEach((v, i) => {
    areaPath += 'L' + xAt(i).toFixed(1) + ',' + yAt(v).toFixed(1) + ' ';
  });
  areaPath += 'L' + xAt(life).toFixed(1) + ',' + yZero.toFixed(1) + ' Z';

  // Bars doanh thu (mỗi năm)
  const barW = Math.max(1.5, (innerW / life) * 0.55);
  let barsHtml = '';
  for (let i = 1; i < revenues.length; i++) {
    const r = revenues[i];
    if (r <= 0) continue;
    const barH = (r / revMax) * (innerH * 0.4);   // bar tối đa = 40% innerH
    const x = xAt(i) - barW/2;
    const y = yZero - barH;
    barsHtml += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}" fill="#fde68a" opacity="0.65"></rect>`;
  }

  // Trục X marks (theo 5 năm)
  let xMarks = '';
  for (let yr = 0; yr <= life; yr += 5) {
    const x = xAt(yr);
    xMarks += `<line x1="${x.toFixed(1)}" y1="${(padT + innerH).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(padT + innerH + 4).toFixed(1)}" stroke="#9ca3af" stroke-width="1"></line>`;
    xMarks += `<text x="${x.toFixed(1)}" y="${(padT + innerH + 16).toFixed(1)}" text-anchor="middle" fill="#6b7280" font-size="10">N${yr}</text>`;
  }

  // Trục Y marks (5 mốc)
  let yMarks = '';
  for (let i = 0; i <= 4; i++) {
    const val = cumMin + (cumRange * i / 4);
    const y = yAt(val);
    const lbl = (val/1e9).toFixed(1) + 'tỷ';
    yMarks += `<line x1="${(padL - 4).toFixed(1)}" y1="${y.toFixed(1)}" x2="${padL.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#9ca3af" stroke-width="1"></line>`;
    yMarks += `<line x1="${padL.toFixed(1)}" y1="${y.toFixed(1)}" x2="${(padL + innerW).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#e5e7eb" stroke-width="0.8" stroke-dasharray="2,3"></line>`;
    yMarks += `<text x="${(padL - 8).toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="#6b7280" font-size="10">${lbl}</text>`;
  }

  // Mốc hoà vốn (vertical line)
  let breakevenMarker = '';
  if (breakevenYear > 0 && breakevenYear < life) {
    const xBe = xAt(breakevenYear);
    breakevenMarker = `
      <line x1="${xBe.toFixed(1)}" y1="${padT}" x2="${xBe.toFixed(1)}" y2="${(padT + innerH).toFixed(1)}" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="4,3"></line>
      <rect x="${(xBe - 28).toFixed(1)}" y="${(padT + 4).toFixed(1)}" width="56" height="18" rx="3" fill="#16a34a"></rect>
      <text x="${xBe.toFixed(1)}" y="${(padT + 16).toFixed(1)}" text-anchor="middle" fill="#fff" font-size="10" font-weight="bold">🎯 Năm ${breakevenYear}</text>
    `;
  }

  // Đường zero line
  const zeroLine = `<line x1="${padL}" y1="${yZero.toFixed(1)}" x2="${(padL + innerW).toFixed(1)}" y2="${yZero.toFixed(1)}" stroke="#374151" stroke-width="1.2"></line>`;

  // End-point marker (giá trị cuối năm 30)
  const finalCum = cumulative[cumulative.length - 1];
  const xEnd = xAt(life), yEnd = yAt(finalCum);
  const finalMarker = `
    <circle cx="${xEnd.toFixed(1)}" cy="${yEnd.toFixed(1)}" r="5" fill="#16a34a" stroke="#fff" stroke-width="2"></circle>
    <text x="${(xEnd - 4).toFixed(1)}" y="${(yEnd - 10).toFixed(1)}" text-anchor="end" fill="#16a34a" font-size="10" font-weight="bold">${(finalCum/1e9).toFixed(2)}tỷ</text>
  `;

  // Title + axis labels
  const title = `<text x="${(padL).toFixed(1)}" y="${(padT - 12).toFixed(1)}" fill="#1e3a5f" font-size="12" font-weight="bold">📈 Lũy kế dòng tiền ${life} năm — Cột vàng = Doanh thu mỗi năm</text>`;

  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" style="width:100%;height:auto;background:#fff;border:1px solid #e5e7eb;border-radius:6px;">
    ${title}
    ${yMarks}
    ${barsHtml}
    <path d="${areaPath}" fill="#1e3a5f" opacity="0.12"></path>
    <path d="${cumPath}" fill="none" stroke="#1e3a5f" stroke-width="2.2" stroke-linejoin="round"></path>
    ${zeroLine}
    ${xMarks}
    ${breakevenMarker}
    ${finalMarker}
  </svg>`;
}

// ============================================================
// GENERATE REPORT CONTENT — hỗ trợ 3 chế độ:
//   mode='cp'      : chỉ phương án CÓ pin lưu (mặc định)
//   mode='kp'      : chỉ phương án KHÔNG pin lưu
//   mode='compare' : side-by-side so sánh 2 phương án + kết luận
// ============================================================
function generateReportContent(data, mode) {
  mode = (mode === 'kp' || mode === 'compare') ? mode : 'cp';
  const d = data || {};
  const sys = d.sys || {};
  const kpiCP = d.kpiCP || {};
  const kpiKP = d.kpiKP || {};
  const sav = d.savings || {};
  const ci  = d.customerInfo || {};
  const today = new Date().toLocaleDateString('vi-VN');
  const life = d.life || 30;

  // ====== Picker: chọn dữ liệu KPI/cashflow/invest theo mode ======
  // (mode='compare' không dùng picker — sẽ dựng 2 cột riêng)
  const isKP = (mode === 'kp');
  const kpi  = isKP ? kpiKP : kpiCP;
  const cf   = isKP ? (d.cashflowRawKP || d.cashflowRaw) : d.cashflowRaw;
  const investText = isKP ? (sys.investKP || '—') : (sys.investCP || sys.investKP || '—');
  const breakevenY = isKP ? (d.breakevenYearKP || -1) : (d.breakevenYear || -1);

  // ====== TEXT THUYẾT PHỤC ĐỘNG DỰA TRÊN KPI (theo mode) ======
  const paybackText = kpi.payback || '—';
  const roiText = kpi.roi || '—';
  const lcoeText = kpi.lcoe || '—';
  const profitText = kpi.profit || '—';
  const multiplierText = kpi.multiplier || '—';
  const npvText = kpi.npv || '—';
  const irrText = kpi.irr || '—';

  // Phân loại độ hấp dẫn dự án (dùng KPI của mode được chọn — hoặc CP cho compare)
  const irrSrc = (mode === 'compare') ? (kpiCP.irr || kpiKP.irr || '0%') : (kpi.irr || '0%');
  const irrNum = parseFloat(String(irrSrc).replace(/[^\d.\-]/g, ''));
  let attractivenessLabel = 'KHẢ THI', attractivenessColor = '#16a34a';
  if (irrNum >= 20) { attractivenessLabel = 'CỰC KỲ HẤP DẪN'; attractivenessColor = '#15803d'; }
  else if (irrNum >= 15) { attractivenessLabel = 'RẤT HẤP DẪN'; attractivenessColor = '#16a34a'; }
  else if (irrNum >= 10) { attractivenessLabel = 'HẤP DẪN'; attractivenessColor = '#22c55e'; }
  else if (irrNum >= 6)  { attractivenessLabel = 'KHẢ THI'; attractivenessColor = '#84cc16'; }
  else { attractivenessLabel = 'CẦN CÂN NHẮC'; attractivenessColor = '#f59e0b'; }

  // ====== Tag mode (hiển thị ở subtitle) ======
  const modeTagMap = {
    'kp': '<span class="rpt-mode-tag rpt-mode-tag-kp">⚡ Hệ KHÔNG pin lưu</span>',
    'cp': '<span class="rpt-mode-tag rpt-mode-tag-cp">🔋 Hệ CÓ pin lưu</span>',
    'compare': '<span class="rpt-mode-tag rpt-mode-tag-compare">⚖️ So sánh 2 phương án</span>'
  };
  const modeTag = modeTagMap[mode] || '';

  // ====== PHẦN 1: HEADER / THÔNG TIN KH (chung cả 3 mode) ======
  const customerInfoHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">📋 Thông tin khách hàng ${modeTag}</div>
  <div class="rpt-section-body">
    <div class="rpt-grid-2">
      <div class="rpt-kv"><span class="lbl">Loại điện:</span><span class="val">${ci.type || '—'}</span></div>
      <div class="rpt-kv"><span class="lbl">Hoá đơn TB/tháng:</span><span class="val">${ci.bill || '—'}</span></div>
      <div class="rpt-kv"><span class="lbl">Tiêu thụ TB/tháng:</span><span class="val">${ci.kwhMonth || '—'}</span></div>
      <div class="rpt-kv"><span class="lbl">Vùng miền:</span><span class="val">${ci.region || '—'}</span></div>
      <div class="rpt-kv"><span class="lbl">Cấu hình kỹ thuật:</span><span class="val">${ci.quality || '—'}</span></div>
      <div class="rpt-kv"><span class="lbl">Mức phủ hoá đơn:</span><span class="val">${d.coverageSliderPct || 100}%</span></div>
    </div>
  </div>
</div>`;

  // ====== PHẦN 2: HỆ THỐNG ĐỀ XUẤT — phụ thuộc mode ======
  let systemHtml;
  if (mode === 'compare') {
    // Side-by-side specs
    systemHtml = `
<div class="rpt-section rpt-section-system">
  <div class="rpt-section-title">⚙️ CẤU HÌNH HỆ THỐNG — SO SÁNH 2 PHƯƠNG ÁN</div>
  <div class="rpt-section-body">
    <table class="rpt-compare-table rpt-compare-spec">
      <thead>
        <tr>
          <th>Thông số</th>
          <th class="rpt-col-kp">⚡ KHÔNG pin lưu</th>
          <th class="rpt-col-cp">🔋 CÓ pin lưu</th>
        </tr>
      </thead>
      <tbody>
        <tr><td>Biến tần AC</td><td>${sys.ac || '—'}</td><td>${sys.ac || '—'}</td></tr>
        <tr><td>Công suất DC</td><td>${sys.dc || '—'}</td><td>${sys.dc || '—'}</td></tr>
        <tr><td>Số tấm pin năng lượng</td><td>${sys.panels || '—'}</td><td>${sys.panels || '—'}</td></tr>
        <tr><td>Pin lưu trữ</td><td><span class="rpt-dim">— (không có)</span></td><td><strong>${sys.pin || '—'}</strong></td></tr>
        <tr><td>Sản lượng/năm</td><td>${sys.slYear || '—'}</td><td>${sys.slYear || '—'}</td></tr>
        <tr class="rpt-row-invest"><td><strong>💰 Vốn đầu tư</strong></td><td><strong>${sys.investKP || '—'}</strong></td><td><strong>${sys.investCP || '—'}</strong></td></tr>
      </tbody>
    </table>
  </div>
</div>`;
  } else {
    // KP-only hoặc CP-only — single column highlight
    const showPin = !isKP;  // KP mode bỏ row pin
    systemHtml = `
<div class="rpt-section rpt-section-system">
  <div class="rpt-section-title rpt-system-title">⚙️ CẤU HÌNH HỆ THỐNG ĐỀ XUẤT</div>
  <div class="rpt-section-body rpt-system-body">
    <div class="rpt-system-highlight">
      <div class="rpt-sys-row">
        <div class="rpt-sys-card rpt-sys-card-primary">
          <div class="rpt-sys-icon">⚡</div>
          <div class="rpt-sys-label">Biến tần AC</div>
          <div class="rpt-sys-val">${sys.ac || '—'}</div>
        </div>
        <div class="rpt-sys-card rpt-sys-card-primary">
          <div class="rpt-sys-icon">☀️</div>
          <div class="rpt-sys-label">Công suất DC</div>
          <div class="rpt-sys-val">${sys.dc || '—'}</div>
        </div>
        ${showPin ? `<div class="rpt-sys-card rpt-sys-card-primary">
          <div class="rpt-sys-icon">🔋</div>
          <div class="rpt-sys-label">Pin lưu trữ</div>
          <div class="rpt-sys-val">${sys.pin || '—'}</div>
        </div>` : `<div class="rpt-sys-card rpt-sys-card-primary">
          <div class="rpt-sys-icon">🔢</div>
          <div class="rpt-sys-label">Số tấm pin</div>
          <div class="rpt-sys-val">${sys.panels || '—'}</div>
        </div>`}
        ${showPin ? `<div class="rpt-sys-card rpt-sys-card-primary">
          <div class="rpt-sys-icon">🔢</div>
          <div class="rpt-sys-label">Số tấm pin</div>
          <div class="rpt-sys-val">${sys.panels || '—'}</div>
        </div>` : `<div class="rpt-sys-card rpt-sys-card-primary">
          <div class="rpt-sys-icon">⚡</div>
          <div class="rpt-sys-label">Sản lượng/năm</div>
          <div class="rpt-sys-val rpt-sys-val-secondary">${sys.slYear || '—'}</div>
        </div>`}
      </div>
      <div class="rpt-sys-row">
        ${showPin ? `<div class="rpt-sys-card">
          <div class="rpt-sys-label">⚡ Sản lượng/năm</div>
          <div class="rpt-sys-val rpt-sys-val-secondary">${sys.slYear || '—'}</div>
        </div>` : ''}
        <div class="rpt-sys-card rpt-sys-card-invest">
          <div class="rpt-sys-label">💎 Tổng vốn đầu tư</div>
          <div class="rpt-sys-val rpt-sys-val-invest">${investText}</div>
        </div>
      </div>
    </div>
  </div>
</div>`;
  }

  // ====== PHẦN 3: TIẾT KIỆM — KP mode dùng năm 1 từ cashflowRawKP ======
  let savDay, savMonth, savYear;
  if (isKP && cf && cf.revenues && cf.revenues[1] !== undefined) {
    savYear = fmtVND(cf.revenues[1]);
    savMonth = fmtVND(cf.revenues[1] / 12);
    savDay = fmtVND(cf.revenues[1] / 365);
  } else {
    savDay = sav.day || '—';
    savMonth = sav.month || '—';
    savYear = sav.year || '—';
  }

  let savingsHtml;
  if (mode === 'compare') {
    // Side-by-side savings
    const kpYear = (d.cashflowRawKP && d.cashflowRawKP.revenues && d.cashflowRawKP.revenues[1] !== undefined)
                   ? fmtVND(d.cashflowRawKP.revenues[1]) : '—';
    const kpMonth = (d.cashflowRawKP && d.cashflowRawKP.revenues && d.cashflowRawKP.revenues[1] !== undefined)
                    ? fmtVND(d.cashflowRawKP.revenues[1] / 12) : '—';
    const cpYear = sav.year || '—';
    const cpMonth = sav.month || '—';
    savingsHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">💵 Tiết kiệm tiền điện — SO SÁNH</div>
  <div class="rpt-section-body">
    <table class="rpt-compare-table">
      <thead>
        <tr><th>Tiết kiệm năm 1</th><th class="rpt-col-kp">⚡ KHÔNG pin</th><th class="rpt-col-cp">🔋 CÓ pin</th></tr>
      </thead>
      <tbody>
        <tr><td>Tiết kiệm/tháng</td><td>${kpMonth}</td><td><strong>${cpMonth}</strong></td></tr>
        <tr><td><strong>Tiết kiệm/năm</strong></td><td><strong>${kpYear}</strong></td><td><strong>${cpYear}</strong></td></tr>
      </tbody>
    </table>
  </div>
</div>`;
  } else {
    savingsHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">💵 Tiết kiệm tiền điện ${isKP ? '(năm 1)' : ''}</div>
  <div class="rpt-section-body">
    <div class="rpt-grid-3">
      <div class="rpt-kv"><span class="lbl">Tiết kiệm/ngày:</span><span class="val big">${savDay}</span></div>
      <div class="rpt-kv"><span class="lbl">Tiết kiệm/tháng:</span><span class="val big">${savMonth}</span></div>
      <div class="rpt-kv"><span class="lbl">Tiết kiệm/năm:</span><span class="val big">${savYear}</span></div>
    </div>
  </div>
</div>`;
  }

  // ====== PHẦN 4: ★ DASHBOARD HERO TILES (visuals phản ứng với text edits) ======
  let dashboardHtml;
  if (mode === 'compare') {
    dashboardHtml = _buildDashboardCompare(kpiKP, kpiCP, d.kpiKP_raw || {}, d.kpiCP_raw || {}, life);
  } else {
    const isKP = (mode === 'kp');
    dashboardHtml = _buildDashboardSingle(
      isKP ? kpiKP : kpiCP,
      isKP ? (d.kpiKP_raw || {}) : (d.kpiCP_raw || {}),
      life,
      isKP
    );
  }

  // ====== PHẦN 5: KPI ĐẦY ĐỦ (giữ nguyên dạng cũ — bổ trợ cho dashboard) ======
  let kpiHtml;
  if (mode === 'compare') {
    // Side-by-side KPI table — 8 KPI quan trọng nhất
    kpiHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">🏆 So sánh các chỉ số tài chính</div>
  <div class="rpt-section-body">
    <table class="rpt-compare-table rpt-compare-kpi">
      <thead>
        <tr>
          <th style="width:38%;">Chỉ số (giải thích ngắn)</th>
          <th class="rpt-col-kp">⚡ KHÔNG pin</th>
          <th class="rpt-col-cp">🔋 CÓ pin</th>
          <th style="width:14%;">Hơn?</th>
        </tr>
      </thead>
      <tbody>
        ${_buildCompareKpiRow('① Payback', 'Thời gian hoàn vốn', kpiKP.payback, kpiCP.payback, 'shorter', d.kpiKP_raw, d.kpiCP_raw, 'payback')}
        ${_buildCompareKpiRow('② ROI/năm', '100đ vốn đẻ bao nhiêu/năm', kpiKP.roi, kpiCP.roi, 'higher', d.kpiKP_raw, d.kpiCP_raw, 'roi')}
        ${_buildCompareKpiRow('③ LCOE', 'Giá tự sản xuất 1 kWh', kpiKP.lcoe, kpiCP.lcoe, 'lower', d.kpiKP_raw, d.kpiCP_raw, 'lcoe')}
        ${_buildCompareKpiRow('④ BCR', '1đ vốn → bao nhiêu đồng lãi', kpiKP.bcr, kpiCP.bcr, 'higher', d.kpiKP_raw, d.kpiCP_raw, 'bcr')}
        ${_buildCompareKpiRow('⑤ Lãi ròng ' + life + 'y', 'Tiền lãi thực sau ' + life + ' năm', kpiKP.profit, kpiCP.profit, 'higher', d.kpiKP_raw, d.kpiCP_raw, 'profit25')}
        ${_buildCompareKpiRow('⑥ NPV', 'Lợi nhuận quy về hiện tại', kpiKP.npv, kpiCP.npv, 'higher', d.kpiKP_raw, d.kpiCP_raw, 'npv')}
        ${_buildCompareKpiRow('⑦ IRR', 'Lãi suất ngầm', kpiKP.irr, kpiCP.irr, 'higher', d.kpiKP_raw, d.kpiCP_raw, 'irr')}
        ${_buildCompareKpiRow('⑫ Solar/NH', 'Gấp gửi NH bao nhiêu lần', kpiKP.multiplier, kpiCP.multiplier, 'higher', d.kpiKP_raw, d.kpiCP_raw, 'multiplier')}
      </tbody>
    </table>
  </div>
</div>`;
  } else {
    kpiHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">🏆 Các chỉ số tài chính quan trọng</div>
  <div class="rpt-section-body">
    <div class="rpt-grid-4 rpt-kpi-grid">
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">① Payback (Hoàn vốn)</div>
        <div class="kpi-val">${paybackText}</div>
        <div class="kpi-def">Số năm để tiền tiết kiệm điện cộng lại bằng vốn đầu tư. Sau mốc này, mọi tiết kiệm là <strong>lãi ròng</strong>.</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">② ROI/năm (Lợi suất)</div>
        <div class="kpi-val">${roiText}</div>
        <div class="kpi-def">100đ vốn đẻ bao nhiêu đồng tiết kiệm/năm. So với gửi NH ~5–6%, ROI &gt; 15% là <strong>rất tốt</strong>.</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">③ LCOE (Giá tự sản xuất)</div>
        <div class="kpi-val">${lcoeText}</div>
        <div class="kpi-def">Giá thật của 1 kWh solar bạn tự sản xuất (đã tính vốn + bảo trì 30 năm). Càng &lt; giá EVN càng lợi.</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">⑦ IRR (Lãi suất ngầm)</div>
        <div class="kpi-val">${irrText}</div>
        <div class="kpi-def">"Lãi suất ngầm" mà solar trả qua tiết kiệm. So với NH 5–6%, IRR &gt; 10% là <strong>hấp dẫn</strong>.</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">④ BCR (Lợi ích/Chi phí)</div>
        <div class="kpi-val">${kpi.bcr || '—'}</div>
        <div class="kpi-def">1đ chi phí thu được bao nhiêu đồng lợi ích (qua 30 năm). BCR &gt; 2 là đáng đầu tư.</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">⑥ NPV (Giá trị ròng)</div>
        <div class="kpi-val">${npvText}</div>
        <div class="kpi-def">Tổng lợi nhuận 30 năm <strong>quy về giá trị hôm nay</strong> (đã trừ lạm phát). NPV &gt; 0 = nên đầu tư.</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">⑤ Lãi ròng ${life}y</div>
        <div class="kpi-val">${profitText}</div>
        <div class="kpi-def">Tổng tiền lãi <strong>thật vào túi</strong> sau ${life} năm (đã trừ vốn + bảo trì + thay pin).</div>
      </div>
      <div class="rpt-kpi-card good rpt-kpi-with-def">
        <div class="kpi-label">⑫ Solar/NH (lần)</div>
        <div class="kpi-val">${multiplierText}</div>
        <div class="kpi-def">Solar đẻ tiền gấp <strong>bao nhiêu lần</strong> nếu cùng số tiền đó đem gửi tiết kiệm NH 30 năm.</div>
      </div>
    </div>
  </div>
</div>`;
  }

  // ====== PHẦN 5: CỘT MỐC HOÀ VỐN — chỉ hiển thị ở mode kp/cp ======
  let breakevenHtml = '';
  if (mode !== 'compare') {
    const breakevenPct = breakevenY > 0 ? Math.min(100, (breakevenY / life) * 100) : 20;
    breakevenHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">🎯 Cột mốc hoà vốn</div>
  <div class="rpt-section-body">
    <div class="rpt-breakeven-bar" style="background: linear-gradient(90deg,#fef2f2 0%,#fef2f2 ${breakevenPct}%,#dcfce7 ${breakevenPct}%,#dcfce7 100%);">
      <div class="rpt-marker" style="left: ${breakevenPct}%;">${paybackText}</div>
    </div>
    <div class="rpt-breakeven-scale">
      <span>Năm 0</span><span>Năm 5</span><span>Năm 10</span><span>Năm 15</span><span>Năm 20</span><span>Năm 25</span><span>Năm ${life}</span>
    </div>
    <div class="rpt-breakeven-tip">
      💡 Sau <strong>${paybackText}</strong>, toàn bộ tiền tiết kiệm điện là <strong>lãi ròng</strong>. Qua ${life} năm, tổng lãi ròng ước tính <strong>${profitText}</strong>, gấp <strong>${multiplierText}</strong> so với gửi tiết kiệm ngân hàng cùng số tiền.
    </div>
  </div>
</div>`;
  }

  // ====== PHẦN 5B: BIỂU ĐỒ DÒNG TIỀN ======
  let chartHtml = '';
  if (mode === 'compare') {
    // 2 mini-charts side by side
    const cfKP = d.cashflowRawKP;
    const cfCP = d.cashflowRaw;
    if (cfKP && cfKP.cumulative && cfCP && cfCP.cumulative) {
      const finalKP = cfKP.cumulative[cfKP.cumulative.length - 1];
      const finalCP = cfCP.cumulative[cfCP.cumulative.length - 1];
      chartHtml = `
<div class="rpt-section">
  <div class="rpt-section-title">📈 Biểu đồ dòng tiền ${life} năm — SO SÁNH</div>
  <div class="rpt-section-body">
    <div class="rpt-compare-charts">
      <div class="rpt-compare-chart-block">
        <div class="rpt-compare-chart-head rpt-col-kp">⚡ KHÔNG pin lưu</div>
        <div class="rpt-compare-chart-stats">
          <div><span>Hoà vốn:</span> <strong>${kpiKP.payback || '—'}</strong></div>
          <div><span>Lãi ${life}y:</span> <strong>${fmtVND(finalKP)}</strong></div>
        </div>
        ${renderCashflowChart(cfKP)}
      </div>
      <div class="rpt-compare-chart-block">
        <div class="rpt-compare-chart-head rpt-col-cp">🔋 CÓ pin lưu</div>
        <div class="rpt-compare-chart-stats">
          <div><span>Hoà vốn:</span> <strong>${kpiCP.payback || '—'}</strong></div>
          <div><span>Lãi ${life}y:</span> <strong>${fmtVND(finalCP)}</strong></div>
        </div>
        ${renderCashflowChart(cfCP)}
      </div>
    </div>
  </div>
</div>`;
    }
  } else if (cf && cf.cumulative && cf.cumulative.length > 1) {
    const svgChart = renderCashflowChart(cf);
    const finalCum = cf.cumulative[cf.cumulative.length - 1];
    let totalRev10 = 0;
    for (let i = 1; i <= Math.min(10, cf.revenues.length - 1); i++) totalRev10 += (cf.revenues[i] || 0);

    chartHtml = `
<div class="rpt-section rpt-chart-section">
  <div class="rpt-section-title">📈 Biểu đồ dòng tiền ${life} năm ${isKP ? '(không pin lưu trữ)' : '(có pin lưu trữ)'}</div>
  <div class="rpt-section-body">
    <div class="rpt-chart-stats">
      <div class="rpt-chart-stat">
        <div class="rpt-chart-stat-label">🎯 Mốc hoà vốn</div>
        <div class="rpt-chart-stat-val">${paybackText}</div>
      </div>
      <div class="rpt-chart-stat">
        <div class="rpt-chart-stat-label">💰 Doanh thu năm 1</div>
        <div class="rpt-chart-stat-val">${cf.revenues[1] ? fmtVND(cf.revenues[1]) : '—'}</div>
      </div>
      <div class="rpt-chart-stat">
        <div class="rpt-chart-stat-label">📅 Tổng thu 10 năm</div>
        <div class="rpt-chart-stat-val">${fmtVND(totalRev10)}</div>
      </div>
      <div class="rpt-chart-stat rpt-chart-stat-primary">
        <div class="rpt-chart-stat-label">✨ Lãi ròng ${life} năm</div>
        <div class="rpt-chart-stat-val">${fmtVND(finalCum)}</div>
      </div>
    </div>
    ${svgChart}
    <div class="rpt-chart-legend">
      💡 <strong>Cách đọc biểu đồ:</strong> Đường <span style="color:#1e3a5f;font-weight:bold;">xanh đậm</span> = Lũy kế dòng tiền (vốn lúc đầu âm rồi tăng dần qua các năm).
      Cột <span style="background:#fde68a;padding:1px 4px;border-radius:2px;">vàng</span> = Doanh thu tiết kiệm mỗi năm.
      Đường <span style="color:#16a34a;font-weight:bold;">xanh lá đứt</span> = Mốc hoà vốn — từ đây trở đi mọi tiết kiệm là <strong>lãi ròng vào túi</strong>.
    </div>
  </div>
</div>`;
  }

  // ====== PHẦN 6: PERSUASION / VERDICT — phụ thuộc mode ======
  let persuasionHtml;
  if (mode === 'compare') {
    persuasionHtml = _buildVerdictHtml(d, life);
  } else {
    persuasionHtml = _buildPersuasionHtml(d, mode, kpi, sys, sav, life, attractivenessLabel, attractivenessColor);
  }

  // ====== FOOTER ======
  const footerHtml = `
<div class="rpt-footer-note">
  <strong>⚠️ Lưu ý:</strong> Kết quả mang tính tham khảo, dựa trên giờ nắng & cấu hình hệ đã chọn. Kết quả thực tế có thể chênh ±10–15% tuỳ thời tiết, lắp đặt thực tế, thói quen sử dụng điện. Liên hệ <strong>0949 117 989</strong> để khảo sát thực địa và nhận tư vấn chi tiết.
  <br><br>
  <span style="font-size:10px; opacity:0.8;">Báo cáo lập ngày ${today} · Áp dụng QĐ 1279/QĐ-BCT 09/5/2025 · Công thức chuẩn NREL/PVsyst</span>
</div>`;

  return {
    customerInfoHtml,
    systemHtml,
    savingsHtml,
    dashboardHtml,
    kpiHtml,
    breakevenHtml,
    chartHtml,
    persuasionHtml,
    footerHtml,
    today,
    attractivenessLabel,
    mode
  };
}

// ============================================================
// ★ DASHBOARD HELPERS — Hero KPI tiles có visuals phản ứng với text edits
// ============================================================

// Render gauge SVG (semi-circular arc) cho ROI / IRR
function _renderGaugeSvg(fillPct, color, scaleMax) {
  const arcLen = Math.PI * 40;  // ≈ 125.66 (perimeter of semicircle r=40)
  const fill = Math.min(100, Math.max(0, fillPct));
  const dashOffset = arcLen * (1 - fill / 100);
  return `<svg viewBox="0 0 100 56" class="rpt-gauge-svg" data-arc-len="${arcLen.toFixed(2)}" data-scale-max="${scaleMax}">
    <path d="M 10,50 A 40,40 0 0,1 90,50" fill="none" stroke="#e5e7eb" stroke-width="9" stroke-linecap="round"/>
    <path d="M 10,50 A 40,40 0 0,1 90,50" fill="none" stroke="${color}" stroke-width="9" stroke-linecap="round"
          stroke-dasharray="${arcLen.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
          data-bind-visual="gauge-arc" style="transition: stroke-dashoffset 0.4s ease;"/>
  </svg>`;
}

// Build 1 dashboard tile (single side)
function _buildDashTile(opts) {
  // opts: { kind, icon, label, displayText, rawValue, scaleMax, color, life }
  // kind: 'payback' | 'gauge-roi' | 'gauge-irr' | 'profit'
  const { kind, icon, label, displayText, rawValue, scaleMax, color, life } = opts;
  const value = (typeof rawValue === 'number' && isFinite(rawValue)) ? rawValue : 0;

  let visualHtml = '';
  if (kind === 'payback') {
    const fill = (value > 0 && value <= life) ? Math.min(100, (value / life) * 100) : 0;
    visualHtml = `
      <div class="rpt-dash-bar-track">
        <div class="rpt-dash-bar-fill" data-bind-visual="bar-fill"
             style="width:${fill}%; background: linear-gradient(90deg, ${color}, ${color}dd);"></div>
        <div class="rpt-dash-bar-marker" data-bind-visual="bar-marker" style="left:${fill}%;">▼</div>
      </div>
      <div class="rpt-dash-scale">
        <span>0</span><span>${Math.round(life/2)}y</span><span>${life}y</span>
      </div>`;
  } else if (kind === 'gauge-roi' || kind === 'gauge-irr') {
    const valuePct = (kind === 'gauge-roi') ? (value * 100) : (value * 100);
    const fillPct = (valuePct / scaleMax) * 100;
    visualHtml = _renderGaugeSvg(fillPct, color, scaleMax) +
                 `<div class="rpt-dash-scale-gauge"><span>0%</span><span>${Math.round(scaleMax/2)}%</span><span>${scaleMax}%</span></div>`;
  } else if (kind === 'profit') {
    const valueBn = value / 1e9;
    const fill = Math.min(100, Math.max(0, (valueBn / scaleMax) * 100));
    visualHtml = `
      <div class="rpt-dash-bar-track">
        <div class="rpt-dash-bar-fill" data-bind-visual="bar-fill"
             style="width:${fill}%; background: linear-gradient(90deg, ${color}, ${color}dd);"></div>
      </div>
      <div class="rpt-dash-scale">
        <span>0</span><span>${(scaleMax/2).toFixed(1)}</span><span>${scaleMax}+ tỷ</span>
      </div>`;
  }

  return `
    <div class="rpt-dash-tile rpt-dash-tile-${kind}" data-tile-kind="${kind}" data-tile-life="${life}" data-tile-scale-max="${scaleMax}">
      <div class="rpt-dash-head">
        <span class="rpt-dash-icon">${icon}</span>
        <span class="rpt-dash-label">${label}</span>
      </div>
      <div class="rpt-dash-value-row">
        <span class="rpt-dash-value" data-bind-input="${kind}" spellcheck="false">${displayText || '—'}</span>
      </div>
      <div class="rpt-dash-visual">
        ${visualHtml}
      </div>
    </div>`;
}

// Build dashboard cho mode 'kp' hoặc 'cp' (single side)
function _buildDashboardSingle(kpiStr, kpiRaw, life, isKP) {
  const payback  = (typeof kpiRaw.payback   === 'number') ? kpiRaw.payback   : 0;
  const roi      = (typeof kpiRaw.roi       === 'number') ? kpiRaw.roi       : 0;
  const irr      = (typeof kpiRaw.irr       === 'number') ? kpiRaw.irr       : 0;
  const profit25 = (typeof kpiRaw.profit25  === 'number') ? kpiRaw.profit25  : 0;

  // Hero color theme by mode
  const accentColor = isKP ? '#f59e0b' : '#0ea5e9';

  const tiles = [
    _buildDashTile({ kind: 'payback',   icon: '⏱️', label: 'Hoàn vốn',      displayText: kpiStr.payback,   rawValue: payback,   scaleMax: life, color: '#16a34a', life }),
    _buildDashTile({ kind: 'gauge-roi', icon: '📈', label: 'ROI / năm',     displayText: kpiStr.roi,       rawValue: roi,       scaleMax: 50,   color: '#3b82f6', life }),
    _buildDashTile({ kind: 'gauge-irr', icon: '🚀', label: 'IRR (lãi ngầm)', displayText: kpiStr.irr,       rawValue: irr,       scaleMax: 50,   color: '#8b5cf6', life }),
    _buildDashTile({ kind: 'profit',    icon: '🏆', label: `Lãi ròng ${life}y`, displayText: kpiStr.profit, rawValue: profit25, scaleMax: 5,    color: '#f59e0b', life })
  ];

  return `
<div class="rpt-section rpt-section-dashboard" data-rpt-dashboard="${isKP ? 'kp' : 'cp'}">
  <div class="rpt-section-title">📊 Dashboard hiệu quả đầu tư <span class="rpt-dash-mode-tag" style="background:${accentColor};">${isKP ? '⚡ KHÔNG pin' : '🔋 CÓ pin'}</span></div>
  <div class="rpt-section-body rpt-dashboard-body">
    <div class="rpt-grid-4 rpt-dashboard-grid">
      ${tiles.join('')}
    </div>
    <div class="rpt-dashboard-hint">
      💡 <strong>Bấm vào con số bất kỳ ở trên để chỉnh sửa</strong> — thanh đo / gauge bên cạnh sẽ tự động cập nhật theo giá trị mới.
    </div>
  </div>
</div>`;
}

// Build dashboard cho mode 'compare' — side-by-side 2 hệ
function _buildDashboardCompare(kpiKP_str, kpiCP_str, kpiKP_raw, kpiCP_raw, life) {
  // 4 tile KP + 4 tile CP, lồng vào 2 grid 4 cột
  const buildSet = (kpiStr, kpiRaw, isKP) => {
    return [
      _buildDashTile({ kind: 'payback',   icon: '⏱️', label: 'Hoàn vốn',     displayText: kpiStr.payback, rawValue: kpiRaw.payback,   scaleMax: life, color: '#16a34a', life }),
      _buildDashTile({ kind: 'gauge-roi', icon: '📈', label: 'ROI / năm',    displayText: kpiStr.roi,     rawValue: kpiRaw.roi,       scaleMax: 50,   color: '#3b82f6', life }),
      _buildDashTile({ kind: 'gauge-irr', icon: '🚀', label: 'IRR ngầm',     displayText: kpiStr.irr,     rawValue: kpiRaw.irr,       scaleMax: 50,   color: '#8b5cf6', life }),
      _buildDashTile({ kind: 'profit',    icon: '🏆', label: `Lãi ròng ${life}y`, displayText: kpiStr.profit, rawValue: kpiRaw.profit25, scaleMax: 5, color: '#f59e0b', life })
    ].join('');
  };

  return `
<div class="rpt-section rpt-section-dashboard rpt-dashboard-compare" data-rpt-dashboard="compare">
  <div class="rpt-section-title">📊 Dashboard so sánh hiệu quả đầu tư — 2 phương án</div>
  <div class="rpt-section-body rpt-dashboard-body">

    <div class="rpt-dashboard-side rpt-dashboard-side-kp">
      <div class="rpt-dashboard-side-head" style="background:#f59e0b;">⚡ KHÔNG pin lưu</div>
      <div class="rpt-grid-4 rpt-dashboard-grid rpt-dashboard-grid-compact">${buildSet(kpiKP_str, kpiKP_raw, true)}</div>
    </div>

    <div class="rpt-dashboard-side rpt-dashboard-side-cp">
      <div class="rpt-dashboard-side-head" style="background:#1e40af;">🔋 CÓ pin lưu</div>
      <div class="rpt-grid-4 rpt-dashboard-grid rpt-dashboard-grid-compact">${buildSet(kpiCP_str, kpiCP_raw, false)}</div>
    </div>

    <div class="rpt-dashboard-hint">
      💡 <strong>Bấm vào con số bất kỳ ở trên để chỉnh sửa</strong> — thanh đo / gauge của hệ tương ứng sẽ tự động cập nhật ngay.
    </div>
  </div>
</div>`;
}

// ============================================================
// Helper: build 1 row trong bảng so sánh KPI
//   direction = 'higher' (lớn hơn = tốt) | 'lower' (nhỏ hơn = tốt) | 'shorter' (ngắn hơn = tốt)
// ============================================================
function _buildCompareKpiRow(label, hint, kpVal, cpVal, direction, kpRaw, cpRaw, rawKey) {
  const kpRawV = kpRaw && kpRaw[rawKey];
  const cpRawV = cpRaw && cpRaw[rawKey];
  let winner = '—';
  let winnerClass = '';
  if (typeof kpRawV === 'number' && typeof cpRawV === 'number' && isFinite(kpRawV) && isFinite(cpRawV)) {
    const eps = Math.abs(kpRawV - cpRawV) / Math.max(Math.abs(kpRawV), Math.abs(cpRawV), 1e-9);
    if (eps < 0.005) {
      winner = '≈';
      winnerClass = 'rpt-winner-tie';
    } else if (direction === 'higher') {
      winner = (cpRawV > kpRawV) ? '🔋 Có pin' : '⚡ Không pin';
      winnerClass = (cpRawV > kpRawV) ? 'rpt-winner-cp' : 'rpt-winner-kp';
    } else {  // 'lower' or 'shorter'
      winner = (cpRawV < kpRawV) ? '🔋 Có pin' : '⚡ Không pin';
      winnerClass = (cpRawV < kpRawV) ? 'rpt-winner-cp' : 'rpt-winner-kp';
    }
  }
  return `<tr>
    <td><strong>${label}</strong><br><span class="rpt-kpi-hint">${hint}</span></td>
    <td>${kpVal || '—'}</td>
    <td>${cpVal || '—'}</td>
    <td class="${winnerClass}"><strong>${winner}</strong></td>
  </tr>`;
}

// ============================================================
// Helper: build verdict cho mode 'compare'
//   So sánh IRR + lợi nhuận ròng + payback + nhu cầu pin lưu
//   Trả về 1 khối HTML kết luận rõ ràng + 3-5 điểm khác biệt chính
// ============================================================
function _buildVerdictHtml(d, life) {
  const kpRaw = d.kpiKP_raw || {};
  const cpRaw = d.kpiCP_raw || {};
  const kpStr = d.kpiKP || {};
  const cpStr = d.kpiCP || {};
  const sys = d.sys || {};
  const hasPin = (function() {
    // pin string format: "5.0 kWh" — check non-zero
    if (!sys.pin) return false;
    const m = String(sys.pin).match(/[\d.]+/);
    return m && parseFloat(m[0]) > 0;
  })();

  // ===== Quyết định khuyến nghị =====
  let verdict, verdictColor, verdictIcon, reasoningPoints = [];

  if (!hasPin) {
    verdict = 'KHÔNG PIN LƯU';
    verdictColor = '#0ea5e9';
    verdictIcon = '⚡';
    reasoningPoints.push('Bạn <strong>chưa cấu hình pin lưu trữ</strong> ở mục 6 — 2 phương án ở đây tương đương nhau. Nếu nhu cầu chỉ dùng điện ban ngày (giờ làm việc, KD/SX ban ngày), <strong>không cần pin</strong> là phương án tối ưu.');
    reasoningPoints.push('Lợi thế: <strong>vốn đầu tư thấp hơn ' + (sys.investKP || '—') + '</strong>, không phải thay pin sau 10-15 năm, vận hành đơn giản.');
    reasoningPoints.push('Bất lợi: không có điện ban đêm, không có dự phòng khi cúp điện ban ngày.');
  } else {
    const irrCP = typeof cpRaw.irr === 'number' ? cpRaw.irr : 0;
    const irrKP = typeof kpRaw.irr === 'number' ? kpRaw.irr : 0;
    const profCP = typeof cpRaw.profit25 === 'number' ? cpRaw.profit25 : 0;
    const profKP = typeof kpRaw.profit25 === 'number' ? kpRaw.profit25 : 0;
    const irrDelta = irrCP - irrKP;          // dương = CP tốt hơn về IRR
    const profDelta = profCP - profKP;       // dương = CP lãi nhiều hơn

    if (irrDelta > 0.005 && profDelta > 0) {
      // Có pin thắng cả IRR và lợi nhuận
      verdict = 'CÓ PIN LƯU TRỮ';
      verdictColor = '#15803d';
      verdictIcon = '🔋';
      reasoningPoints.push('<strong>Hệ có pin sinh lời cao hơn rõ rệt:</strong> IRR ' + (cpStr.irr || '—') + ' (vs ' + (kpStr.irr || '—') + ' không pin). Lãi ròng ' + life + ' năm cao hơn <strong>' + fmtVND(profDelta) + '</strong>.');
      reasoningPoints.push('Pin giúp <strong>phủ hoá đơn cao hơn</strong> (đặc biệt cắt được Bậc 6 ban đêm/cao điểm — bậc đắt nhất 3.737đ/kWh ở 1 pha hoặc khung giờ cao điểm 4.000-5.000đ/kWh ở 3 pha).');
      reasoningPoints.push('Có pin còn cho bạn <strong>điện dự phòng khi cúp lưới</strong>, an toàn cho thiết bị (tủ lạnh, máy lạnh, máy chủ).');
      reasoningPoints.push('Vốn cao hơn ' + fmtVND((cpRaw.invest || 0) - (kpRaw.invest || 0)) + ' nhưng <strong>hoàn vốn nhanh chỉ ' + (cpStr.payback || '—') + '</strong>.');
    } else if (irrDelta < -0.005) {
      // Không pin thắng IRR rõ
      verdict = 'KHÔNG PIN LƯU';
      verdictColor = '#0ea5e9';
      verdictIcon = '⚡';
      reasoningPoints.push('<strong>Hệ không pin sinh lời tốt hơn về tỷ suất:</strong> IRR ' + (kpStr.irr || '—') + ' (vs ' + (cpStr.irr || '—') + ' có pin). Vốn thấp hơn → tỷ lệ lợi nhuận/vốn cao hơn.');
      reasoningPoints.push('Tình huống này thường xảy ra khi: <strong>chủ nhà dùng điện chủ yếu ban ngày</strong> (gia đình có người ở nhà, KD/SX giờ hành chính), nhu cầu pin không cao.');
      reasoningPoints.push('Tiết kiệm vốn <strong>' + fmtVND(Math.abs((cpRaw.invest || 0) - (kpRaw.invest || 0))) + '</strong> để dùng cho mục đích khác.');
      reasoningPoints.push('Cân nhắc <strong>nâng cấp pin sau này</strong> khi giá pin LFP giảm thêm (tiếp tục giảm 3-5%/năm).');
    } else {
      // 2 phương án xấp xỉ nhau → ưu tiên CP cho dự phòng + bảo vệ tăng giá
      verdict = 'CÓ PIN LƯU TRỮ';
      verdictColor = '#16a34a';
      verdictIcon = '🔋';
      reasoningPoints.push('<strong>2 phương án có hiệu quả tài chính tương đương</strong> (IRR ' + (kpStr.irr || '—') + ' vs ' + (cpStr.irr || '—') + '). Trong trường hợp này, <strong>nên ưu tiên có pin</strong> vì:');
      reasoningPoints.push('Pin giúp <strong>phủ hoá đơn 90-100%</strong> thay vì chỉ ~80%, tránh hoàn toàn bậc cao EVN.');
      reasoningPoints.push('Có <strong>điện dự phòng khi cúp điện</strong> — giá trị an toàn không đo được bằng tiền.');
      reasoningPoints.push('EVN tăng giá ~7%/năm, có pin càng về sau càng tiết kiệm nhiều hơn.');
    }
  }

  return `
<div class="rpt-section">
  <div class="rpt-section-title">🎯 KẾT LUẬN — Phương án nào tối ưu hơn?</div>
  <div class="rpt-section-body rpt-persuasion">

    <div class="rpt-verdict-banner" style="background: linear-gradient(135deg, ${verdictColor} 0%, ${verdictColor}dd 100%);">
      <div class="rpt-verdict-icon">${verdictIcon}</div>
      <div class="rpt-verdict-body">
        <div class="rpt-verdict-label">Khuyến nghị đầu tư</div>
        <div class="rpt-verdict-value">${verdict}</div>
        <div class="rpt-verdict-sub">Dựa trên IRR, lợi nhuận ròng ${life} năm và nhu cầu sử dụng thực tế</div>
      </div>
    </div>

    <h4 class="rpt-h4">📋 Lý do khuyến nghị</h4>
    <ol class="rpt-ol rpt-verdict-points">
      ${reasoningPoints.map(p => '<li>' + p + '</li>').join('')}
    </ol>

    <h4 class="rpt-h4">💡 Khi nào nên chọn ngược lại?</h4>
    <table class="rpt-compare-table rpt-decision-table">
      <thead>
        <tr><th style="width:50%;">Chọn ⚡ KHÔNG PIN nếu:</th><th>Chọn 🔋 CÓ PIN nếu:</th></tr>
      </thead>
      <tbody>
        <tr>
          <td>Dùng điện chủ yếu ban ngày (KD/SX giờ hành chính, gia đình có người ở nhà)</td>
          <td>Dùng điện ban đêm nhiều (gia đình đi làm cả ngày, ban đêm nấu/giặt/lạnh)</td>
        </tr>
        <tr>
          <td>Ngân sách ban đầu hạn chế, muốn hoàn vốn nhanh tối đa</td>
          <td>Cần điện dự phòng khi cúp lưới (vùng hay cúp điện, có thiết bị quan trọng)</td>
        </tr>
        <tr>
          <td>Khu vực ít cúp điện, không cần dự phòng</td>
          <td>Hoá đơn lớn (rơi vào Bậc 5-6 hoặc khung cao điểm) — pin cắt bậc đắt</td>
        </tr>
        <tr>
          <td>Có thể nâng cấp pin sau khi giá giảm thêm</td>
          <td>Muốn tự chủ năng lượng, ít phụ thuộc lưới EVN</td>
        </tr>
      </tbody>
    </table>

    <div class="rpt-cta-box">
      📞 <strong>Cần tư vấn chuyên sâu? Liên hệ ngay để khảo sát thực địa miễn phí:</strong><br>
      <span class="rpt-phone">0949 117 989</span> (Hotline/Zalo 24/7)<br>
      <span style="font-size:11px;">Chuyên viên sẽ phân tích thói quen dùng điện và đề xuất phương án phù hợp nhất với gia đình/doanh nghiệp bạn.</span>
    </div>

  </div>
</div>`;
}

// ============================================================
// Helper: build persuasion section cho mode 'kp' hoặc 'cp'
// ============================================================
function _buildPersuasionHtml(d, mode, kpi, sys, sav, life, attractivenessLabel, attractivenessColor) {
  const isKP = (mode === 'kp');
  const paybackText = kpi.payback || '—';
  const roiText = kpi.roi || '—';
  const lcoeText = kpi.lcoe || '—';
  const profitText = kpi.profit || '—';
  const multiplierText = kpi.multiplier || '—';
  const irrText = kpi.irr || '—';
  const investText = isKP ? (sys.investKP || '—') : (sys.investCP || '—');

  // 5 lý do: tuỳ chỉnh 1-2 điểm theo mode
  const reasonPin = isKP
    ? '<strong>Vốn đầu tư thấp hơn</strong> (' + investText + ') so với hệ có pin lưu — phù hợp khi nhu cầu chính là cắt giảm hoá đơn ban ngày, hoàn vốn nhanh.'
    : '<strong>Tự chủ năng lượng + Pin lưu trữ</strong> giúp giảm phụ thuộc lưới EVN, có điện cả khi cúp điện ban ngày, an toàn cho thiết bị điện tử (tủ lạnh, máy lạnh, máy tính).';

  const techNote = isKP
    ? '<li><strong>Hệ ' + (sys.dc || '') + ' công suất Tier-1</strong> (TOPCon/HJT) — bảo hành tấm pin <strong>25 năm</strong>, hiệu suất sau 25 năm vẫn ≥ 84.8%. Không có pin → không phát sinh chi phí thay pin.</li>'
    : '<li><strong>Hệ ' + (sys.dc || '') + ' công suất Tier-1</strong> (TOPCon/HJT) — bảo hành tấm pin <strong>25 năm</strong>, hiệu suất sau 25 năm vẫn ≥ 84.8%.</li><li><strong>Pin lưu trữ ' + (sys.pin || '') + '</strong> — công nghệ LFP an toàn không cháy nổ, vòng đời 5000-8000 cycles.</li>';

  return `
<div class="rpt-section">
  <div class="rpt-section-title">💡 Lý do nên đầu tư ngay – Phân tích chuyên sâu</div>
  <div class="rpt-section-body rpt-persuasion">

    <div class="rpt-attractive-banner" style="background: linear-gradient(135deg, ${attractivenessColor} 0%, ${attractivenessColor}dd 100%);">
      <div class="rpt-attr-label">Đánh giá tổng quan dự án</div>
      <div class="rpt-attr-value">⭐ ${attractivenessLabel} ⭐</div>
      <div class="rpt-attr-sub">IRR ${irrText} · Payback ${paybackText} · Lãi ${life}y ${profitText}</div>
    </div>

    <h4 class="rpt-h4">🏆 5 lý do bạn nên lắp ngay hôm nay</h4>
    <ol class="rpt-ol">
      <li><strong>Lãi suất "ngầm" lên tới ${irrText}/năm</strong> — gấp <strong>${multiplierText}</strong> so với gửi tiết kiệm ngân hàng (5–6%/năm). Đây là khoản đầu tư <strong>SINH LỜI THẬT</strong>, không phải chi tiêu.</li>
      <li><strong>Hoàn vốn chỉ sau ${paybackText}</strong>. Từ thời điểm này trở đi, mỗi đồng tiết kiệm điện hằng tháng đều là <strong>lãi ròng vào túi</strong> — kéo dài đến hết vòng đời ${life} năm của hệ thống.</li>
      <li><strong>Giá EVN tăng trung bình 7%/năm</strong> (theo dữ liệu 2019–2024). Dự án solar <strong>không bị ảnh hưởng bởi tăng giá</strong> — ngược lại, EVN càng tăng giá, hệ solar càng tiết kiệm nhiều tiền hơn.</li>
      <li>${reasonPin}</li>
      <li><strong>Giá tự sản xuất (LCOE) chỉ ${lcoeText}/kWh</strong> — rẻ hơn 2-3 lần so với mua từ EVN (3.000–4.000đ/kWh ở bậc cao). Càng dùng nhiều, càng lợi.</li>
    </ol>

    <h4 class="rpt-h4">📊 Phân tích so sánh: Đầu tư Solar vs. Gửi Ngân hàng</h4>
    <table class="rpt-compare-table">
      <thead>
        <tr><th>Tiêu chí</th><th class="th-bank">Gửi NH ${life} năm</th><th class="th-solar">Đầu tư Solar ${life} năm</th></tr>
      </thead>
      <tbody>
        <tr><td>Lãi suất/năm</td><td>5.5% (cố định)</td><td><strong>${irrText}</strong> (ngầm qua tiết kiệm)</td></tr>
        <tr><td>Lợi nhuận sau ${life} năm</td><td>~ ${kpi.bankInterest || '—'}</td><td><strong>${profitText}</strong></td></tr>
        <tr><td>Rủi ro</td><td>Thấp – nhưng lạm phát ăn mòn</td><td>Thấp – ${isKP ? 'tấm pin bảo hành 25 năm' : 'pin LFP có bảo hành 10 năm, tấm pin 25 năm'}</td></tr>
        <tr><td>Bảo vệ trước tăng giá điện</td><td>❌ Không</td><td>✅ Có – EVN tăng giá → bạn càng lợi</td></tr>
        <tr><td>Lợi ích môi trường</td><td>—</td><td>✅ Giảm CO₂ tương đương 200-500 cây xanh/năm</td></tr>
      </tbody>
    </table>

    <h4 class="rpt-h4">⚡ Ưu điểm vượt trội của hệ thống đề xuất</h4>
    <ul class="rpt-ul">
      ${techNote}
      <li><strong>Tiết kiệm ${sav.month || '—'}/tháng</strong> ngay từ tháng đầu lắp đặt — nhân lên qua ${life} năm là <strong>${kpi.totalRev || profitText}</strong>.</li>
    </ul>

    <h4 class="rpt-h4">🎁 Cam kết của chúng tôi</h4>
    <ul class="rpt-ul">
      <li>✅ <strong>Khảo sát miễn phí tại nhà</strong> — đo đạc thực tế mái, kiểm tra tủ điện, đánh giá khả thi.</li>
      <li>✅ <strong>Bảo hành toàn hệ thống theo quy định nhà sản xuất</strong> — bao gồm tấm pin PV 30 năm hiệu suất, 12 năm vật lý, biến tần 5 năm, pin lưu trữ 10 năm.</li>
      <li>✅ <strong>Bảo trì, bảo dưỡng, vệ sinh toàn hệ thống</strong> — 02 năm.</li>
      <li>✅ <strong>Hỗ trợ làm trọn gói chuẩn chỉnh bộ hồ sơ thông báo điện lực</strong> theo Nghị định 58/2025/NĐ-CP.</li>
    </ul>

    <div class="rpt-cta-box">
      📞 <strong>Liên hệ ngay để nhận khảo sát miễn phí và báo giá chi tiết:</strong><br>
      <span class="rpt-phone">0949 117 989</span> (Hotline/Zalo 24/7)<br>
      <span style="font-size:11px;">Càng lắp sớm, càng tiết kiệm sớm. Mỗi tháng trì hoãn = ${sav.month || '—'} tiền điện đi mất.</span>
    </div>

  </div>
</div>`;
}

// ============================================================
// CSS DÙNG CHUNG cho cả PDF popup và Section 11 editable
// ============================================================
const REPORT_CSS = `
  body { font-family: Arial, sans-serif; color: #1f2937; background: #fff; font-size: 12px; line-height: 1.5; padding: 14px; }
  .rpt-header { display: flex; justify-content: space-between; align-items: start; border-bottom: 3px solid #1e3a5f; padding-bottom: 10px; margin-bottom: 14px; }
  .rpt-header h1 { color: #1e3a5f; font-size: 18px; margin-bottom: 4px; }
  .rpt-header .subtitle { color: #6b7280; font-size: 11px; }
  .rpt-meta { text-align: right; font-size: 10px; color: #6b7280; }
  .rpt-meta strong { color: #1e3a5f; display: block; font-size: 12px; }
  .rpt-section { margin-bottom: 14px; page-break-inside: avoid; }
  .rpt-section-title { background: #1e3a5f; color: #fff; padding: 6px 10px; font-size: 12px; font-weight: bold; border-radius: 4px 4px 0 0; }
  .rpt-section-body { border: 1px solid #e5e7eb; border-top: none; padding: 10px 12px; border-radius: 0 0 4px 4px; }
  .rpt-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 20px; }
  .rpt-grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px 14px; }
  .rpt-grid-4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px 14px; }
  .rpt-kv { display: flex; justify-content: space-between; padding: 3px 0; border-bottom: 1px dotted #e5e7eb; }
  .rpt-kv .lbl { color: #6b7280; }
  .rpt-kv .val { font-weight: bold; color: #1f2937; }
  .rpt-kv .val.big { color: #dc2626; font-size: 13px; }
  .rpt-kv .val.good { color: #16a34a; font-size: 13px; }
  .rpt-kpi-card { border: 1px solid #e5e7eb; border-radius: 4px; padding: 6px 8px; background: #f9fafb; display: flex; flex-direction: column; }
  .rpt-kpi-card .kpi-label { color: #6b7280; font-size: 10px; }
  .rpt-kpi-card .kpi-val { font-weight: bold; font-size: 13px; color: #dc2626; margin-top: 1px; }
  .rpt-kpi-card.good .kpi-val { color: #16a34a; }
  /* ★ KPI definitions */
  .rpt-kpi-with-def .kpi-def { font-size: 9.5px; color: #4b5563; margin-top: 5px; padding-top: 5px; border-top: 1px dotted #d1d5db; line-height: 1.4; font-style: italic; }
  .rpt-kpi-with-def .kpi-def strong { color: #1e3a5f; font-style: normal; }
  /* ★ SYSTEM HIGHLIGHT */
  .rpt-section-system { margin-bottom: 16px !important; }
  .rpt-system-title { background: linear-gradient(135deg, #dc2626 0%, #7f1d1d 100%) !important; font-size: 13px !important; letter-spacing: 1px; }
  .rpt-system-body { background: linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%); border-color: #fca5a5 !important; padding: 14px !important; }
  .rpt-system-highlight { background: #fff; border-radius: 6px; padding: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); }
  .rpt-sys-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 10px; }
  .rpt-sys-row:last-child { margin-bottom: 0; }
  .rpt-sys-card { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 6px; padding: 10px 8px; text-align: center; }
  .rpt-sys-card-primary { background: linear-gradient(135deg, #1e3a5f 0%, #2d5a8c 100%); color: #fff; border-color: #1e3a5f; }
  .rpt-sys-card-invest { background: linear-gradient(135deg, #dc2626 0%, #991b1b 100%); color: #fff; border-color: #dc2626; }
  .rpt-sys-icon { font-size: 18px; margin-bottom: 3px; }
  .rpt-sys-label { font-size: 10px; margin-bottom: 4px; opacity: 0.9; }
  .rpt-sys-card-primary .rpt-sys-label, .rpt-sys-card-invest .rpt-sys-label { color: rgba(255,255,255,0.9); }
  .rpt-sys-val { font-size: 14px; font-weight: bold; color: #1e3a5f; }
  .rpt-sys-card-primary .rpt-sys-val { color: #fde68a; font-size: 15px; }
  .rpt-sys-card-invest .rpt-sys-val { color: #fde68a; font-size: 15px; }
  .rpt-sys-val-secondary { color: #2d5a8c; }
  .rpt-sys-val-good { color: #16a34a; }
  .rpt-sys-val-invest { color: #dc2626; }
  /* ★ CHART STATS */
  .rpt-chart-section { page-break-inside: avoid; }
  .rpt-chart-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
  .rpt-chart-stat { background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 5px; padding: 8px 10px; text-align: center; }
  .rpt-chart-stat-primary { background: linear-gradient(135deg, #16a34a 0%, #065f46 100%); color: #fff; border-color: #16a34a; }
  .rpt-chart-stat-label { font-size: 10px; opacity: 0.9; margin-bottom: 3px; }
  .rpt-chart-stat-val { font-size: 13px; font-weight: bold; color: #1e3a5f; }
  .rpt-chart-stat-primary .rpt-chart-stat-val { color: #fde68a; }
  .rpt-chart-stat-primary .rpt-chart-stat-label { color: rgba(255,255,255,0.95); }
  .rpt-chart-legend { margin-top: 10px; padding: 8px 12px; background: #fef3c7; border-left: 3px solid #f59e0b; font-size: 11px; color: #78350f; border-radius: 4px; line-height: 1.55; }
  .rpt-chart-scenario-title { font-size: 12px; font-weight: bold; color: #1e3a5f; margin: 14px 0 8px; padding: 6px 10px; background: linear-gradient(90deg, #dbeafe 0%, transparent 100%); border-left: 4px solid #1e3a5f; border-radius: 4px; }
  .rpt-chart-scenario-title.scenario-cp { background: linear-gradient(90deg, #d1fae5 0%, transparent 100%); border-left-color: #16a34a; color: #065f46; }
  .rpt-chart-scenario-title.scenario-kp { background: linear-gradient(90deg, #fef3c7 0%, transparent 100%); border-left-color: #f59e0b; color: #92400e; }
  /* ★ BREAKEVEN */
  .rpt-breakeven-bar { height: 22px; border-radius: 11px; position: relative; margin: 8px 0 14px; border: 1px solid #e5e7eb; }
  .rpt-breakeven-bar .rpt-marker { position: absolute; top: -4px; transform: translateX(-50%); background: #16a34a; color: #fff; font-size: 10px; padding: 2px 8px; border-radius: 4px; font-weight: bold; white-space: nowrap; }
  .rpt-breakeven-bar .rpt-marker::after { content:''; position: absolute; left: 50%; top: 100%; margin-left: -3px; border: 3px solid transparent; border-top-color: #16a34a; }
  .rpt-breakeven-scale { display: flex; justify-content: space-between; font-size: 9px; color: #6b7280; padding: 0 2px; }
  .rpt-breakeven-tip { margin-top: 8px; font-size: 11px; color: #065f46; background: #ecfdf5; padding: 6px 10px; border-radius: 4px; }
  /* ★ PERSUASION */
  .rpt-persuasion h4.rpt-h4 { font-size: 13px; color: #1e3a5f; margin: 12px 0 6px; padding-bottom: 4px; border-bottom: 2px solid #fef3c7; }
  .rpt-persuasion ol.rpt-ol, .rpt-persuasion ul.rpt-ul { padding-left: 22px; margin: 4px 0 8px; }
  .rpt-persuasion ol.rpt-ol li, .rpt-persuasion ul.rpt-ul li { margin-bottom: 5px; line-height: 1.55; }
  .rpt-attractive-banner { color: #fff; padding: 12px 14px; border-radius: 6px; margin-bottom: 12px; text-align: center; }
  .rpt-attr-label { font-size: 11px; opacity: 0.9; }
  .rpt-attr-value { font-size: 18px; font-weight: bold; margin: 4px 0; letter-spacing: 1px; }
  .rpt-attr-sub { font-size: 11px; opacity: 0.95; }
  .rpt-compare-table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; font-size: 11px; }
  .rpt-compare-table th { background: #1e3a5f; color: #fff; padding: 6px; text-align: left; }
  .rpt-compare-table th.th-bank { background: #6b7280; }
  .rpt-compare-table th.th-solar { background: #16a34a; }
  .rpt-compare-table td { border: 1px solid #e5e7eb; padding: 5px 8px; }
  .rpt-compare-table tr:nth-child(even) td { background: #f9fafb; }
  .rpt-cta-box { background: linear-gradient(135deg, #fef3c7 0%, #fed7aa 100%); border-left: 4px solid #f59e0b; padding: 12px; margin-top: 12px; border-radius: 4px; text-align: center; font-size: 12px; line-height: 1.6; }
  .rpt-cta-box .rpt-phone { font-size: 20px; font-weight: bold; color: #dc2626; display: inline-block; margin: 4px 0; }
  .rpt-footer-note { margin-top: 12px; padding: 8px 12px; background: #fef3c7; border-left: 3px solid #f59e0b; font-size: 10px; color: #78350f; border-radius: 4px; }

  /* ============================================================
     ★ MODE-AWARE STYLES (kp / cp / compare)
     ============================================================ */
  /* Mode tag ở subtitle thông tin KH */
  .rpt-mode-tag { display: inline-block; padding: 2px 10px; border-radius: 12px; font-size: 10px; font-weight: bold; margin-left: 8px; vertical-align: middle; letter-spacing: 0.3px; }
  .rpt-mode-tag-kp { background: #fef3c7; color: #92400e; }
  .rpt-mode-tag-cp { background: #dbeafe; color: #1e40af; }
  .rpt-mode-tag-compare { background: #ede9fe; color: #6d28d9; }

  /* Bảng so sánh: cột màu phân biệt KP / CP */
  .rpt-compare-table th.rpt-col-kp { background: #f59e0b; }
  .rpt-compare-table th.rpt-col-cp { background: #1e40af; }
  .rpt-compare-table.rpt-compare-spec td:nth-child(2),
  .rpt-compare-table.rpt-compare-kpi td:nth-child(2) { background: #fffbeb; }
  .rpt-compare-table.rpt-compare-spec td:nth-child(3),
  .rpt-compare-table.rpt-compare-kpi td:nth-child(3) { background: #eff6ff; }
  .rpt-compare-table.rpt-compare-spec tr:nth-child(even) td:nth-child(2),
  .rpt-compare-table.rpt-compare-kpi tr:nth-child(even) td:nth-child(2) { background: #fef3c7; }
  .rpt-compare-table.rpt-compare-spec tr:nth-child(even) td:nth-child(3),
  .rpt-compare-table.rpt-compare-kpi tr:nth-child(even) td:nth-child(3) { background: #dbeafe; }
  .rpt-compare-table .rpt-row-invest td { font-size: 13px; padding: 8px 8px; border-top: 2px solid #1e3a5f; }
  .rpt-kpi-hint { font-size: 10px; color: #6b7280; font-weight: normal; }
  .rpt-winner-cp { color: #1e40af; background: #eff6ff !important; text-align: center; }
  .rpt-winner-kp { color: #92400e; background: #fffbeb !important; text-align: center; }
  .rpt-winner-tie { color: #6b7280; text-align: center; }
  .rpt-dim { color: #9ca3af; font-style: italic; }

  /* Verdict banner (mode='compare') */
  .rpt-verdict-banner { display: flex; align-items: center; gap: 14px; color: #fff; padding: 14px 18px; border-radius: 8px; margin-bottom: 14px; box-shadow: 0 2px 6px rgba(0,0,0,0.12); }
  .rpt-verdict-icon { font-size: 36px; line-height: 1; }
  .rpt-verdict-body { flex: 1; }
  .rpt-verdict-label { font-size: 11px; opacity: 0.9; text-transform: uppercase; letter-spacing: 0.5px; }
  .rpt-verdict-value { font-size: 22px; font-weight: bold; margin: 2px 0; letter-spacing: 1px; }
  .rpt-verdict-sub { font-size: 11px; opacity: 0.95; }
  .rpt-verdict-points li { margin-bottom: 8px; line-height: 1.6; }
  .rpt-decision-table th { background: #6d28d9; }
  .rpt-decision-table td { vertical-align: top; line-height: 1.5; }

  /* Side-by-side charts trong mode compare */
  .rpt-compare-charts { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 8px; }
  .rpt-compare-chart-block { border: 1px solid #e5e7eb; border-radius: 6px; overflow: hidden; }
  .rpt-compare-chart-head { padding: 6px 10px; color: #fff; font-weight: bold; font-size: 12px; }
  .rpt-compare-chart-head.rpt-col-kp { background: #f59e0b; }
  .rpt-compare-chart-head.rpt-col-cp { background: #1e40af; }
  .rpt-compare-chart-stats { display: flex; gap: 14px; padding: 6px 10px; background: #f9fafb; font-size: 11px; border-bottom: 1px solid #e5e7eb; }
  .rpt-compare-chart-stats span { color: #6b7280; }
  .rpt-compare-chart-stats strong { color: #1f2937; }
  .rpt-compare-chart-block svg { width: 100%; height: auto; }

  /* ★ Dashboard tiles */
  .rpt-section-dashboard .rpt-section-title { background: linear-gradient(135deg, #0f172a 0%, #1e3a5f 100%); }
  .rpt-dash-mode-tag { display: inline-block; font-size: 11px; color: #fff; padding: 2px 10px; border-radius: 12px; margin-left: 8px; letter-spacing: 0.3px; vertical-align: middle; font-weight: bold; }
  .rpt-dashboard-body { padding: 12px; }
  .rpt-dashboard-grid { gap: 12px; }
  .rpt-dashboard-grid-compact { gap: 8px; }
  .rpt-dash-tile { background: linear-gradient(180deg, #ffffff 0%, #f8fafc 100%); border: 2px solid #e5e7eb; border-radius: 10px; padding: 12px 10px; display: flex; flex-direction: column; gap: 8px; position: relative; overflow: hidden; }
  .rpt-dash-tile::before { content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px; background: var(--tile-color, #e5e7eb); }
  .rpt-dash-tile-payback   { --tile-color: #16a34a; }
  .rpt-dash-tile-gauge-roi { --tile-color: #3b82f6; }
  .rpt-dash-tile-gauge-irr { --tile-color: #8b5cf6; }
  .rpt-dash-tile-profit    { --tile-color: #f59e0b; }
  .rpt-dash-head { display: flex; align-items: center; gap: 6px; }
  .rpt-dash-icon { font-size: 18px; line-height: 1; }
  .rpt-dash-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.5px; color: #6b7280; font-weight: bold; }
  .rpt-dash-value-row { display: flex; align-items: baseline; gap: 4px; min-height: 32px; }
  .rpt-dash-value { font-size: 22px; font-weight: bold; color: #1e3a5f; line-height: 1.1; padding: 2px 4px; border-bottom: 2px dashed transparent; border-radius: 4px; }
  .rpt-dash-value:hover { background: #fef3c7; border-bottom-color: #f59e0b; }
  .rpt-dash-value:focus { outline: none; background: #fef3c7; border-bottom-color: #d97706; }
  .rpt-dash-bar-track { position: relative; height: 10px; background: #f3f4f6; border-radius: 999px; }
  .rpt-dash-bar-fill { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 999px; transition: width 0.4s ease; }
  .rpt-dash-bar-marker { position: absolute; top: -10px; transform: translateX(-50%); font-size: 11px; color: #16a34a; font-weight: bold; transition: left 0.4s ease; pointer-events: none; }
  .rpt-dash-scale, .rpt-dash-scale-gauge { display: flex; justify-content: space-between; font-size: 9px; color: #9ca3af; padding: 0 4px; margin-top: 2px; }
  .rpt-gauge-svg { width: 100%; height: 50px; display: block; }
  .rpt-dashboard-hint { background: #fef3c7; border-left: 3px solid #f59e0b; border-radius: 4px; padding: 8px 12px; font-size: 11px; color: #78350f; line-height: 1.5; margin-top: 8px; }
  .rpt-dashboard-side { margin-bottom: 12px; border: 2px solid #e5e7eb; border-radius: 8px; overflow: hidden; }
  .rpt-dashboard-side-head { padding: 6px 12px; color: #fff; font-size: 12px; font-weight: bold; }
  .rpt-dashboard-compare .rpt-dashboard-grid-compact { padding: 10px; }
  .rpt-dashboard-compare .rpt-dash-tile { padding: 10px 8px; gap: 6px; }
  .rpt-dashboard-compare .rpt-dash-value { font-size: 18px; }
  .rpt-dashboard-compare .rpt-gauge-svg { height: 42px; }

  /* Responsive */
  @media (max-width: 768px) {
    .rpt-sys-row { grid-template-columns: repeat(2, 1fr); }
    .rpt-chart-stats { grid-template-columns: repeat(2, 1fr); }
    .rpt-grid-3, .rpt-grid-4 { grid-template-columns: 1fr 1fr; }
    .rpt-compare-charts { grid-template-columns: 1fr; }
    .rpt-verdict-banner { flex-direction: column; text-align: center; }
    .rpt-dash-value { font-size: 18px; }
  }
`;

function exportPdfReport(data, mode) {
  const w = window.open('', '_blank', 'width=900,height=1100');
  if (!w) {
    showToast('⚠️ Popup bị chặn. Vui lòng cho phép popup từ site này để xuất PDF.', 'warn', 5000);
    return;
  }
  const d = data || {};
  const content = generateReportContent(d, mode);
  const modeTitle = {
    'kp':      'Báo cáo phân tích — Hệ KHÔNG pin lưu',
    'cp':      'Báo cáo phân tích — Hệ CÓ pin lưu',
    'compare': 'Báo cáo phân tích — So sánh 2 phương án'
  }[content.mode] || 'Báo cáo phân tích đầu tư Điện mặt trời';

  const html = `<!DOCTYPE html>
<html lang="vi"><head>
<meta charset="UTF-8"><title>${modeTitle}</title>
<style>
  @page { size: A4 portrait; margin: 12mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  ${REPORT_CSS}
  .actions { text-align: center; margin: 18px 0; }
  .btn-print { background: linear-gradient(135deg,#16a34a,#065f46); color:#fff; border:none; padding: 12px 28px; border-radius: 8px; font-weight: bold; font-size: 14px; cursor: pointer; margin: 0 6px; }
  .btn-close { background: #6b7280; color:#fff; border:none; padding: 12px 20px; border-radius: 8px; font-weight: bold; font-size: 14px; cursor: pointer; margin: 0 6px; }
  @media print { .actions { display: none !important; } body { padding: 0; } }
</style>
</head><body>

<div class="rpt-header">
  <div>
    <h1>☀️ ${modeTitle}</h1>
    <div class="subtitle">${d.title || 'Công cụ phân tích hiệu quả đầu tư điện NLMT'}</div>
  </div>
  <div class="rpt-meta">
    <strong>Ngày lập:</strong>
    <span>${content.today}</span>
    <strong style="margin-top:4px;">Hotline/Zalo:</strong>
    <span>0949 117 989 (24/7)</span>
  </div>
</div>

${content.customerInfoHtml}
${content.dashboardHtml || ''}
${content.systemHtml}
${content.savingsHtml}
${content.kpiHtml}
${content.breakevenHtml}
${content.chartHtml || ''}
${content.persuasionHtml}
${content.footerHtml}

<div class="actions">
  <button class="btn-print" onclick="window.print();">🖨️ In / Lưu PDF (Ctrl+P)</button>
  <button class="btn-close" onclick="window.close();">✕ Đóng</button>
</div>

</body></html>`;
  w.document.write(html);
  w.document.close();
  showToast('✅ Báo cáo đã mở. Nhấn <strong>Ctrl+P</strong> (hoặc nút In) để lưu thành PDF.', 'success', 5000);
}

// ============================================================
// RENDER REPORT INTO EDITABLE SECTION 11
// ★ Hỗ trợ 3 chế độ template (kp / cp / compare):
//   - User chọn template ở toolbar phía trên
//   - Mỗi template có localStorage riêng (rpt_editable_html_<mode>)
//     để chỉnh sửa ở template này không ảnh hưởng template khác
// ============================================================
function renderEditableReport(container, data, mode) {
  if (!container) return;
  const d = data || {};

  // Mode được chọn — ưu tiên: tham số > localStorage > 'cp' (mặc định)
  let activeMode = mode;
  if (!activeMode) {
    try { activeMode = localStorage.getItem('rpt_editable_mode') || 'cp'; } catch(e) { activeMode = 'cp'; }
  }
  if (activeMode !== 'kp' && activeMode !== 'cp' && activeMode !== 'compare') activeMode = 'cp';

  // Lưu data + mode vào container để các handler dùng lại
  container._reportData = d;
  container._reportMode = activeMode;

  const content = generateReportContent(d, activeMode);

  // ====== TEMPLATE SELECTOR (toolbar phía trên) ======
  const tmplBtn = (mode, icon, label, sublabel) => {
    const isActive = (activeMode === mode);
    return `<button type="button" class="rpt-tmpl-btn ${isActive ? 'rpt-tmpl-btn-active' : ''}"
      data-mode="${mode}"
      onclick="window._switchReportMode && window._switchReportMode('${mode}')">
      <div class="rpt-tmpl-icon">${icon}</div>
      <div class="rpt-tmpl-label">${label}</div>
      <div class="rpt-tmpl-sub">${sublabel}</div>
    </button>`;
  };

  const titleByMode = {
    'kp': 'Báo cáo phân tích – Hệ KHÔNG pin lưu',
    'cp': 'Báo cáo phân tích – Hệ CÓ pin lưu',
    'compare': 'Báo cáo phân tích – So sánh 2 phương án'
  };

  container.innerHTML = `
<div class="rpt-tmpl-selector">
  <div class="rpt-tmpl-selector-title">📄 <strong>Chọn mẫu báo cáo</strong> — Mỗi mẫu có thể chỉnh sửa độc lập</div>
  <div class="rpt-tmpl-selector-grid">
    ${tmplBtn('kp',      '⚡',  'Chỉ hệ KHÔNG pin', 'Báo cáo gọn, vốn thấp, hoàn vốn nhanh')}
    ${tmplBtn('cp',      '🔋',  'Chỉ hệ CÓ pin',    'Báo cáo đầy đủ + pin lưu trữ + tự chủ')}
    ${tmplBtn('compare', '⚖️',  'So sánh 2 hệ',     'Side-by-side + kết luận phương án tối ưu')}
  </div>
</div>

<div class="rpt-editable-toolbar">
  <button class="btn-rpt-action btn-rpt-print" onclick="window._printEditableReport && window._printEditableReport()">🖨️ In báo cáo này</button>
  <button class="btn-rpt-action btn-rpt-reset" onclick="window._resetEditableReport && window._resetEditableReport()">🔄 Khôi phục mặc định</button>
  <span class="rpt-editable-hint">💡 <strong>Bấm vào bất kỳ phần nào</strong> để chỉnh sửa nội dung trước khi in. Tự động lưu vào trình duyệt.</span>
</div>

<div class="rpt-editable-canvas" id="rpt-editable-canvas" data-mode="${activeMode}" contenteditable="true" spellcheck="false">
  <div class="rpt-header">
    <div>
      <h1>☀️ ${titleByMode[activeMode]}</h1>
      <div class="subtitle">${d.title || 'Công cụ phân tích hiệu quả đầu tư điện NLMT'}</div>
    </div>
    <div class="rpt-meta">
      <strong>Ngày lập:</strong> <span>${content.today}</span><br>
      <strong>Hotline/Zalo:</strong> <span>0949 117 989 (24/7)</span>
    </div>
  </div>

  ${content.customerInfoHtml}
  ${content.dashboardHtml || ''}
  ${content.systemHtml}
  ${content.savingsHtml}
  ${content.kpiHtml}
  ${content.breakevenHtml}
  ${content.chartHtml || ''}
  ${content.persuasionHtml}
  ${content.footerHtml}
</div>
`;

  // ====== ★ DASHBOARD LIVE BINDINGS — text edits → visual updates ======
  // Sau khi DOM render xong, gắn input listener để mỗi khi user chỉnh giá trị
  // trong tile dashboard (data-bind-input), cập nhật visual tương ứng (gauge/bar)
  // bên trong cùng tile đó. Cursor không bị reset vì ta không động đến phần text.
  const setupDashboardBindings = (root) => {
    if (!root) return;
    const handler = (e) => {
      const inputEl = e.target.closest && e.target.closest('[data-bind-input]');
      if (!inputEl) return;
      const tile = inputEl.closest('.rpt-dash-tile');
      if (!tile) return;
      const kind = tile.dataset.tileKind;
      const life = parseFloat(tile.dataset.tileLife) || 30;
      const scaleMax = parseFloat(tile.dataset.tileScaleMax) || 50;
      // Parse số từ text user vừa edit (xử lý đa định dạng: "5", "5 năm", "1.5 tỷ", "18%", "1,500,000")
      const raw = (inputEl.textContent || '').trim();
      const num = parseLocalizedNumber(raw.replace(/[^\d.,\-]/g, ''));

      if (kind === 'payback') {
        const fillPct = (num > 0 && num <= life) ? Math.min(100, (num / life) * 100) : 0;
        const fill = tile.querySelector('[data-bind-visual="bar-fill"]');
        const marker = tile.querySelector('[data-bind-visual="bar-marker"]');
        if (fill)   fill.style.width = fillPct + '%';
        if (marker) marker.style.left = fillPct + '%';
      } else if (kind === 'gauge-roi' || kind === 'gauge-irr') {
        // num đang ở dạng "18" hoặc "0.18" (nếu user đã edit thành 0.18 thì coi là 18%)
        const valuePct = (num >= 0 && num <= 1) ? num * 100 : num;  // smart: 0.18 → 18, 18 → 18
        const fillPct = Math.min(100, Math.max(0, (valuePct / scaleMax) * 100));
        const arcPath = tile.querySelector('[data-bind-visual="gauge-arc"]');
        if (arcPath) {
          const arcLen = parseFloat(arcPath.parentNode.dataset.arcLen) || (Math.PI * 40);
          const dashOffset = arcLen * (1 - fillPct / 100);
          arcPath.setAttribute('stroke-dashoffset', dashOffset.toFixed(2));
        }
      } else if (kind === 'profit') {
        // num là "1.22" (tỷ), hoặc "1.22 tỷ", hoặc "1220000000", hoặc "1.22 triệu"...
        // Heuristic: nếu raw text có "tỷ" → đã là tỷ; nếu có "triệu" → /1000; nếu là số lớn (>1M) → /1e9
        let valueBn = num;
        if (/triệu/i.test(raw))      valueBn = num / 1000;
        else if (/tỷ/i.test(raw))    valueBn = num;
        else if (num > 1e6)          valueBn = num / 1e9;
        else                         valueBn = num;  // assume already in billion
        const fillPct = Math.min(100, Math.max(0, (valueBn / scaleMax) * 100));
        const fill = tile.querySelector('[data-bind-visual="bar-fill"]');
        if (fill) fill.style.width = fillPct + '%';
      }
    };
    root.addEventListener('input', handler);
    // Backup: also listen for blur to catch paste/clear without input event
    root.addEventListener('blur', handler, true);
  };
  setupDashboardBindings(container.querySelector('#rpt-editable-canvas'));

  // ====== Switch mode handler ======
  window._switchReportMode = function(newMode) {
    if (newMode !== 'kp' && newMode !== 'cp' && newMode !== 'compare') return;
    if (newMode === container._reportMode) return;  // không đổi nếu đã active
    try { localStorage.setItem('rpt_editable_mode', newMode); } catch(e) {}
    renderEditableReport(container, container._reportData, newMode);
    showToast('🔄 Đã chuyển sang mẫu: <strong>' + (titleByMode[newMode] || newMode) + '</strong>', 'success', 3000);
  };

  // ====== Print handler ======
  const popupTitle = titleByMode[activeMode] || 'Báo cáo đầu tư ĐMT';
  window._printEditableReport = function() {
    const canvas = document.getElementById('rpt-editable-canvas');
    if (!canvas) return;
    const w = window.open('', '_blank', 'width=900,height=1100');
    if (!w) {
      showToast('⚠️ Popup bị chặn. Vui lòng cho phép popup.', 'warn', 4000);
      return;
    }
    w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>${popupTitle}</title>
<style>@page { size: A4 portrait; margin: 12mm; } * { box-sizing: border-box; margin: 0; padding: 0; }
${REPORT_CSS}
.actions { text-align: center; margin: 18px 0; }
.btn-print { background: linear-gradient(135deg,#16a34a,#065f46); color:#fff; border:none; padding: 12px 28px; border-radius: 8px; font-weight: bold; font-size: 14px; cursor: pointer; margin: 0 6px; }
.btn-close { background: #6b7280; color:#fff; border:none; padding: 12px 20px; border-radius: 8px; font-weight: bold; font-size: 14px; cursor: pointer; margin: 0 6px; }
@media print { .actions { display: none !important; } body { padding: 0; } }
</style></head><body>${canvas.innerHTML}
<div class="actions"><button class="btn-print" onclick="window.print();">🖨️ In / Lưu PDF (Ctrl+P)</button>
<button class="btn-close" onclick="window.close();">✕ Đóng</button></div>
</body></html>`);
    w.document.close();
    showToast('✅ Báo cáo đã mở. Nhấn Ctrl+P để lưu PDF.', 'success', 4000);
  };

  // ====== Reset handler — chỉ reset template hiện tại ======
  window._resetEditableReport = function() {
    if (confirm('Khôi phục lại nội dung mẫu "' + titleByMode[activeMode] + '"?\nMọi chỉnh sửa của mẫu này sẽ bị mất.\n(Các mẫu khác KHÔNG bị ảnh hưởng)')) {
      // ★ Xoá cả 2 phiên bản (v1 cũ + v2 mới) để đảm bảo reset sạch sẽ
      try { localStorage.removeItem('rpt_editable_html_' + activeMode); } catch(e) {}
      try { localStorage.removeItem('rpt_editable_html_v2_' + activeMode); } catch(e) {}
      renderEditableReport(container, container._reportData, activeMode);
    }
  };

  // ====== Auto-save: mỗi template có localStorage riêng ======
  // ★ STORAGE KEY VERSIONING (v2 — UI 2026):
  //   Bump prefix từ 'rpt_editable_html_<mode>' → 'rpt_editable_html_v2_<mode>'
  //   để user đã chỉnh sửa template cũ tự động thấy template mới với
  //   nội dung Cam kết update (theo Nghị định 58/2025/NĐ-CP).
  //   Old cache (key cũ) bị orphan và tự cleanup theo time.
  const canvas = container.querySelector('#rpt-editable-canvas');
  if (canvas) {
    const storageKey = 'rpt_editable_html_v2_' + activeMode;
    // Restore content riêng cho mode này (nếu có)
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved && saved.length > 200) {
        canvas.innerHTML = saved;
      }
    } catch(e) {}
    let saveTimer = null;
    canvas.addEventListener('input', () => {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        try { localStorage.setItem(storageKey, canvas.innerHTML); } catch(e) {}
      }, 800);
    });
  }
}

// ============================================================
// ★ RENDER DOWNSIZING ANALYSIS — Section 6C
// ============================================================
function renderDownsizingAnalysis(container, analysis, finalPkg, tierImpact) {
  if (!container) return;
  if (!analysis) {
    container.innerHTML = '<div class="ds-empty">📋 Nhập <strong>AC mới</strong> hoặc <strong>DC mới</strong> bên trên để xem phân tích so sánh với gói Final.</div>';
    return;
  }

  const fmtPct = (v) => (v * 100).toFixed(1) + '%';
  const fmtPctSigned = (v) => (v >= 0 ? '+' : '') + (v * 100).toFixed(1) + '%';
  const fmtMargin = (v) => {
    if (!isFinite(v) || isNaN(v)) return '—';
    if (v >= 999) return '♾️';
    return v.toFixed(2) + 'đ';
  };

  // ===== HEADER: Banner đánh giá + chỉ số biên =====
  let html = `
<div class="ds-banner" style="background: linear-gradient(135deg, ${analysis.color} 0%, ${analysis.color}dd 100%);">
  <div class="ds-banner-icon">${analysis.icon}</div>
  <div class="ds-banner-body">
    <div class="ds-banner-label">Khuyến nghị: <strong>${analysis.label}</strong></div>
    <div class="ds-banner-eta">Hiệu quả biên η = <strong>${fmtMargin(analysis.marginalEff)}</strong> tiết kiệm vốn / 1đ tiết kiệm tiền mất</div>
    <div class="ds-banner-advice">${analysis.advice}</div>
  </div>
</div>`;

  // ===== 5 CHỈ SỐ Δ =====
  const dKwhClass = analysis.delta.kwh < -0.0001 ? 'neg' : (analysis.delta.kwh > 0.0001 ? 'pos' : 'neu');
  const dSavClass = analysis.delta.savings < -0.0001 ? 'neg' : (analysis.delta.savings > 0.0001 ? 'pos' : 'neu');
  const dInvClass = analysis.delta.invest < -0.0001 ? 'pos' : (analysis.delta.invest > 0.0001 ? 'neg' : 'neu');
  const dCovClass = analysis.delta.coverage < -0.001 ? 'neg' : (analysis.delta.coverage > 0.001 ? 'pos' : 'neu');
  const paybackImproveText = analysis.delta.payback > 0
    ? '−' + analysis.delta.payback.toFixed(2) + ' năm (rút ngắn) ✅'
    : (analysis.delta.payback < 0
        ? '+' + (-analysis.delta.payback).toFixed(2) + ' năm (kéo dài) ❌'
        : '0 năm');
  const dPayClass = analysis.delta.payback > 0 ? 'pos' : (analysis.delta.payback < 0 ? 'neg' : 'neu');

  html += `
<div class="ds-metrics">
  <div class="ds-metric">
    <div class="ds-metric-label">① Δ Sản lượng kWh/năm</div>
    <div class="ds-metric-val ${dKwhClass}">${fmtPctSigned(analysis.delta.kwh)}</div>
    <div class="ds-metric-sub">${analysis.delta.kwhAbs >= 0 ? '+' : ''}${fmtNum(analysis.delta.kwhAbs, 0)} kWh/năm (linear với DC)</div>
  </div>
  <div class="ds-metric ds-metric-primary">
    <div class="ds-metric-label">② Δ Tiền tiết kiệm/năm ⭐</div>
    <div class="ds-metric-val ${dSavClass}">${fmtPctSigned(analysis.delta.savings)}</div>
    <div class="ds-metric-sub">${analysis.delta.savingsAbs >= 0 ? '+' : ''}${fmtVND(analysis.delta.savingsAbs)}/năm (phi tuyến)</div>
  </div>
  <div class="ds-metric">
    <div class="ds-metric-label">③ Δ % Phủ hoá đơn</div>
    <div class="ds-metric-val ${dCovClass}">${fmtPct(analysis.delta.coverageFinal)} → ${fmtPct(analysis.delta.coverageNew)}</div>
    <div class="ds-metric-sub">Δ ${fmtPctSigned(analysis.delta.coverage)}</div>
  </div>
  <div class="ds-metric">
    <div class="ds-metric-label">④ Δ Vốn đầu tư</div>
    <div class="ds-metric-val ${dInvClass}">${fmtPctSigned(analysis.delta.invest)}</div>
    <div class="ds-metric-sub">${analysis.delta.investAbs >= 0 ? '+' : ''}${fmtVND(analysis.delta.investAbs)}</div>
  </div>
  <div class="ds-metric">
    <div class="ds-metric-label">⑤ Δ Payback</div>
    <div class="ds-metric-val ${dPayClass}">${paybackImproveText}</div>
    <div class="ds-metric-sub">Mới: ${analysis.new.payback.toFixed(2)} năm</div>
  </div>
</div>`;

  // ===== SO SÁNH 2 GÓI =====
  html += `
<div class="ds-compare">
  <table class="ds-compare-table">
    <thead>
      <tr>
        <th>Chỉ số</th>
        <th class="th-final">Gói Final (gốc)</th>
        <th class="th-new">Gói Mới (downsizing)</th>
        <th class="th-delta">Chênh lệch</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>Công suất AC</td>
        <td>${fmtNum(finalPkg.ac, 1)} kW</td>
        <td><strong>${fmtNum(analysis.new.ac, 1)} kW</strong></td>
        <td>${fmtNum(analysis.new.ac - finalPkg.ac, 1)} kW</td>
      </tr>
      <tr>
        <td>Công suất DC</td>
        <td>${fmtNum(finalPkg.dc, 2)} kWp</td>
        <td><strong>${fmtNum(analysis.new.dc, 2)} kWp</strong></td>
        <td>${fmtNum(analysis.new.dc - finalPkg.dc, 2)} kWp</td>
      </tr>
      <tr>
        <td>Pin lưu trữ</td>
        <td>${fmtNum(finalPkg.pin || 0, 1)} kWh</td>
        <td><strong>${fmtNum(analysis.new.pin || 0, 1)} kWh</strong></td>
        <td>${fmtNum((analysis.new.pin || 0) - (finalPkg.pin || 0), 1)} kWh</td>
      </tr>
      <tr>
        <td>Sản lượng/năm</td>
        <td>${fmtNum(finalPkg.slYear, 0)} kWh</td>
        <td><strong>${fmtNum(analysis.new.slYear, 0)} kWh</strong></td>
        <td class="${dKwhClass}">${fmtPctSigned(analysis.delta.kwh)}</td>
      </tr>
      <tr>
        <td>Tiết kiệm/năm</td>
        <td>${fmtVND(finalPkg.savingsYear)}</td>
        <td><strong>${fmtVND(analysis.new.savingsYear)}</strong></td>
        <td class="${dSavClass}">${fmtPctSigned(analysis.delta.savings)}</td>
      </tr>
      <tr>
        <td>Vốn đầu tư</td>
        <td>${fmtVND(finalPkg.invest)}</td>
        <td><strong>${fmtVND(analysis.new.invest)}</strong></td>
        <td class="${dInvClass}">${fmtPctSigned(analysis.delta.invest)}</td>
      </tr>
      <tr>
        <td>Payback (đơn giản)</td>
        <td>${(finalPkg.invest / finalPkg.savingsYear).toFixed(2)} năm</td>
        <td><strong>${analysis.new.payback.toFixed(2)} năm</strong></td>
        <td class="${dPayClass}">${paybackImproveText}</td>
      </tr>
    </tbody>
  </table>
</div>`;

  // ===== SWEET SPOT =====
  if (analysis.sweetSpot.dc > 0) {
    const ratioToFinal = finalPkg.dc > 0 ? analysis.sweetSpot.dc / finalPkg.dc : 0;
    const ratioToNew = analysis.new.dc > 0 ? analysis.sweetSpot.dc / analysis.new.dc : 0;
    let sweetMsg = '';
    if (analysis.new.dc > analysis.sweetSpot.dc * 1.05) {
      sweetMsg = '💡 Gói Mới <strong>vẫn lớn hơn sweet spot</strong> — có thể giảm tiếp về sweet spot mà ít mất tiết kiệm.';
    } else if (analysis.new.dc < analysis.sweetSpot.dc * 0.95) {
      sweetMsg = '⚠️ Gói Mới <strong>nhỏ hơn sweet spot</strong> — vùng đỏ, cắt thêm sẽ mất nhiều tiết kiệm.';
    } else {
      sweetMsg = '🎯 Gói Mới <strong>đang chính xác tại sweet spot</strong> — kích cỡ tối ưu về toán học.';
    }
    html += `
<div class="ds-sweetspot">
  <div class="ds-sweetspot-title">📐 Sweet Spot (DC tối ưu toán học)</div>
  <div class="ds-sweetspot-body">
    <div class="ds-ss-row">
      <span class="ds-ss-label">DC sweet spot:</span>
      <strong>${fmtNum(analysis.sweetSpot.dc, 2)} kWp</strong>
      <span class="ds-ss-hint">(${analysis.sweetSpot.note})</span>
    </div>
    <div class="ds-ss-row">
      <span class="ds-ss-label">So với gói Final (${fmtNum(finalPkg.dc, 2)} kWp):</span>
      <strong>${(ratioToFinal*100).toFixed(0)}%</strong>
    </div>
    <div class="ds-ss-row">
      <span class="ds-ss-label">So với gói Mới (${fmtNum(analysis.new.dc, 2)} kWp):</span>
      <strong>${(ratioToNew*100).toFixed(0)}%</strong>
    </div>
    <div class="ds-ss-msg">${sweetMsg}</div>
  </div>
</div>`;
  }

  // ===== TIER IMPACT TABLE (chỉ cho 1pha) =====
  if (analysis.isTier && tierImpact && tierImpact.length > 0) {
    html += `
<div class="ds-tier-impact">
  <div class="ds-ti-title">📊 Phân tích cấu trúc bậc bị tác động</div>
  <table class="ds-ti-table">
    <thead>
      <tr>
        <th>Bậc</th>
        <th>Đơn giá</th>
        <th>Hộ dùng</th>
        <th>Final cắt</th>
        <th>Mới cắt</th>
        <th>Trạng thái</th>
      </tr>
    </thead>
    <tbody>`;
    for (const ti of tierImpact) {
      html += `
      <tr>
        <td>${ti.tier}</td>
        <td>${fmtNum(ti.price, 0)}đ</td>
        <td>${fmtNum(ti.segKwh, 0)} kWh</td>
        <td>${fmtNum(ti.before, 0)} kWh</td>
        <td><strong>${fmtNum(ti.after, 0)} kWh</strong></td>
        <td style="color: ${ti.statusColor}; font-weight: bold;">${ti.statusLabel}</td>
      </tr>`;
    }
    html += `
    </tbody>
  </table>
  <div class="ds-ti-note">
    💡 Solar luôn cắt từ <strong>Bậc cao nhất xuống thấp</strong>. Khi giảm DC, bậc thấp bị mất trước,
    bậc cao (đắt nhất) được bảo toàn lâu nhất. Đây là lý do giảm 30% DC chỉ mất ~10-15% tiết kiệm.
  </div>
</div>`;
  }

  // ===== ★ TIME IMPACT TABLE (chỉ cho 3pha, khi có ctx khung giờ) =====
  if (!analysis.isTier && tierImpact && tierImpact.length > 0) {
    html += `
<div class="ds-tier-impact">
  <div class="ds-ti-title">⏰ Phân tích khung giờ bị tác động (chuẩn quốc tế)</div>
  <table class="ds-ti-table">
    <thead>
      <tr>
        <th>Khung giờ</th>
        <th>Đơn giá (có VAT)</th>
        <th>Hộ dùng</th>
        <th>Final cắt</th>
        <th>Mới cắt</th>
        <th>Trạng thái</th>
      </tr>
    </thead>
    <tbody>`;
    for (const ti of tierImpact) {
      html += `
      <tr>
        <td>${ti.timeSlot}</td>
        <td>${fmtNum(ti.price, 0)}đ</td>
        <td>${fmtNum(ti.segKwh, 0)} kWh</td>
        <td>${fmtNum(ti.before, 0)} kWh</td>
        <td><strong>${fmtNum(ti.after, 0)} kWh</strong></td>
        <td style="color: ${ti.statusColor}; font-weight: bold;">${ti.statusLabel}</td>
      </tr>`;
    }
    html += `
    </tbody>
  </table>
  <div class="ds-ti-note">
    💡 Solar 3pha cắt theo nguyên lý <strong>chuẩn quốc tế (NREL/PVsyst)</strong>:
    <strong>CĐ trước</strong> (giá đắt nhất, trùng giờ nắng 9h30-11h30) → <strong>BT</strong> (phần lớn trùng nắng) →
    <strong>TĐ chỉ qua pin</strong> (đêm không có nắng). Khi giảm DC: BT mất trước, CĐ giữ lâu nhất → tiết kiệm/đồng vốn vẫn cao.
  </div>
</div>`;
  }

  container.innerHTML = html;
}
