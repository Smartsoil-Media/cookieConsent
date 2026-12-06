# Tiny Home Planner

A browser-based floor planner for a 7 m × 5.2 m tiny home: view side at the top, forest at the back.
Everything is drawn at real scale in millimetres.

**Open it:** double-click `index.html` (no install or build), or turn on GitHub Pages for this repo.

## What it does
- **Two levels:** Ground and Loft. The other level shows faintly, and the loft outline is dashed on the ground plan.
- **Skillion roof:** set the high wall (view, forest, left or right), the ceiling height at each wall and the loft floor height in *House settings*.
- **Loft headroom:** the loft plan is shaded by headroom (under 1.2 m sit or crawl, 1.2–1.8 m stoop, over 1.8 m stand). Anything taller than the ceiling where it stands is flagged.
- **Section view:** side-on cuts through the house, A–A front to back or B–B left to right (move the cut line) showing the roof, loft, stair, windows, furniture heights, people for scale and the overall height above ground.
- **Stair check:** risers and treads checked against the Australian NCC guide for the loft height.
- **Walls:** 150 mm external walls by default; size and wall thickness are in *House settings*. Draw interior walls with the **Wall** tool.
- **Objects at real size:** toilets, showers, vanities, kitchen benches, fridge, beds (AU sizes), sofas, tables, wood stove, stairs, ladder, spiral stair, loft floor, washer, doors, cavity sliders, sliding glass doors and windows.
- **Clearance zones** (blue dashes): space needed to use each object (e.g. 600 mm in front of a toilet, 1 m walkway at a kitchen bench, door swings). They turn **orange** when blocked. Objects that overlap turn **red**.
- **Distance lines** (teal): gap from the selected object to the nearest wall or object on each side.
- **Measure** tool to add your own dimensions.
- Snaps to walls, other objects and the grid (hold **Alt** to turn snapping off). Doors and windows snap onto walls.
- Undo/redo, auto-save in the browser, JSON export/import, PNG export, print.
- **Drawing set (File → Export drawings):** A3 sheets at 1:50 in black linework: ground floor plan, loft plan and sections, with dimension chains (openings, internal walls, overall), door/window tags and schedule, room names, section markers, areas, heights and a title block. Print it as a PDF at 100 % to keep the scale true. Set the project name, address, drawn-by and north direction in *House settings*.
- **Room names:** drop a *Room name* from the library and type the name; it shows on the plan and the drawings.
- **Bin:** drag an item onto the bin to delete it. **File → Mirror left ↔ right** flips the whole plan.

## Shortcuts
V / W / M: select / wall / measure · R: rotate 90° · Del: delete · Ctrl+D: duplicate · arrows: nudge · Ctrl+Z / Ctrl+Y: undo / redo · F: fit · scroll: zoom · drag empty space: pan.

Clearance values are general rules of thumb. Check local building codes and manufacturer specs, especially for wood stoves and stairs.
