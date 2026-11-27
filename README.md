# Find My Season - seasonal colour identifier MVP

https://thomascallow.github.io/FindMySeason/

A static four-season colour analysis prototype. No backend, API key or build step. Photos remain in browser memory, automatic facial landmark detection downloads MediaPipe assets from jsDelivr and Google. Manual sampling works if the CDN fails. Use JPEG, PNG or WebP under 20 MB.

## Method and limitations

The engine converts sRGB samples to D65 CIELAB, aggregates neighbourhood and region medians, computes provisional warmth from a* and b*, and clarity from chroma and optional skin/hair lightness contrast. Four season prototypes receive a relative fit score. The thresholds, weights, tie cutoff and palette swatches are illustrative design choices, NOT fitted parameters from Li et al. Optional pairwise comparisons add nine fit points to the selected season per vote. Fit scores are not probabilities, and near ties show two seasons. Skin measurements cannot reliably establish undertone from uncalibrated selfies. No eye analysis, white-balance calibration or physical light simulation is implemented. Do not market this as clinically or scientifically accurate.

## Sources

Li et al. (2025), Fashion and Textiles 12, 27. https://doi.org/10.1186/s40691-025-00433-y (clothing-to-clothing harmony, not seasonal classification).
Perrett & Sprengelmeyer (2021), i-Perception 12(6). https://doi.org/10.1177/20416695211053361 (limited facial stimulus population).
MediaPipe Face Landmarker: https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker/web_js
