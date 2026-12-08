import { useMemo } from "react"

import { DataTable } from "#/components/data-table/data-table"
import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import { DataTableFilter } from "#/components/data-table/data-table-filter"
import { DataTablePagination } from "#/components/data-table/data-table-pagination"
import { DataTableViewOptions } from "#/components/data-table/data-table-view-options"
import { useDataTable } from "#/hooks/use-data-table"
import { DEFAULT_PAGINATION } from "#/lib/data-table-search"
import type { ColumnSchema } from "#/lib/database-meta.types"

import { getTemplateTableColumns } from "./template-table-columns"

interface TemplateTableProps {
  data: Record<string, unknown>[]
  columnsSchema: ColumnSchema[]
  pageCount: number
  filename?: string
}

export function TemplateTable({
  data,
  columnsSchema,
  pageCount,
  filename,
}: TemplateTableProps) {
  const columns = useMemo(
    () => getTemplateTableColumns(columnsSchema),
    [columnsSchema]
  )

  const { table } = useDataTable({
    columns,
    data,
    pageCount,
    initialState: { pagination: DEFAULT_PAGINATION },
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <DataTableFilter table={table} />
        <div className="flex items-center gap-2">
          <DataTableViewOptions table={table} />
          <DataTableExportButton table={table} filename={filename} />
        </div>
      </div>
      <DataTable table={table} className="min-h-0 flex-1" />
      <DataTablePagination table={table} />
    </div>
  )
}
