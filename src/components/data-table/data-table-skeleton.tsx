import type * as React from "react"

import { cn } from "cn"

import { Skeleton } from "#/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table"

interface DataTableSkeletonProps extends React.ComponentProps<"div"> {
  columnCount: number
  rowCount?: number
  withToolbar?: boolean
  withPagination?: boolean
}

export function DataTableSkeleton({
  columnCount,
  rowCount = 10,
  withToolbar = true,
  withPagination = true,
  className,
  ...props
}: DataTableSkeletonProps) {
  const columns = Array.from({ length: columnCount }, (_, i) => i)
  const rows = Array.from({ length: rowCount }, (_, i) => i)

  return (
    <div
      data-slot="data-table-skeleton"
      role="status"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    >
      <span className="sr-only">Loading table…</span>

      {withToolbar && (
        <div
          aria-hidden="true"
          className="flex items-center justify-between gap-2"
        >
          <Skeleton className="h-8 w-20" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-8 sm:w-18" />
            <Skeleton className="h-8 w-8 sm:w-20" />
          </div>
        </div>
      )}

      <div aria-hidden="true" className="overflow-hidden rounded-md border">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              {columns.map((col) => (
                <TableHead key={col}>
                  <Skeleton className="h-4 w-20" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row} className="hover:bg-transparent">
                {columns.map((col) => (
                  <TableCell key={col}>
                    <Skeleton className="h-5 w-full" />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {withPagination && (
        <div
          aria-hidden="true"
          className="flex items-center justify-between gap-4 px-2"
        >
          <Skeleton className="hidden h-5 w-40 sm:block" />
          <div className="flex flex-1 items-center justify-between gap-4 sm:flex-none sm:justify-end lg:gap-8">
            <div className="flex items-center gap-2">
              <Skeleton className="hidden h-5 w-24 sm:block" />
              <Skeleton className="h-8 w-[70px]" />
            </div>
            <Skeleton className="h-5 w-20" />
            <div className="flex items-center gap-2">
              <Skeleton className="hidden size-8 lg:block" />
              <Skeleton className="size-8" />
              <Skeleton className="size-8" />
              <Skeleton className="hidden size-8 lg:block" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
