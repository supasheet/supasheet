import { ResourceCard } from "./resource-card"
import type { Resource } from "./resource-card"

// Row-flow grid (1 / 2 / 3 columns). `auto-rows-fr` gives every row the height
// of the tallest card and `h-full` stretches each card to fill its cell, so all
// cards share one consistent height whether they have links or not.
function ResourceGrid({ resources }: { resources: Resource[] }) {
  return (
    <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {resources.map((resource) => (
        <ResourceCard
          key={resource.id}
          resource={resource}
          className="h-full"
        />
      ))}
    </div>
  )
}

export function ResourceCardGrid({ resources }: { resources: Resource[] }) {
  const hasGroups = resources.some((r) => r.meta?.collapsible_group)

  if (!hasGroups) return <ResourceGrid resources={resources} />

  const grouped: Record<string, Resource[]> = {}
  for (const resource of resources) {
    const key = resource.meta?.collapsible_group ?? ""
    grouped[key] = grouped[key] ?? []
    grouped[key].push(resource)
  }

  const ungrouped = grouped[""] ?? []
  const namedGroups = Object.entries(grouped).filter(([key]) => key !== "")

  return (
    <div className="space-y-6">
      {ungrouped.length > 0 && <ResourceGrid resources={ungrouped} />}
      {namedGroups.map(([group, groupResources]) => (
        <div key={group}>
          <h3 className="mb-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {group}
          </h3>
          <ResourceGrid resources={groupResources} />
        </div>
      ))}
    </div>
  )
}
