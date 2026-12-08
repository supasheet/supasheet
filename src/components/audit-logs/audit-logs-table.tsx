import { useMemo } from "react"

import { DataTable } from "#/components/data-table/data-table"
import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import { DataTableFilter } from "#/components/data-table/data-table-filter"
import { DataTablePagination } from "#/components/data-table/data-table-pagination"
import { DataTableViewOptions } from "#/components/data-table/data-table-view-options"
import { ClearSelectionButton } from "#/components/shared/clear-selection-button"
import { useDataTable } from "#/hooks/use-data-table"
import { useDataTableSelection } from "#/hooks/use-data-table-selection"
import { DEFAULT_PAGINATION } from "#/lib/data-table-search"
import type { ColumnSchema } from "#/lib/database-meta.types"

import type { AuditLog } from "./audit-logs-table-columns"
import { getAuditLogsTableColumns } from "./audit-logs-table-columns"

interface AuditLogTableProps {
  data: AuditLog[]
  columnsSchema: ColumnSchema<"supasheet">[]
  pageCount: number
}

export function AuditLogTable({
  data,
  columnsSchema,
  pageCount,
}: AuditLogTableProps) {
  const columns = useMemo(
    () => getAuditLogsTableColumns({ columnsSchema }),
    [columnsSchema]
  )
  const { table } = useDataTable({
    columns,
    data,
    pageCount,
    initialState: { pagination: DEFAULT_PAGINATION },
    getRowId: (row) => row.id,
  })
  const selection = useDataTableSelection(table)

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {selection.count > 0 ? (
          <ClearSelectionButton
            count={selection.count}
            onClear={selection.clear}
          />
        ) : (
          <DataTableFilter table={table} />
        )}
        <div className="flex items-center gap-2">
          {selection.count === 0 && <DataTableViewOptions table={table} />}
          <DataTableExportButton table={table} filename="audit_logs" />
        </div>
      </div>
      <DataTable table={table} className="min-h-0 flex-1" />
      <DataTablePagination table={table} />
    </div>
  )
}
