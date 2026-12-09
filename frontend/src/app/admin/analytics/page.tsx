'use client';

import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { apiFetch } from '@/lib/api';
import { exportAnalyticsCSV } from '@/lib/pdf';
import { formatCurrency } from '@/lib/utils';
import { AdminShell } from '@/components/admin/AdminShell';
import { Button } from '@/components/ui/Button';

const COLORS = ['#4B2E2A', '#C08A5A', '#2F4F3A', '#D9B382', '#8A5146'];

export default function AdminAnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiFetch(`/analytics/dashboard?range=${range}`)
      .then((res) => setData(res))
      .catch(() => {});
  }, [range]);

  function exportReportPDF() {
    if (!data) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text(`Mootku Cafe & Resto — Sales Report (${range})`, 14, 22);
    doc.setFontSize(11);
    doc.text(
      `Revenue: Rs. ${data.summary.totalRevenue} | Orders: ${data.summary.totalOrders} | AOV: Rs. ${data.summary.avgOrderValue}`,
      14,
      32
    );
    autoTable(doc, {
      startY: 42,
      head: [['Date', 'Orders', 'Revenue (Rs.)']],
      body: (data.charts.dailySales || []).map((d: any) => [d.date, d.orders, d.revenue]),
    });
    doc.save(`mootku-cafe-report-${range}.pdf`);
  }

  return (
    <AdminShell
      title="Analytics & Business Reports"
      subtitle="Sales trends, peak hours, payment split, best/low sellers & retention"
      actions={
        <div className="flex flex-wrap gap-2">
          {['today', '7d', '30d', '90d'].map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold uppercase ${
                range === r ? 'bg-espresso text-cream' : 'glass-card'
              }`}
            >
              {r}
            </button>
          ))}
          <Button size="sm" variant="outline" onClick={() => exportAnalyticsCSV('daily-sales', data?.charts?.dailySales || [])}>
            <FileSpreadsheet className="h-4 w-4" /> Export CSV
          </Button>
          <Button size="sm" onClick={exportReportPDF}>
            <Download className="h-4 w-4" /> Export PDF
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold">Sales Revenue Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.charts?.dailySales || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenue" stroke="#4B2E2A" fill="#C08A5A" fillOpacity={0.35} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold">Peak Café Hours</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.charts?.peakHours || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis dataKey="hour" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#C08A5A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold">Payment Method Breakdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.charts?.paymentMethods || []}
                  dataKey="amount"
                  nameKey="method"
                  outerRadius={90}
                  label
                >
                  {(data?.charts?.paymentMethods || []).map((_: any, i: number) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-3">
          <h3 className="font-serif text-lg font-bold">Best-Selling Dishes</h3>
          <div className="space-y-2 text-xs">
            {(data?.topItems || []).map((item: any) => (
              <div key={item._id} className="flex items-center justify-between border-b border-caramel/10 py-2">
                <div>
                  <p className="font-bold">{item.name}</p>
                  <p className="opacity-65">{item.categoryName}</p>
                </div>
                <span className="font-semibold text-caramel">{item.orderCount} sold • {formatCurrency(item.price)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
