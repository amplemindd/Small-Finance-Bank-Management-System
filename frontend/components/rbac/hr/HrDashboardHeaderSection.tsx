"use client";

import React from "react";

export type HrKpiTone = "amber" | "green" | "blue";

export interface HrKpiMetric {
  label: string;
  value: string | number | null;
  description: string;
  tone: HrKpiTone;
}

export interface HrDashboardHeaderSectionProps {
  metrics: HrKpiMetric[];
  loading?: boolean;
  onWorkforceAnalytics: () => void;
}

const toneStyles: Record<
  HrKpiTone,
  {
    surface: string;
    dot: string;
    description: string;
  }
> = {
  amber: {
    surface: "bg-amber-50",
    dot: "bg-amber-600",
    description: "text-amber-700",
  },
  green: {
    surface: "bg-emerald-50",
    dot: "bg-green-600",
    description: "text-green-700",
  },
  blue: {
    surface: "bg-blue-50",
    dot: "bg-blue-600",
    description: "text-blue-700",
  },
};

export function HrDashboardHeaderSection({
  metrics,
  loading = false,
  onWorkforceAnalytics,
}: HrDashboardHeaderSectionProps) {
  return (
    <div className="space-y-5">
      <header className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold tracking-tight text-[#0F172A] sm:text-[25px]">
            HR Admin Dashboard
          </h1>
          <p className="mt-1 max-w-3xl text-[12px] leading-5 text-slate-500 sm:text-[13px]">
            Workforce overview based on employee, branch, department, approval,
            and audit records available through the SFBMS APIs.
          </p>
        </div>

        <button
          type="button"
          onClick={onWorkforceAnalytics}
          className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-[12px] font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
        >
          Workforce Analytics
        </button>
      </header>

      <section
        aria-label="HR workforce key performance indicators"
        aria-busy={loading}
        className="grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        {metrics.map((metric) => {
          const tone = toneStyles[metric.tone];

          return (
            <article
              key={metric.label}
              className="min-w-0 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold leading-4 text-slate-500">
                  {metric.label}
                </p>

                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone.surface}`}
                >
                  <span className={`h-2.5 w-2.5 rounded-full ${tone.dot}`} />
                </span>
              </div>

              <p className="mt-3 text-[25px] font-bold leading-none tracking-tight text-[#0F172A] tabular-nums">
                {loading ? (
                  <span className="inline-block h-7 w-16 animate-pulse rounded bg-slate-100" />
                ) : (
                  metric.value ?? "—"
                )}
              </p>

              <p
                className={`mt-2 min-h-4 text-[10px] font-medium leading-4 ${tone.description}`}
              >
                {loading ? "Loading..." : metric.description}
              </p>
            </article>
          );
        })}
      </section>
    </div>
  );
}