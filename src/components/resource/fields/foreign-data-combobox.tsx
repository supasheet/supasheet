import { useEffect, useRef } from "react"

import { useStore } from "@tanstack/react-form"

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
import type { LookupConfig, Relationship } from "#/lib/database-meta.types"
import { toText } from "#/lib/format"
import type { FieldProps } from "#/types/fields"

import type { ResourceFormApi } from "../form-hook"
import { useFieldContext } from "../form-hook"
import {
  type ForeignJoinConfig,
  useForeignRecords,
} from "./use-foreign-records"

export function ForeignDataCombobox({
  columnMetadata,
  relationship,
  joinConfig,
  behavior,
  form,
  onRecordSelect,
}: FieldProps & {
  relationship: Relationship
  joinConfig: ForeignJoinConfig
  behavior?: LookupConfig
  form?: ResourceFormApi
  onRecordSelect?: (record: Record<string, unknown>) => void
}) {
  const field = useFieldContext<unknown>()

  // Watch filter dependencies reactively
  const filterRules = behavior?.filter ?? []
  const watchedValues = useStore(
    // If no base store is provided, cast a minimal fallback to unknown first to
    // satisfy TypeScript when coercing to the expected BaseAtom type.
    (form?.baseStore ??
      ({ subscribe: () => () => {} } as unknown)) as Parameters<
      typeof useStore
    >[0],
    (s) => {
      const vals: Record<string, unknown> = {}
      for (const rule of filterRules) {
        vals[rule.source_column] = (
          s as { values: Record<string, unknown> }
        ).values?.[rule.source_column]
      }
      return vals
    }
  )

  // Clear this field's value when any filter dependency changes
  const prevWatchedRef = useRef(watchedValues)
  useEffect(() => {
    if (!filterRules.length) return
    const prev = prevWatchedRef.current
    const changed = filterRules.some(
      (r) => prev[r.source_column] !== watchedValues[r.source_column]
    )
    if (changed) {
      prevWatchedRef.current = watchedValues
      field.handleChange(null)
    }
  }, [watchedValues])

  const { records, displayColumn } = useForeignRecords({
    relationship,
    joinConfig,
    behavior,
    values: watchedValues,
  })

  const selectedRecord =
    records.find(
      (r) =>
        r[relationship.target_column_name]?.toString() ===
        field.state.value?.toString()
    ) ?? null

  return (
    <Combobox<Record<string, unknown>>
      value={selectedRecord}
      onValueChange={(record) => {
        field.handleChange(
          record ? record[relationship.target_column_name] : null
        )
        if (record) onRecordSelect?.(record)
      }}
      items={records}
      itemToStringLabel={(record) =>
        toText(record[relationship.target_column_name] ?? "")
      }
      isItemEqualToValue={(item, val) =>
        item[relationship.target_column_name] ===
        val[relationship.target_column_name]
      }
      disabled={columnMetadata.disabled}
    >
      <ComboboxInput
        showClear={!columnMetadata.required}
        placeholder={`Search ${relationship.target_table_name}...`}
        className="w-full"
      />
      <ComboboxContent>
        <ComboboxEmpty>No records found.</ComboboxEmpty>
        <ComboboxList>
          {(record) => (
            <ComboboxItem
              key={String(record[relationship.target_column_name])}
              value={record}
            >
              <Item size="xs" className="p-0">
                <ItemContent>
                  <ItemTitle className="whitespace-nowrap">
                    {String(record[displayColumn] ?? "")}
                  </ItemTitle>
                  <ItemDescription>
                    {String(record[relationship.target_column_name] ?? "")}
                  </ItemDescription>
                </ItemContent>
              </Item>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}
