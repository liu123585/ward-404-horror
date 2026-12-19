# 工科3号楼 · 南立面百叶

Photo reference: the narrow opaque grilles between grouped upper windows in
`campus-reference-dec19/engineering.jpg` (review reference, not shipped). The
pitch/angle/depth are game geometry, not measured dimensions or a claim about
the real internal profile.

The Sculta source defines a normalized, closed, raked four-sided blade;
the existing facade code scales it to each opening and keeps the original
placements, live glazing, paint batches, and collision. The generated JS
is position/index data only. It uses 12 triangles per blade, like the old box.

Reproduce in a clean temporary directory: install the npm registry package
`sculta-3d@0.4.7` with `--ignore-scripts`, then run its local binary:

```sh
node node_modules/sculta-3d/bin/sculta.mjs eval --strict --unit m --pivot origin --out eng3-louver.glb /path/to/checkout/tools/art-source/eng3-louver.sculta
node /path/to/checkout/tools/art-source/extract-eng3-louver.mjs eng3-louver.glb > /path/to/checkout/js/engineering-louver.js
```

The tool is not installed or bundled by the game; the public static
build does not package this directory, the GLB, or any Sculta code.
