import type { ReactTable, RowData } from "@tanstack/react-table"

import { cn } from "cn"

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "#/components/ui/table"
import type { DataTableFeatures } from "#/lib/data-table-features"

interface DataTableProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>
  className?: string
  onRowClick?: (row: TData) => void
}

export function DataTable<TData extends RowData>({
  table,
  className,
  onRowClick,
}: DataTableProps<TData>) {
  return (
    <table.Subscribe
      selector={(state) => ({
        rowSelection: state.rowSelection,
        columnVisibility: state.columnVisibility,
      })}
    >
      {() => {
        const rows = table.getRowModel().rows

        return (
          <div
            data-slot="data-table"
            className={cn(
              "flex flex-col overflow-hidden rounded-md border [&_[data-slot=table-container]]:min-h-0 [&_[data-slot=table-container]]:flex-1 [&_[data-slot=table-container]]:overflow-auto [&_[data-slot=table-header]]:sticky [&_[data-slot=table-header]]:top-0 [&_[data-slot=table-header]]:z-10 [&_[data-slot=table-header]]:bg-background",
              className
            )}
          >
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        colSpan={header.colSpan}
                        style={
                          header.column.columnDef.size
                            ? { width: header.getSize() }
                            : undefined
                        }
                      >
                        {header.isPlaceholder ? null : (
                          <table.FlexRender header={header} />
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {rows.length ? (
                  rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className={cn("group", onRowClick && "cursor-pointer")}
                      data-state={row.getIsSelected() ? "selected" : undefined}
                      onClick={
                        onRowClick ? () => onRowClick(row.original) : undefined
                      }
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={table.getVisibleLeafColumns().length || 1}
                      className="h-24 text-center"
                    >
                      No results.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )
      }}
    </table.Subscribe>
  )
}
