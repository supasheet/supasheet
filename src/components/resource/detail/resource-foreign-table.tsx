import { useMemo } from "react"

import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query"

import { PlusIcon } from "lucide-react"
import { toast } from "sonner"

import { DataTable } from "#/components/data-table/data-table"
import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import { DataTableFilter } from "#/components/data-table/data-table-filter"
import { DataTablePagination } from "#/components/data-table/data-table-pagination"
import { DataTableViewOptions } from "#/components/data-table/data-table-view-options"
import { NewRecordTrigger } from "#/components/resource/sheet/new-record-trigger"
import { getRecordId } from "#/components/resource/use-resource-table-state"
import { ClearSelectionButton } from "#/components/shared/clear-selection-button"
import { DeleteSelectedRowsButton } from "#/components/shared/delete-selected-rows-button"
import { useDataTableSelection } from "#/hooks/use-data-table-selection"
import {
  useLocalDataTable,
  useLocalTableState,
} from "#/hooks/use-local-data-table"
import { useHasPermission } from "#/hooks/use-permissions"
import type {
  ColumnSchema,
  ResourceSchema,
  TableMetadata,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"
import { toText } from "#/lib/format"
import {
  deleteBulkResourceMutationOptions,
  foreignTableDataQueryOptions,
  resourceActionsQueryOptions,
} from "#/lib/supabase/data/resource"

import { getResourceForeignTableColumns } from "./resource-foreign-table-columns"

type ResourceForeignTableProps = {
  parentResource: string
  parentColumn: string
  parentValue: unknown
  resourceSchema: ResourceSchema
  columnsSchema: ColumnSchema[]
  selectClause?: string
}

export function ResourceForeignTable({
  parentResource,
  parentColumn,
  parentValue,
  resourceSchema,
  columnsSchema,
  selectClause,
}: ResourceForeignTableProps) {
  const queryClient = useQueryClient()
  const primaryKeys = isTableSchema(resourceSchema)
    ? (resourceSchema.primary_keys ?? [])
    : []

  const schema = resourceSchema.schema
  const resource = resourceSchema.name

  const canDelete = useHasPermission({ schema, resource, action: "delete" })
  const canInsert = useHasPermission({ schema, resource, action: "insert" })

  const { data: actions = [] } = useQuery(
    resourceActionsQueryOptions(schema, resource)
  )

  const hasParentValue =
    parentValue !== undefined && parentValue !== null && parentValue !== ""

  const defaultQuery = useMemo<TableMetadata["query"]>(() => {
    if (!resourceSchema.comment) return undefined
    try {
      return (JSON.parse(resourceSchema.comment) as TableMetadata).query
    } catch {
      return undefined
    }
  }, [resourceSchema.comment])

  const columns = useMemo(
    () =>
      getResourceForeignTableColumns({
        columnsSchema,
        resourceSchema,
        actions,
      }),
    [columnsSchema, resourceSchema, actions]
  )

  const { query, state } = useLocalTableState(columns)

  const { data: queryResult } = useSuspenseQuery(
    foreignTableDataQueryOptions(
      schema,
      resource,
      parentResource as never,
      parentColumn,
      hasParentValue ? parentValue : "__noop__",
      defaultQuery,
      selectClause,
      query
    )
  )

  const data = hasParentValue ? (queryResult?.result ?? []) : []
  const totalCount = hasParentValue ? (queryResult?.count ?? 0) : 0

  const { table } = useLocalDataTable({
    data,
    columns,
    tableState: state,
    pageCount: Math.max(1, Math.ceil(totalCount / query.perPage)),
    getRowId: primaryKeys.length
      ? (row) => getRecordId(row, primaryKeys)
      : undefined,
  })
  const selection = useDataTableSelection(table)

  const { mutateAsync: deleteRows } = useMutation(
    deleteBulkResourceMutationOptions(schema, resource)
  )

  const handleDelete = async (rows: Record<string, unknown>[]) => {
    try {
      await deleteRows(
        rows.map((row) =>
          Object.fromEntries(
            primaryKeys.map((key) => [key.name, row[key.name]])
          )
        )
      )
      table.resetRowSelection()
      void queryClient.invalidateQueries({
        queryKey: ["supasheet", "resource-data", schema, resource],
      })
      toast.success(
        rows.length === 1 ? "Record deleted" : `${rows.length} records deleted`
      )
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete record"
      )
    }
  }

  const defaults = hasParentValue
    ? { [parentColumn]: toText(parentValue) }
    : undefined

  const newRecordUrl = (() => {
    const params = new URLSearchParams()
    if (defaults) params.set("defaults", JSON.stringify(defaults))
    const qs = params.toString()
    return `/${schema}/resource/${resource}/new${qs ? `?${qs}` : ""}`
  })()

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {selection.count > 0 ? (
          <ClearSelectionButton
            count={selection.count}
            onClear={selection.clear}
          />
        ) : (
          <div className="flex items-center gap-2">
            <DataTableFilter table={table} />
            {canInsert && (
              <NewRecordTrigger
                schema={schema}
                resource={resource}
                defaults={defaults}
                url={newRecordUrl}
              >
                <PlusIcon />
                New record
              </NewRecordTrigger>
            )}
          </div>
        )}
        <div className="flex items-center gap-2">
          {selection.count > 0 ? (
            canDelete &&
            primaryKeys.length > 0 && (
              <DeleteSelectedRowsButton
                count={selection.count}
                onDelete={() => handleDelete(selection.rows)}
              />
            )
          ) : (
            <DataTableViewOptions table={table} />
          )}
          <DataTableExportButton table={table} filename={resource} />
        </div>
      </div>
      <DataTable table={table} />
      <DataTablePagination table={table} />
    </div>
  )
}
