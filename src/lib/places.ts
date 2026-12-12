import { getCollection, type CollectionEntry } from "astro:content"

export type Place = CollectionEntry<"places">

const EXCERPT_LENGTH = 140

/**
 * Loads every place in the order set in its frontmatter.
 *
 * @returns The sorted places
 */
export async function getPlaces(): Promise<Place[]> {
  const places = await getCollection("places")
  return places.sort((a, b) => a.data.order - b.data.order)
}

/**
 * Joins a place's landmark and country, skipping a missing country.
 *
 * @param place - The place to describe
 * @returns For example, "Charminar · India"
 */
export function getPlaceLocation({ data }: Place): string {
  return [data.landmark, data.country].filter(Boolean).join(" · ")
}

/**
 * Takes the opening lines of a story as plain text.
 *
 * @param place - The place whose story to shorten
 * @returns The start of the story, cut at a word boundary, or a note that it is
 *   not written yet
 */
export function getPlaceExcerpt({ body }: Place): string {
  const text = (body ?? "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:#{1,6}|[-*>]|\d+\.)\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim()

  if (!text) return "Notes from this place are still being written."
  if (text.length <= EXCERPT_LENGTH) return text
  return `${text.slice(0, text.lastIndexOf(" ", EXCERPT_LENGTH))}…`
}
