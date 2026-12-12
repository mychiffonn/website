/**
 * Faceted filter controller for client-side islands.
 *
 * Buttons choose one value per facet, and items must match every active facet.
 * A button with an empty value clears its facet. Knows nothing about tags or
 * publications, only about selectors and dataset attribute names.
 */

import { formatCount } from "@/lib/plural"

export interface ChipFilterFacet {
  key: string
  itemAttr: string
  filterButtonSelector: string
  filterButtonAttr: string
}

export interface FacetedChipFilterConfig {
  itemSelector: string
  facets: ChipFilterFacet[]
  groupSelector?: string
  clearButtonSelector?: string
  activeIndicatorSelector?: string
  statusSelector?: string
  emptyStateSelector?: string
  /** Singular noun for the items being counted in the live region ("project" → "3 projects") */
  resultNoun?: string
  getScope?: () => HTMLElement | Document
}

export interface FacetedChipFilterController {
  applyFilter: () => void
  setActive: (facetKey: string, value: string | null) => void
  getActive: (facetKey: string) => string | null
  hasActive: () => boolean
}

/**
 * Filter items by one active value per facet.
 */
export function initFacetedChipFilter(
  config: FacetedChipFilterConfig,
): FacetedChipFilterController {
  const {
    itemSelector,
    facets,
    groupSelector,
    clearButtonSelector,
    activeIndicatorSelector,
    statusSelector,
    emptyStateSelector,
    resultNoun = "result",
    getScope = () => document,
  } = config
  const active = new Map(facets.map(({ key }) => [key, null as string | null]))

  function hasActive(): boolean {
    return [...active.values()].some(Boolean)
  }

  function applyFilter(): void {
    const scope = getScope()
    const items = scope.querySelectorAll<HTMLElement>(itemSelector)

    items.forEach((item) => {
      const matches = facets.every(({ key, itemAttr }) => {
        const selected = active.get(key)
        if (!selected) return true
        return (item.dataset[itemAttr] || "")
          .split(",")
          .map((value) => value.trim())
          .includes(selected)
      })
      item.hidden = !matches
    })

    if (groupSelector) {
      scope.querySelectorAll<HTMLElement>(groupSelector).forEach((group) => {
        const hasVisibleItems = [
          ...group.querySelectorAll<HTMLElement>(itemSelector),
        ].some((item) => !item.hidden)
        group.hidden = !hasVisibleItems
      })
    }

    if (activeIndicatorSelector) {
      document
        .querySelector<HTMLElement>(activeIndicatorSelector)
        ?.toggleAttribute("hidden", !hasActive())
    }

    for (const facet of facets) {
      document
        .querySelectorAll<HTMLButtonElement>(facet.filterButtonSelector)
        .forEach((button) => {
          button.setAttribute(
            "aria-pressed",
            (button.dataset[facet.filterButtonAttr] || null) ===
              active.get(facet.key)
              ? "true"
              : "false",
          )
        })
    }

    const visibleCount = [...items].filter((item) => !item.hidden).length

    if (emptyStateSelector) {
      document
        .querySelector<HTMLElement>(emptyStateSelector)
        ?.toggleAttribute("hidden", visibleCount > 0)
    }

    if (statusSelector) {
      const status = document.querySelector<HTMLElement>(statusSelector)
      if (status) {
        status.textContent = hasActive()
          ? `${formatCount(visibleCount, `filtered ${resultNoun}`)} shown.`
          : `All ${formatCount(visibleCount, resultNoun)} shown.`
      }
    }
  }

  function setActive(facetKey: string, value: string | null): void {
    if (!active.has(facetKey)) return
    active.set(facetKey, active.get(facetKey) === value ? null : value)
    applyFilter()
  }

  for (const facet of facets) {
    document
      .querySelectorAll<HTMLButtonElement>(facet.filterButtonSelector)
      .forEach((button) => {
        button.addEventListener("click", () => {
          setActive(facet.key, button.dataset[facet.filterButtonAttr] || null)
        })
      })
  }

  if (clearButtonSelector) {
    document
      .querySelector<HTMLButtonElement>(clearButtonSelector)
      ?.addEventListener("click", () => {
        for (const key of active.keys()) active.set(key, null)
        applyFilter()
      })
  }

  return {
    applyFilter,
    setActive,
    getActive: (facetKey) => active.get(facetKey) || null,
    hasActive,
  }
}
