import { useCallback, useMemo } from "react"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import type { ColumnWidths } from "react-data-grid"
import { toast } from "sonner"

import { DataTableAdvancedToolbar } from "#/components/data-table/data-table-advanced-toolbar"
import { DataTableExportButton } from "#/components/data-table/data-table-export-button"
import { DataTableFilterMenu } from "#/components/data-table/data-table-filter-menu"
import { DataTablePagination } from "#/components/data-table/data-table-pagination"
import { DataTableSelectionBar } from "#/components/data-table/data-table-selection-bar"
import { DataTableSortMenu } from "#/components/data-table/data-table-sort-menu"
import { DataGrid } from "#/components/ui/data-grid"
import { useDataTable } from "#/hooks/use-data-table"
import { useHasPermission } from "#/hooks/use-permissions"
import { DEFAULT_PAGINATION } from "#/lib/data-table-search"
import type {
  ColumnSchema,
  FilterPreset,
  ResourceSchema,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"
import {
  deleteBulkResourceMutationOptions,
  updateResourceMutationOptions,
} from "#/lib/supabase/data/resource"

import { getResourceDataColumns } from "../resource-data-columns"
import { ResourceFilterPresets } from "../resource-filter-presets"
import type { ResourceRow } from "./resource-grid-cells"
import {
  getResourceGridColumn,
  getResourceGridFields,
} from "./resource-grid-columns"
import { getResourceGridRowToolsColumn } from "./resource-grid-row-tools"

type ResourceDataCache = { result: ResourceRow[]; count: number | null }

interface ResourceGridProps {
  data: ResourceRow[]
  columnsSchema: ColumnSchema[]
  resourceSchema: ResourceSchema
  pageCount: number
  filterPresets?: FilterPreset[]
}

export function ResourceGrid({
  data,
  columnsSchema,
  resourceSchema,
  pageCount,
  filterPresets = [],
}: ResourceGridProps) {
  const queryClient = useQueryClient()
  const schema = resourceSchema.schema
  const resource = resourceSchema.name
  const isTable = isTableSchema(resourceSchema)
  const primaryKeys = useMemo(
    () =>
      isTableSchema(resourceSchema) ? (resourceSchema.primary_keys ?? []) : [],
    [resourceSchema]
  )

  const canUpdate = useHasPermission({ schema, resource, action: "update" })
  const canDelete = useHasPermission({ schema, resource, action: "delete" })
  const canEdit = isTable && canUpdate && primaryKeys.length > 0

  const { mutateAsync: updateRow } = useMutation(
    updateResourceMutationOptions(schema, resource)
  )
  const { mutateAsync: deleteRows } = useMutation(
    deleteBulkResourceMutationOptions(schema, resource)
  )

  const getPk = useCallback(
    (row: ResourceRow) =>
      Object.fromEntries(primaryKeys.map((key) => [key.name, row[key.name]])),
    [primaryKeys]
  )

  const getRowId = useCallback(
    (row: ResourceRow) => primaryKeys.map((key) => row[key.name]).join("/"),
    [primaryKeys]
  )

  const gridFields = useMemo(
    () => getResourceGridFields(resourceSchema, columnsSchema),
    [resourceSchema, columnsSchema]
  )

  const onCellChange = useCallback(
    (row: ResourceRow, next: ResourceRow) => {
      const changes: ResourceRow = {}
      const display: ResourceRow = {}
      for (const key of Object.keys(next)) {
        if (Object.is(next[key], row[key])) continue
        if (columnsSchema.some((col) => (col.name ?? col.id) === key))
          changes[key] = next[key]
        else display[key] = next[key]
      }
      if (Object.keys(changes).length === 0) return

      const pk = getPk(row)
      const queryKey = ["supasheet", "resource-data", schema, resource]
      const isSameRow = (candidate: ResourceRow) =>
        primaryKeys.every((key) => candidate[key.name] === pk[key.name])

      void queryClient.cancelQueries({ queryKey })
      const snapshot = queryClient.getQueriesData<ResourceDataCache>({
        queryKey,
      })
      queryClient.setQueriesData<ResourceDataCache>({ queryKey }, (old) =>
        old?.result
          ? {
              ...old,
              result: old.result.map((candidate) =>
                isSameRow(candidate)
                  ? { ...candidate, ...changes, ...display }
                  : candidate
              ),
            }
          : old
      )

      updateRow({ pk, data: changes })
        .catch((err: unknown) => {
          for (const [key, value] of snapshot)
            queryClient.setQueryData(key, value)
          toast.error(
            err instanceof Error ? err.message : "Failed to update record"
          )
        })
        .finally(() => {
          void queryClient.invalidateQueries({ queryKey })
        })
    },
    [
      columnsSchema,
      getPk,
      primaryKeys,
      queryClient,
      schema,
      resource,
      updateRow,
    ]
  )

  const handleDelete = async (rows: ResourceRow[]) => {
    try {
      await deleteRows(rows.map(getPk))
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

  const columns = useMemo(
    () => getResourceDataColumns({ columnsSchema, resourceSchema }),
    [columnsSchema, resourceSchema]
  )

  const { table } = useDataTable({
    columns,
    data,
    pageCount,
    initialState: { pagination: DEFAULT_PAGINATION },
    getRowId: primaryKeys.length ? getRowId : undefined,
  })

  const handleColumnWidthsChange = useCallback(
    (widths: ColumnWidths) => {
      const columnIds = new Set(table.getAllLeafColumns().map((c) => c.id))
      const resized: Record<string, number> = {}
      for (const [key, { type, width }] of widths) {
        if (type === "resized" && columnIds.has(key)) resized[key] = width
      }
      if (Object.keys(resized).length > 0)
        table.setColumnSizing((prev) => ({ ...prev, ...resized }))
    },
    [table]
  )

  const getGridColumns = () => {
    const rowTools = getResourceGridRowToolsColumn({
      table,
      primaryKeys,
      getRowId,
    })
    const dataColumns = table.getVisibleLeafColumns().flatMap((column) => {
      const gridField = gridFields.get(column.id)
      return gridField
        ? [
            getResourceGridColumn({
              column,
              gridField,
              resourceSchema,
              canEdit,
              onCellChange,
            }),
          ]
        : []
    })
    return rowTools ? [rowTools, ...dataColumns] : dataColumns
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
      <DataTableAdvancedToolbar
        table={table}
        selectionBar={
          <DataTableSelectionBar
            table={table}
            filename={resource}
            onDelete={
              canDelete && primaryKeys.length ? handleDelete : undefined
            }
          />
        }
      >
        <div className="flex flex-1 items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <ResourceFilterPresets
              table={table}
              filterPresets={filterPresets}
            />
            <DataTableFilterMenu table={table} />
            <DataTableSortMenu table={table} />
          </div>
          <DataTableExportButton table={table} filename={resource} />
        </div>
      </DataTableAdvancedToolbar>
      <table.Subscribe
        selector={(state) => ({
          rowSelection: state.rowSelection,
          columnVisibility: state.columnVisibility,
          columnOrder: state.columnOrder,
          columnSizing: state.columnSizing,
        })}
      >
        {({ rowSelection }) => (
          <DataGrid
            className="min-h-0 flex-1 overflow-auto!"
            columns={getGridColumns()}
            rows={data}
            rowKeyGetter={primaryKeys.length ? getRowId : undefined}
            selectedRows={
              new Set(
                Object.keys(rowSelection).filter((id) => rowSelection[id])
              )
            }
            rowClass={() => "group/row"}
            onRowsChange={(next, { indexes }) => {
              for (const index of indexes)
                onCellChange(data[index], next[index])
            }}
            onColumnWidthsChange={handleColumnWidthsChange}
            renderers={{
              noRowsFallback: (
                <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
                  No results.
                </div>
              ),
            }}
          />
        )}
      </table.Subscribe>
      <DataTablePagination table={table} />
    </div>
  )
}
