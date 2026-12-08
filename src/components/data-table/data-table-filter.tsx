import * as React from "react"

import type {
  Column,
  ColumnSort,
  ReactTable,
  RowData,
} from "@tanstack/react-table"

import { ArrowDownUp, ListFilter, Plus, Trash2 } from "lucide-react"

import {
  createFilterItem,
  type FilterField,
  FilterItem,
  toFilterItems,
} from "#/components/shared/filter-builder"
import { Badge } from "#/components/ui/badge"
import { Button } from "#/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select"
import { Separator } from "#/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "#/components/ui/sheet"
import { useIsMobile } from "#/hooks/use-mobile"
import type { DataTableFeatures } from "#/lib/data-table-features"
import type { ColumnFilterItem, JoinOperator } from "#/lib/data-table-types"
import { getActiveFilters } from "#/lib/data-table-utils"

type FilterColumn<TData extends RowData> = Column<
  DataTableFeatures,
  TData,
  unknown
>

interface DataTableFilterProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>
}

export function DataTableFilter<TData extends RowData>({
  table,
}: DataTableFilterProps<TData>) {
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<ColumnFilterItem[]>([])
  const [joinOperator, setJoinOperator] = React.useState<JoinOperator>("and")
  const [sortDraft, setSortDraft] = React.useState<ColumnSort[]>([])

  const allColumns = table
    .getAllLeafColumns()
    .filter((column) => typeof column.accessorFn !== "undefined")
  const columns = allColumns.filter(
    (column) => column.columnDef.enableColumnFilter === true
  )
  const sortColumns = allColumns.filter((column) => column.getCanSort())
  const fields = columns.map((column): FilterField => ({
    id: column.id,
    label: getColumnLabel(column),
    variant: column.columnDef.meta?.variant ?? "text",
    options: column.columnDef.meta?.options,
  }))

  return (
    <table.Subscribe
      selector={(state) => ({
        columnFilters: state.columnFilters,
        sorting: state.sorting,
      })}
    >
      {({ sorting }) => {
        const activeCount =
          getActiveFilters(
            toFilterItems(table.atoms.columnFilters.get(), fields)
          ).length + sorting.length

        function onOpenChange(nextOpen: boolean) {
          if (nextOpen) {
            setDraft(toFilterItems(table.atoms.columnFilters.get(), fields))
            setJoinOperator(table.getJoinOperator())
            setSortDraft(sorting.map(({ id, desc }) => ({ id, desc })))
          }
          setOpen(nextOpen)
        }

        function addFilter() {
          const field =
            fields.find((f) => !draft.some((d) => d.id === f.id)) ?? fields[0]
          if (!field) return
          setDraft((prev) => [...prev, createFilterItem(field)])
        }

        function updateFilter(filterId: string, next: ColumnFilterItem) {
          setDraft((prev) =>
            prev.map((f) => (f.filterId === filterId ? next : f))
          )
        }

        function removeFilter(filterId: string) {
          setDraft((prev) => prev.filter((f) => f.filterId !== filterId))
        }

        function addSort() {
          const column = sortColumns.find(
            (col) => !sortDraft.some((sort) => sort.id === col.id)
          )
          if (!column) return
          setSortDraft((prev) => [...prev, { id: column.id, desc: false }])
        }

        function apply() {
          table.setJoinOperator(joinOperator)
          table.setColumnFilters(getActiveFilters(draft))
          table.setSorting(sortDraft)
          setOpen(false)
        }

        function reset() {
          setDraft([])
          setJoinOperator("and")
          setSortDraft([])
        }

        if (columns.length === 0 && sortColumns.length === 0) return null

        return (
          <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetTrigger render={<Button variant="outline" />}>
              <ListFilter />
              Filter
              {activeCount > 0 && (
                <Badge variant="secondary" className="h-5 rounded-sm px-1.5">
                  {activeCount}
                </Badge>
              )}
            </SheetTrigger>
            <SheetContent
              side={isMobile ? "bottom" : "right"}
              className="gap-0 data-[side=bottom]:max-h-[85svh] data-[side=right]:sm:max-w-md"
            >
              <SheetHeader className="border-b">
                <SheetTitle>Filter & sort</SheetTitle>
                <SheetDescription>
                  Choose which rows are shown and in what order.
                </SheetDescription>
              </SheetHeader>

              <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
                {columns.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium">Filters</h3>
                      {draft.length > 1 && (
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-muted-foreground">Match</span>
                          <Select
                            value={joinOperator}
                            onValueChange={(value) => {
                              if (value === "and" || value === "or")
                                setJoinOperator(value)
                            }}
                          >
                            <SelectTrigger
                              size="sm"
                              className="w-20"
                              aria-label="Join operator"
                            >
                              <SelectValue>
                                {(value: JoinOperator) =>
                                  value === "or" ? "any" : "all"
                                }
                              </SelectValue>
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="and">all</SelectItem>
                              <SelectItem value="or">any</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                    </div>

                    {draft.map((filter) => (
                      <FilterItem
                        key={filter.filterId}
                        filter={filter}
                        fields={fields}
                        onChange={(next) => updateFilter(filter.filterId, next)}
                        onRemove={() => removeFilter(filter.filterId)}
                      />
                    ))}

                    <Button
                      variant="outline"
                      className="w-full border-dashed"
                      onClick={addFilter}
                    >
                      <Plus />
                      Add filter
                    </Button>
                  </section>
                )}

                {columns.length > 0 && sortColumns.length > 0 && <Separator />}

                {sortColumns.length > 0 && (
                  <section className="flex flex-col gap-3">
                    <h3 className="text-sm font-medium">Sort</h3>

                    {sortDraft.map((sort, index) => (
                      <div key={sort.id} className="flex items-center gap-2">
                        <Select
                          value={sort.id}
                          onValueChange={(id) => {
                            if (!id) return
                            setSortDraft((prev) =>
                              prev.map((s, i) =>
                                i === index ? { ...s, id } : s
                              )
                            )
                          }}
                        >
                          <SelectTrigger
                            className="min-w-0 flex-1"
                            aria-label="Sort column"
                          >
                            <SelectValue>
                              {(id: string) =>
                                getColumnLabel(
                                  sortColumns.find((c) => c.id === id)
                                )
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {sortColumns
                              .filter(
                                (col) =>
                                  col.id === sort.id ||
                                  !sortDraft.some((s) => s.id === col.id)
                              )
                              .map((col) => (
                                <SelectItem key={col.id} value={col.id}>
                                  {getColumnLabel(col)}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <Select
                          value={sort.desc ? "desc" : "asc"}
                          onValueChange={(value) =>
                            setSortDraft((prev) =>
                              prev.map((s, i) =>
                                i === index
                                  ? { ...s, desc: value === "desc" }
                                  : s
                              )
                            )
                          }
                        >
                          <SelectTrigger
                            className="w-32"
                            aria-label="Direction"
                          >
                            <SelectValue>
                              {(value: string) =>
                                value === "desc" ? "Descending" : "Ascending"
                              }
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="asc">Ascending</SelectItem>
                            <SelectItem value="desc">Descending</SelectItem>
                          </SelectContent>
                        </Select>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Remove sort"
                          onClick={() =>
                            setSortDraft((prev) =>
                              prev.filter((_, i) => i !== index)
                            )
                          }
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    ))}

                    <Button
                      variant="outline"
                      className="w-full border-dashed"
                      onClick={addSort}
                      disabled={sortDraft.length >= sortColumns.length}
                    >
                      <ArrowDownUp />
                      Add sort
                    </Button>
                  </section>
                )}
              </div>

              <SheetFooter className="flex-row justify-end border-t">
                <Button
                  variant="ghost"
                  onClick={reset}
                  disabled={!draft.length && !sortDraft.length}
                >
                  Reset
                </Button>
                <Button onClick={apply}>Apply</Button>
              </SheetFooter>
            </SheetContent>
          </Sheet>
        )
      }}
    </table.Subscribe>
  )
}

function getColumnLabel<TData extends RowData>(
  column: FilterColumn<TData> | undefined
) {
  if (!column) return ""
  return column.columnDef.meta?.label ?? column.id
}
