import type { SiteConfig } from '../types/siteConfig';
import type { OrderRecord } from '../types/store';

function esc(val: string): string {
  return val
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function inr(num: number): string {
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function openOrderInvoice(order: OrderRecord, brand: SiteConfig['brand']) {
  const win = window.open('', '_blank', 'width=820,height=920');
  if (!win) return;

  const gstInclusive = Math.round(order.total - order.total / 1.12);
  const logoUrl = `${window.location.origin}/images/homicores-logo.png`;
  const rowsHtml = order.items
    .map(
      (it, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${esc(it.name)}</strong><br/><span class="muted">${esc(it.variantLabel)}</span></td>
        <td class="num">${it.quantity}</td>
        <td class="num">${inr(it.price)}</td>
        <td class="num"><strong>${inr(it.price * it.quantity)}</strong></td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${esc(order.id)} — ${esc(brand.name)}</title>
  <style>
    * { box-sizing: border-box; font-family: Inter, system-ui, -apple-system, sans-serif; }
    body { margin: 0; padding: 32px; color: #171717; background: #fff; }
    .box { max-width: 760px; margin: 0 auto; border: 1px solid #e5e5e5; border-radius: 16px; padding: 32px; }
    .top { display: flex; justify-content: space-between; gap: 20px; border-bottom: 1px solid #e5e5e5; padding-bottom: 20px; }
    .brand-row { display: flex; align-items: center; gap: 12px; margin-bottom: 6px; }
    .brand-logo { width: 40px; height: 40px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: -0.03em; }
    .muted { color: #666; font-size: 12px; line-height: 1.5; }
    .badge { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #171717; color: #fff; font-size: 11px; font-weight: 700; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; padding: 16px; background: #fafafa; border-radius: 12px; font-size: 12px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; color: #666; border-bottom: 1px solid #ddd; padding: 10px 6px; }
    td { padding: 12px 6px; border-bottom: 1px solid #eee; vertical-align: top; }
    .num { text-align: right; white-space: nowrap; }
    .totals { max-width: 300px; margin-left: auto; margin-top: 20px; font-size: 13px; }
    .totals div { display: flex; justify-content: space-between; padding: 5px 0; }
    .totals .grand { font-size: 16px; font-weight: 800; border-top: 2px solid #171717; padding-top: 10px; margin-top: 6px; }
    .actions { text-align: center; margin-top: 24px; }
    .btn { padding: 10px 22px; border-radius: 999px; border: 0; background: #171717; color: #fff; font-size: 12px; font-weight: 700; cursor: pointer; }
    @media print { .actions { display: none; } body { padding: 0; } .box { border: 0; } }
  </style>
</head>
<body>
  <div class="box">
    <div class="top">
      <div>
        <div class="brand-row">
          <img class="brand-logo" src="${esc(logoUrl)}" alt="${esc(brand.name)}" />
          <div class="brand">${esc(brand.name)}</div>
        </div>
        <div class="muted">${esc(brand.legalName)}<br/>${esc(brand.address)}<br/>${esc(brand.supportPhone)} · ${esc(brand.email)}</div>
      </div>
      <div style="text-align:right">
        <span class="badge">TAX INVOICE / RECEIPT</span>
        <div style="margin-top:8px;font-size:13px;"><strong>Order ID:</strong> ${esc(order.id)}</div>
        <div class="muted">Date: ${esc(order.createdAt)}<br/>Status: ${esc(order.status)}</div>
      </div>
    </div>

    <div class="grid">
      <div>
        <strong>Billed &amp; Shipped To:</strong><br/>
        ${esc(order.customer.fullName)}<br/>
        ${esc(order.customer.address)}<br/>
        ${esc(order.customer.city)}, ${esc(order.customer.state)} - ${esc(order.customer.pincode)}<br/>
        Phone: ${esc(order.customer.phone)} · Email: ${esc(order.customer.email)}
      </div>
      <div>
        <strong>Payment &amp; Fulfillment:</strong><br/>
        Method: ${esc(order.paymentMethod)}<br/>
        Est. Delivery: ${esc(order.estimatedDelivery)}<br/>
        ${order.couponCode ? `Coupon Applied: ${esc(order.couponCode)}<br/>` : ''}
        ${order.trackingNumber ? `Courier: ${esc(order.courierName || 'Express')} · AWB: ${esc(order.trackingNumber)}` : ''}
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>#</th>
          <th>Product</th>
          <th class="num">Qty</th>
          <th class="num">Unit Price</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>

    <div class="totals">
      <div><span>Subtotal</span><span>${inr(order.subtotal)}</span></div>
      ${order.discount > 0 ? `<div><span>Coupon Savings</span><span>-${inr(order.discount)}</span></div>` : ''}
      <div><span>Shipping</span><span>${order.shipping === 0 ? 'FREE' : inr(order.shipping)}</span></div>
      <div class="muted"><span>Included GST (approx. 12%)</span><span>${inr(gstInclusive)}</span></div>
      <div class="grand"><span>Total ${order.paymentMethod.includes('COD') ? 'Payable' : 'Paid'}</span><span>${inr(order.total)}</span></div>
    </div>

    <div class="actions">
      <button class="btn" onclick="window.print()">Print / Save as PDF</button>
    </div>
  </div>
</body>
</html>`;

  win.document.write(html);
  win.document.close();
}
