import assert from "node:assert/strict";
import { rgbToLab, aggregate, classify } from "./engine.js";
assert.ok(Math.abs(rgbToLab([255, 255, 255])[0] - 100) < 0.001);
assert.deepEqual(rgbToLab([0, 0, 0]), [0, 0, 0]);
assert.ok(Math.abs(rgbToLab([255, 0, 0])[0] - 53.24) < 0.02);
assert.deepEqual(
  aggregate([
    [1, 2, 3],
    [3, 4, 5],
    [2, 3, 4],
  ]),
  [2, 3, 4],
);
for (const [skin, hair, expected] of [
  [[70, 10, 35], [20, 0, 0], "Spring"],
  [[70, 20, 4], [10, 0, 0], "Winter"],
  [[55, 5, 18], [50, 0, 0], "Autumn"],
  [[70, 12, 2], [65, 0, 0], "Summer"],
])
  assert.equal(classify(skin, hair).scores[0].name, expected);
assert.ok(
  classify([60, 12, 18], null, ["Summer"]).scores.find(
    (x) => x.name === "Summer",
  ).fit > classify([60, 12, 18]).scores.find((x) => x.name === "Summer").fit,
);
console.log(
  "Engine checks passed (synthetic inputs, not accuracy validation).",
);
