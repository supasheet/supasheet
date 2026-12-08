import type {
  ColumnSchema,
  ResourceSchema,
  TableMetadata,
} from "#/lib/database-meta.types"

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

export const RESOURCE_COLUMN_WIDTH = 170
export const RESOURCE_COLUMN_MIN_WIDTH = 80
