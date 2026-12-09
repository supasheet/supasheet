import { CustomFormResult } from "#/components/form/custom-form-result"
import { ResourceFormLayout } from "#/components/resource/resource-form-layout"
import { useCustomForm } from "#/hooks/use-custom-form"
import type { ColumnSchema, DatabaseSchemas } from "#/lib/database-meta.types"
import type { FormRow } from "#/lib/supabase/data/form"

export function CustomForm<S extends DatabaseSchemas>({
  schema,
  form: formRow,
  fieldsSchema,
}: {
  schema: S
  form: FormRow<S>
  fieldsSchema: ColumnSchema<S>[]
}) {
  const { meta, writableCols, tableSchema, form, result, close } =
    useCustomForm({
      schema,
      form: formRow,
      fieldsSchema,
    })

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void form.handleSubmit()
        }}
      >
        <div className="mb-4 space-y-1">
          <h2 className="text-lg font-semibold">{meta.name}</h2>
          {meta.description && (
            <p className="text-sm text-muted-foreground">{meta.description}</p>
          )}
        </div>
        <ResourceFormLayout
          tableSchema={tableSchema}
          writableCols={writableCols}
          form={form}
          mode="create"
          headerTitle={meta.name}
          onCancel={close}
        />
      </form>
      {result && <CustomFormResult result={result} />}
    </div>
  )
}
