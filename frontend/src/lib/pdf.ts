import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Order } from '@/types';

const CAFE_INFO = {
  name: 'Mootku Cafe & Resto',
  tagline: 'Food For Every Mood',
  address1: '1st Floor, ATM Square, 311/2610, Niladri Vihar,',
  address2: 'Chandrasekharpur, Bhubaneswar, Odisha 751016',
  phone: '+91 79780 49569 / +91 77610 34280',
  email: 'mootkucafe@gmail.com',
  gstin: '21AABCM1234D1Z5',
  fssai: '12024033000482',
  sac: '996331',
};

let cachedLogoDataUrl: string | null = null;

async function getLogoDataUrl(): Promise<string | null> {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/images/mootku-logo.png');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        cachedLogoDataUrl = typeof reader.result === 'string' ? reader.result : null;
        resolve(cachedLogoDataUrl);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function numberToWordsINR(amount: number): string {
  const num = Math.round(amount);
  if (num === 0) return 'Zero Rupees Only';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  const twoDigits = (n: number): string => {
    if (n < 20) return ones[n];
    return `${tens[Math.floor(n / 10)]}${n % 10 ? ' ' + ones[n % 10] : ''}`.trim();
  };

  const threeDigits = (n: number): string => {
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && rem ? ' ' : ''}${rem ? twoDigits(rem) : ''}`.trim();
  };

  let words = '';
  const crores = Math.floor(num / 10000000);
  const lakhs = Math.floor((num % 10000000) / 100000);
  const thousands = Math.floor((num % 100000) / 1000);
  const rest = num % 1000;

  if (crores) words += `${twoDigits(crores)} Crore `;
  if (lakhs) words += `${twoDigits(lakhs)} Lakh `;
  if (thousands) words += `${twoDigits(thousands)} Thousand `;
  if (rest) words += threeDigits(rest);

  return `${words.trim()} Rupees Only`;
}

export async function downloadOrderInvoicePDF(order: Order) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const logoData = await getLogoDataUrl();

  // Header Banner
  doc.setFillColor(75, 46, 42);
  doc.rect(0, 0, 595, 108, 'F');
  doc.setFillColor(217, 179, 130);
  doc.rect(0, 108, 595, 4, 'F');

  if (logoData) {
    doc.setFillColor(255, 255, 255);
    doc.circle(60, 54, 28, 'F');
    doc.addImage(logoData, 'PNG', 35, 29, 50, 50);
  }

  const textStartX = logoData ? 102 : 40;
  doc.setTextColor(247, 239, 230);
  doc.setFont('times', 'bold');
  doc.setFontSize(22);
  doc.text(CAFE_INFO.name, textStartX, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(217, 179, 130);
  doc.text(CAFE_INFO.tagline.toUpperCase(), textStartX, 55);
  doc.setTextColor(240, 227, 224);
  doc.text(`${CAFE_INFO.address1} ${CAFE_INFO.address2}`, textStartX, 71);
  doc.text(
    `Ph: ${CAFE_INFO.phone}  |  GSTIN: ${CAFE_INFO.gstin}  |  FSSAI: ${CAFE_INFO.fssai}`,
    textStartX,
    85
  );

  // Invoice Label on top right
  doc.setTextColor(217, 179, 130);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('TAX INVOICE', 555, 44, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(247, 239, 230);
  doc.text(`SAC: ${CAFE_INFO.sac}`, 555, 58, { align: 'right' });

  // Metadata Cards
  doc.setFillColor(250, 246, 241);
  doc.setDrawColor(217, 179, 130);
  doc.roundedRect(40, 128, 250, 82, 8, 8, 'FD');
  doc.roundedRect(305, 128, 250, 82, 8, 8, 'FD');

  doc.setTextColor(140, 91, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('BILLED TO / ORDER DETAILS', 52, 145);
  doc.text('INVOICE & PAYMENT DETAILS', 317, 145);

  doc.setTextColor(45, 27, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Guest: ${order.customerName || 'Walk-in Guest'}`, 52, 162);
  if (order.customerPhone) doc.text(`Phone: ${order.customerPhone}`, 52, 176);
  doc.text(
    `Mode: ${order.orderType.replace('_', ' ').toUpperCase()}${
      order.tableNumber ? ` (Table ${order.tableNumber})` : ''
    }`,
    52,
    order.customerPhone ? 190 : 176
  );
  doc.text(`Guests: ${order.guestCount || 1}`, 52, order.customerPhone ? 204 : 190);

  doc.text(`Invoice #: ${order.orderNumber}`, 317, 162);
  doc.text(`KOT #: ${order.kotNumber}`, 317, 176);
  doc.text(`Date: ${new Date(order.placedAt).toLocaleString('en-IN')}`, 317, 190);
  doc.text(
    `Payment: ${order.paymentMethod.toUpperCase()} — ${order.paymentStatus.toUpperCase()}`,
    317,
    204
  );

  // Itemized Table
  autoTable(doc, {
    startY: 228,
    margin: { left: 40, right: 40 },
    head: [['#', 'Item & Customizations', 'Qty', 'Rate (Rs.)', 'Amount (Rs.)']],
    body: order.items.map((item, idx) => {
      const custom = [
        ...item.selectedVariants.map((v) => v.label),
        ...item.selectedAddOns.map((a) => `+${a.name}`),
      ].join(', ');
      const desc = custom ? `${item.name}\n  (${custom})` : item.name;
      return [
        String(idx + 1),
        desc,
        String(item.quantity),
        item.unitPrice.toFixed(2),
        item.itemTotal.toFixed(2),
      ];
    }),
    headStyles: {
      fillColor: [75, 46, 42],
      textColor: [247, 239, 230],
      fontStyle: 'bold',
      fontSize: 9.5,
    },
    styles: {
      fontSize: 9,
      cellPadding: 7,
      textColor: [45, 27, 24],
      valign: 'middle',
    },
    columnStyles: {
      0: { cellWidth: 28, halign: 'center' },
      2: { cellWidth: 42, halign: 'center' },
      3: { cellWidth: 78, halign: 'right' },
      4: { cellWidth: 86, halign: 'right', fontStyle: 'bold' },
    },
    alternateRowStyles: { fillColor: [250, 245, 238] },
  });

  const tableEndY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

  // Left: Amount in Words & Paid Stamp
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(140, 91, 53);
  doc.text('AMOUNT IN WORDS', 40, tableEndY + 12);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(45, 27, 24);
  doc.text(numberToWordsINR(order.totalAmount), 40, tableEndY + 26, { maxWidth: 260 });

  if (order.loyaltyPointsEarned > 0) {
    doc.setFontSize(8.8);
    doc.setTextColor(47, 79, 58);
    doc.text(
      `Mootku Rewards Earned: +${order.loyaltyPointsEarned} pts`,
      40,
      tableEndY + 52
    );
  }

  // Payment Status Stamp
  const isPaid = order.paymentStatus === 'paid';
  doc.setDrawColor(isPaid ? 47 : 192, isPaid ? 79 : 138, isPaid ? 58 : 90);
  doc.setLineWidth(1.5);
  doc.roundedRect(40, tableEndY + 68, 110, 28, 4, 4, 'S');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(isPaid ? 47 : 192, isPaid ? 79 : 138, isPaid ? 58 : 90);
  doc.text(isPaid ? 'PAID IN FULL' : 'PAYMENT DUE', 95, tableEndY + 86, { align: 'center' });

  // Right: Dynamic Totals Box
  const halfTax = order.taxAmount / 2;
  const halfRate = (order.taxRate || 5) / 2;
  const rows: [string, string][] = [
    ['Subtotal', `Rs. ${order.subtotal.toFixed(2)}`],
  ];
  if (order.discountAmount > 0) {
    rows.push([
      `Discount${order.couponCode ? ` (${order.couponCode})` : ''}`,
      `-Rs. ${order.discountAmount.toFixed(2)}`,
    ]);
  }
  rows.push([`CGST (${halfRate}%)`, `Rs. ${halfTax.toFixed(2)}`]);
  rows.push([`SGST (${halfRate}%)`, `Rs. ${halfTax.toFixed(2)}`]);
  if (order.serviceCharge > 0) {
    rows.push(['Service Charge', `Rs. ${order.serviceCharge.toFixed(2)}`]);
  }
  if (order.packagingCharge > 0) {
    rows.push(['Packaging Charge', `Rs. ${order.packagingCharge.toFixed(2)}`]);
  }
  if (order.deliveryCharge > 0) {
    rows.push(['Delivery Charge', `Rs. ${order.deliveryCharge.toFixed(2)}`]);
  }

  const boxHeight = rows.length * 17 + 44;
  doc.setFillColor(250, 246, 241);
  doc.setDrawColor(217, 179, 130);
  doc.setLineWidth(0.8);
  doc.roundedRect(330, tableEndY, 225, boxHeight, 8, 8, 'FD');

  let sy = tableEndY + 18;
  doc.setFontSize(9.5);
  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(90, 65, 58);
    doc.text(label, 344, sy);
    doc.setTextColor(45, 27, 24);
    doc.text(val, 542, sy, { align: 'right' });
    sy += 17;
  });

  // Grand Total Strip inside Box
  doc.setFillColor(75, 46, 42);
  doc.roundedRect(330, sy - 4, 225, 30, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(247, 239, 230);
  doc.text('GRAND TOTAL', 344, sy + 15);
  doc.setTextColor(217, 179, 130);
  doc.text(`Rs. ${order.totalAmount.toFixed(2)}`, 542, sy + 15, { align: 'right' });

  // Footer
  const footerY = Math.max(tableEndY + boxHeight + 45, 760);
  doc.setDrawColor(217, 179, 130);
  doc.line(40, footerY - 18, 555, footerY - 18);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(110, 82, 76);
  doc.text(
    'This is a computer-generated GST Tax Invoice. Thank you for dining at Mootku Cafe & Resto — Food For Every Mood!',
    297.5,
    footerY,
    { align: 'center' }
  );

  doc.save(`${order.orderNumber}-Invoice.pdf`);
}

export function downloadThermalReceiptPDF(order: Order) {
  const estimatedHeight = Math.max(360, 245 + order.items.length * 28);
  const doc = new jsPDF({ unit: 'pt', format: [226, estimatedHeight] }); // 80mm thermal roll

  let y = 24;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('MOOTKU CAFE & RESTO', 113, y, { align: 'center' });
  y += 12;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.text('Food For Every Mood', 113, y, { align: 'center' });
  y += 12;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.text('ATM Square, Niladri Vihar, Bhubaneswar', 113, y, { align: 'center' });
  y += 10;
  doc.text(`Ph: +91 79780 49569 | GSTIN: ${CAFE_INFO.gstin}`, 113, y, { align: 'center' });
  y += 10;
  doc.text('------------------------------------------------', 113, y, { align: 'center' });
  y += 12;

  doc.setFontSize(8);
  doc.text(`Bill #: ${order.orderNumber}`, 14, y);
  y += 11;
  doc.text(`Date: ${new Date(order.placedAt).toLocaleString('en-IN')}`, 14, y);
  y += 11;
  doc.text(
    `Type: ${order.orderType.replace('_', ' ').toUpperCase()}${
      order.tableNumber ? ` | Tbl: ${order.tableNumber}` : ''
    }`,
    14,
    y
  );
  y += 11;
  doc.text(`Guest: ${order.customerName}`, 14, y);
  y += 10;
  doc.text('------------------------------------------------', 113, y, { align: 'center' });
  y += 12;

  doc.setFont('helvetica', 'bold');
  doc.text('ITEM', 14, y);
  doc.text('QTY', 140, y, { align: 'center' });
  doc.text('AMT', 212, y, { align: 'right' });
  y += 10;
  doc.setFont('helvetica', 'normal');

  order.items.forEach((item) => {
    const label = item.name.length > 22 ? item.name.slice(0, 21) + '…' : item.name;
    doc.text(label, 14, y);
    doc.text(String(item.quantity), 140, y, { align: 'center' });
    doc.text(item.itemTotal.toFixed(2), 212, y, { align: 'right' });
    y += 11;
    const custom = [
      ...item.selectedVariants.map((v) => v.label),
      ...item.selectedAddOns.map((a) => `+${a.name}`),
    ].join(', ');
    if (custom) {
      doc.setFontSize(6.8);
      doc.text(`  ${custom.slice(0, 38)}`, 14, y);
      doc.setFontSize(8);
      y += 9;
    }
  });

  doc.text('------------------------------------------------', 113, y, { align: 'center' });
  y += 12;

  const printLine = (l: string, r: string, bold = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(l, 14, y);
    doc.text(r, 212, y, { align: 'right' });
    y += 12;
  };

  printLine('Subtotal', `Rs. ${order.subtotal.toFixed(2)}`);
  if (order.discountAmount > 0) printLine('Discount', `-Rs. ${order.discountAmount.toFixed(2)}`);
  printLine(`CGST (${(order.taxRate || 5) / 2}%)`, `Rs. ${(order.taxAmount / 2).toFixed(2)}`);
  printLine(`SGST (${(order.taxRate || 5) / 2}%)`, `Rs. ${(order.taxAmount / 2).toFixed(2)}`);
  if (order.serviceCharge > 0) printLine('Service Charge', `Rs. ${order.serviceCharge.toFixed(2)}`);
  if (order.packagingCharge > 0) printLine('Packaging', `Rs. ${order.packagingCharge.toFixed(2)}`);
  if (order.deliveryCharge > 0) printLine('Delivery', `Rs. ${order.deliveryCharge.toFixed(2)}`);

  doc.text('================================', 113, y, { align: 'center' });
  y += 12;
  doc.setFontSize(10);
  printLine('TOTAL', `Rs. ${order.totalAmount.toFixed(2)}`, true);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `Paid via: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus.toUpperCase()})`,
    113,
    y + 2,
    { align: 'center' }
  );
  y += 16;
  doc.text('Thank you! Visit Again ❤️', 113, y, { align: 'center' });

  doc.save(`${order.orderNumber}-Receipt-80mm.pdf`);
}

export function downloadKOTPDF(order: Order) {
  const estimatedHeight = Math.max(300, 180 + order.items.length * 36);
  const doc = new jsPDF({ unit: 'pt', format: [226, estimatedHeight] }); // 80mm thermal receipt width

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12.5);
  doc.text('MOOTKU CAFE KITCHEN', 113, 26, { align: 'center' });
  doc.setFontSize(11);
  doc.text(`${order.kotNumber} | ${order.orderType.replace('_', ' ').toUpperCase()}`, 113, 44, {
    align: 'center',
  });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Order: ${order.orderNumber}`, 14, 62);
  doc.text(`Table: ${order.tableNumber || 'N/A'} | Guests: ${order.guestCount}`, 14, 75);
  doc.text(`Time: ${new Date(order.placedAt).toLocaleTimeString('en-IN')}`, 14, 88);
  doc.line(14, 96, 212, 96);

  let y = 112;
  order.items.forEach((item) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(`${item.quantity}x ${item.name}`, 14, y);
    y += 12;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`  [${item.kitchenStation}]`, 14, y);
    y += 11;
    const custom = [
      ...item.selectedVariants.map((v) => v.label),
      ...item.selectedAddOns.map((a) => `+${a.name}`),
    ].join(', ');
    if (custom) {
      doc.text(`  ${custom}`, 14, y, { maxWidth: 194 });
      y += 12;
    }
    if (item.notes) {
      doc.setFont('helvetica', 'bold');
      doc.text(`  Note: ${item.notes}`, 14, y, { maxWidth: 194 });
      doc.setFont('helvetica', 'normal');
      y += 12;
    }
    y += 5;
  });

  if (order.notes) {
    doc.line(14, y, 212, y);
    y += 14;
    doc.setFont('helvetica', 'bold');
    doc.text(`Order Note: ${order.notes}`, 14, y, { maxWidth: 194 });
  }

  doc.save(`${order.kotNumber}-${order.orderNumber}.pdf`);
}

export function exportAnalyticsCSV(filename: string, rows: Record<string, unknown>[]) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => JSON.stringify(r[h] ?? '')).join(',')),
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
