# Interactive editor tutorial spec

## Purpose

Help a first-time story author understand the editor without needing to read a separate guide. A persistent **Tutorial** button starts a short, skippable tour that explains the map, node settings, connections, and playback actions in the context where they appear.

The tour is an explanation layer. It must not change the story, move nodes, upload clips, or trigger a build.

## Audience and success

The primary audience is someone opening the story editor for the first time who does not yet know how the node map represents a branching video.

The feature succeeds when a user can use the tour to answer:

- What is a node, and how does playback move between nodes?
- How do I attach video and edit a node's name and prompt?
- How do I add, edit, reorder, and connect choices?
- What does the first choice mean, and what happens when the viewer does not choose?
- How do I save, preview, and export a story?

## Entry point and completion

- Add a **Tutorial** button to the editor footer, near Save, Draft play, and Play. It is available at all times, including after the user has dismissed or completed the tour.
- Clicking it opens the tour at step one. The tour never starts automatically and never blocks normal editing.
- The final step offers **Finish**. **Skip tour** is available from every step. Closing the tour with Escape or its close button is equivalent to skipping.
- Store completion in `localStorage`, scoped to the editor version or tutorial version. Completion only controls an optional future first-visit prompt; it never hides the Tutorial button.
- Do not store current step, story contents, or personally identifying information.

## Tour presentation

Use a compact popover anchored to the relevant editor control, with a dimmed backdrop and a spotlight around the target when practical. Include a step title, a short explanation, progress (for example, “4 of 10”), **Back**, **Next**, **Skip tour**, and a close button. On narrow screens or when the target is offscreen, place the popover in a fixed bottom sheet and scroll the target into view without changing canvas zoom or position.

Keep each explanation to a few sentences. Use one short animation where it makes an interaction clearer, such as a ghost pointer dragging from a node's yellow handle to another node. The animation is decorative: it must not dispatch pointer events or mutate the story. Honor `prefers-reduced-motion`; in that mode show a static numbered illustration or short text description.

The tour should not require users to click real controls to advance. This keeps navigation predictable and avoids accidental edits. A later “try it” lesson can be designed separately if users need hands-on practice.

## Proposed step sequence

1. **Story map** — The canvas is the story. Each card is a clip/node; arrows show possible next nodes.
2. **Node cards and edge legend** — Explain the start and ending tags, edge colors, automatic one-choice edges, and dashed loops.
3. **Move around the map** — Explain dragging empty space to pan and the zoom, reset, and Fit controls, including keyboard shortcuts.
4. **Select and edit a node** — Selecting a card opens the side panel. Explain Name, stable node ID, and the video selector.
5. **Add video and manage clips** — Explain Upload clip, drag-and-drop onto the node, and the Clips dialog. Clarify that uploaded clips belong to this story.
6. **Prompt and choices** — Explain the prompt shown to viewers and how choice labels become viewer-facing buttons.
7. **Connect branches** — Demonstrate the yellow handle with the non-interactive ghost animation. Explain that dragging it to a node creates a choice and an edge.
8. **Choice order and fallback** — Explain target selection, reordering/removal, the first choice as default, and automatic continuation when a node has one choice.
9. **Overrides and node actions** — Explain per-node choice-window/fallback overrides, Set as start, and Delete node. State clearly that delete removes the node and its connections.
10. **Story title, validation, and saving** — Explain the footer title, status messages, validation errors/warnings, and automatic/manual save.
11. **Preview** — Explain Draft play as a faster, lower-quality preview and Play as the full-quality player build. Explain that unchanged clip media is reused.
12. **Export** — Explain that Export packages a static site for hosting/embedding and is separate from previewing.

The tour should skip or adapt node-specific steps if the user has no selected node. It may select a suitable existing node for explanation only if selection is reversible and does not alter the story; otherwise show the side-panel steps without requiring a selection and offer a **Select a node** action that pauses the tour until the user selects one.

## Interaction and editor state

- Starting the tour records the previously selected node and restores it when the tour ends, if it still exists.
- Tour navigation must not call the editor's `changed()`, `scheduleSave()`, or story-model mutation functions.
- The map and side panel remain inert only while a tour overlay step is open; the user can navigate the tour controls. If a step asks the user to select a node, temporarily allow that selection and then resume.
- If the target control is hidden (for example, the node panel is closed), explain the control in the popover and provide a clear action to reveal it. Never silently perform destructive actions.
- If the user changes editor layout or deletes a target while the tour is open, gracefully move the popover to a safe fixed position or end the tour without an error.

## Accessibility

- Implement the tour as an accessible dialog with a labelled heading and description. Announce step changes through a polite live region.
- Move focus into the dialog when it opens; keep focus within it; return focus to the Tutorial button when it closes.
- Support Tab/Shift+Tab, Enter/Space for buttons, and Escape to close. Do not require arrow keys or pointer movement.
- Give the spotlight no meaning that is conveyed only by color or motion; the text must identify the control by name.
- Maintain visible focus, sufficient contrast, and reduced-motion behavior.

## Visual and motion direction

Use the editor's existing light/dark color tokens and panel styling. The spotlight should feel like part of the editor, not a modal onboarding product. Use brief fades and a gentle pointer path, with no continuous pulsing or camera movement. Keep animations under two seconds and do not animate the actual canvas transform.

## Implementation outline

1. Add a small tutorial controller module under `public/src/editor/` with step data, open/close/navigation, focus handling, target lookup, and local completion storage.
2. Add the footer button and an initially hidden dialog/popover shell to `public/editor.html`.
3. Add styles and reduced-motion rules to `public/editor.css`.
4. Add stable `data-tutorial` attributes to the existing controls and wire the controller from `public/src/editor/editor.js`.
5. Add the edge-drag demonstration as an isolated, pointer-events-disabled visual overlay. Keep it out of the SVG graph and story model.

Keep the tutorial content in a data structure rather than scattering explanation strings across editor event handlers. Do not add a framework or a build step.

## Acceptance criteria

- The Tutorial button is visible and starts the tour from any editor session.
- The tour covers all 12 topics above, with concise and accurate descriptions of current behavior.
- Next, Back, Skip, Finish, close, and Escape work; focus is restored when the tour closes.
- The edge animation demonstrates the gesture without creating or moving a real edge.
- Opening and completing the tour leaves story JSON, save status, node positions, and connections unchanged.
- The tour works with no node selected and with the side panel open or closed.
- Reduced-motion users receive an equivalent static explanation.
- The tutorial does not cover the editor's existing save, build, clips, or export dialogs in a way that prevents them from being dismissed.

## Out of scope for the first release

- A guided practice story or automatic edits to a sample story.
- User analytics, telemetry, or cloud progress sync.
- Separate tutorials for the player, story manager, or video encoding pipeline.
- Contextual hints that appear automatically while editing.
- Localization beyond the editor's current language.
