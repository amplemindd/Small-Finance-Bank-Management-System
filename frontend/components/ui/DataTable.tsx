'use client';

import React, { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  widthClass?: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  rowKey: (row: T, index: number) => string;
  pageSize?: number;
  totalLabel?: string;
  isPreviewData?: boolean;
  emptyMessage?: string;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  pageSize = 8,
  totalLabel,
  isPreviewData = false,
  emptyMessage = 'No matching records found.',
}: DataTableProps<T>) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(data.length / pageSize));
  const safePage = Math.min(page, totalPages);

  const pagedData = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return data.slice(start, start + pageSize);
  }, [data, safePage, pageSize]);

  const pageItems = useMemo<(number | 'ellipsis')[]>(() => {
    if (totalPages <= 7) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }
    const items: (number | 'ellipsis')[] = [1];
    const start = Math.max(2, safePage - 1);
    const end = Math.min(totalPages - 1, safePage + 1);
    if (start > 2) items.push('ellipsis');
    for (let i = start; i <= end; i += 1) items.push(i);
    if (end < totalPages - 1) items.push('ellipsis');
    items.push(totalPages);
    return items;
  }, [totalPages, safePage]);

  const startIdx = data.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(data.length, safePage * pageSize);

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto rounded-[10px] border border-[#E2E8F0] bg-white">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-[11px] font-semibold uppercase tracking-[0.04em] text-[#64748B] ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  } ${col.widthClass ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F1F5F9]">
            {pagedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[#64748B]">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pagedData.map((row, idx) => (
                <tr key={rowKey(row, idx)} className="transition-colors hover:bg-[#F8FAFC]/80">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-[13px] text-[#334155] ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      } ${col.widthClass ?? ''}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar matching SA / Table Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
          <span>
            {totalLabel ??
              (data.length === 0
                ? '0 records'
                : `Showing ${startIdx}–${endIdx} of ${data.length} ${data.length === 1 ? 'record' : 'records'}`)}
          </span>
          {isPreviewData ? <Badge tone="neutral">Preview Data</Badge> : null}
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          {pageItems.map((pg, i) =>
            pg === 'ellipsis' ? (
              <span
                key={`ellipsis-${i}`}
                className="inline-flex h-8 min-w-[24px] items-center justify-center text-xs text-[#64748B]"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={pg}
                type="button"
                onClick={() => setPage(pg)}
                className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer ${
                  pg === safePage
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]'
                }`}
              >
                {pg}
              </button>
            )
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
