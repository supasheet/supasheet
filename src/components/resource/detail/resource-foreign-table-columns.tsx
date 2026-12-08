import { ArrowUpRightIcon } from "lucide-react"

import { DataTableColumnHeader } from "#/components/data-table/data-table-column-header"
import { getDataTableSelectColumn } from "#/components/data-table/data-table-select-column"
import { getColumnDefMeta } from "#/lib/columns"
import type { DataTableColumnDef } from "#/lib/data-table-types"
import type {
  ColumnSchema,
  ResourceDataSchema,
  ResourceSchema,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"
import { formatTitle } from "#/lib/format"
import type { ResourceActionRow } from "#/lib/supabase/data/resource"

import { ResourceRowActions } from "../resource-row-actions"
import { ResourceRowCell } from "../resource-row-cell"
import { DetailRecordTrigger } from "../sheet/detail-record-trigger"

export function getResourceForeignTableColumns({
  columnsSchema,
  resourceSchema,
  actions = [],
}: {
  columnsSchema: ColumnSchema[]
  resourceSchema: ResourceSchema
  actions?: ResourceActionRow[]
}): DataTableColumnDef<ResourceDataSchema>[] {
  const tableSchema = isTableSchema(resourceSchema) ? resourceSchema : null
  const primaryKeys = tableSchema?.primary_keys ?? []
  const primaryKeyNames = primaryKeys.map((k) => k.name)

  const toolColumns: DataTableColumnDef<ResourceDataSchema>[] = []

  if (primaryKeys.length > 0) {
    toolColumns.push(getDataTableSelectColumn<ResourceDataSchema>(), {
      id: "detail",
      header: () => <span className="sr-only">Open</span>,
      cell: ({ row }) => (
        <DetailRecordTrigger
          pk={Object.fromEntries(
            primaryKeyNames.map((name) => [name, row.original[name]])
          )}
          primaryKeyNames={primaryKeyNames}
          schema={resourceSchema.schema}
          resource={resourceSchema.name}
          size="icon-xs"
          variant="outline"
          className="size-5 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 [&_svg]:size-3"
        >
          <ArrowUpRightIcon />
        </DetailRecordTrigger>
      ),
      size: 40,
      enableSorting: false,
      enableHiding: false,
    })
  }

  if (actions.length > 0) {
    toolColumns.push({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <ResourceRowActions
          schema={resourceSchema.schema}
          resource={resourceSchema.name}
          record={row.original}
          actions={actions}
          columnsSchema={columnsSchema}
        />
      ),
      size: 40,
      enableSorting: false,
      enableHiding: false,
    })
  }

  const dataColumns = columnsSchema.map(
    (columnSchema): DataTableColumnDef<ResourceDataSchema> => {
      const id = columnSchema.name ?? columnSchema.id
      const meta = getColumnDefMeta(resourceSchema, columnSchema)
      const name = meta.field?.name ?? id
      const title = formatTitle(
        meta.field?.isRelationship && name.endsWith("_id")
          ? name.slice(0, -3)
          : name
      )

      return {
        id,
        accessorKey: id,
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title={title} />
        ),
        cell: ({ row }) => (
          <div className="max-w-72 truncate">
            <ResourceRowCell
              record={row.original}
              columnSchema={columnSchema}
              resourceSchema={resourceSchema}
            />
          </div>
        ),
        enableColumnFilter: true,
        meta: { ...meta, label: title },
      }
    }
  )

  return [...toolColumns, ...dataColumns]
}
