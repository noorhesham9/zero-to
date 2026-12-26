# Visual parity

The integrated page was compared with the running V25 prototype, picture by picture.

**Method.** Both pages in Chrome on the same GPU, reduced motion so that both stand still, highest quality tier. Ten places: hero, first spread, Manifesto page, billboard, street, gym, farm, Solarium, interior, end. 120 pairs in total.

**Reading.** *Mean* is the average difference per colour channel on a scale of 0 to 255. *Visible* is the share of pixels that differ by more than 12. The table gives the worst of the ten places.

| Viewport | Mean | Visible |
|---|---:|---:|
| 2560 × 1080 | 0.03 | 0.03 % |
| 1920 × 1080 | 0.05 | 0.04 % |
| 1440 × 900 | 0.06 | 0.07 % |
| 1366 × 768 | 0.07 | 0.08 % |
| 1024 × 768 | 0.09 | 0.10 % |
| 820 × 1180 | 0.13 | 0.09 % |
| 768 × 1024 | 0.16 | 0.11 % |
| 844 × 390 | 0.21 | 0.28 % |
| 430 × 932 | 0.27 | 0.23 % |
| 390 × 844 | 0.31 | 0.27 % |
| 360 × 800 | 0.34 | 0.31 % |
| 320 × 568 | 0.51 | 0.48 % |

The scene pictures match. The largest share of the small remaining difference is on the smallest screens, where the header and buttons take up more of the picture.

**Moving parts** were checked separately:

- The four review films (`1-gym`, `2-farm`, `3-solarium`, `4-interior`) show the same worlds and the same ways in and out as the integrated page. Compared by eye.
- The change from the entrance film to the live hero was reviewed frame by frame, with no visible seam.
- A ride through the journey and back has 14 quick changes of light, and the prototype 26. They come from street lamps and signs that flicker as they strike and go out, which is part of the approved scene. No frame is black.

This shows that the integration kept the approved prototype. It is not the owner's visual acceptance.
