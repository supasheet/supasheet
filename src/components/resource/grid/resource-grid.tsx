import { useCallback, useMemo } from "react"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { DataGrid } from "react-data-grid"

import "react-data-grid/lib/styles.css"

import { toast } from "sonner"

import { ResourceExport } from "#/components/resource/resource-export"
import {
  getResourceFilterFields,
  ResourceFilter,
} from "#/components/resource/resource-filter"
import { ResourcePagination } from "#/components/resource/resource-pagination"
import {
  useResourceUrlState,
  useRowSelection,
} from "#/components/resource/use-resource-table-state"
import { ClearSelectionButton } from "#/components/shared/clear-selection-button"
import { DeleteSelectedRowsButton } from "#/components/shared/delete-selected-rows-button"
import { useHasPermission } from "#/hooks/use-permissions"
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

import { getSortDirection, toSorting } from "../resource-column-header"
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

  const fields = useMemo(
    () => getResourceFilterFields({ columnsSchema, resourceSchema }),
    [columnsSchema, resourceSchema]
  )
  const state = useResourceUrlState(fields)
  const selection = useRowSelection(data, getRowId)

  const handleDelete = async () => {
    const rows = selection.selectedRows
    try {
      await deleteRows(rows.map(getPk))
      selection.clear()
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

  const rowTools = getResourceGridRowToolsColumn({ selection, primaryKeys })
  const dataColumns = [...gridFields.values()].map((gridField) =>
    getResourceGridColumn({
      gridField,
      resourceSchema,
      canEdit,
      sort: getSortDirection(state.query.sorting, gridField.name),
      onSortChange: (direction) =>
        state.setSorting(toSorting(gridField.name, direction)),
      onCellChange,
    })
  )
  const gridColumns = rowTools ? [rowTools, ...dataColumns] : dataColumns

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        {selection.count > 0 ? (
          <ClearSelectionButton
            count={selection.count}
            onClear={selection.clear}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <ResourceFilterPresets
              filterPresets={filterPresets}
              fields={fields}
              filters={state.query.filters}
              onApply={state.setFilters}
            />
            <ResourceFilter
              fields={fields}
              filters={state.query.filters}
              joinOperator={state.query.joinOperator}
              onApply={state.setFilters}
            />
          </div>
        )}
        <div className="flex items-center gap-2">
          {selection.count > 0 && canDelete && primaryKeys.length > 0 && (
            <DeleteSelectedRowsButton
              count={selection.count}
              onDelete={handleDelete}
            />
          )}
          <ResourceExport
            rows={selection.count ? selection.selectedRows : data}
            fields={fields}
            filename={resource}
          />
        </div>
      </div>
      <DataGrid
        className="min-h-0 flex-1 overflow-auto!"
        columns={gridColumns}
        rows={data}
        rowKeyGetter={primaryKeys.length ? getRowId : undefined}
        selectedRows={new Set(selection.selectedRows.map(getRowId))}
        rowClass={() => "group/row"}
        onRowsChange={(next, { indexes }) => {
          for (const index of indexes) onCellChange(data[index], next[index])
        }}
        renderers={{
          noRowsFallback: (
            <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
              No results.
            </div>
          ),
        }}
      />
      <ResourcePagination
        page={state.query.page}
        perPage={state.query.perPage}
        pageCount={pageCount}
        onPageChange={state.setPage}
        onPerPageChange={state.setPerPage}
      />
    </div>
  )
}
