import { getColumnDefMeta } from "#/lib/columns"
import type { DataTableColumnDef } from "#/lib/data-table-types"
import type {
  ColumnSchema,
  ResourceDataSchema,
  ResourceSchema,
  TableMetadata,
  TableSchema,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"

export function getVisibleColumnsSchema(
  resourceSchema: ResourceSchema,
  columnsSchema: ColumnSchema[]
) {
  const tableMeta = JSON.parse(resourceSchema.comment ?? "{}") as TableMetadata
  const select = tableMeta.query?.select
  if (!select) return columnsSchema
  return select
    .map((name) => columnsSchema.find((col) => (col.name ?? col.id) === name))
    .filter((col) => col !== undefined)
}

export const RESOURCE_DATA_COLUMN_DEFAULTS = {
  size: 170,
  minSize: 80,
  enableSorting: true,
  enableHiding: true,
  enableColumnFilter: true,
} as const

function getResourceDataColumn(
  tableSchema: TableSchema | null,
  columnSchema: ColumnSchema
): DataTableColumnDef<ResourceDataSchema> {
  const name = columnSchema.name ?? columnSchema.id
  return {
    id: name,
    accessorKey: name,
    ...RESOURCE_DATA_COLUMN_DEFAULTS,
    meta: getColumnDefMeta(tableSchema, columnSchema),
  }
}

export function getResourceDataColumns({
  columnsSchema,
  resourceSchema,
}: {
  columnsSchema: ColumnSchema[]
  resourceSchema: ResourceSchema
}) {
  const tableSchema = isTableSchema(resourceSchema) ? resourceSchema : null
  return getVisibleColumnsSchema(resourceSchema, columnsSchema).map((col) =>
    getResourceDataColumn(tableSchema, col)
  )
}
