import { useQuery } from "@tanstack/react-query"

import type { ColumnFilterItem } from "#/lib/data-table-types"
import type { LookupConfig, Relationship } from "#/lib/database-meta.types"
import { resourceDataQueryOptions } from "#/lib/supabase/data/resource"

export type ForeignJoinConfig = { table: string; on: string; columns: string[] }

export function useForeignRecords({
  relationship,
  joinConfig,
  behavior,
  values,
}: {
  relationship: Relationship
  joinConfig?: ForeignJoinConfig
  behavior?: LookupConfig
  values: Record<string, unknown>
}) {
  const targetColumn = relationship.target_column_name
  const displayColumn = joinConfig?.columns[0] ?? targetColumn

  const dynamicFilters = (behavior?.filter ?? [])
    .filter(
      (r) => values[r.source_column] != null && values[r.source_column] !== ""
    )
    .map((r, index): ColumnFilterItem => ({
      id: r.target_column,
      variant: "text",
      operator: "eq",
      value: String(values[r.source_column]),
      filterId: `${r.target_column}-${index}`,
    }))

  const joinColumns = joinConfig?.columns ?? []
  const fillColumns = behavior?.fill?.map((r) => r.target_column) ?? []
  const selectColumns = [
    targetColumn,
    ...joinColumns.filter((c) => c !== targetColumn),
    ...fillColumns.filter(
      (c) => c !== targetColumn && !joinColumns.includes(c)
    ),
  ]

  const { data, isLoading } = useQuery(
    resourceDataQueryOptions(
      relationship.target_table_schema,
      relationship.target_table_name,
      { select: selectColumns },
      { page: 1, perPage: 100, filters: dynamicFilters }
    )
  )

  const records: Record<string, unknown>[] = data?.result ?? []

  return { records, isLoading, targetColumn, displayColumn }
}
