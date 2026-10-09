# Cue design system

An editorial, interactive knowledge textbook for curious people of all ages. Open paper surfaces, expressive but readable headings, real quiz imagery, terracotta navigation and warm sand accents. Geist is retained with Japanese and Chinese system fallbacks; no remote font dependency.

## Shared tokens
`tokens.css` is the source of truth for colors, 8px spacing unit, 4px media radius and typography. `app/globals.css` exposes existing Tailwind brand utilities through these variables, so existing learning pages keep the same brand. Dark mode uses the OS preference. Primary text, focus outlines and controls retain contrast in both modes.

## Page families
- Discovery: sidebar, two-column introduction featuring a real eligible quiz, three-column collection. Below 1024px the introduction stacks; below 768px filters move into the main flow.
- Collection: open heading and the same media grid.
- Watch: shared header/footer, readable wrapping titles, existing answer and feedback states.
- Other application routes: shared surfaces, navigation and brand tokens; functional page layouts retained.

## Interaction and content
Every feature and primary CTA points to an existing quiz. The default spotlight prefers a quiz for ages 13+ from the current eligible results, with a fallback to the first result. Filters, search and study modes preserve their behavior. Age selection is a labeled native select. English, Japanese and Simplified Chinese introductory/footer copy is defined together. The hero is hidden while searching or using a specific subject/study mode.

Use visible keyboard focus, minimum 16px mobile gutters, reduced-motion support, and natural heading line breaks. Do not add decorative dashboards, invented statistics or fake featured content. Existing quiz artwork remains real content; its quality varies by record.

## Progress
[Done] Shared visual tokens, home introduction, navigation, compact filters, quiz grids, footer and wrapping quiz titles.
[Next] Review authenticated study dashboards with representative learning histories.
[Later] Extend editorial treatment to administrative authoring screens.


## Concept experience (September 2026)
The default home is Discover. `/?mode=learn` is an ordered mass → gravity → orbits learning path; `/?mode=reference` redirects to the topic view of the shared content library. `/?library=1` retains the existing quiz library, with query/category/age routes preserving legacy behavior. Public `/concepts/[slug]` URLs share four explanation depths rather than separate age pages.

Use the existing ivory/terracotta tokens, a simple centered three-mode navigation, an open numbered concept list and a split question/experiment composition. Mobile uses 20px gutters, semantic heading phrases and a stacked experiment. The scientific canvas adds fixed warm-charcoal tokens, a generated illustrative Earth and a code-native projected circular orbit. Its mass control compares separate circular-orbit solutions at fixed radii; it does not simulate the transient response to a sudden mass change. The legend states this constraint. Pause/reset and reduced motion are supported.

Concept content is managed in Concept Studio, with starter content in `lib/concepts.ts` in Japanese, English and Simplified Chinese. It contains three real introductory concepts, each with four explanation depths, a formula and a practice check. Practice checks explicitly do not persist XP or history. The generated Earth asset is `public/knowledge/earth.png` (built-in ImageGen; brief: isolated realistic Earth on navy, no text or UI).

[Done] Discover, Learn, searchable Reference, three Concept URLs, four depths, interactive gravity comparison, practice feedback and related links.
[Next] Persist Concept relationships and link reviewed existing quiz records to concepts; broaden the subject catalog with sourced content.
[Later] Grounded AI Tutor, video/audio variants, a navigable knowledge graph and shared mastery tracking.

## Unified discovery and library (2026-09-14)

Use one Header and Footer across the homepage, concept reader and existing quiz pages.
The main navigation is Discover / Learn / Library, localized in Japanese, English and Simplified Chinese.
Courses, analysis and ranking remain accessible under My learning; Clerk account and administration actions are retained.
The global search submits to the shared library and resets quiz filters; the library search retains them.

The homepage includes real, recent quiz previews alongside concept exploration.
The library offers All / Topics & experiments / Quizzes, with shared keyword search across topics and quiz content.
Subject, age and study filters explicitly apply to quizzes; they are hidden in the topics-only view.
The existing quiz renderer, personalized practice modes, history, XP and authoring workflows remain in place.
Recommended and recent quiz groups do not repeat the same items.

Reviewed Concept Studio quiz links are used for reciprocal topic/quiz navigation.
An unlinked concept offers a keyword search for quizzes, described as search rather than a reviewed relationship.
No quiz records or schema were migrated for this change.
Existing query URLs and the former Reference entry remain usable.

[Done] Shared navigation, real quiz previews, combined library search, type filters, reciprocal reviewed links and topic-to-quiz search.
[Next] Use Concept Studio to curate more topic/quiz relationships; validate personalized views with representative signed-in accounts.
[Later] Unified mastery progress across explanations, experiments and quizzes.

## Warm magazine finish (2026-09-14)

The visual direction is a welcoming culture/fashion magazine, applied to the existing learning experience.
Shared tokens now use ivory paper, warm white surfaces, espresso text, terracotta actions and warm charcoal for experiments.
Headlines and the wordmark use a local serif stack with Japanese Mincho and Simplified Chinese Songti fallbacks.
Body text, search, filters and authoring controls retain their sans-serif typography.
No new network font dependency was added.

Use centered desktop introductions, left-aligned mobile headlines, quiet rectangular actions, fine rules and an open three-column discovery index.
Retain readable contrast, focus outlines, reduced motion, original content imagery, and all search/learning/quiz actions.
The Earth image is clipped to its circular edge in CSS; the raster and its colors are unchanged.

[Done] Shared palette, serif editorial hierarchy, restrained controls, magazine-style discovery index, warm library and reader surfaces.
[Next] Review typography on Windows and Android devices with their native CJK font fallbacks.
[Later] Develop consistent editorial artwork for future topics through the existing content workflow.

Visual verification compared the generated concept with the rendered 1003px-wide page: palette, serif hierarchy, headline spacing, fine rules, rectangular actions and the three-column topic index.
Intentional implementation differences retain the actual quiz artwork, the existing simulation parameters and labels, the domain filter and the real footer.
The concept's decorative mountain and extra English caption are omitted; no new content claims were introduced.
Checked Japanese, English and Simplified Chinese, widths 320/375/414/768/1003, search and simulation pause.
Native font rendering on other operating systems remains a follow-up.

## Vivid educational content (2026-10-07)

Keep the warm paper, serif headlines and existing reader/navigation. Use subject-specific editorial imagery, peach mathematical experiments and sage botanical explanations. Colored learning goals and practice sections establish a reading rhythm. The fraction comparison uses exact code-native sectors with a fixed whole, never a generated image for quantitative claims. Photosynthesis uses generated botanical art with localized, selectable explanations. Motion is a short explanation reveal, disabled for reduced motion. Shared colors remain in `tokens.css` and new experimental styling in `visual-learning.module.css`.

The generated fraction concept supplied the paired diagrams, peach experiment surface and open two-column reader. Intentional differences retain the real header, sharing, source links, learning objective, original title and quiz. The slider uses the mathematically correct 3/6/9/12 total divisions. No invented navigation, sources or practice questions from the design mockup are used. Artwork provenance and the production prompt are in [Content art direction](doc/CONTENT_ART.md).

[Done] Visual fraction comparison, illustrated photosynthesis module, localized controls, mobile layout and shared reader accents.
[Next] Curate matching illustrations and meaningful interactions for additional subjects in Concept Studio.
[Later] Expand the reusable experiment library as new learning needs emerge.

### Visitor wayfinding — 2026-10-07
Place the reading/quiz choices before the large feature. Use action labels that name the destination. Keep learning catalogs ahead of secondary discovery on Learn, and keep feature selection independent of catalog filters. Reader pages offer explicit experiment/read/practice anchors with fixed-header offsets; prerequisite links precede the content and sharing follows it. Reading progress identifies the actual next title, and completion clearly refers to the current title. On phones, quiz filters are optional disclosures with an active-state label and reset action. A quiz offers direct access to its question before ancillary sharing and related material. Preserve the warm editorial palette and all three languages.
