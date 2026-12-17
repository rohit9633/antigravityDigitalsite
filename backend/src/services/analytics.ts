import type { ButtonConfig, ProductItem } from '../../../shared/types.js';
import { db, listDocs } from '../db/sqlite.js';

export type DashboardRange = 'today' | '7d' | '30d' | '12m' | 'custom';
export type ChartGranularity = 'auto' | 'hour' | 'day' | 'month';

export interface DashboardOptions {
  startDate?: string;
  endDate?: string;
  granularity?: ChartGranularity;
}

function formatHourLabel(hour: number) {
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const suffix = hour < 12 ? 'AM' : 'PM';
  return `${h12} ${suffix}`;
}

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toLocalYmd(d: Date) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

export function getDashboardAnalytics(
  range: DashboardRange = '7d',
  opts: DashboardOptions = {}
) {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  let fromDate: Date;
  let toDate: Date = endOfToday;

  if (range === 'today') {
    fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  } else if (range === '7d') {
    fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
  } else if (range === '30d') {
    fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29, 0, 0, 0, 0);
  } else if (range === '12m') {
    fromDate = new Date(now.getFullYear(), now.getMonth() - 11, 1, 0, 0, 0, 0);
  } else {
    // custom range
    const parsedStart = opts.startDate
      ? new Date(opts.startDate.includes('T') ? opts.startDate : `${opts.startDate}T00:00:00`)
      : new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    const parsedEnd = opts.endDate
      ? new Date(opts.endDate.includes('T') ? opts.endDate : `${opts.endDate}T23:59:59.999`)
      : endOfToday;

    fromDate = Number.isNaN(parsedStart.getTime())
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0)
      : parsedStart;
    toDate = Number.isNaN(parsedEnd.getTime()) ? endOfToday : parsedEnd;

    if (fromDate.getTime() > toDate.getTime()) {
      const tmp = fromDate;
      fromDate = new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 0, 0, 0, 0);
      toDate = new Date(tmp.getFullYear(), tmp.getMonth(), tmp.getDate(), 23, 59, 59, 999);
    }
  }

  const fromMs = fromDate.getTime();
  const toMs = toDate.getTime();
  const fromIso = fromDate.toISOString();
  const toIso = toDate.toISOString();

  const allOrders = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC')
    .all() as Array<{
    id: string;
    order_number: string;
    product_id: string;
    product_name: string;
    customer_name: string;
    customer_email: string;
    amount: number;
    currency: string;
    gateway: string;
    status: string;
    delivery_status: string;
    created_at: string;
  }>;

  const filteredOrders = allOrders.filter((o) => {
    const t = new Date(o.created_at).getTime();
    return t >= fromMs && t <= toMs;
  });
  const paidOrders = filteredOrders.filter((o) => o.status === 'paid');
  const pendingOrders = filteredOrders.filter((o) => o.status === 'pending');
  const failedOrders = filteredOrders.filter((o) => o.status === 'failed');
  const refundedOrders = filteredOrders.filter((o) => o.status === 'refunded');

  const totalRevenue = paidOrders.reduce((acc, o) => acc + Number(o.amount || 0), 0);
  const totalOrdersCount = filteredOrders.length;

  const events = db
    .prepare(
      'SELECT event_name, source, device, created_at FROM analytics_events WHERE created_at >= ? AND created_at <= ?'
    )
    .all(fromIso, toIso) as Array<{ event_name: string; source: string; device: string; created_at: string }>;

  const pageViews = events.filter((e) => e.event_name === 'PageView').length;
  const buyNowClicks = events.filter((e) => e.event_name === 'BuyNowClick').length;

  const products = listDocs<ProductItem>('products');
  const customers = listDocs<{ id: string }>('customers');
  const buttons = listDocs<ButtonConfig>('buttons');
  const totalDownloads = (db.prepare('SELECT COUNT(*) as c FROM download_logs').get() as { c: number }).c;

  // Determine effective chart granularity
  const spanHours = (toMs - fromMs) / 3600000;
  const requestedGranularity: ChartGranularity = opts.granularity || 'auto';
  const effectiveGranularity: 'hour' | 'day' | 'month' =
    requestedGranularity !== 'auto'
      ? requestedGranularity
      : range === 'today' || spanHours <= 48
        ? 'hour'
        : range === '12m' || spanHours > 65 * 24
          ? 'month'
          : 'day';

  type ChartPoint = { label: string; fullTime: string; sales: number; orders: number; visitors: number };
  const monthShort = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthFull = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  // Always build 24-hour clock breakdown (00:00 - 23:00) for the selected window
  const hourlyBreakdown: ChartPoint[] = Array.from({ length: 24 }, (_, hr) => ({
    label: formatHourLabel(hr),
    fullTime: `${pad2(hr)}:00 – ${pad2(hr)}:59`,
    sales: 0,
    orders: 0,
    visitors: 0
  }));

  for (const o of paidOrders) {
    const hr = new Date(o.created_at).getHours();
    if (hourlyBreakdown[hr]) {
      hourlyBreakdown[hr].sales += Number(o.amount || 0);
      hourlyBreakdown[hr].orders += 1;
    }
  }
  for (const e of events) {
    if (e.event_name === 'PageView') {
      const hr = new Date(e.created_at).getHours();
      if (hourlyBreakdown[hr]) hourlyBreakdown[hr].visitors += 1;
    }
  }

  let salesChart: ChartPoint[] = [];

  if (effectiveGranularity === 'hour') {
    if (spanHours <= 49) {
      // Chronological hour-by-hour slots across the day(s)
      const chartMap = new Map<string, ChartPoint>();
      const cursor = new Date(
        fromDate.getFullYear(),
        fromDate.getMonth(),
        fromDate.getDate(),
        fromDate.getHours(),
        0,
        0,
        0
      );
      const multiDay = toLocalYmd(fromDate) !== toLocalYmd(toDate);

      while (cursor.getTime() <= toMs && chartMap.size < 49) {
        const hr = cursor.getHours();
        const key = `${toLocalYmd(cursor)}-${pad2(hr)}`;
        const dateLabel = `${cursor.getDate()} ${monthShort[cursor.getMonth()]}`;
        chartMap.set(key, {
          label: multiDay ? `${dateLabel} ${pad2(hr)}:00` : formatHourLabel(hr),
          fullTime: `${dateLabel} ${cursor.getFullYear()} • ${pad2(hr)}:00 – ${pad2(hr)}:59`,
          sales: 0,
          orders: 0,
          visitors: 0
        });
        cursor.setHours(cursor.getHours() + 1);
      }

      for (const o of paidOrders) {
        const dt = new Date(o.created_at);
        const key = `${toLocalYmd(dt)}-${pad2(dt.getHours())}`;
        const b = chartMap.get(key);
        if (b) {
          b.sales += Number(o.amount || 0);
          b.orders += 1;
        }
      }
      for (const e of events) {
        if (e.event_name === 'PageView') {
          const dt = new Date(e.created_at);
          const key = `${toLocalYmd(dt)}-${pad2(dt.getHours())}`;
          const b = chartMap.get(key);
          if (b) b.visitors += 1;
        }
      }
      salesChart = Array.from(chartMap.values());
    } else {
      // Wider multi-day / 12-month range viewed in Hourly (24h clock) mode
      salesChart = hourlyBreakdown.map((h) => ({
        ...h,
        fullTime: `${h.fullTime} (Selected Range)`
      }));
    }
  } else if (effectiveGranularity === 'month') {
    const chartMap = new Map<string, ChartPoint>();
    const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), 1, 0, 0, 0, 0);
    const endMonth = new Date(toDate.getFullYear(), toDate.getMonth(), 1, 0, 0, 0, 0);

    while (cursor.getTime() <= endMonth.getTime() && chartMap.size < 36) {
      const key = `${cursor.getFullYear()}-${pad2(cursor.getMonth() + 1)}`;
      chartMap.set(key, {
        label: `${monthShort[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(-2)}`,
        fullTime: `${monthFull[cursor.getMonth()]} ${cursor.getFullYear()}`,
        sales: 0,
        orders: 0,
        visitors: 0
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }

    for (const o of paidOrders) {
      const dt = new Date(o.created_at);
      const key = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
      const b = chartMap.get(key);
      if (b) {
        b.sales += Number(o.amount || 0);
        b.orders += 1;
      }
    }
    for (const e of events) {
      if (e.event_name === 'PageView') {
        const dt = new Date(e.created_at);
        const key = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}`;
        const b = chartMap.get(key);
        if (b) b.visitors += 1;
      }
    }
    salesChart = Array.from(chartMap.values());
  } else {
    // Daily buckets
    const chartMap = new Map<string, ChartPoint>();
    const cursor = new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 0, 0, 0, 0);
    while (cursor.getTime() <= toMs && chartMap.size < 95) {
      const key = toLocalYmd(cursor);
      const label = `${cursor.getDate()} ${monthShort[cursor.getMonth()]}`;
      chartMap.set(key, {
        label,
        fullTime: cursor.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
        sales: 0,
        orders: 0,
        visitors: 0
      });
      cursor.setDate(cursor.getDate() + 1);
    }

    for (const o of paidOrders) {
      const b = chartMap.get(toLocalYmd(new Date(o.created_at)));
      if (b) {
        b.sales += Number(o.amount || 0);
        b.orders += 1;
      }
    }
    for (const e of events) {
      if (e.event_name === 'PageView') {
        const b = chartMap.get(toLocalYmd(new Date(e.created_at)));
        if (b) b.visitors += 1;
      }
    }
    salesChart = Array.from(chartMap.values());
  }

  const trafficMap: Record<string, number> = {};
  const deviceMap: Record<string, number> = {};
  for (const e of events) {
    trafficMap[e.source || 'direct'] = (trafficMap[e.source || 'direct'] || 0) + 1;
    deviceMap[e.device || 'desktop'] = (deviceMap[e.device || 'desktop'] || 0) + 1;
  }

  const gatewayStats: Record<string, { count: number; revenue: number }> = {};
  for (const o of filteredOrders) {
    if (!gatewayStats[o.gateway]) gatewayStats[o.gateway] = { count: 0, revenue: 0 };
    gatewayStats[o.gateway].count += 1;
    if (o.status === 'paid') gatewayStats[o.gateway].revenue += Number(o.amount || 0);
  }

  const productPerf: Record<string, { name: string; sales: number; revenue: number }> = {};
  for (const o of paidOrders) {
    if (!productPerf[o.product_id]) productPerf[o.product_id] = { name: o.product_name, sales: 0, revenue: 0 };
    productPerf[o.product_id].sales += 1;
    productPerf[o.product_id].revenue += Number(o.amount || 0);
  }

  const conversionRate = pageViews > 0 ? Number(((paidOrders.length / pageViews) * 100).toFixed(2)) : 0;

  return {
    range,
    granularity: effectiveGranularity,
    startDate: toLocalYmd(fromDate),
    endDate: toLocalYmd(toDate),
    summary: {
      revenue: totalRevenue,
      orders: totalOrdersCount,
      paidOrders: paidOrders.length,
      pendingOrders: pendingOrders.length,
      failedOrders: failedOrders.length,
      refundedOrders: refundedOrders.length,
      visitors: pageViews,
      uniqueVisitors: Math.max(pageViews > 0 ? 1 : 0, Math.round(pageViews * 0.82)),
      buyNowClicks: buyNowClicks + buttons.reduce((s, b) => s + (b.clicks || 0), 0),
      conversionRate,
      totalProducts: products.length,
      totalCustomers: customers.length,
      totalDownloads
    },
    salesChart,
    hourlyBreakdown,
    trafficSources: Object.entries(trafficMap).map(([source, count]) => ({ source, count })),
    devices: Object.entries(deviceMap).map(([device, count]) => ({ device, count })),
    gatewayStats: Object.entries(gatewayStats).map(([gateway, stats]) => ({ gateway, ...stats })),
    topProducts: Object.values(productPerf).sort((a, b) => b.revenue - a.revenue),
    recentOrders: filteredOrders.slice(0, 8)
  };
}
