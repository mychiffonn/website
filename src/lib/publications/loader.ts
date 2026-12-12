/**
 * Publication loading and processing utilities
 */
import { PUB_CONFIG } from "@site-config"

import { slugify } from "@/lib/string-manipulation"

import {
  getPublicationData,
  getSelectedPublications,
  parseBibTeX,
  sortPublications,
  sortPublicationsByRelevance,
} from "./utils"
import bibContent from "/src/content/publications/main.bib?raw"

/**
 * Load and process all publications
 *
 * @returns Publications in relevance order, each with its newest-first rank,
 * and keyword counts that treat spellings with the same slug as one keyword
 */
export async function loadAllPublications() {
  try {
    const allPublications = parseBibTeX(bibContent)
    const newestRanks = new Map(
      sortPublications(allPublications, PUB_CONFIG).map((pub, rank) => [
        pub,
        rank,
      ]),
    )
    const publications = sortPublicationsByRelevance(
      allPublications,
      PUB_CONFIG,
    ).map((pub) => ({
      ...getPublicationData(pub, PUB_CONFIG),
      newestRank: newestRanks.get(pub) ?? 0,
    }))

    const keywordCounts = new Map<string, { keyword: string; count: number }>()
    for (const { expandedKeywords = [] } of publications) {
      const unique = new Map(expandedKeywords.map((k) => [slugify(k), k]))
      for (const [slug, keyword] of unique) {
        const entry = keywordCounts.get(slug) ?? { keyword, count: 0 }
        entry.count += 1
        keywordCounts.set(slug, entry)
      }
    }

    // Sort keywords by count (descending) then name (ascending), like blog tags
    const keywords = [...keywordCounts.entries()]
      .map(([slug, entry]) => ({ slug, ...entry }))
      .sort((a, b) => b.count - a.count || a.keyword.localeCompare(b.keyword))

    return { publications, keywords }
  } catch (error) {
    console.error("Error loading publications:", error)
    return { publications: [], keywords: [] }
  }
}

/**
 * Load and process selected publications sorted by year
 * @returns Array of selected publications
 */
export async function loadSelectedPublications() {
  try {
    const allPublications = parseBibTeX(bibContent)
    const selectedPublications = getSelectedPublications(allPublications)
    const sortedPublications = sortPublications(
      selectedPublications,
      PUB_CONFIG,
    )

    return sortedPublications.map((pub) => getPublicationData(pub, PUB_CONFIG))
  } catch (error) {
    console.error("Error loading selected publications:", error)
    return []
  }
}
