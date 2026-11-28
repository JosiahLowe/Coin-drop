# Coin Drop VFX Lab

Open [the lab on GitHub Pages](https://josiahlowe.github.io/Coin-drop/vfx-lab/) once the lab files reach the repository's Pages publishing branch. The lab has its own entry point and requires no build. To run it locally, start `python3 -m http.server 8000` from the repository root and open <http://localhost:8000/vfx-lab/>.

Select a sprite, then enable and adjust as many effects as you like across the four categories. The library includes flying and ceiling-crawling bats and the Power Sword, Speed Boost, and Shield Boost pickups. Compare shows both versions at the same animation time. Pixel snap rounds effect positions and sizes on the preview grid and uses nearest-neighbor bitmap scaling.

Try Hover with Pulse ring for a pickup animation. Pixel dissolve fades the enhanced sprite out in square blocks and brings it back for the next preview cycle. Trigger impact restarts any enabled explosion, flash, or dissolve. If none is enabled, it turns on the flash. Reset on an individual effect restores its parameter defaults while keeping its enabled state. Reset all clears the current effects.

Save preset stores the current configuration in this browser. Saving under an existing name updates that preset. Export JSON downloads the current setup, including unsaved adjustments. Version 1 stores a sprite identifier, the pixel snap setting and the enabled state and parameters of each effect. Rates are per second except for explosion burst count, angles are in degrees, and offsets and particle sizes are in preview canvas units unless the control indicates otherwise.

The lab uses Canvas 2D and reads the existing draw routines for slimes, bats, boost pickups, and loot. The coin and knight drawing routines are isolated copies of the artwork embedded in the game renderers. The effect renderer and configuration schema are in `effects.js`, and the game does not load the lab.
