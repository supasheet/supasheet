import type { RenderEditCellProps } from "react-data-grid"

import { Checkbox } from "#/components/ui/checkbox"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "#/components/ui/combobox"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "#/components/ui/item"
import { Rating, RatingItem } from "#/components/ui/rating"
import type {
  ColumnSchema,
  JoinClause,
  LookupConfig,
  Relationship,
} from "#/lib/database-meta.types"
import { convertTimeToUserTimezone, getTimeWithTimezone } from "#/lib/time"
import type { ColumnFieldMetadata } from "#/types/fields"

import { useForeignRecords } from "../fields/use-foreign-records"

export type ResourceRow = Record<string, unknown>

export type GridCellMode = "readonly" | "toggle" | "input" | "popup"

export type GridField = {
  name: string
  columnSchema: ColumnSchema
  field: ColumnFieldMetadata
  relationship?: Relationship
  joinConfig?: JoinClause
  lookup?: LookupConfig
}

const TOGGLE_VARIANTS = new Set(["boolean", "rating"])
const READ_ONLY_VARIANTS = new Set(["json", "rich_text", "file", "avatar"])
const NUMBER_VARIANTS = new Set(["number", "money", "percentage", "duration"])

export function isToggleField({ field, relationship }: GridField) {
  return !relationship && TOGGLE_VARIANTS.has(field.variant)
}

export function cellMode(gridField: GridField, canEdit: boolean): GridCellMode {
  const { field, relationship } = gridField
  if (
    !canEdit ||
    field.disabled ||
    field.isPrimaryKey ||
    field.isArray ||
    READ_ONLY_VARIANTS.has(field.variant)
  )
    return "readonly"
  if (relationship) return "popup"
  if (isToggleField(gridField)) return "toggle"
  if (field.variant === "select") return "popup"
  return "input"
}

export function GridToggleCell({
  row,
  gridField,
  editable,
  onChange,
}: {
  row: ResourceRow
  gridField: GridField
  editable: boolean
  onChange: (next: ResourceRow) => void
}) {
  const { name, field } = gridField
  const value = row[name]

  if (field.variant === "boolean") {
    return (
      <div className="flex h-full items-center">
        <Checkbox
          aria-label={field.name}
          checked={value === true}
          disabled={!editable}
          onCheckedChange={(checked) => onChange({ ...row, [name]: checked })}
        />
      </div>
    )
  }

  const rating = Number(value ?? 0)
  return (
    <div className="flex h-full items-center">
      <Rating
        value={rating}
        step={0.5}
        readOnly={!editable}
        onValueChange={(next) => {
          if (next !== rating) onChange({ ...row, [name]: next })
        }}
      >
        {Array.from({ length: 5 }, (_, i) => (
          <RatingItem key={i} />
        ))}
      </Rating>
    </div>
  )
}

type EditorProps = RenderEditCellProps<ResourceRow> & { gridField: GridField }

export function GridCellEditor(props: EditorProps) {
  const { field, relationship } = props.gridField
  if (relationship) return <ForeignKeyEditor {...props} />
  if (field.variant === "select") return <SelectEditor {...props} />
  return <InputEditor {...props} />
}

const inputClassName =
  "size-full bg-background px-2 text-sm text-foreground outline-none"

const pad = (n: number) => String(n).padStart(2, "0")

function toText(value: unknown) {
  if (value == null) return ""
  if (typeof value === "object") return JSON.stringify(value)
  return String(value as string | number | boolean | bigint)
}

function toDateTimeInput(value: unknown) {
  if (value == null || value === "") return ""
  const date = new Date(toText(value))
  if (Number.isNaN(date.getTime())) return ""
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function inputConfig({ field, columnSchema }: GridField) {
  const variant = field.variant
  if (NUMBER_VARIANTS.has(variant))
    return {
      type: "number",
      step: "any",
      toInput: toText,
      fromInput: (v: string) => (v === "" ? null : Number(v)),
    }
  if (variant === "date")
    return {
      type: "date",
      toInput: (v: unknown) => toText(v).slice(0, 10),
      fromInput: (v: string) => (v === "" ? null : v),
    }
  if (variant === "time")
    return {
      type: "time",
      toInput: (v: unknown) => convertTimeToUserTimezone(toText(v)),
      fromInput: getTimeWithTimezone,
    }
  if (variant === "datetime") {
    const withTimeZone = columnSchema.format === "timestamptz"
    return {
      type: "datetime-local",
      toInput: toDateTimeInput,
      fromInput: (v: string) =>
        v === "" ? null : withTimeZone ? new Date(v).toISOString() : v,
    }
  }
  return {
    type: "text",
    toInput: toText,
    fromInput: (v: string) => (v === "" ? null : v),
  }
}

function InputEditor({ row, onRowChange, onClose, gridField }: EditorProps) {
  const { type, step, toInput, fromInput } = inputConfig(gridField)
  return (
    <input
      autoFocus
      type={type}
      step={step}
      className={inputClassName}
      defaultValue={toInput(row[gridField.name])}
      onChange={(e) =>
        onRowChange({ ...row, [gridField.name]: fromInput(e.target.value) })
      }
      onBlur={() => onClose(true, false)}
    />
  )
}

function SelectEditor({ row, onRowChange, onClose, gridField }: EditorProps) {
  const { name, field } = gridField
  const value = toText(row[name])
  return (
    <select
      autoFocus
      className={inputClassName}
      value={value}
      onChange={(e) =>
        onRowChange({ ...row, [name]: e.target.value || null }, true)
      }
      onBlur={() => onClose(false, false)}
    >
      {(!field.required || value === "") && <option value="">—</option>}
      {(field.options ?? []).map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}

function ForeignKeyEditor({
  row,
  onRowChange,
  onClose,
  gridField,
}: EditorProps) {
  const { name, field, joinConfig, lookup } = gridField
  const relationship = gridField.relationship as Relationship
  const { records, targetColumn, displayColumn } = useForeignRecords({
    relationship,
    joinConfig,
    behavior: lookup,
    values: row,
  })

  const value = row[name]
  const selected =
    records.find((r) => r[targetColumn]?.toString() === value?.toString()) ??
    null

  const select = (record: ResourceRow | null) => {
    const next: ResourceRow = {
      ...row,
      [name]: record ? record[targetColumn] : null,
    }
    for (const rule of lookup?.fill ?? []) {
      if (record && record[rule.target_column] !== undefined)
        next[rule.source_column] = record[rule.target_column]
    }
    if (joinConfig) {
      next[joinConfig.alias ?? joinConfig.table] = record
        ? Object.fromEntries(joinConfig.columns.map((c) => [c, record[c]]))
        : null
    }
    onRowChange(next, true)
  }

  return (
    <div
      className="size-full"
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === "Escape") e.stopPropagation()
      }}
    >
      <Combobox<ResourceRow>
        defaultOpen
        value={selected}
        onValueChange={select}
        onOpenChange={(open) => {
          if (!open) onClose(false)
        }}
        items={records}
        itemToStringLabel={(record) => toText(record[displayColumn])}
        isItemEqualToValue={(item, val) =>
          item[targetColumn] === val[targetColumn]
        }
      >
        <ComboboxInput
          autoFocus
          showClear={!field.required}
          placeholder={`Search ${String(relationship.target_table_name)}...`}
          className="size-full rounded-none border-0"
        />
        <ComboboxContent className="w-max">
          <ComboboxEmpty>No records found.</ComboboxEmpty>
          <ComboboxList>
            {(record: ResourceRow) => (
              <ComboboxItem key={String(record[targetColumn])} value={record}>
                <Item size="xs" className="p-0">
                  <ItemContent>
                    <ItemTitle className="whitespace-nowrap">
                      {toText(record[displayColumn])}
                    </ItemTitle>
                    {displayColumn !== targetColumn && (
                      <ItemDescription className="line-clamp-none whitespace-nowrap">
                        {toText(record[targetColumn])}
                      </ItemDescription>
                    )}
                  </ItemContent>
                </Item>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
