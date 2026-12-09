import { DataTableColumnHeader } from "#/components/data-table/data-table-column-header"
import { getColumnCell, getColumnDefMeta } from "#/lib/columns"
import type { DataTableColumnDef } from "#/lib/data-table-types"
import type {
  ColumnSchema,
  ResourceDataSchema,
} from "#/lib/database-meta.types"
import { formatTitle, toText } from "#/lib/format"

export function getForeignTableColumns(
  columnsSchema: ColumnSchema[]
): DataTableColumnDef<ResourceDataSchema>[] {
  return columnsSchema.map((columnSchema) => {
    const id = columnSchema.name ?? columnSchema.id
    const meta = getColumnDefMeta(null, columnSchema)
    const title = formatTitle(meta.label ?? id)
    const isStructured = ["json", "array"].includes(getColumnCell(columnSchema))

    return {
      id,
      accessorKey: id,
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={title} />
      ),
      cell: ({ row }) => {
        const value = row.original[id]
        return (
          <div
            className={
              isStructured
                ? "max-w-60 truncate font-mono text-xs"
                : "max-w-60 truncate"
            }
          >
            {toText(value)}
          </div>
        )
      },
      enableColumnFilter: true,
      meta: { ...meta, label: title },
    }
  })
}
