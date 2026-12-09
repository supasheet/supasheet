import { Link } from "@tanstack/react-router"

import * as LucideIcons from "lucide-react"
import type { LucideIcon } from "lucide-react"
import { ExternalLinkIcon, LinkIcon } from "lucide-react"

import { DynamicIcon } from "#/components/resource/resource-definition-utils"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card"
import type {
  DatabaseSchemas,
  DatabaseTables,
  DatabaseViews,
  ResourceLink,
  TableMetadata,
  ViewMetadata,
} from "#/lib/database-meta.types"
import { formatTitle } from "#/lib/format"
import { cn } from "#/lib/utils"

export type Resource = {
  name: string
  id: DatabaseTables<DatabaseSchemas> | DatabaseViews<DatabaseSchemas>
  schema: DatabaseSchemas
  type: "table" | "view"
  meta: TableMetadata | ViewMetadata
}

function isExternalHref(href: string) {
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(href)
}

function ResourceIcon({
  item,
}: {
  item: { type: "table" | "view"; meta: { icon: string | undefined } }
}) {
  const iconName = (item.meta?.icon ||
    (item.type === "table" ? "Table2" : "Eye")) as keyof typeof LucideIcons
  const Icon = LucideIcons[iconName] as LucideIcon
  return <Icon className="size-4 shrink-0 text-muted-foreground" />
}

const LINK_CLASS =
  "flex items-center gap-2 rounded-md px-1.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"

function ResourceLinkItem({ link }: { link: ResourceLink }) {
  const external = isExternalHref(link.url)
  const content = (
    <>
      {link.icon ? (
        <DynamicIcon iconName={link.icon} className="size-3.5 shrink-0" />
      ) : (
        <LinkIcon className="size-3.5 shrink-0" />
      )}
      <span className="truncate">{link.name}</span>
      {external && <ExternalLinkIcon className="ml-auto size-3 shrink-0" />}
    </>
  )

  return (
    <li>
      {external ? (
        <a
          href={link.url}
          target="_blank"
          rel="noreferrer"
          title={link.description}
          className={LINK_CLASS}
        >
          {content}
        </a>
      ) : (
        <Link
          to={link.url as never}
          title={link.description}
          className={LINK_CLASS}
        >
          {content}
        </Link>
      )}
    </li>
  )
}

export function ResourceCard({
  resource,
  className,
}: {
  resource: Resource
  className?: string
}) {
  const description =
    resource.meta?.description ??
    `A ${resource.type} in the ${formatTitle(resource.schema)} module`
  const links = resource.meta?.links ?? []

  return (
    <Card
      size="sm"
      className={cn("relative transition-colors hover:bg-accent/50", className)}
    >
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <ResourceIcon
            item={{ type: resource.type, meta: { icon: resource.meta.icon } }}
          />
          <CardTitle className="truncate">
            {/* Stretched link: the whole card opens the resource. The links
                list sits above it (relative z-10) so each link stays clickable. */}
            <Link
              to="/$schema/resource/$resource"
              params={{ schema: resource.schema, resource: resource.id }}
              className="after:absolute after:inset-0"
            >
              {resource.meta?.name ?? formatTitle(resource.name)}
            </Link>
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <CardDescription className="truncate text-xs">
          {description}
        </CardDescription>
        <div className="-mx-1.5 border-t pt-1.5">
          {links.length > 0 ? (
            <ul className="relative z-10 flex flex-col">
              {links.map((link) => (
                <ResourceLinkItem key={link.id} link={link} />
              ))}
            </ul>
          ) : (
            <p className="px-1.5 py-1 text-xs text-muted-foreground/70">
              No quick links for this {resource.type}.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
