import type { ReactTable, RowData } from "@tanstack/react-table"

import { DownloadIcon } from "lucide-react"

import { Button } from "#/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import type { DataTableFeatures } from "#/lib/data-table-features"
import { getVisibleSelectedRows } from "#/lib/data-table-utils"
import { EXPORT_FORMATS, exportTable } from "#/lib/export"

interface DataTableExportButtonProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>
  filename?: string
}

export function DataTableExportButton<TData extends RowData>({
  table,
  filename,
}: DataTableExportButtonProps<TData>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" aria-label="Export" />}
      >
        <DownloadIcon />
        <span className="hidden sm:inline">Export</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {EXPORT_FORMATS.map(({ format, label }) => (
          <DropdownMenuItem
            key={format}
            onClick={() =>
              exportTable(table, {
                format,
                filename,
                excludeColumns: ["select", "actions"],
                onlySelected: getVisibleSelectedRows(table).length > 0,
              })
            }
          >
            Export as {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
