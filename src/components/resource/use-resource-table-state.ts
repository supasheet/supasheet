import { useCallback, useMemo, useState } from "react"

import { useNavigate, useSearch } from "@tanstack/react-router"

import type { FilterField } from "#/components/shared/filter-builder"
import {
  getSortingStateParser,
  serializeColumnFilter,
} from "#/lib/data-table-parsers"
import {
  DEFAULT_PAGE_SIZE,
  getTableQuery,
  type TableQuery,
  type TableSearch,
} from "#/lib/data-table-search"
import type {
  ColumnFilterItem,
  ColumnSortItem,
  JoinOperator,
} from "#/lib/data-table-types"
import { getActiveFilters } from "#/lib/data-table-utils"
import { toText } from "#/lib/format"

export interface ResourceTableState {
  query: TableQuery
  setPage: (page: number) => void
  setPerPage: (perPage: number) => void
  setSorting: (sorting: ColumnSortItem[]) => void
  setFilters: (filters: ColumnFilterItem[], joinOperator: JoinOperator) => void
}

const sortingParser = getSortingStateParser()

export function useResourceUrlState(fields: FilterField[]): ResourceTableState {
  const search = useSearch({ strict: false }) as TableSearch
  const navigate = useNavigate()

  const variants = useMemo(
    () => Object.fromEntries(fields.map((field) => [field.id, field.variant])),
    [fields]
  )
  const query = useMemo(
    () => getTableQuery(search, variants),
    [search, variants]
  )

  const update = useCallback(
    (patch: TableSearch) => {
      void navigate({
        to: ".",
        search: (prev: TableSearch) => ({ ...prev, ...patch }),
        replace: true,
      } as never)
    },
    [navigate]
  )

  return useMemo<ResourceTableState>(
    () => ({
      query,
      setPage: (page) => update({ page: page > 1 ? page : undefined }),
      setPerPage: (perPage) =>
        update({
          page: undefined,
          perPage: perPage === DEFAULT_PAGE_SIZE ? undefined : perPage,
        }),
      setSorting: (sorting) =>
        update({
          sort: sorting.length ? sortingParser.serialize(sorting) : undefined,
        }),
      setFilters: (filters, joinOperator) => {
        const patch: TableSearch = {
          page: undefined,
          joinOperator: joinOperator === "and" ? undefined : joinOperator,
        }
        for (const field of fields) patch[field.id] = undefined
        for (const filter of getActiveFilters(filters)) {
          const value = serializeColumnFilter(filter)
          const prev = patch[filter.id] as string | string[] | undefined
          patch[filter.id] = prev === undefined ? value : [prev, value].flat()
        }
        update(patch)
      },
    }),
    [fields, query, update]
  )
}

export function useResourceLocalState(
  initialPerPage = DEFAULT_PAGE_SIZE
): ResourceTableState {
  const [query, setQuery] = useState<TableQuery>({
    page: 1,
    perPage: initialPerPage,
    sorting: [],
    filters: [],
    joinOperator: "and",
  })

  return useMemo<ResourceTableState>(
    () => ({
      query,
      setPage: (page) => setQuery((prev) => ({ ...prev, page })),
      setPerPage: (perPage) =>
        setQuery((prev) => ({ ...prev, page: 1, perPage })),
      setSorting: (sorting) => setQuery((prev) => ({ ...prev, sorting })),
      setFilters: (filters, joinOperator) =>
        setQuery((prev) => ({
          ...prev,
          page: 1,
          filters: getActiveFilters(filters),
          joinOperator,
        })),
    }),
    [query]
  )
}

export function useRowSelection<TRow>(
  rows: TRow[],
  getRowId: (row: TRow) => string
) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    () => new Set()
  )

  const selectedRows = rows.filter((row) => selectedIds.has(getRowId(row)))
  const allSelected = rows.length > 0 && selectedRows.length === rows.length

  return {
    selectedRows,
    count: selectedRows.length,
    allSelected,
    someSelected: selectedRows.length > 0 && !allSelected,
    isSelected: (row: TRow) => selectedIds.has(getRowId(row)),
    toggle: (row: TRow, selected: boolean) =>
      setSelectedIds((prev) => {
        const next = new Set(prev)
        if (selected) next.add(getRowId(row))
        else next.delete(getRowId(row))
        return next
      }),
    toggleAll: (selected: boolean) =>
      setSelectedIds(selected ? new Set(rows.map(getRowId)) : new Set()),
    clear: () => setSelectedIds(new Set()),
  }
}

export type RowSelection<TRow> = ReturnType<typeof useRowSelection<TRow>>

export function getRecordId(
  record: Record<string, unknown>,
  primaryKeys: { name: string }[]
) {
  return primaryKeys.map((key) => toText(record[key.name] ?? "")).join("/")
}

export function getFilterOnlyQuery(
  query: Pick<TableQuery, "filters" | "joinOperator">
): Partial<TableQuery> {
  return { filters: query.filters, joinOperator: query.joinOperator }
}
