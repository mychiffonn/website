import type { APIRoute } from "astro"

const WIDTH = 1440
const HEIGHT = 900
const STEP = 8

/** Each ribbon hangs vertical rays above a wavy line. */
const RIBBONS = [
  { base: 330, sway: 110, cycles: 0.9, phase: 0.6, reach: 360, opacity: 1 },
  { base: 860, sway: 90, cycles: 1.2, phase: 3.4, reach: 300, opacity: 0.6 },
]

function rays({ base, sway, cycles, phase, reach }: (typeof RIBBONS)[number]) {
  return Array.from({ length: WIDTH / STEP }, (_, i) => {
    const angle = ((i * STEP) / WIDTH) * Math.PI * 2
    const foot =
      base +
      sway * Math.sin(angle * cycles + phase) +
      sway * 0.4 * Math.sin(angle * cycles * 2.7 + phase * 1.7)
    const flicker =
      0.5 +
      0.3 * Math.sin(i * 0.21 + phase) +
      0.2 * Math.sin(i * 0.87 + phase * 3)
    const height = reach * (0.45 + 0.55 * flicker)
    return `<rect x="${i * STEP}" y="${Math.round(foot - height)}" width="${STEP + 1}" height="${Math.round(height * 1.12)}" opacity="${(0.3 + 0.7 * flicker).toFixed(2)}"/>`
  }).join("")
}

/**
 * Alpha mask for the dark-theme aurora. AuroraBackdrop.astro supplies the
 * colors, so only the shape lives here.
 *
 * @returns The mask as an SVG image
 */
export const GET: APIRoute = () => {
  const ribbons = RIBBONS.map(
    (ribbon) =>
      `<g filter="url(#blur)" opacity="${ribbon.opacity}" fill="url(#ray)">${rays(ribbon)}</g>`,
  ).join("")

  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ray" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.45" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.86" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><filter id="blur" filterUnits="userSpaceOnUse" x="-100" y="-200" width="${WIDTH + 200}" height="${HEIGHT + 400}"><feGaussianBlur stdDeviation="7 9"/></filter></defs>${ribbons}</svg>`,
    { headers: { "content-type": "image/svg+xml" } },
  )
}
