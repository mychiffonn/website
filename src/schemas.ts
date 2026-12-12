/**
 * Custom configuration schemas for the theme, with zod validation
 */
import { z } from "astro/zod"

import type { ProfileLinkType } from "@icon-config"

/**
 * Configuration schema for site-wide settings
 */
export const SiteConfigSchema = z.object({
  /** Site metadata */
  title: z.string(),
  /** To be used as meta description or description tag in head. <= 100 characters */
  description: z.string().max(100),
  href: z.url(),
  author: z.string(),
  dir: z.enum(["ltr", "rtl"]).default("ltr"),
  defaultPageImage: z.string(),
  defaultPostImage: z.string(),

  /** Locale settings for date time */
  locale: z.object({
    /**
     * Main language for your website dates. Use IETF BCP 47 language tag.
     * https://en.wikipedia.org/wiki/IETF_language_tag.
     *
     * Passed as Intl.DateTimeFormat `locales` argument.
     * See https://developer.mozilla.org/en-US/docs/Glossary/BCP_47_language_tag
     */
    lang: z.string().default("en-US"),

    /**
     * Options to pass to Intl.DateTimeFormat `options` argument
     * See: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat#using_options
     */
    options: z
      .object({
        day: z.enum(["numeric", "2-digit"]).optional(),
        month: z
          .enum(["numeric", "2-digit", "narrow", "short", "long"])
          .optional(),
        year: z.enum(["numeric", "2-digit"]).optional(),
        timeZone: z.string().optional(),
      })
      .default({}),
  }),

  /** Table of contents max depth of markdown headings, between 1 and 6. Applies to any content type that renders a TOC (blog posts, projects, etc). */
  tocMaxDepth: z.number().min(1).max(6).default(3),

  /** Blog-specific settings */
  blog: z.object({
    /** Number of featured posts on home page. Set to 0 to hide the section. */
    featuredPostCount: z.number().int().nonnegative().default(3),
    /** Number of posts per pagination page. Default is 8. */
    postsPerPage: z.number().positive().default(8),
    /** Share action buttons on blog posts */
    shareActions: z
      .array(
        z.enum([
          "email",
          "x",
          "linkedin",
          "facebook",
          "bluesky",
          "mastodon",
          "reddit",
        ]),
      )
      .default(["email", "x"]),
  }),

  /**
   * Home page settings. Every count hides its section when set to 0.
   * The recent-posts section is governed by `blog.featuredPostCount`.
   */
  home: z.object({
    /** Number of career highlights to show on the home page. Set to 0 to hide. */
    careerHighlightCount: z.number().int().nonnegative().default(5),
    /** Number of recent updates to show on the home page. Set to 0 to hide. */
    updateCount: z.number().int().nonnegative().default(3),
    /** Number of selected publications to show on the home page. Set to 0 to hide. */
    publicationCount: z.number().int().nonnegative().default(3),
    /** Number of selected projects to show on the home page. Set to 0 to hide. */
    projectCount: z.number().int().nonnegative().default(3),
  }),

  // Theme settings
  favicon: z.string().default("/favicon.ico"),
  prerender: z.boolean().default(true),
  npmCDN: z.url().default("https://cdn.jsdelivr.net/npm"),

  // Content license
  license: z
    .object({
      href: z.string(),
      label: z.string(),
    })
    .default({
      label: "CC-BY-NC-4.0",
      href: "https://creativecommons.org/licenses/by-nc/4.0/",
    }),
})

/**
 * Schema for profile social links configuration.
 *
 * Supports platforms like: email, github, twitter, linkedin, googleScholar, etc.
 * Each link can be:
 * - A simple string URL
 * - An object with href and optional custom label (use 'platform' for default label)
 *
 * @example
 * ```ts
 * {
 *   github: "https://github.com/username",
 *   googleScholar: {
 *     href: "https://scholar.google.com/citations?user=...",
 *     label: "platform" // Uses default label from platform config
 *   }
 * }
 * ```
 */
export const ProfileLinkConfigSchema = z
  .partialRecord(
    z.custom<ProfileLinkType>((val) => typeof val === "string"),
    z.union([
      z.string(),
      z.object({
        /** URL or path for the social link */
        href: z.string(),
        /** Custom label or 'platform' to use default from platform config */
        label: z.union([z.string(), z.literal("platform")]).optional(),
      }),
    ]),
  )
  .optional()
  .default({})

/**
 * Which links a given location renders: `true` for every configured link,
 * `false` for none, or an explicit list of keys rendered in the order given.
 */
const ProfileLinkPlacementSchema = z.union([z.boolean(), z.array(z.string())])

/**
 * Where profile links appear. Individuals typically keep all three; a lab
 * site might drop the header set and keep only the about and footer blocks.
 *
 * Every field is optional — defaults are applied by
 * `getProfileLinkPlacement`, since the config object is consumed directly at
 * runtime and only parsed for validation in dev.
 */
export const ProfileLinkPlacementConfigSchema = z
  .object({
    /** Icon-only links in the site header, beside the home link */
    header: ProfileLinkPlacementSchema.optional(),
    /** Links in the about/profile block on the homepage */
    about: ProfileLinkPlacementSchema.optional(),
    /** Links in the site footer */
    footer: ProfileLinkPlacementSchema.optional(),
  })
  .optional()

/**
 * Schema for personal profile configuration including contact info and social links.
 */
export const ProfileConfigSchema = z.object({
  /** Full name or display name */
  name: z.string(),
  /** (Optional) Your other names, including native, maiden, nicknames. */
  othernames: z.string().or(z.array(z.string())).optional(),
  /**
   * How you want the world to know about you.
   * Short biography, tagline, or job title and affiliations
   * Max 50 characters
   */
  tagline: z.string().max(50),
  /** required: Main email address */
  email: z.email(),
  /** optional: Geographic location (city, state, country) */
  location: z.string().max(50).optional(),
  /** Phone number, accepting international format */
  phone: z
    .string()
    .regex(/^[+]?[\d\s().-]{7,22}$/)
    .optional(),
  /** Preferred pronouns (e.g., "she/her", "they/them") */
  pronouns: z.string().max(20).optional(),
  /** Written pronunciation guide, e.g. a respelling like "shi-FON" */
  pronunciation: z.string().optional(),
  /**
   * Optional recording of the name, served from /public.
   * `pronunciation` stays required alongside it: a recording on its own has
   * no text alternative, which WCAG 1.2.1 requires for audio-only content.
   */
  pronunciationAudioPath: z.string().optional(),
  /** Social media and professional platform links */
  links: ProfileLinkConfigSchema,
  /** Where profile links appear across the site */
  linksPlacement: ProfileLinkPlacementConfigSchema,
})

/**
 * Schema for website footer configuration including credits and additional links.
 */
export const FooterConfigSchema = z.object({
  /** Whether to show "Built with" credits in footer */
  credits: z.boolean().default(true),
  /** URL to source code repository, optional */
  sourceCode: z.url().optional(),
  /** URL to content source repository, optional */
  sourceContent: z.url().optional(),
  /** Additional links to display in footer */
  footerLinks: z
    .array(
      z.object({
        /** URL for the footer link */
        href: z.url(),
        /** Display text for the footer link */
        label: z.string(),
      }),
    )
    .default([]),
})

/**
 * Schema for tools/software with categorization tags.
 */
export const ToolSchema = z.object({
  /** Name of the tool or software */
  name: z.string(),
  /** Brief description of what the tool does */
  description: z.string(),
  /** Official website or documentation URL */
  href: z.url(),
  /** Icon identifier for the tool */
  icon: z.string(),
  /** Categorization tags for filtering and organization */
  tags: z
    .array(
      z.enum([
        "Free",
        "OpenSource",
        "Subscription",
        "Bundle",
        "SelfHosted",
        "Gifted",
        "Favorite",
      ]),
    )
    .optional(),
})

/**
 * Taxonomy of project forms. Technical domains and tools belong in `skills`
 * so the project type and skill filters remain semantically independent.
 */
export const PROJECT_TYPES = [
  { slug: "research", label: "Research" },
  { slug: "product", label: "Product" },
  { slug: "tool", label: "Tool" },
  { slug: "open-source", label: "Open Source" },
  { slug: "coursework", label: "Coursework" },
] as const

export type ProjectTypeSlug = (typeof PROJECT_TYPES)[number]["slug"]

export const ProjectTypeSchema = z.enum(
  PROJECT_TYPES.map((type) => type.slug) as [
    ProjectTypeSlug,
    ...ProjectTypeSlug[],
  ],
)

/**
 * Schema for publication configuration including author display and formatting settings.
 */
export const PublicationConfigSchema = z.object({
  // Author display settings
  maxFirstAuthors: z.number().min(1).default(4),
  maxLastAuthors: z.number().min(0).optional(),
  highlightAuthor: z.object({
    firstName: z.string(),
    lastName: z.string(),
    aliases: z.array(z.string()).optional(),
  }),
  equalSymbols: z
    .object({
      first: z.string().default("*"),
      second: z.string().default("†"),
      third: z.string().default("‡"),
      last: z.string().default("§"),
    })
    .default({ first: "*", second: "†", third: "‡", last: "§" }),
})

/** Publication types in the order the type filter lists them */
export const PUBLICATION_CATEGORIES = {
  conference: "Conference papers",
  journal: "Journal articles",
  workshop: "Workshop papers",
  preprint: "Preprints",
  report: "Reports",
  other: "Other publications",
} as const

export type PublicationCategory = keyof typeof PUBLICATION_CATEGORIES

/**
 * Processed publication data type for component rendering.
 * This represents the transformed data structure expected by PubCard.astro
 */
export const ProcessedPublicationSchema = z.object({
  // Core publication info
  title: z.string(),
  /** Citation.js-formatted BibTeX entry for the copy action */
  bibtex: z.string(),
  year: z.number().or(z.string()).optional(),
  abstract: z.string().optional(),
  award: z.string().optional(),
  image: z.string().optional(),
  imageAlt: z.string().optional(),

  // Main URL (derived from doi, url, or other primary link)
  mainUrl: z.string().optional(),

  // Processed author data
  authorData: z.object({
    /** First authors to display (with highlighted author(s) and commas) */
    displayFirstAuthors: z.string(),
    /** Last authors to display (with highlighted author(s) and commas) */
    displayLastAuthors: z.string().optional(),
    /** Whether there are more authors than displayed */
    hasMore: z.boolean(),
    /** Count of hidden authors */
    hiddenCount: z.number(),
    /** Hidden authors (with highlighted author(s) and commas) */
    hiddenAuthors: z.string(),
  }),

  /** Information based on venue / booktitle / journal / etc */
  publisher: z.string().optional(),

  category: z.enum(
    Object.keys(PUBLICATION_CATEGORIES) as [PublicationCategory],
  ),

  // Action links
  links: z.array(
    z.object({
      href: z.string(),
      icon: z.string(),
      label: z.string(),
    }),
  ),

  // Sorting & filtering metadata
  keywords: z.array(z.string()).default([]),
  expandedKeywords: z.array(z.string()).default([]),
  selected: z.boolean().default(false),
  authorPosition: z.number().default(Infinity),
  equalContributionNote: z.string().default(""),
})
