import { useMemo } from "react"

import { useMutation, useQueryClient } from "@tanstack/react-query"

import { toast } from "sonner"

import { ResourceExport } from "#/components/resource/resource-export"
import {
  getResourceFilterFields,
  ResourceFilter,
} from "#/components/resource/resource-filter"
import { ResourcePagination } from "#/components/resource/resource-pagination"
import {
  getRecordId,
  useResourceUrlState,
  useRowSelection,
} from "#/components/resource/use-resource-table-state"
import { ClearSelectionButton } from "#/components/shared/clear-selection-button"
import { DeleteSelectedRowsButton } from "#/components/shared/delete-selected-rows-button"
import { useHasPermission } from "#/hooks/use-permissions"
import type {
  ColumnSchema,
  FilterPreset,
  ListLayout,
  ResourceSchema,
} from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"
import { deleteBulkResourceMutationOptions } from "#/lib/supabase/data/resource"

import { ResourceFilterPresets } from "../resource-filter-presets"
import { ResourceListEmpty } from "./resource-list-empty"
import { ResourceListRow } from "./resource-list-row"

interface ResourceListProps {
  data: Record<string, unknown>[]
  columnsSchema: ColumnSchema[]
  resourceSchema: ResourceSchema
  listView: ListLayout
  pageCount: number
  filterPresets?: FilterPreset[]
}

export function ResourceList({
  data,
  columnsSchema,
  resourceSchema,
  listView,
  pageCount,
  filterPresets = [],
}: ResourceListProps) {
  const queryClient = useQueryClient()
  const schema = resourceSchema.schema
  const resource = resourceSchema.name
  const primaryKeys = isTableSchema(resourceSchema)
    ? (resourceSchema.primary_keys ?? [])
    : []

  const canDelete = useHasPermission({ schema, resource, action: "delete" })

  const { mutateAsync: deleteRows } = useMutation(
    deleteBulkResourceMutationOptions(schema, resource)
  )

  const fields = useMemo(
    () => getResourceFilterFields({ columnsSchema, resourceSchema }),
    [columnsSchema, resourceSchema]
  )
  const state = useResourceUrlState(fields)
  const selection = useRowSelection(data, (row) =>
    getRecordId(row, primaryKeys)
  )

  const handleDelete = async () => {
    const rows = selection.selectedRows
    try {
      await deleteRows(
        rows.map((row) =>
          Object.fromEntries(
            primaryKeys.map((key) => [key.name, row[key.name]])
          )
        )
      )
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
      {data.length === 0 ? (
        <ResourceListEmpty />
      ) : (
        <div className="min-h-0 flex-1 divide-y overflow-auto rounded-md border bg-background">
          {data.map((record) => (
            <ResourceListRow
              key={getRecordId(record, primaryKeys)}
              record={record}
              selected={selection.isSelected(record)}
              onSelectedChange={(selected) =>
                selection.toggle(record, selected)
              }
              listView={listView}
              schema={schema}
              resource={resource}
              primaryKeys={primaryKeys}
            />
          ))}
        </div>
      )}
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
