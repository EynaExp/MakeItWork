# Interface cleanup

Product: a local personal network map, organized by the people and groups you know.
Character: quiet, practical, familiar.
World: a personal address book and a connection map.
Moments: the people graph and group member lists carry the information and group colors.
Signature: the same small group marker appears in navigation, person cards, and group headers.

The user explicitly requested a minimal interface and an easy way to see groups. That request authorizes the cleanup and sets its direction.

## Audit and changes

- Removed the introductory slogan, overline, workspace subtitle, and duplicate counts.
- Replaced the large example card with a single compact example row.
- Removed sidebar skill tags, decorative profile footer, and the repeated group legend.
- Used one compact heading and toolbar, leaving more room for the map.
- Kept the existing font and logo, with one action accent and neutral app surfaces.
- Removed the initially open details panel; profiles open on selection.
- Added an explicit Groups view with member names, counts, profile links, and direct additions.
- Group selection filters the actual graph, including its edges, rather than merely dimming unrelated people.
- Filtered layouts update only visible people’s positions and keep the full saved network intact.
- Kept native dialog focus, keyboard access, local saving, validation, and backup flows.

## Verification

TypeScript production build, model tests, browser workflows, and actual Electron tests cover the changes. Browser tests exercise group membership, isolated group graphs, switching back to all people, and adding a person directly into a group. Packaged Linux tests verify the final binary and local save bridge.
