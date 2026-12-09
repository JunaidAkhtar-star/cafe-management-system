'use client';

import { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { RefreshCw, Users, Printer, UtensilsCrossed, KeyRound, QrCode } from 'lucide-react';
import { CafeTable, TableStatus } from '@/types';
import { formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

const STATUS_STYLE: Record<string, string> = {
  available: 'border-forest/50 bg-forest/5',
  occupied: 'border-red-500/50 bg-red-500/5',
  reserved: 'border-amber-500/50 bg-amber-500/5',
  cleaning: 'border-blue-500/50 bg-blue-500/5',
  inactive: 'border-gray-400/50 opacity-60',
};

export function TableQrCard({
  table,
  onBookOrder,
  onRotatePin,
  onStatusChange,
}: {
  table: CafeTable;
  onBookOrder: (tableNumber: string) => void;
  onRotatePin: (tableId: string) => void;
  onStatusChange: (tableId: string, status: TableStatus) => void;
}) {
  const qrWrapperRef = useRef<HTMLDivElement>(null);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://mootkucafe.com';
  const qrValue = `${origin}/pos?table=${encodeURIComponent(table.tableNumber)}${
    table.tablePin ? `&pin=${encodeURIComponent(table.tablePin)}` : ''
  }`;
  const tableCodeLabel = `MOOTKU-${table.tableNumber}-${table.tablePin || '0000'}`;

  function handlePrintQrCard() {
    const svgMarkup = qrWrapperRef.current?.querySelector('svg')?.outerHTML;
    if (!svgMarkup) return;
    const w = window.open('', '_blank', 'width=420,height=560');
    if (!w) return;
    w.document.write(`
      <html>
        <head>
          <title>Table ${table.tableNumber} QR Code - Mootku Cafe</title>
          <style>
            body { font-family: system-ui, sans-serif; padding: 24px; text-align: center; color: #2D1B18; }
            .card { border: 2px solid #4B2E2A; border-radius: 18px; padding: 22px; max-width: 320px; margin: 0 auto; }
            h2 { margin: 6px 0 2px; font-size: 22px; }
            .zone { font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #9C6A3D; font-weight: 700; }
            .qr { margin: 14px auto; display: inline-block; padding: 10px; border: 1px solid #E5D4C0; border-radius: 12px; background: #fff; }
            .code { font-family: monospace; font-size: 12px; letter-spacing: 0.08em; margin-top: 6px; font-weight: 700; }
            .pin { margin-top: 10px; font-size: 14px; font-weight: 700; background: #F7EFE6; padding: 6px 12px; border-radius: 8px; display: inline-block; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="zone">Mootku Cafe &amp; Resto • ${table.zone}</div>
            <h2>Table ${table.tableNumber} — ${table.name}</h2>
            <p style="font-size:12px;opacity:.75;margin:0 0 8px;">Capacity: ${table.capacity} Guests • Waiter Table QR</p>
            <div class="qr">${svgMarkup}</div>
            <div class="code">${tableCodeLabel}</div>
            <div class="pin">Table PIN: ${table.tablePin || '----'}</div>
          </div>
          <script>window.onload = function(){ window.print(); }</script>
        </body>
      </html>
    `);
    w.document.close();
  }

  return (
    <div className={`glass-card rounded-3xl p-4 border-2 space-y-3 ${STATUS_STYLE[table.status] || ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-caramel">{table.zone}</span>
          <h3 className="font-serif text-lg font-bold leading-tight">{table.name}</h3>
        </div>
        <Badge variant="gold">{table.tableNumber}</Badge>
      </div>

      {/* Rendered Table QR Code */}
      <div className="rounded-2xl bg-white p-3.5 border border-caramel/25 text-center space-y-2">
        <div className="flex items-center justify-between text-[10px] font-bold text-espresso-950/70">
          <span className="inline-flex items-center gap-1">
            <QrCode className="h-3.5 w-3.5 text-caramel" /> TABLE QR CODE
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3" /> {table.capacity} Seats
          </span>
        </div>
        <div ref={qrWrapperRef} className="flex justify-center py-1">
          <QRCodeSVG
            value={qrValue}
            size={132}
            level="M"
            includeMargin={false}
            fgColor="#1F1311"
            bgColor="#ffffff"
          />
        </div>
        <p className="font-mono text-[11px] font-bold tracking-wider text-espresso-950">
          {tableCodeLabel}
        </p>
      </div>

      {/* Table PIN + Rotate */}
      <div className="flex items-center justify-between rounded-xl bg-caramel/15 px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <KeyRound className="h-3.5 w-3.5 text-caramel" />
          PIN: <code className="font-mono font-bold text-sm">{table.tablePin || '----'}</code>
        </span>
        <button
          type="button"
          onClick={() => onRotatePin(table._id)}
          className="inline-flex items-center gap-1 text-[11px] font-semibold text-caramel hover:underline"
          title="Generate new Table PIN & QR Code"
        >
          <RefreshCw className="h-3 w-3" /> Rotate PIN
        </button>
      </div>

      {table.currentOrderId && (
        <div className="rounded-xl bg-white/75 dark:bg-espresso-900/75 p-2.5 text-xs">
          <p className="font-bold">{table.currentOrderId.orderNumber}</p>
          <p className="opacity-75">
            {table.currentOrderId.customerName} • {formatCurrency(table.currentOrderId.totalAmount)}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <select
          value={table.status}
          onChange={(e) => onStatusChange(table._id, e.target.value as TableStatus)}
          aria-label={`Table ${table.tableNumber} status`}
          className="rounded-xl border border-caramel/30 bg-white dark:bg-espresso-900 px-2.5 py-2 text-xs font-semibold capitalize"
        >
          {['available', 'reserved', 'occupied', 'cleaning', 'inactive'].map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <Button size="sm" variant="outline" onClick={handlePrintQrCard}>
          <Printer className="h-3.5 w-3.5" /> Print QR
        </Button>
      </div>

      <Button size="sm" className="w-full" onClick={() => onBookOrder(table.tableNumber)}>
        <UtensilsCrossed className="h-3.5 w-3.5" /> Book Order ({table.tableNumber})
      </Button>
    </div>
  );
}
