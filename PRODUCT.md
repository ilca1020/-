# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

delegated: zero-build static HTML/CSS/JS with locally vendored Leaflet 1.9.4 (host machine has no Node.js/Python runtime; user requested zero API keys and mobile web playability).

## Users

Mobile web players (playing solo or sharing challenges with friends in WeChat or face-to-face pass-and-play) who want an immediate, zero-registration geographic hide-and-seek game on real satellite imagery.

## Product Purpose

Let anyone hide anywhere on an unlabeled satellite Earth—or hunt down a friend's hiding spot or curated global satellite wonders—using terrain texture, hot-and-cold distance radar, progressive altitude zoom clues, and fog-of-war hemisphere slicing.

## Positioning

A 100% free, zero-API-key mobile satellite hide-and-seek game combining unlabeled Amap satellite imagery inside China with high-resolution global aerial imagery worldwide, featuring center-crosshair thumb controls and serverless encrypted URL challenge links.

## Operating Context

Played primarily in portrait mobile browsers (touch drag, pinch-zoom, single-thumb bottom action deck) as well as desktop browsers, with zero login, zero API key configuration, and instant link/pass-and-play handoff.

## Capabilities and Constraints

- Zero API keys or paid map SDKs required.
- Seamless unlabeled satellite tile routing: Amap `style=6` inside China + global overview, Bing VirtualEarth / ArcGIS Wayback overseas, with automatic canvas blank-tile fallback.
- Anti-featureless-ocean check via offscreen Canvas pixel variance before confirming a hiding spot.
- Three playable modes: Solo Satellite Wonders campaign (12 real landmarks), Hide & Challenge Friends (pass-and-play or encrypted `#c=` URL link), and Code Entry / Challenge Hunt.

## Evidence on Hand

- 12 verified real-world satellite wonder coordinates (GCJ-02 aligned inside China, WGS-84 overseas).
- Empirically verified keyless CORS-enabled satellite tile endpoints (`webst01-04.is.autonavi.com`, `ecn.t0-3.tiles.virtualearth.net`, `wayback.maptiles.arcgis.com`).

## Product Principles

1. Zero friction: open the URL on any phone and start hiding or seeking immediately without accounts or API keys.
2. Pure visual deduction: strip all road lines, borders, and place names so satellite terrain and architecture are the puzzle.
3. Thumb-first mobile precision: separate map panning from pin dropping via a fixed center aiming reticle to prevent accidental touch misfires.
4. Fair progressive narrowing: hot/cold radar, hemisphere fog-of-war slicing, and multi-altitude recon ensure every round is solvable through deduction.
