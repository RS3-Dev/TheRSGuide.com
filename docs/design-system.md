# MDX component design system

Run `npm run dev` and open `/design-system` to see every component with real
site data. The page is not included in production builds.

## Rules

1. **One box.** A component is a single `Card`. Inside it, separate things with
   a hairline or space. Never put a bordered box inside another.
2. **Colour has one meaning.** Gold is a link or the current item. Green is
   done. Red is not met or an error. Don't tint backgrounds to show state.
3. **Two text sizes.** `text-ui` (15px) for component text and `text-meta`
   (13px) for details. Guide text is 17px.
4. **Sentence case.** Labels are normal bold text, not small spaced capitals.
5. **Status is a word or an icon**, not a pill or badge.
6. **Components don't set outer spacing.** `.guide-prose` in `src/index.css`
   spaces blocks and headings. It stops at the edge of a `Card`, a table, or an
   element marked `data-ui`; add `data-ui` to the root of a component that is
   none of those.

## Parts

| Part | Where | Use for |
| --- | --- | --- |
| `Card` | `ui/card` | The surface of every component |
| `Tabs` | `ui/tabs` | Switching views along the top of a card |
| `TableFrame` | `ui/table` | Every table |
| `GroupTitle` | `mdx/kit` | The title above a group of rows |
| `Rows` | `mdx/kit` | Rows separated by hairlines |
| `listRowClassName` | `mdx/kit` | Clickable lines in a dense list |
| `StatusIcon`, `Status` | `mdx/kit` | Met or not met, current, completed |
| `ExternalMark` | `mdx/kit` | Links that leave the site |
| `PlayerLookupField` | `mdx/kit` | Loading a player's stats |

When you add or change a component, add it to `src/design-system/samples.tsx`.
