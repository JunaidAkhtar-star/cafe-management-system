'use client';

import { useState } from 'react';
import { X, Printer, FileText, Receipt, Utensils, CheckCircle2, Clock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Order } from '@/types';
import { formatCurrency } from '@/lib/utils';
import {
  downloadKOTPDF,
  downloadOrderInvoicePDF,
  downloadThermalReceiptPDF,
  numberToWordsINR,
} from '@/lib/pdf';
import { Button } from '@/components/ui/Button';

export function InvoiceReceiptModal({
  order,
  initialMode = 'invoice',
  onClose,
}: {
  order: Order;
  initialMode?: 'invoice' | 'receipt';
  onClose: () => void;
}) {
  const [mode, setMode] = useState<'invoice' | 'receipt'>(initialMode);
  const halfTax = order.taxAmount / 2;
  const halfRate = (order.taxRate || 5) / 2;
  const isPaid = order.paymentStatus === 'paid';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto print:bg-white print:p-0">
      <div className="w-full max-w-3xl rounded-3xl glass-card bg-cream-50 dark:bg-espresso-950 shadow-2xl overflow-hidden my-auto print:shadow-none print:border-0 print:bg-white print:text-black">
        {/* Toolbar (hidden when printing) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-caramel/20 px-4 py-3 sm:px-6 print:hidden">
          <div className="flex items-center gap-1.5 rounded-xl bg-espresso/10 dark:bg-white/10 p-1">
            <button
              onClick={() => setMode('invoice')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'invoice'
                  ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> A4 Tax Invoice
            </button>
            <button
              onClick={() => setMode('receipt')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'receipt'
                  ? 'bg-espresso text-cream dark:bg-caramel dark:text-espresso-950'
                  : 'opacity-75 hover:opacity-100'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" /> 80mm Thermal Receipt
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void downloadOrderInvoicePDF(order)}
            >
              <FileText className="h-3.5 w-3.5" /> Invoice PDF
            </Button>
            <Button
              size="sm"
              variant="forest"
              onClick={() => downloadThermalReceiptPDF(order)}
            >
              <Receipt className="h-3.5 w-3.5" /> 80mm PDF
            </Button>
            <Button size="sm" variant="ghost" onClick={() => downloadKOTPDF(order)}>
              <Utensils className="h-3.5 w-3.5" /> KOT
            </Button>
            <button
              onClick={onClose}
              aria-label="Close invoice preview"
              className="rounded-xl p-1.5 hover:bg-caramel/15"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Preview Area */}
        <div className="max-h-[80vh] overflow-y-auto p-4 sm:p-6 print:max-h-none print:overflow-visible print:p-0">
          {mode === 'invoice' ? (
            /* A4 GST TAX INVOICE DESIGN */
            <div className="mx-auto rounded-2xl bg-white text-[#2D1B18] shadow-md border border-caramel/25 overflow-hidden print:shadow-none print:border-0">
              {/* Espresso Header */}
              <div className="bg-[#4B2E2A] text-[#F7EFE6] p-6 border-b-4 border-[#D9B382] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 shrink-0 rounded-full bg-white p-1 overflow-hidden">
                    <img
                      src="/images/mootku-logo.png"
                      alt="Mootku Cafe Logo"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="font-serif text-2xl font-bold tracking-tight">
                      Mootku Cafe &amp; Resto
                    </h2>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-[#D9B382] font-semibold">
                      Food For Every Mood
                    </p>
                    <p className="text-xs text-[#F0E3E0] mt-1">
                      1st Floor, ATM Square, 311/2610, Niladri Vihar, Chandrasekharpur, Bhubaneswar 751016
                    </p>
                    <p className="text-[11px] text-[#E9D2B8]">
                      Ph: +91 79780 49569 | mootkucafe@gmail.com | GSTIN: 21AABCM1234D1Z5
                    </p>
                  </div>
                </div>
                <div className="sm:text-right shrink-0">
                  <p className="text-base font-bold tracking-widest text-[#D9B382]">TAX INVOICE</p>
                  <p className="text-xs opacity-80">SAC: 996331 • FSSAI: 12024033000482</p>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Bill To & Invoice Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[#D9B382]/50 bg-[#FAF6F1] p-4 text-xs space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C5B35]">
                      Billed To / Order Info
                    </p>
                    <p className="text-sm font-bold">{order.customerName || 'Walk-in Guest'}</p>
                    {order.customerPhone && <p>Phone: {order.customerPhone}</p>}
                    <p>
                      Order Mode:{' '}
                      <strong className="uppercase">{order.orderType.replace('_', ' ')}</strong>
                      {order.tableNumber ? ` • Table ${order.tableNumber}` : ''}
                    </p>
                    <p>Guests: {order.guestCount || 1}</p>
                  </div>

                  <div className="rounded-xl border border-[#D9B382]/50 bg-[#FAF6F1] p-4 text-xs space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C5B35]">
                      Invoice Details
                    </p>
                    <p>
                      Invoice #: <strong>{order.orderNumber}</strong>
                    </p>
                    <p>
                      KOT #: <strong>{order.kotNumber}</strong>
                    </p>
                    <p>Date: {new Date(order.placedAt).toLocaleString('en-IN')}</p>
                    <p>
                      Payment: <strong className="uppercase">{order.paymentMethod}</strong> (
                      <span className={isPaid ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>
                        {order.paymentStatus.toUpperCase()}
                      </span>
                      )
                    </p>
                  </div>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto rounded-xl border border-[#D9B382]/40">
                  <table className="w-full text-xs">
                    <thead className="bg-[#4B2E2A] text-[#F7EFE6]">
                      <tr>
                        <th className="py-2.5 px-3 text-center w-10">#</th>
                        <th className="py-2.5 px-3 text-left">Item &amp; Customizations</th>
                        <th className="py-2.5 px-3 text-center w-14">Qty</th>
                        <th className="py-2.5 px-3 text-right w-24">Rate</th>
                        <th className="py-2.5 px-3 text-right w-24">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E9D2B8]/60">
                      {order.items.map((item, idx) => {
                        const custom = [
                          ...item.selectedVariants.map((v) => v.label),
                          ...item.selectedAddOns.map((a) => `+${a.name}`),
                        ].join(', ');
                        return (
                          <tr key={idx} className="even:bg-[#FAF5EE]">
                            <td className="py-2.5 px-3 text-center opacity-70">{idx + 1}</td>
                            <td className="py-2.5 px-3">
                              <p className="font-semibold">{item.name}</p>
                              {custom && <p className="text-[11px] opacity-70">{custom}</p>}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold">
                              {item.quantity}
                            </td>
                            <td className="py-2.5 px-3 text-right">{formatCurrency(item.unitPrice)}</td>
                            <td className="py-2.5 px-3 text-right font-bold">
                              {formatCurrency(item.itemTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Bottom Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
                  <div className="sm:col-span-7 space-y-3">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#8C5B35]">
                        Amount in Words
                      </p>
                      <p className="text-xs font-medium mt-0.5">
                        {numberToWordsINR(order.totalAmount)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 pt-1">
                      <div
                        className={`inline-flex items-center gap-1.5 rounded-lg border-2 px-3 py-1.5 text-xs font-extrabold tracking-wider ${
                          isPaid
                            ? 'border-emerald-700 text-emerald-700 bg-emerald-50'
                            : 'border-amber-600 text-amber-700 bg-amber-50'
                        }`}
                      >
                        {isPaid ? <CheckCircle2 className="h-4 w-4" /> : <Clock className="h-4 w-4" />}
                        {isPaid ? 'PAID IN FULL' : 'PAYMENT DUE'}
                      </div>
                      {order.loyaltyPointsEarned > 0 && (
                        <span className="text-xs font-semibold text-[#2F4F3A]">
                          +{order.loyaltyPointsEarned} Mootku Reward Points Earned
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="sm:col-span-5 rounded-xl border border-[#D9B382]/60 bg-[#FAF6F1] overflow-hidden text-xs">
                    <div className="p-3.5 space-y-1.5">
                      <div className="flex justify-between">
                        <span className="opacity-75">Subtotal</span>
                        <span>{formatCurrency(order.subtotal)}</span>
                      </div>
                      {order.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                          <span>-{formatCurrency(order.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="opacity-75">CGST ({halfRate}%)</span>
                        <span>{formatCurrency(halfTax)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="opacity-75">SGST ({halfRate}%)</span>
                        <span>{formatCurrency(halfTax)}</span>
                      </div>
                      {order.serviceCharge > 0 && (
                        <div className="flex justify-between">
                          <span className="opacity-75">Service Charge</span>
                          <span>{formatCurrency(order.serviceCharge)}</span>
                        </div>
                      )}
                      {order.packagingCharge > 0 && (
                        <div className="flex justify-between">
                          <span className="opacity-75">Packaging</span>
                          <span>{formatCurrency(order.packagingCharge)}</span>
                        </div>
                      )}
                      {order.deliveryCharge > 0 && (
                        <div className="flex justify-between">
                          <span className="opacity-75">Delivery</span>
                          <span>{formatCurrency(order.deliveryCharge)}</span>
                        </div>
                      )}
                    </div>
                    <div className="bg-[#4B2E2A] text-[#F7EFE6] px-3.5 py-2.5 flex justify-between items-center font-bold text-sm">
                      <span>GRAND TOTAL</span>
                      <span className="text-[#D9B382]">{formatCurrency(order.totalAmount)}</span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-[#E9D2B8] pt-3 text-center text-[11px] opacity-75">
                  Thank you for dining at Mootku Cafe &amp; Resto — Food For Every Mood!
                </div>
              </div>
            </div>
          ) : (
            /* 80mm THERMAL POS RECEIPT DESIGN */
            <div className="mx-auto w-full max-w-[320px] rounded-xl bg-white text-black p-5 shadow-md border border-dashed border-gray-300 font-mono text-xs space-y-3">
              <div className="text-center space-y-1">
                <img
                  src="/images/mootku-logo.png"
                  alt="Mootku Cafe"
                  className="mx-auto h-12 w-12 object-contain"
                />
                <p className="text-sm font-bold tracking-wide">MOOTKU CAFE &amp; RESTO</p>
                <p className="text-[10px] italic">Food For Every Mood</p>
                <p className="text-[10px]">ATM Square, Niladri Vihar, Bhubaneswar</p>
                <p className="text-[10px]">Ph: +91 79780 49569 | GST: 21AABCM1234D1Z5</p>
              </div>

              <div className="border-y border-dashed border-gray-400 py-2 space-y-0.5 text-[11px]">
                <p>Bill #: <strong>{order.orderNumber}</strong></p>
                <p>KOT #: {order.kotNumber}</p>
                <p>Date: {new Date(order.placedAt).toLocaleString('en-IN')}</p>
                <p>
                  Type: {order.orderType.replace('_', ' ').toUpperCase()}
                  {order.tableNumber ? ` | Tbl ${order.tableNumber}` : ''}
                </p>
                <p>Guest: {order.customerName}</p>
              </div>

              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between font-bold border-b border-dashed border-gray-300 pb-1">
                  <span className="flex-1">ITEM</span>
                  <span className="w-8 text-center">QTY</span>
                  <span className="w-16 text-right">AMT</span>
                </div>
                {order.items.map((item, i) => (
                  <div key={i}>
                    <div className="flex justify-between">
                      <span className="flex-1 pr-2">{item.name}</span>
                      <span className="w-8 text-center">{item.quantity}</span>
                      <span className="w-16 text-right">{item.itemTotal.toFixed(2)}</span>
                    </div>
                    {(item.selectedVariants.length > 0 || item.selectedAddOns.length > 0) && (
                      <p className="text-[9px] text-gray-600 pl-2">
                        {[
                          ...item.selectedVariants.map((v) => v.label),
                          ...item.selectedAddOns.map((a) => `+${a.name}`),
                        ].join(', ')}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-dashed border-gray-400 pt-2 space-y-1 text-[11px]">
                <div className="flex justify-between"><span>Subtotal</span><span>{order.subtotal.toFixed(2)}</span></div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between"><span>Discount</span><span>-{order.discountAmount.toFixed(2)}</span></div>
                )}
                <div className="flex justify-between"><span>CGST ({halfRate}%)</span><span>{halfTax.toFixed(2)}</span></div>
                <div className="flex justify-between"><span>SGST ({halfRate}%)</span><span>{halfTax.toFixed(2)}</span></div>
                {order.serviceCharge > 0 && (
                  <div className="flex justify-between"><span>Service Chg</span><span>{order.serviceCharge.toFixed(2)}</span></div>
                )}
                {order.packagingCharge > 0 && (
                  <div className="flex justify-between"><span>Packaging</span><span>{order.packagingCharge.toFixed(2)}</span></div>
                )}
                {order.deliveryCharge > 0 && (
                  <div className="flex justify-between"><span>Delivery</span><span>{order.deliveryCharge.toFixed(2)}</span></div>
                )}
                <div className="border-y border-dashed border-gray-500 py-1.5 flex justify-between text-sm font-bold">
                  <span>TOTAL</span>
                  <span>Rs. {order.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <div className="text-center space-y-2 pt-1 text-[10px]">
                <p>
                  Paid via <strong>{order.paymentMethod.toUpperCase()}</strong> ({order.paymentStatus.toUpperCase()})
                </p>
                <div className="mx-auto w-fit p-1 bg-white">
                  <QRCodeSVG
                    value={`https://mootkucafe.com`}
                    size={56}
                    fgColor="#000000"
                    bgColor="#FFFFFF"
                  />
                </div>
                <p className="font-bold">Thank You! Visit Again 🐼</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
