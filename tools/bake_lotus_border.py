"""Cut the gold lotus border between the event sections into a seamless tile.

Run from the project root:  python3 tools/bake_lotus_border.py <Luxurious_Golden_Lotus_Border.png>

The supplied border (2171 × 724, transparent) is a straight gold moulding: a rod, a row of beads, a second rod and a row
of lotus-petal drops hanging below, one every ~73.25 px, with a soft shadow. Its beads are not spaced exactly five to a
drop, so the tile is the run of whole drops whose end flows best into its start, rows and beads alike (searched over
8-25 drops). It is written to public/art/lotus-border.webp and repeated across the page (.schedule-wave-border).

Needs NumPy and OpenCV.
"""
import sys
import numpy as np, cv2

DROP = 73.25            # px between drops in the supplied image
BAND = (262, 379)       # the rows holding the border and its shadow

image = cv2.imread(sys.argv[1], cv2.IMREAD_UNCHANGED)
if image is None or image.shape[2] != 4:
    sys.exit('expected the transparent border PNG')
band = image[BAND[0]:BAND[1]].astype(np.float32)
width = band.shape[1]

best = None
for drops in range(8, 26):
    for length in range(int(drops * DROP) - 3, int(drops * DROP) + 4):
        for start in range(30, width - length - 40, 2):
            # What follows the tile's end in the original should look like the tile's start; the bead row counts twice.
            seam = np.abs(band[:, start + length:start + length + 10] - band[:, start:start + 10])
            score = seam[..., :3].mean() + seam[18:38, :, :3].mean()
            if best is None or score < best[0]:
                best = (score, drops, length, start)

score, drops, length, start = best
tile = band[:, start:start + length].astype(np.uint8)
cv2.imwrite('public/art/lotus-border.webp', tile, [cv2.IMWRITE_WEBP_QUALITY, 90])
print(f'{drops} drops, {length} x {tile.shape[0]} px from x={start}, seam difference {score:.1f}')
