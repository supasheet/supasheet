import { useMemo } from "react"

import { ResourceExport } from "#/components/resource/resource-export"
import {
  getResourceFilterFields,
  ResourceFilter,
} from "#/components/resource/resource-filter"
import { ResourceFilterPresets } from "#/components/resource/resource-filter-presets"
import { useResourceUrlState } from "#/components/resource/use-resource-table-state"
import type {
  ColumnSchema,
  FilterPreset,
  ResourceSchema,
} from "#/lib/database-meta.types"

interface ResourceViewToolbarProps {
  resourceSchema: ResourceSchema
  columnsSchema: ColumnSchema[]
  filterPresets?: FilterPreset[]
  rows: Record<string, unknown>[]
}

export function ResourceViewToolbar({
  resourceSchema,
  columnsSchema,
  filterPresets = [],
  rows,
}: ResourceViewToolbarProps) {
  const fields = useMemo(
    () => getResourceFilterFields({ columnsSchema, resourceSchema }),
    [columnsSchema, resourceSchema]
  )
  const state = useResourceUrlState(fields)

  return (
    <div className="flex items-center justify-between gap-2">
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
      <ResourceExport
        rows={rows}
        fields={fields}
        filename={resourceSchema.name ?? "export"}
      />
    </div>
  )
}
