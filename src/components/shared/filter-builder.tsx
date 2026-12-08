import { Trash2 } from "lucide-react"

import { Button } from "#/components/ui/button"
import { Checkbox } from "#/components/ui/checkbox"
import { Input } from "#/components/ui/input"
import { Label } from "#/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#/components/ui/select"
import type {
  ColumnFilterItem,
  FilterOperator,
  FilterOption,
  FilterVariant,
} from "#/lib/data-table-types"
import {
  coerceFilterValue,
  getDefaultFilterOperator,
  getFilterOperators,
  getIsValuelessOperator,
  normalizeColumnFilter,
} from "#/lib/data-table-utils"

export interface FilterField {
  id: string
  label: string
  variant: FilterVariant
  options?: FilterOption[]
}

export type AppliedFilter = { id: string; value: unknown } & Partial<
  Pick<ColumnFilterItem, "operator" | "variant" | "filterId">
>

interface FilterItemProps {
  filter: ColumnFilterItem
  fields: FilterField[]
  onChange: (filter: ColumnFilterItem) => void
  onRemove: () => void
}

export function FilterItem({
  filter,
  fields,
  onChange,
  onRemove,
}: FilterItemProps) {
  const field = fields.find((f) => f.id === filter.id)
  const operators = getFilterOperators(filter.variant)

  return (
    <div className="flex flex-col gap-2 rounded-md border p-3">
      <div className="flex items-center gap-2">
        <Select
          value={filter.id}
          onValueChange={(id) => {
            const next = fields.find((f) => f.id === id)
            if (next)
              onChange({ ...createFilterItem(next), filterId: filter.filterId })
          }}
        >
          <SelectTrigger className="min-w-0 flex-1" aria-label="Column">
            <SelectValue>
              {(id: string) => fields.find((f) => f.id === id)?.label ?? id}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {fields.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Remove filter"
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </div>

      <Select
        value={filter.operator}
        onValueChange={(value) => {
          if (!value) return
          const operator = value as FilterOperator
          const wasRelative = filter.operator === "isRelativeToToday"
          const isRelative = operator === "isRelativeToToday"
          onChange({
            ...filter,
            operator,
            value:
              wasRelative !== isRelative
                ? coerceFilterValue(operator, "")
                : coerceFilterValue(operator, filter.value),
          })
        }}
      >
        <SelectTrigger className="w-full" aria-label="Operator">
          <SelectValue>
            {(value: FilterOperator) =>
              operators.find((op) => op.value === value)?.label ?? value
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {operators.map((op) => (
            <SelectItem key={op.value} value={op.value}>
              {op.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {!getIsValuelessOperator(filter.operator) && (
        <FilterValueInput
          filter={filter}
          options={field?.options}
          onChange={(value) => onChange({ ...filter, value })}
        />
      )}
    </div>
  )
}

interface FilterValueInputProps {
  filter: ColumnFilterItem
  options?: { label: string; value: string }[]
  onChange: (value: string | string[]) => void
}

function FilterValueInput({
  filter,
  options,
  onChange,
}: FilterValueInputProps) {
  const { variant, operator, value } = filter
  const values = Array.isArray(value) ? value : [value]

  if (variant === "boolean") {
    return (
      <Select
        value={typeof value === "string" && value ? value : null}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <SelectTrigger className="w-full" aria-label="Value">
          <SelectValue placeholder="Select a value" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="true">True</SelectItem>
          <SelectItem value="false">False</SelectItem>
        </SelectContent>
      </Select>
    )
  }

  if (
    options?.length &&
    (operator === "inArray" || operator === "notInArray")
  ) {
    return (
      <div className="flex max-h-48 flex-col gap-2 overflow-y-auto rounded-md border p-2">
        {options.map((option) => {
          const checked = values.includes(option.value)
          return (
            <Label key={option.value} className="font-normal">
              <Checkbox
                checked={checked}
                onCheckedChange={(next) =>
                  onChange(
                    next
                      ? [...values.filter(Boolean), option.value]
                      : values.filter((v) => v !== option.value)
                  )
                }
              />
              {option.label}
            </Label>
          )
        })}
      </div>
    )
  }

  if (options?.length) {
    return (
      <Select
        value={values[0] || null}
        onValueChange={(next) => onChange(next ?? "")}
      >
        <SelectTrigger className="w-full" aria-label="Value">
          <SelectValue placeholder="Select a value">
            {(selected: string | null) =>
              options.find((o) => o.value === selected)?.label ?? selected
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  if (operator === "isRelativeToToday") {
    const [amount = "", unit = "days"] = (values[0] ?? "").split(" ")
    return (
      <div className="flex items-center gap-2">
        <Input
          type="number"
          aria-label="Amount"
          placeholder="e.g. -7"
          value={amount}
          onChange={(e) =>
            onChange(e.target.value ? `${e.target.value} ${unit}` : "")
          }
        />
        <Select
          value={unit}
          onValueChange={(next) => onChange(amount ? `${amount} ${next}` : "")}
        >
          <SelectTrigger className="w-32" aria-label="Unit">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="days">days</SelectItem>
            <SelectItem value="weeks">weeks</SelectItem>
            <SelectItem value="months">months</SelectItem>
          </SelectContent>
        </Select>
      </div>
    )
  }

  const inputType = getInputType(variant)

  if (operator === "isBetween") {
    const [from = "", to = ""] = values
    return (
      <div className="flex items-center gap-2">
        <Input
          type={inputType}
          aria-label="From"
          placeholder="From"
          value={from}
          onChange={(e) => onChange([e.target.value, to])}
        />
        <span className="text-sm text-muted-foreground">and</span>
        <Input
          type={inputType}
          aria-label="To"
          placeholder="To"
          value={to}
          onChange={(e) => onChange([from, e.target.value])}
        />
      </div>
    )
  }

  return (
    <Input
      type={inputType}
      aria-label="Value"
      placeholder="Enter a value"
      value={values[0] ?? ""}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}

function getInputType(variant: FilterVariant) {
  if (variant === "number" || variant === "range") return "number"
  if (variant === "date" || variant === "dateRange") return "date"
  return "text"
}

let filterCount = 0

export function createFilterItem(field: FilterField): ColumnFilterItem {
  const operator = getDefaultFilterOperator(field.variant)
  return {
    id: field.id,
    variant: field.variant,
    operator,
    value: coerceFilterValue(operator, ""),
    filterId: `${field.id}-${Date.now()}-${filterCount++}`,
  }
}

export function toFilterItems(
  filters: AppliedFilter[],
  fields: FilterField[]
): ColumnFilterItem[] {
  return filters.map((filter) =>
    normalizeColumnFilter(
      filter,
      fields.find((f) => f.id === filter.id)?.variant ?? "text"
    )
  )
}
