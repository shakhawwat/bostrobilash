const fs = require('fs');
const path = require('path');
const Settings = require('../models/Settings');

/**
 * Generate clean printable HTML Order Memo with bilingual support (bn/en)
 */
exports.generateOrderMemoHtml = async (order, lang = 'bn') => {
  const isEn = lang === 'en';
  const settings = await Settings.findOne().lean();

  const storeName = isEn ? (settings?.storeNameEn || 'Bostrobilash') : (settings?.storeName || 'বস্ত্রবিলাস');
  const storePhone = settings?.contactPhone || settings?.supportPhone || '+8801791819719';
  const storeEmail = settings?.contactEmail || settings?.supportEmail || 'hello@bostrobilash.online';
  const storeAddress = settings?.address || (isEn ? 'Dhaka, Bangladesh' : 'ঢাকা, বাংলাদেশ');
  const tagline = isEn ? 'Luxury in Every Thread' : 'আভিজাত্যের প্রতিটি বুনন';

  let logoSrc = '/brand/logo.png';
  try {
    const candidatePaths = [
      path.resolve(__dirname, '../../public/brand/logo.png'),
      path.resolve(__dirname, '../../../frontend/public/brand/logo.png'),
      path.resolve(__dirname, '../public/brand/logo.png'),
      path.resolve(process.cwd(), 'public/brand/logo.png'),
      path.resolve(process.cwd(), 'backend/public/brand/logo.png'),
      path.resolve(process.cwd(), 'frontend/public/brand/logo.png')
    ];
    const foundPath = candidatePaths.find(p => fs.existsSync(p));
    if (foundPath) {
      const b64 = fs.readFileSync(foundPath).toString('base64');
      logoSrc = `data:image/png;base64,${b64}`;
    }
  } catch (err) {}

  const formatBdt = (poisha) => ((poisha || 0) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });

  const STATUS_LABELS_BN = {
    pending: 'অর্ডার গ্রহণ করা হয়েছে',
    confirmed: 'অর্ডার নিশ্চিত হয়েছে',
    processing: 'প্রস্তুত করা হচ্ছে',
    packed: 'প্যাকেজিং সম্পন্ন',
    shipped: 'কুরিয়ারে পাঠানো হয়েছে',
    delivered: 'ডেলিভারি সম্পন্ন',
    cancelled: 'অর্ডার বাতিল',
    returned: 'পণ্য ফেরত এসেছে'
  };

  const STATUS_LABELS_EN = {
    pending: 'Order Placed (Pending)',
    confirmed: 'Order Confirmed',
    processing: 'Processing',
    packed: 'Packed',
    shipped: 'Shipped',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
    returned: 'Returned'
  };

  const statusLabel = isEn
    ? (STATUS_LABELS_EN[order.orderStatus] || order.orderStatus)
    : (STATUS_LABELS_BN[order.orderStatus] || order.orderStatus);

  const paymentStatusLabel = isEn
    ? (order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid (Pay on Delivery)')
    : (order.paymentStatus === 'paid' ? 'পরিশোধিত' : 'অপরিশোধিত');

  const orderDate = new Date(order.createdAt).toLocaleDateString(isEn ? 'en-US' : 'bn-BD', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return `<!DOCTYPE html>
<html lang="${isEn ? 'en' : 'bn'}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${isEn ? 'Order Memo' : 'অর্ডার মেমো'} - ${order.memoNumber || order.orderNumber}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4;
      margin: 12mm 15mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Hind Siliguri', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      color: #1a1a1a;
      background: #fff;
      margin: 0;
      padding: 20px;
      font-size: 13.5px;
      line-height: 1.5;
    }
    .memo-container {
      max-width: 800px;
      margin: 0 auto;
      background: #fff;
      border: 1px solid #eaeaea;
      padding: 30px;
      border-radius: 6px;
    }
    .memo-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #650D23;
      padding-bottom: 16px;
      margin-bottom: 20px;
    }
    .brand-section {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .brand-logo {
      width: 60px;
      height: 60px;
      object-fit: contain;
    }
    .brand-title {
      font-size: 24px;
      font-weight: 700;
      color: #650D23;
      margin: 0;
      line-height: 1.1;
    }
    .brand-tagline {
      font-size: 12px;
      color: #C49B55;
      font-weight: 600;
      margin-top: 2px;
    }
    .memo-title-block {
      text-align: right;
    }
    .memo-heading {
      font-size: 18px;
      font-weight: 700;
      color: #650D23;
      margin: 0;
    }
    .gold-divider {
      height: 2px;
      background: linear-gradient(90deg, #C49B55 0%, rgba(196,155,85,0.2) 100%);
      margin: 4px 0 10px auto;
      width: 140px;
    }
    .meta-text {
      font-size: 12px;
      color: #555;
      line-height: 1.4;
    }
    .info-grid {
      display: flex;
      justify-content: space-between;
      margin-bottom: 22px;
      gap: 20px;
    }
    .info-col {
      width: 48%;
      background: #FAF8F5;
      padding: 12px 16px;
      border-radius: 6px;
      border-left: 3px solid #650D23;
    }
    .info-col-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      color: #650D23;
      margin-bottom: 6px;
      letter-spacing: 0.5px;
    }
    .info-content {
      font-size: 13px;
    }
    .badge-status {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 600;
      background: #e9ecef;
      color: #333;
    }
    .badge-cod {
      background: #fff2d2;
      color: #650D23;
      font-weight: 700;
    }
    table.product-table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    table.product-table th {
      background: #FAF8F5;
      color: #650D23;
      font-weight: 700;
      font-size: 12.5px;
      padding: 10px 12px;
      border-bottom: 1.5px solid #ddd;
      text-align: left;
    }
    table.product-table td {
      padding: 10px 12px;
      border-bottom: 1px solid #eee;
      font-size: 13px;
      vertical-align: middle;
    }
    .text-end { text-align: right; }
    .text-center { text-align: center; }
    .totals-wrapper {
      display: flex;
      justify-content: flex-end;
      margin-bottom: 24px;
    }
    .totals-table {
      width: 45%;
      border-collapse: collapse;
    }
    .totals-table td {
      padding: 5px 8px;
      font-size: 13px;
    }
    .totals-table tr.grand-total {
      border-top: 2px solid #650D23;
      border-bottom: 2px solid #650D23;
      font-size: 15px;
      font-weight: 700;
      color: #650D23;
    }
    .totals-table tr.grand-total td {
      padding: 8px 8px;
    }
    .memo-footer {
      border-top: 1px dashed #ccc;
      padding-top: 16px;
      text-align: center;
      font-size: 12px;
      color: #666;
      line-height: 1.6;
    }
    .no-print-bar {
      max-width: 800px;
      margin: 0 auto 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: #FAF8F5;
      padding: 10px 16px;
      border-radius: 6px;
      border: 1px solid #ddd;
    }
    .print-btn {
      background: #650D23;
      color: #fff;
      border: none;
      padding: 8px 18px;
      border-radius: 4px;
      font-weight: 600;
      cursor: pointer;
      font-family: inherit;
    }
    .print-btn:hover {
      background: #500a1c;
    }
    @media print {
      body { padding: 0; background: #fff; }
      .memo-container { border: none; padding: 0; max-width: 100%; }
      .no-print-bar { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="no-print-bar">
    <div>
      <strong>${isEn ? 'Bostrobilash Order Memo' : 'বস্ত্রবিলাস অর্ডার মেমো'}</strong>
      <span style="font-size: 12px; color: #777; margin-left: 8px;">(${isEn ? 'Print browser or Save as PDF' : 'ব্রাউজার প্রিন্ট অথবা Save as PDF করুন'})</span>
    </div>
    <button class="print-btn" onclick="window.print()">${isEn ? 'Print Memo / Save PDF' : 'মেমো প্রিন্ট / PDF সংরক্ষণ'}</button>
  </div>
  <script>
    window.addEventListener('load', function() {
      if (window.location.search.includes('print=true')) {
        setTimeout(function() { window.print(); }, 300);
      }
    });
  </script>

  <div class="memo-container">
    <div class="memo-header">
      <div class="brand-section">
        <img src="${logoSrc}" alt="Logo" class="brand-logo">
        <div>
          <h1 class="brand-title">${storeName}</h1>
          <div class="brand-tagline">${tagline}</div>
          <div style="font-size: 11.5px; color: #666; margin-top: 3px;">
            ${isEn ? 'Phone' : 'ফোন'}: ${storePhone} | ${isEn ? 'WhatsApp' : 'হোয়াটসঅ্যাপ'}: +8801791819719 | ${isEn ? 'Email' : 'ইমেইল'}: ${storeEmail}
          </div>
        </div>
      </div>
      <div class="memo-title-block">
        <div class="memo-heading">${isEn ? 'Order Confirmation Memo' : 'অর্ডার কনফার্মেশন মেমো'}</div>
        <div class="gold-divider"></div>
        <div class="meta-text">
          ${isEn ? 'Memo No: ' : 'মেমো নং: '}<strong style="color: #650D23;">${order.memoNumber || 'BB-M-' + order.orderNumber}</strong><br>
          ${isEn ? 'Order No: ' : 'অর্ডার নং: '}<strong>${order.orderNumber}</strong><br>
          ${isEn ? 'Date: ' : 'তারিখ: '}${orderDate}
        </div>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-col">
        <div class="info-col-title">${isEn ? 'Customer Details' : 'গ্রাহকের বিবরণ'}</div>
        <div class="info-content">
          <strong>${order.customerName}</strong><br>
          ${isEn ? 'Mobile: ' : 'মোবাইল: '}${order.customerPhone}<br>
          ${order.alternativePhone ? `${isEn ? 'Alt Phone: ' : 'বিকল্প ফোন: '}${order.alternativePhone}<br>` : ''}
          ${isEn ? 'Address: ' : 'ঠিকানা: '}${order.deliveryAddress?.fullAddress || ''}${order.deliveryAddress?.thana ? `, ${order.deliveryAddress.thana}` : ''}${order.deliveryAddress?.district ? `, ${order.deliveryAddress.district}` : ''}<br>
          ${isEn ? 'Delivery Zone: ' : 'ডেলিভারি এলাকা: '}<strong>${order.deliveryZone?.name || ''}</strong>
        </div>
      </div>

      <div class="info-col">
        <div class="info-col-title">${isEn ? 'Order & Payment Details' : 'অর্ডার ও পেমেন্ট বিবরণ'}</div>
        <div class="info-content">
          ${isEn ? 'Order Status: ' : 'অর্ডারের অবস্থা: '}<span class="badge-status"><strong>${statusLabel}</strong></span><br>
          ${isEn ? 'Payment Method: ' : 'পেমেন্ট পদ্ধতি: '}<span class="badge-status badge-cod">${isEn ? 'Cash on Delivery (COD)' : 'ক্যাশ অন ডেলিভারি (COD)'}</span><br>
          ${isEn ? 'Payment Status: ' : 'পেমেন্ট অবস্থা: '}<strong>${paymentStatusLabel}</strong><br>
          ${order.customerNote ? `${isEn ? 'Customer Note: ' : 'গ্রাহকের নোট: '}<em>${order.customerNote}</em><br>` : ''}
          ${order.courier?.consignmentId ? `${isEn ? 'Courier Tracking: ' : 'কুরিয়ার ট্র্যাকিং: '}<strong>${order.courier.consignmentId} (${order.courier.provider || ''})</strong>` : ''}
        </div>
      </div>
    </div>

    <table class="product-table">
      <thead>
        <tr>
          <th style="width: 40px;" class="text-center">#</th>
          <th>${isEn ? 'Product Details' : 'পোশাকের বিবরণ'}</th>
          <th>${isEn ? 'Size / Color' : 'সাইজ/কালার'}</th>
          <th class="text-end" style="width: 110px;">${isEn ? 'Unit Price' : 'একক মূল্য'}</th>
          <th class="text-center" style="width: 70px;">${isEn ? 'Quantity' : 'পরিমাণ'}</th>
          <th class="text-end" style="width: 120px;">${isEn ? 'Total (BDT)' : 'মোট (টাকা)'}</th>
        </tr>
      </thead>
      <tbody>
        ${(order.items || []).map((item, idx) => `
          <tr>
            <td class="text-center">${idx + 1}</td>
            <td>
              <div style="display: flex; align-items: center; gap: 8px;">
                ${item.image ? `<img src="${item.image}" alt="${item.title}" style="width: 38px; height: 38px; object-fit: cover; border-radius: 4px; border: 1px solid #ddd;" onerror="this.style.display='none'">` : ''}
                <div>
                  <strong>${(isEn && item.titleEn) ? item.titleEn : item.title}</strong><br>
                  <span style="font-size: 11px; color: #777;">SKU: ${item.sku}</span>
                </div>
              </div>
            </td>
            <td>${[item.size, item.color].filter(Boolean).join(' / ') || '-'}</td>
            <td class="text-end">৳${formatBdt(item.unitPrice)}</td>
            <td class="text-center">${item.quantity}</td>
            <td class="text-end fw-semibold">৳${formatBdt(item.totalPrice)}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="totals-wrapper">
      <table class="totals-table">
        <tr>
          <td>${isEn ? 'Subtotal:' : 'উপমোট (সাবটোটাল):'}</td>
          <td class="text-end">৳${formatBdt(order.subtotal)}</td>
        </tr>
        <tr>
          <td>${isEn ? 'Delivery Charge:' : 'ডেলিভারি চার্জ:'}</td>
          <td class="text-end">৳${formatBdt(order.deliveryCharge)}</td>
        </tr>
        ${order.discount > 0 ? `
        <tr style="color: #dc3545;">
          <td>${isEn ? 'Discount:' : 'ছাড়:'}</td>
          <td class="text-end">-৳${formatBdt(order.discount)}</td>
        </tr>` : ''}
        <tr class="grand-total">
          <td>${isEn ? 'Total Payable:' : 'সর্বমোট প্রদেয়:'}</td>
          <td class="text-end">৳${formatBdt(order.totalAmount)}</td>
        </tr>
      </table>
    </div>

    <div class="memo-footer">
      <strong>${isEn ? 'Thank you for shopping with Bostrobilash.' : 'বস্ত্রবিলাসের সঙ্গে থাকার জন্য ধন্যবাদ।'}</strong><br>
      ${isEn ? 'Please pay total amount upon delivery.' : 'পণ্য গ্রহণের সময় সর্বমোট মূল্য পরিশোধ করুন।'}<br>
      <span style="font-size: 11px; color: #888;">${isEn ? `This is a computer-generated order memo. For any assistance: ${storePhone} | Email: ${storeEmail}` : `এটি একটি কম্পিউটার-জেনারেটেড অর্ডার মেমো। কোনো সহায়তার জন্য যোগাযোগ করুন: ${storePhone} | ইমেইল: ${storeEmail}`}</span>
    </div>
  </div>
</body>
</html>`;
};
