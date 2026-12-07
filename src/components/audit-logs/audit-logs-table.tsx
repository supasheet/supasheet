import { useMemo } from "react"

import { DataTable } from "#/components/data-table/data-table"
import { DataTableAdvancedToolbar } from "#/components/data-table/data-table-advanced-toolbar"
import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import { DataTableFilterMenu } from "#/components/data-table/data-table-filter-menu"
import { DataTableSelectionBar } from "#/components/data-table/data-table-selection-bar"
import { DataTableSortMenu } from "#/components/data-table/data-table-sort-menu"
import { useDataTable } from "#/hooks/use-data-table"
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
  return (
    <DataTable table={table}>
      <DataTableAdvancedToolbar
        table={table}
        selectionBar={
          <DataTableSelectionBar table={table} filename="audit_logs" />
        }
      >
        <div className="flex flex-1 items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <DataTableFilterMenu table={table} />
            <DataTableSortMenu table={table} />
          </div>
          <DataTableExportButton table={table} filename="audit_logs" />
        </div>
      </DataTableAdvancedToolbar>
    </DataTable>
  )
}
