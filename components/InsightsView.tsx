'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';
import { CaretDown, CaretUp } from '@phosphor-icons/react';
import { usePocketwiseStore } from '@/store/usePocketwiseStore';
import { calculateInsightsSummary } from '@/lib/calculations/budget';
import { formatMoney } from '@/lib/utils/money';
import { EmptyState } from './EmptyState';
import { CardHeader } from './CardHeader';
import { useCurrentDate } from '@/hooks/useCurrentDate';

const DONUT_COLORS = [
  '#0F3D3E',
  '#D9534F',
  '#E8A33D',
  '#1F8A5B',
  '#88B3B4',
  '#5B6663',
];

function Sparkline({
  values,
  colorClass,
}: {
  values: number[];
  colorClass: string;
}) {
  const max = Math.max(1, ...values);
  const points = values
    .map((v, i) => {
      const x = Math.round((i / Math.max(1, values.length - 1)) * 92) + 2;
      const y = Math.round(24 - (v / max) * 18);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg
      className={`inline-block w-24 h-7 ${colorClass}`}
      viewBox="0 0 96 28"
      fill="none"
      aria-hidden="true"
    >
      <polyline
        points={points}
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InsightsView() {
  const transactions = usePocketwiseStore((s) => s.transactions);
  const categories = usePocketwiseStore((s) => s.categories);
  const budgets = usePocketwiseStore((s) => s.budgets);
  const currency = usePocketwiseStore((s) => s.settings.currency);

  const [period, setPeriod] = useState<'week' | 'month'>('month');
  const [sortKey, setSortKey] = useState<'spentPaise' | 'sharePct'>(
    'spentPaise'
  );
  const [sortAsc, setSortAsc] = useState(false);

  const { now } = useCurrentDate();
  const monthName = useMemo(
    () => new Intl.DateTimeFormat('en-US', { month: 'long' }).format(now),
    [now]
  );

  const summary = useMemo(
    () =>
      calculateInsightsSummary(transactions, categories, budgets, period, now),
    [transactions, categories, budgets, period, now]
  );

  const sortedRows = useMemo(() => {
    const copy = [...summary.categoryBreakdown];
    copy.sort((a, b) =>
      sortAsc ? a[sortKey] - b[sortKey] : b[sortKey] - a[sortKey]
    );
    return copy;
  }, [summary.categoryBreakdown, sortKey, sortAsc]);

  function handleSort(key: 'spentPaise' | 'sharePct') {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  }

  const dailyTargetPaise = useMemo(
    () => budgets.reduce((s, b) => s + b.dailyLimitPaise, 0),
    [budgets]
  );

  const donutData = useMemo(
    () =>
      summary.categoryBreakdown.map((c, idx) => ({
        name: c.categoryName,
        value: c.spentPaise,
        sharePct: c.sharePct,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
      })),
    [summary.categoryBreakdown]
  );

  const barData = useMemo(
    () =>
      summary.dailyTrend.map((d) => ({
        label: d.label,
        amount: Math.round(d.spentPaise / 100),
        spentPaise: d.spentPaise,
        isToday: d.isToday,
        isOverTarget: d.isOverTarget,
      })),
    [summary.dailyTrend]
  );

  return (
    <div className="flex-1 flex flex-col space-y-8">
      {/* Sub-header with Week / Month Segmented Toggle */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
          Calm patterns from your{' '}
          {period === 'month' ? `${monthName} entries` : 'last 7 days'}
        </p>
        <div
          className="inline-flex p-1 rounded-md bg-pure-white dark:bg-dark-surface-container border border-soft-border dark:border-dark-outline-variant shadow-card"
          role="group"
          aria-label="Timeframe"
        >
          <button
            type="button"
            aria-pressed={period === 'week'}
            onClick={() => setPeriod('week')}
            className={`px-4 py-2 rounded-sm font-title text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
              period === 'week'
                ? 'bg-deep-forest text-light-on-primary'
                : 'text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
            }`}
          >
            Week
          </button>
          <button
            type="button"
            aria-pressed={period === 'month'}
            onClick={() => setPeriod('month')}
            className={`px-4 py-2 rounded-sm font-title text-title-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron ${
              period === 'month'
                ? 'bg-deep-forest text-light-on-primary'
                : 'text-secondary-ink dark:text-dark-on-surface-variant hover:text-ink dark:hover:text-dark-on-surface'
            }`}
          >
            Month
          </button>
        </div>
      </section>

      {transactions.length === 0 ? (
        <section className="flex-1 flex flex-col bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card">
          <EmptyState
            icon="chart"
            title="No spending insights yet"
            description={
              <>
                Log a few entries or load sample data in{' '}
                <Link
                  href="/app/settings"
                  className="text-deep-forest dark:text-saffron underline font-medium"
                >
                  Settings
                </Link>{' '}
                to see your category breakdown and weekly trend.
              </>
            }
          />
        </section>
      ) : (
        <>
          {/* Top Highlighted Card + Income vs Expense Summary */}
          <section className="grid grid-cols-12 gap-gutter-xl items-stretch">
            <article className="col-span-12 lg:col-span-7 h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card flex items-center justify-between gap-6 transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline">
              <div className="space-y-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-saffron-soft text-on-saffron font-label text-label-md">
                  Top category
                </span>
                <h2 className="font-headline text-headline-md text-ink dark:text-dark-on-surface tabular-nums">
                  {summary.topCategory
                    ? `You spent most on ${summary.topCategory.categoryName}: ${formatMoney(summary.topCategory.spentPaise, currency)} (${summary.topCategory.sharePct}%)`
                    : 'No expenses logged in this period'}
                </h2>
                <p className="font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant">
                  {summary.topCategory
                    ? 'A clear view of where most of your money went.'
                    : 'Add an expense to see your top spending category.'}
                </p>
              </div>
            </article>

            <article className="col-span-12 lg:col-span-5 h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card flex flex-col justify-between gap-4 transition-colors duration-state-change hover:border-secondary-ink/40 dark:hover:border-dark-outline">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-md text-ink dark:text-dark-on-surface">
                  Money in vs Money out
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-md tabular-nums ${
                    summary.netPaise >= 0
                      ? 'bg-income-soft text-on-income-soft dark:bg-dark-primary-container dark:text-dark-on-primary-container'
                      : 'bg-overspend-soft text-on-overspend-soft dark:bg-dark-surface-container-high dark:text-dark-error'
                  }`}
                >
                  Net {formatMoney(summary.netPaise, currency, { showSign: true })}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                    Money in
                  </p>
                  <p className="font-display text-[24px] font-semibold text-on-income-soft dark:text-dark-on-primary-container tabular-nums mt-1">
                    {formatMoney(summary.totalEarnedPaise, currency)}
                  </p>
                </div>
                <div className="p-4 rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <p className="font-label text-label-md text-secondary-ink dark:text-dark-on-surface-variant">
                    Money out
                  </p>
                  <p className="font-display text-[24px] font-semibold text-ink dark:text-dark-on-surface tabular-nums mt-1">
                    {formatMoney(summary.totalSpentPaise, currency)}
                  </p>
                </div>
              </div>
            </article>
          </section>

          {/* Charts Row: Donut Chart + Daily Trend Bar Chart */}
          <section className="grid grid-cols-12 gap-gutter-xl items-stretch">
            {/* Donut Chart */}
            <article className="group/card col-span-12 lg:col-span-5 h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card space-y-6">
              <CardHeader
                icon="chart"
                eyebrow="INSIGHTS"
                title="Spending by category"
                subtitle={`Share of ${formatMoney(summary.totalSpentPaise, currency)} total`}
              />

              {donutData.length === 0 ? (
                <EmptyState
                  icon="chart"
                  title="No expenses in this timeframe"
                  description="Switch between Week and Month or add an expense to see the breakdown."
                />
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-6">
                  <div className="relative w-44 h-44 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={donutData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={44}
                          outerRadius={72}
                          paddingAngle={2}
                          stroke="none"
                        >
                          {donutData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(val) =>
                            formatMoney(Number(val), currency)
                          }
                          contentStyle={{
                            borderRadius: '14px',
                            border: '1px solid #E8E2D6',
                            fontSize: '14px',
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="font-headline text-label-md font-bold text-ink dark:text-dark-on-surface tabular-nums">
                        {formatMoney(summary.totalSpentPaise, currency)}
                      </span>
                      <span className="font-body text-[11px] text-secondary-ink dark:text-dark-on-surface-variant">
                        Total out
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-2.5 flex-1 min-w-[140px]">
                    {donutData.slice(0, 5).map((item) => (
                      <li
                        key={item.name}
                        className="flex items-center justify-between text-body-md"
                      >
                        <span className="inline-flex items-center gap-2 text-ink dark:text-dark-on-surface">
                          <span
                            className="w-3 h-3 rounded-full shrink-0"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="tabular-nums text-secondary-ink dark:text-dark-on-surface-variant">
                          {item.sharePct}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>

            {/* Daily Trend Bar Chart */}
            <article className="group/card col-span-12 lg:col-span-7 h-full bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant p-6 shadow-card flex flex-col justify-between space-y-6">
              <CardHeader
                icon="chart"
                eyebrow="TREND"
                title="Daily spending trend"
                subtitle={
                  dailyTargetPaise > 0
                    ? `Last 7 days vs ${formatMoney(dailyTargetPaise, currency)} daily target`
                    : 'Last 7 days'
                }
                badge={`Avg ${formatMoney(summary.dailyAvgPaise, currency)}/d`}
              />

              <div className="w-full h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barData}
                    margin={{ top: 8, right: 8, left: 8, bottom: 0 }}
                  >
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#5B6663', fontSize: 12 }}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(15, 61, 62, 0.06)' }}
                      formatter={(_val, _name, props) => [
                        formatMoney(props.payload.spentPaise, currency),
                        'Spent',
                      ]}
                      contentStyle={{
                        borderRadius: '14px',
                        border: '1px solid #E8E2D6',
                        fontSize: '14px',
                      }}
                    />
                    <Bar dataKey="amount" radius={[6, 6, 0, 0]} maxBarSize={38}>
                      {barData.map((entry) => (
                        <Cell
                          key={entry.label}
                          fill={
                            entry.isOverTarget
                              ? '#D9534F'
                              : entry.isToday
                                ? '#E8A33D'
                                : '#0F3D3E'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>

          {/* Sortable Category Totals Table */}
          <section className="group/card bg-pure-white dark:bg-dark-surface-container rounded-lg border border-soft-border dark:border-dark-outline-variant shadow-card overflow-hidden">
            <CardHeader
              icon="chart"
              eyebrow="BREAKDOWN"
              title="Category breakdown"
              subtitle="Click column headers to sort"
              badge={sortedRows.length}
              className="px-6 pt-5"
            />

            <div className="max-h-[360px] overflow-auto">
            <table className="w-full min-w-[540px] text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-soft-border dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
                  <th
                    scope="col"
                    className="px-6 py-4 font-title text-label-md text-secondary-ink dark:text-dark-on-surface-variant"
                  >
                    Category
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 font-title text-label-md text-ink dark:text-dark-on-surface text-right"
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('spentPaise')}
                      className="inline-flex items-center gap-1 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
                    >
                      Total spent
                      {sortKey === 'spentPaise' &&
                        (sortAsc ? (
                          <CaretUp weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <CaretDown weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                        ))}
                    </button>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 font-title text-label-md text-secondary-ink dark:text-dark-on-surface-variant text-right"
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('sharePct')}
                      className="inline-flex items-center gap-1 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-saffron rounded-sm"
                    >
                      Share
                      {sortKey === 'sharePct' &&
                        (sortAsc ? (
                          <CaretUp weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <CaretDown weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                        ))}
                    </button>
                  </th>
                  <th
                    scope="col"
                    className="px-6 py-4 font-title text-label-md text-secondary-ink dark:text-dark-on-surface-variant text-right"
                  >
                    7-day trend
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-soft-border dark:divide-dark-outline-variant">
                {sortedRows.map((row, idx) => (
                  <tr
                    key={row.categoryId}
                    className="transition-colors duration-state-change hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high"
                  >
                    <td className="px-6 py-4 font-title text-title-md text-ink dark:text-dark-on-surface">
                      {row.categoryName}
                    </td>
                    <td className="px-6 py-4 font-headline text-headline-sm text-ink dark:text-dark-on-surface text-right tabular-nums">
                      {formatMoney(row.spentPaise, currency)}
                    </td>
                    <td className="px-6 py-4 font-body text-body-md text-secondary-ink dark:text-dark-on-surface-variant text-right tabular-nums">
                      {row.sharePct}%
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Sparkline
                        values={row.sparkline}
                        colorClass={
                          idx === 1
                            ? 'text-overspend'
                            : idx === 2
                              ? 'text-saffron'
                              : idx === 3
                                ? 'text-income'
                                : 'text-deep-forest dark:text-dark-on-primary-container'
                        }
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
