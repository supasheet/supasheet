import type * as LucideIcons from "lucide-react"
import type { LucideIcon } from "lucide-react"

import { METADATA_COLUMNS } from "#/config/database.config"

import type { Database } from "./database.types"

export type ResourceDataSchema = Record<string, unknown>

export type DatabaseSchemas = keyof Database

export type ColumnName = string

export type TableAlias = string

export type EmbedKey = string

export type IconName = {
  [K in keyof typeof LucideIcons]: (typeof LucideIcons)[K] extends LucideIcon
    ? K
    : never
}[keyof typeof LucideIcons]

// Distributive over TSchema (the outer `TSchema extends DatabaseSchemas`):
// for a union of schemas, the result is the union of each schema's names.
// Without it, `keyof` of the union keeps only names shared by every schema,
// which made `DatabaseTables<DatabaseSchemas>` resolve to `never`.
export type DatabaseTables<TSchema extends DatabaseSchemas> =
  TSchema extends DatabaseSchemas
    ? Database[TSchema] extends { Tables: infer TTables }
      ? TTables extends Record<string, unknown>
        ? keyof TTables & string
        : never
      : never
    : never
export type DatabaseViews<TSchema extends DatabaseSchemas> =
  TSchema extends DatabaseSchemas
    ? Database[TSchema] extends { Views: infer TViews }
      ? TViews extends Record<string, unknown>
        ? keyof TViews & string
        : never
      : never
    : never

export type ColumnSchema<S extends DatabaseSchemas = DatabaseSchemas> =
  Database["supasheet"]["Views"]["columns"]["Row"] & {
    id: string
    name: ColumnName
    schema: S
    table: DatabaseTables<S> | DatabaseViews<S>
  }

export type TableSchema<S extends DatabaseSchemas = DatabaseSchemas> = Omit<
  Database["supasheet"]["Views"]["tables"]["Row"],
  "name" | "schema" | "relationships" | "primary_keys"
> & {
  id: number
  schema: S
  name: DatabaseTables<S>
  relationships: Relationship[] | null
  primary_keys: PrimaryKey[] | null
}

export type ViewSchema<S extends DatabaseSchemas = DatabaseSchemas> =
  Database["supasheet"]["Views"]["views"]["Row"] & {
    id: number
    schema: S
    name: DatabaseViews<S>
  }

export type ResourceSchema<S extends DatabaseSchemas = DatabaseSchemas> =
  | TableSchema<S>
  | ViewSchema<S>

export function isTableSchema<S extends DatabaseSchemas>(
  schema: ResourceSchema<S>
): schema is TableSchema<S> {
  return "primary_keys" in schema
}

export function parseComment<T>(
  comment: string | null | undefined,
  fallback: T
): T {
  if (!comment) return fallback
  try {
    return JSON.parse(comment) as T
  } catch {
    return fallback
  }
}

export function getMetaFields(
  resourceSchema: ResourceSchema | null
): ColumnName[] {
  if (!resourceSchema || !isTableSchema(resourceSchema)) return METADATA_COLUMNS
  const meta = parseComment<TableMetadata>(resourceSchema.comment, {})
  return meta.fields?.metadata ?? METADATA_COLUMNS
}

export type PrimaryKey = {
  name: ColumnName
  schema: DatabaseSchemas
  table_id: number
  table_name: DatabaseTables<DatabaseSchemas>
}

export type Relationship = {
  id: number
  constraint_name: string
  source_schema: DatabaseSchemas
  source_table_name: DatabaseTables<DatabaseSchemas>
  source_column_name: ColumnName
  target_table_schema: DatabaseSchemas
  target_table_name: DatabaseTables<DatabaseSchemas>
  target_column_name: ColumnName
}

export type FormMode = "create" | "update" | "read"

/** PostgREST-style operators used by comment-JSON filter rules and conditions. */
export type FilterOperator =
  | "eq"
  | "neq"
  | "lt"
  | "lte"
  | "gt"
  | "gte"
  | "like"
  | "ilike"
  | "is"
  | "in"
  | "not.ilike"
  | "not.is"
  | "not.in"

export type FieldCondition = {
  id: ColumnName
  operator: FilterOperator
  value: string | string[]
}

export type FieldBehavior = {
  visible?: FieldCondition[]
  required?: FieldCondition[]
  read_only?: FieldCondition[]
}

export type LookupFillRule = {
  source_column: ColumnName
  target_column: ColumnName
}

export type LookupFilterRule = {
  source_column: ColumnName
  target_column: ColumnName
}

export type LookupConfig = {
  fill?: LookupFillRule[]
  filter?: LookupFilterRule[]
}

export type FieldSectionFields =
  | ColumnName[]
  | Partial<Record<FormMode, ColumnName[]>>

export type FieldSection = {
  id: string
  title: string
  description?: string
  icon?: IconName
  fields: FieldSectionFields
  collapsible?: boolean
}

export type FilterRule = {
  id: ColumnName
  value: string | string[]
  operator: FilterOperator
}

export type SortRule = {
  id: ColumnName
  desc: boolean
}

export type JoinClause = {
  table: string
  on: string
  alias?: TableAlias
  columns: ColumnName[]
}

export type QueryConfig = {
  sort?: SortRule[]
  filter?: FilterRule[]
  join?: JoinClause[]
  select?: ColumnName[]
}

type BaseViewLayout = {
  id: string
  name: string
}

export type KanbanLayout = BaseViewLayout & {
  type: "kanban"
  group: ColumnName
  title: ColumnName
  description?: ColumnName
  badge?: ColumnName
  date?: ColumnName
  read_only?: boolean
}

export type CalendarLayout = BaseViewLayout & {
  type: "calendar"
  title: ColumnName
  start_date: ColumnName
  end_date?: ColumnName
  badge?: ColumnName
  read_only?: boolean
}

export type GalleryLayout = BaseViewLayout & {
  type: "gallery"
  cover: ColumnName
  title: ColumnName
  description?: ColumnName
  badge?: ColumnName
}

export type ListLayout = BaseViewLayout & {
  type: "list"
  title: ColumnName
  description?: ColumnName
  field_1?: ColumnName
  field_2?: ColumnName
}

export type TreeLayout = BaseViewLayout & {
  type: "tree"
  parent: ColumnName
  title: ColumnName
  secondary?: ColumnName
}

export type GanttLayout = BaseViewLayout & {
  type: "gantt"
  title: ColumnName
  start_date: ColumnName
  end_date: ColumnName
  group?: ColumnName
  progress?: ColumnName
  badge?: ColumnName
  read_only?: boolean
}

export type ViewLayout =
  | KanbanLayout
  | CalendarLayout
  | GalleryLayout
  | ListLayout
  | TreeLayout
  | GanttLayout

export type ViewLayoutType = ViewLayout["type"]

export type DetailHeader = {
  title?: ColumnName
  badges?: ColumnName[]
}

export type DetailConfig = {
  header?: DetailHeader
  tabs?: EmbedKey[]
  timelines?: EmbedKey[]
}

export type FilterPreset = {
  id: string
  name: string
  description?: string
  icon?: IconName
  filters: FilterRule[]
}

export type ResourceLink = {
  id: string
  name: string
  url: string
  icon?: IconName
  description?: string
}

export type FieldsConfig = {
  sections?: FieldSection[]
  metadata?: ColumnName[]
}

export type TableFieldsConfig = FieldsConfig & {
  quick_create?: ColumnName[]
  behavior?: Record<ColumnName, FieldBehavior>
  lookups?: Record<ColumnName, LookupConfig>
}

type BaseResourceMetadata = {
  display?: "block" | "none"
  name?: string
  description?: string
  icon?: IconName
  collapsible_group?: string
  singleton?: boolean
  primary_view?: string
  views?: ViewLayout[]
  filter_presets?: FilterPreset[]
  links?: ResourceLink[]
  fields?: FieldsConfig
}

export type TableMetadata = BaseResourceMetadata & {
  inline_form?: boolean
  query?: QueryConfig
  detail?: DetailConfig
  fields?: TableFieldsConfig
}

export type ViewMetadata = BaseResourceMetadata

export type DashboardWidgetType =
  | "card_1"
  | "card_2"
  | "card_3"
  | "card_4"
  | "card_5"
  | "card_6"
  | "table_1"
  | "table_2"
  | "list_1"
  | "list_2"
  | "list_3"
  | "list_4"

export type DashboardWidgetMeta = {
  name: string
  description?: string
  caption?: string
  type: "dashboard_widget"
  widget_type: DashboardWidgetType
  url?: string
}

export type ChartType = "area" | "pie" | "line" | "radar" | "bar"

export type ChartMeta = {
  name: string
  description?: string
  caption?: string
  type: "chart"
  chart_type: ChartType
}

export type ReportMeta = {
  name: string
  description?: string
  type: "report"
  template?: boolean
}

export type TemplateMeta = {
  name: string
  description?: string
  type: "template"
  target_table?: string
}

export type RowActionMeta = {
  type: "action"
  resource: string
  name: string
  description?: string
  icon?: IconName
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost"
  confirm?: { title?: string; description?: string }
  visible?: FieldCondition[]
  success_message?: string
  action_type?: "default" | "picker"
}

export type FormFieldRelation = {
  schema?: DatabaseSchemas
  table: string
  column?: ColumnName
  display: ColumnName[]
}

export type FormFieldsConfig = {
  sections?: FieldSection[]
  behavior?: Record<ColumnName, FieldBehavior>
  lookups?: Record<ColumnName, LookupConfig>
  relations?: Record<ColumnName, FormFieldRelation>
}

export type FormMeta = {
  type: "form"
  name: string
  description?: string
  icon?: IconName
  success_message?: string
  fields?: FormFieldsConfig
}

export type AggregateFunction =
  | "none"
  | "count"
  | "count_distinct"
  | "sum"
  | "avg"
  | "min"
  | "max"

export type ColumnMetadata = {
  name?: string
  description?: string
  icon?: IconName
  aggregate?: AggregateFunction
}

export type EnumColumnMetadata = ColumnMetadata & {
  progress?: boolean
  icon_only?: boolean
  values?: {
    [key: string]: {
      icon?: IconName
      variant:
        | "default"
        | "secondary"
        | "success"
        | "warning"
        | "destructive"
        | "info"
    }
  }
}

export type FileColumnMetadata = ColumnMetadata & {
  accept?: string
  max_files?: number
  max_size?: number
}

export type AvatarColumnMetadata = ColumnMetadata & {
  max_size?: number
}
