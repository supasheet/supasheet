import { mutationOptions, queryOptions } from "@tanstack/react-query"

import type { ColumnSchema, DatabaseSchemas } from "#/lib/database-meta.types"
import { supabase } from "#/lib/supabase/client"

/** A custom form: a SQL function in a schema whose comment is `{"type": "form"}`. */
export type FormRow<S extends DatabaseSchemas = DatabaseSchemas> = {
  schema: S
  name: string
  arguments: string
  comment: string | null
}

/** Every form in a schema the caller may execute (listed on the schema overview). */
export const formsQueryOptions = <S extends DatabaseSchemas>(schema: S) =>
  queryOptions({
    queryKey: ["supasheet", "forms", schema],
    queryFn: async () => {
      const args: { p_schema: string } = { p_schema: schema }
      const { data, error } = await supabase
        .schema("supasheet")
        .rpc("get_forms", args)
      if (error) throw error
      return (data ?? []) as unknown as FormRow<S>[]
    },
    staleTime: 1000 * 60 * 5,
  })

export const formFieldsQueryOptions = <S extends DatabaseSchemas>(
  schema: S,
  functionName: string
) =>
  queryOptions({
    queryKey: ["supasheet", "schema", "form-fields", schema, functionName],
    queryFn: async () => {
      const { data, error } = await supabase
        .schema("supasheet")
        .rpc("get_form_fields", {
          p_schema: schema,
          p_function_name: functionName,
        })
      if (error) throw error
      return (data as unknown as ColumnSchema<S>[]) ?? []
    },
    staleTime: 1000 * 60 * 5,
  })

export const runFormMutationOptions = () =>
  mutationOptions({
    mutationFn: async ({
      schema,
      functionName,
      params,
    }: {
      schema: DatabaseSchemas
      functionName: string
      params: Record<string, unknown>
    }) => {
      const { data, error } = await supabase
        .schema(schema)
        .rpc(functionName as never, params as never)
      if (error) throw error
      return data
    },
  })
