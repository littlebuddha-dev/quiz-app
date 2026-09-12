# Cue design system

An editorial, interactive knowledge textbook for curious people of all ages. Open paper surfaces, expressive but readable headings, real quiz imagery, cobalt navigation and a small lime accent. Geist is retained with Japanese and Chinese system fallbacks; no remote font dependency.

## Shared tokens
`tokens.css` is the source of truth for colors, 8px spacing unit, 16px media radius and typography. `app/globals.css` exposes existing Tailwind brand utilities through these variables, so existing learning pages keep the same brand. Dark mode uses the OS preference. Primary text, focus outlines and controls retain contrast in both modes.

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
The default home is Discover. `/?mode=learn` is an ordered mass → gravity → orbits learning path; `/?mode=reference` is the searchable concept index. `/?library=1` retains the existing quiz library, with query/category/age routes preserving legacy behavior. Public `/concepts/[slug]` URLs share four explanation depths rather than separate age pages.

Use the existing paper/cobalt tokens, a simple centered three-mode navigation, an open numbered concept list and a split question/experiment composition. Mobile uses 20px gutters, semantic heading phrases and a stacked experiment. The scientific canvas adds fixed navy tokens, a generated illustrative Earth and a code-native projected circular orbit. Its mass control compares separate circular-orbit solutions at fixed radii; it does not simulate the transient response to a sudden mass change. The legend states this constraint. Pause/reset and reduced motion are supported.

Concept content is maintained in `lib/concepts.ts` in Japanese, English and Simplified Chinese. It contains three real introductory concepts, each with four explanation depths, a formula and a practice check. Practice checks explicitly do not persist XP or history. The generated Earth asset is `public/knowledge/earth.png` (built-in ImageGen; brief: isolated realistic Earth on navy, no text or UI).

[Done] Discover, Learn, searchable Reference, three Concept URLs, four depths, interactive gravity comparison, practice feedback and related links.
[Next] Persist Concept relationships and link reviewed existing quiz records to concepts; broaden the subject catalog with sourced content.
[Later] Grounded AI Tutor, video/audio variants, a navigable knowledge graph and shared mastery tracking.
