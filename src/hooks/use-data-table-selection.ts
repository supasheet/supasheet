import { useSelector } from "@tanstack/react-store"
import type { ReactTable, RowData } from "@tanstack/react-table"

import type { DataTableFeatures } from "#/lib/data-table-features"
import { getVisibleSelectedRows } from "#/lib/data-table-utils"

export function useDataTableSelection<TData extends RowData>(
  table: ReactTable<DataTableFeatures, TData, unknown>
) {
  useSelector(table.atoms.rowSelection)
  const rows = getVisibleSelectedRows(table).map((row) => row.original)

  return {
    rows,
    count: rows.length,
    clear: () => table.resetRowSelection(),
  }
}
