# Data files, sources and licences

Binary arrays are stored as base64 text (`name.b64.txt`) so that any static host serves them; `M.bin` in `js/core.js` decodes them.

## Human tractography (`tracts.i16`, `tracts_count.u16`, `tracts_id.u8`, `human.json`)

Derived from the HCP-1065 population tractography atlas (Yeh F-C, 2022, *Population-based tract-to-region connectome of the human brain and its hierarchical topology*, Nature Communications, doi:10.1038/s41467-022-32595-4), as distributed with DSI Studio. Streamlines were converted to MNI coordinates and resampled to 2 mm steps (int16, millimetres × 10). The 62-region connectivity matrix in `human.json` was computed here from streamline endpoints and the Desikan–Killiany–Tourville cortical labels distributed with DSI Studio.

These derived files are shared under the same licence as the atlas, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).

## Glass brain (`brain_v.i16`, `brain_f.u16`)

Surface extracted from the ICBM 2009b brain mask distributed with DSI Studio:

> Copyright (C) 1993-2004 Louis Collins, McConnell Brain Imaging Centre, Montreal Neurological Institute, McGill University. Permission to use, copy, modify, and distribute this software and its documentation for any purpose and without fee is hereby granted, provided that the above copyright notice appear in all copies. The authors and McGill University make no representations about the suitability of this software for any purpose. It is provided "as is" without express or implied warranty.

## *C. elegans* (`worm.json`, `worm_segs.i16`, `worm_segcell.u16`)

- Neuron morphologies and soma positions: OpenWorm c302, https://github.com/openworm/c302, MIT licence, Copyright (c) 2024 OpenWorm.
- Chemical-synapse and gap-junction counts: Cook et al. 2019, *Nature*, doi:10.1038/s41586-019-1352-7 (hermaphrodite), via the OpenWorm ConnectomeToolbox, https://github.com/openworm/ConnectomeToolbox, MIT licence, Copyright (c) 2026 OpenWorm.
- Neuron classes: WormAtlas, via the ConnectomeToolbox.
- Neurotransmitter identities: Wang et al. 2024, *eLife*, doi:10.7554/eLife.95402, via the ConnectomeToolbox.

Segments are stored as int16 (micrometres × 10), six values per segment.

## Libraries and fonts

three.js (MIT), KaTeX (MIT): licence files in `vendor/`. Inter and Space Grotesk: SIL Open Font License 1.1.


## lesion.json
For every streamline of the HCP-1065 atlas whose two ends fall in different DKT regions: `te` lists `[tract index, region i, region j, streamline count]` (i < j), so that cutting a tract removes exactly its streamlines from the regional connectome; the counts sum to `human.json` W. `D` is the Euclidean distance between region centroids in mm. Same licence as the atlas (CC BY-SA 4.0).
