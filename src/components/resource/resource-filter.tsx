import * as React from "react"

import { ListFilter, Plus } from "lucide-react"

import { getVisibleColumnsSchema } from "#/components/resource/resource-data-columns"
import {
  type AppliedFilter,
  createFilterItem,
  FilterItem,
  type FilterField,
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
import { getColumnDefMeta } from "#/lib/columns"
import type { ColumnFilterItem, JoinOperator } from "#/lib/data-table-types"
import { getActiveFilters } from "#/lib/data-table-utils"
import type { ColumnSchema, ResourceSchema } from "#/lib/database-meta.types"
import { isTableSchema } from "#/lib/database-meta.types"
import { formatTitle } from "#/lib/format"

export function getResourceFilterFields({
  columnsSchema,
  resourceSchema,
}: {
  columnsSchema: ColumnSchema[]
  resourceSchema?: ResourceSchema
}): FilterField[] {
  const tableSchema =
    resourceSchema && isTableSchema(resourceSchema) ? resourceSchema : null
  const columns = resourceSchema
    ? getVisibleColumnsSchema(resourceSchema, columnsSchema)
    : columnsSchema

  return columns.map((column) => {
    const id = column.name ?? column.id
    const meta = getColumnDefMeta(tableSchema, column)
    const label = meta.label ?? id
    return {
      id,
      label: formatTitle(
        meta.field?.isRelationship && label.endsWith("_id")
          ? label.slice(0, -3)
          : label
      ),
      variant: meta.variant ?? "text",
      options: meta.options,
    }
  })
}

interface ResourceFilterProps {
  fields: FilterField[]
  filters: AppliedFilter[]
  joinOperator: JoinOperator
  onApply: (filters: ColumnFilterItem[], joinOperator: JoinOperator) => void
}

export function ResourceFilter({
  fields,
  filters,
  joinOperator,
  onApply,
}: ResourceFilterProps) {
  const isMobile = useIsMobile()
  const [open, setOpen] = React.useState(false)
  const [draft, setDraft] = React.useState<ColumnFilterItem[]>([])
  const [draftJoin, setDraftJoin] = React.useState<JoinOperator>("and")

  const activeCount = getActiveFilters(toFilterItems(filters, fields)).length

  function onOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setDraft(toFilterItems(filters, fields))
      setDraftJoin(joinOperator)
    }
    setOpen(nextOpen)
  }

  function addFilter() {
    const field =
      fields.find((f) => !draft.some((d) => d.id === f.id)) ?? fields[0]
    if (!field) return
    setDraft((prev) => [...prev, createFilterItem(field)])
  }

  function apply() {
    onApply(getActiveFilters(draft), draftJoin)
    setOpen(false)
  }

  if (fields.length === 0) return null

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
          <SheetTitle>Filters</SheetTitle>
          <SheetDescription>
            {draft.length === 0
              ? "No filters applied."
              : "Only records matching these filters are shown."}
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
          {draft.length > 1 && (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Match</span>
              <Select
                value={draftJoin}
                onValueChange={(value) => {
                  if (value === "and" || value === "or") setDraftJoin(value)
                }}
              >
                <SelectTrigger
                  size="sm"
                  className="w-20"
                  aria-label="Join operator"
                >
                  <SelectValue>
                    {(value: JoinOperator) => (value === "or" ? "any" : "all")}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="and">all</SelectItem>
                  <SelectItem value="or">any</SelectItem>
                </SelectContent>
              </Select>
              <span className="text-muted-foreground">of these filters</span>
            </div>
          )}

          {draft.map((filter) => (
            <FilterItem
              key={filter.filterId}
              filter={filter}
              fields={fields}
              onChange={(next) =>
                setDraft((prev) =>
                  prev.map((f) => (f.filterId === filter.filterId ? next : f))
                )
              }
              onRemove={() =>
                setDraft((prev) =>
                  prev.filter((f) => f.filterId !== filter.filterId)
                )
              }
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
        </div>

        <SheetFooter className="flex-row justify-end border-t">
          <Button
            variant="ghost"
            onClick={() => {
              setDraft([])
              setDraftJoin("and")
            }}
            disabled={!draft.length}
          >
            Reset
          </Button>
          <Button onClick={apply}>Apply</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
