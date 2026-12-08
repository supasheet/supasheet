import { ChevronDownIcon, FilterIcon } from "lucide-react"

import type { FilterField } from "#/components/shared/filter-builder"
import { Button } from "#/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu"
import type { ColumnFilterItem, JoinOperator } from "#/lib/data-table-types"
import type { FilterPreset } from "#/lib/database-meta.types"
import { getFiltersSignature, ruleToFilterItem } from "#/lib/filter-presets"

const ALL_RECORDS_ID = "__all__"

interface ResourceFilterPresetsProps {
  filterPresets: FilterPreset[]
  fields: FilterField[]
  filters: ColumnFilterItem[]
  onApply: (filters: ColumnFilterItem[], joinOperator: JoinOperator) => void
}

export function ResourceFilterPresets({
  filterPresets,
  fields,
  filters,
  onApply,
}: ResourceFilterPresetsProps) {
  if (filterPresets.length === 0) return null

  const variants = Object.fromEntries(
    fields.map((field) => [field.id, field.variant])
  )

  function getPresetFilters(preset: FilterPreset) {
    return preset.filters.map((rule, index) =>
      ruleToFilterItem(rule, variants, index)
    )
  }

  function handleSelect(value: string) {
    if (value === ALL_RECORDS_ID) {
      onApply([], "and")
      return
    }
    const preset = filterPresets.find((t) => t.id === value)
    if (preset) onApply(getPresetFilters(preset), "and")
  }

  const activePresetId =
    filters.length === 0
      ? ALL_RECORDS_ID
      : filterPresets.find(
          (preset) =>
            getFiltersSignature(getPresetFilters(preset)) ===
            getFiltersSignature(filters)
        )?.id
  const activePreset = filterPresets.find((t) => t.id === activePresetId)
  const triggerLabel =
    activePresetId === ALL_RECORDS_ID
      ? "All records"
      : (activePreset?.name ?? "Custom filter")

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" className="max-w-40 sm:max-w-none" />}
      >
        <FilterIcon className="size-3 shrink-0" />
        <span className="truncate font-medium">{triggerLabel}</span>
        <ChevronDownIcon className="size-3.5 opacity-50" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-fit rounded-lg">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Filter presets</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuRadioGroup
          value={activePresetId}
          onValueChange={handleSelect}
        >
          <DropdownMenuRadioItem value={ALL_RECORDS_ID}>
            All records
          </DropdownMenuRadioItem>
          <DropdownMenuSeparator />
          {filterPresets.map((preset) => (
            <DropdownMenuRadioItem key={preset.id} value={preset.id}>
              {preset.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
