"use client"

import { ChevronLeft, ChevronRight } from "lucide-react"
import { useI18n } from "@/i18n/i18n-context"

export interface PaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
  showFirstLast?: boolean
}

export function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className,
  showFirstLast = false,
}: PaginationProps) {
  const { t } = useI18n()
  if (totalPages <= 1) return null

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1)

  return (
    <nav
      className={`flex items-center justify-center gap-2 py-4 text-sm ${className ?? ""}`}
      aria-label={t("Pagination")}
    >
      {showFirstLast && (
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={currentPage <= 1}
          className="flex items-center gap-1 rounded px-3 py-2 text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
        >
          <span className="sr-only">{t("First page")}</span>
          ≪
        </button>
      )}
      <button
        type="button"
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="flex items-center gap-1 rounded px-3 py-2 text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
      >
        <ChevronLeft className="h-4 w-4" />
        <span className="sr-only">{t("Previous page")}</span>
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          aria-current={p === currentPage ? "page" : undefined}
          className={`min-w-10 rounded px-3 py-2 text-center ${
            p === currentPage
              ? "bg-serp-active font-medium text-serp-fg"
              : "text-serp-link underline-offset-2 hover:underline"
          }`}
        >
          {p}
        </button>
      ))}
      <button
        type="button"
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="flex items-center gap-1 rounded px-3 py-2 text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
      >
        <ChevronRight className="h-4 w-4" />
        <span className="sr-only">{t("Next page")}</span>
      </button>
      {showFirstLast && (
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={currentPage >= totalPages}
          className="flex items-center gap-1 rounded px-3 py-2 text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
        >
          <span className="sr-only">{t("Last page")}</span>
          ≫
        </button>
      )}
    </nav>
  )
}

export interface PaginationInfoProps {
  currentPage: number
  totalPages: number
  totalItems: number
  itemsPerPage: number
  className?: string
}

export function PaginationInfo({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  className,
}: PaginationInfoProps) {
  const { t } = useI18n()
  if (totalPages <= 1) return null

  const startItem = (currentPage - 1) * itemsPerPage + 1
  const endItem = Math.min(currentPage * itemsPerPage, totalItems)

  return (
    <p className={`text-sm text-serp-meta ${className ?? ""}`}>
      {t("Showing {start} - {end} of {total} items", { start: startItem, end: endItem, total: totalItems })}
    </p>
  )
}

export interface PaginationAdvancedProps {
  page: number
  total: number
  pageSize: number
  onPageChange: (page: number, pageSize?: number) => void
  loading?: boolean
  itemLabel?: string
  className?: string
}

export function PaginationAdvanced({
  page,
  total,
  pageSize,
  onPageChange,
  itemLabel,
  className,
}: PaginationAdvancedProps) {
  const { t } = useI18n()
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(page, totalPages)

  if (totalPages <= 1 && total > 0) return null

  const startItem = (safePage - 1) * pageSize + 1
  const endItem = Math.min(safePage * pageSize, total)

  const pageSizes = [5, 10, 25, 50]

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 pt-4 border-t ${className ?? ""}`}
    >
      <div className="flex items-center gap-4">
        {total > 0 && (
          <span className="text-sm text-muted-foreground">
            {t("Showing {start} - {end} of {total} {label}", {
              start: startItem,
              end: endItem,
              total,
              label: itemLabel ?? t("items"),
            })}
          </span>
        )}
        {pageSizes.length > 1 && (
          <select
            value={pageSize}
            onChange={(e) => {
              const newSize = Number(e.target.value)
              // Adjust page to keep user anchored to same data region
              const newPage = Math.min(
                page,
                Math.ceil(total / newSize),
              )
              onPageChange(newPage, newSize)
            }}
            className="rounded border bg-background px-2 py-1 text-sm shadow-sm focus:border-primary focus:ring-1 focus:ring-primary"
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {t("{size} per page", { size })}
              </option>
            ))}
          </select>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(safePage - 1, pageSize)}
            disabled={safePage <= 1}
            className="flex items-center gap-1 rounded px-2 py-1 text-sm text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
          >
            ←
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1)
            .filter((p) => {
              // Show first, last, current, and neighbors
              if (totalPages <= 7) return true
              if (p === 1 || p === totalPages) return true
              if (Math.abs(p - safePage) <= 1) return true
              return false
            })
            .map((p, idx, arr) => {
              // Add ellipsis between gaps
              if (idx > 0) {
                const prev = arr[idx - 1]
                if (p - prev > 1) {
                  return (
                    <span key={`ellipsis-${p}`} className="px-1 text-muted-foreground">
                      …
                    </span>
                  )
                }
              }
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p, pageSize)}
                  aria-current={p === safePage ? "page" : undefined}
                  className={`min-w-[32px] rounded px-2 py-1 text-sm text-center ${
                    p === safePage
                      ? "bg-serp-active font-medium text-serp-fg"
                      : "text-serp-link hover:bg-serp-hover"
                  }`}
                >
                  {p}
                </button>
              )
            })}
          <button
            type="button"
            onClick={() => onPageChange(safePage + 1, pageSize)}
            disabled={safePage >= totalPages}
            className="flex items-center gap-1 rounded px-2 py-1 text-sm text-serp-link hover:bg-serp-hover disabled:cursor-not-allowed disabled:text-serp-disabled disabled:hover:bg-transparent"
          >
            →
          </button>
        </div>
      )}
    </div>
  )
}
