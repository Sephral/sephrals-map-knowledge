import test from "node:test";
import assert from "node:assert/strict";
import {RADIUS, circleAround, clampRadius, hudTokenIds, sweepShape, uniqueShapes} from "../scripts/token-logic.mjs";
import {shapeBounds} from "../scripts/shapes.mjs";

test("radius: default, limits and half steps", () => {
  assert.equal(RADIUS.default, 6);
  assert.equal(clampRadius(undefined), 6);
  assert.equal(clampRadius("abc"), 6);
  assert.equal(clampRadius(0), 1);
  assert.equal(clampRadius(500), 30);
  assert.equal(clampRadius(4), 4);
  assert.equal(clampRadius(2.3), 2.5);
});

test("circle around a point has the radius in pixels", () => {
  const shape = circleAround({x: 500, y: 400}, 6, 100);
  const box = shapeBounds(shape);
  assert.equal(Math.round(box.width), 1200);
  assert.equal(Math.round(box.height), 1200);
  assert.equal(Math.round(box.x), -100);
  assert.equal(Math.round(box.y), -200);
  assert.equal(circleAround({x: 0, y: 0}, 6, 0), null);
});

test("tokens of an action: all selected ones when the HUD token is selected", () => {
  assert.deepEqual(hudTokenIds("a", ["a", "b", "c"]), ["a", "b", "c"]);
  assert.deepEqual(hudTokenIds("z", ["a", "b"]), ["z"]);
  assert.deepEqual(hudTokenIds("a", []), ["a"]);
  assert.deepEqual(hudTokenIds("a", ["a", "a"]), ["a"]);
  assert.deepEqual(hudTokenIds("", []), []);
});

test("equal shapes count once, empty ones are dropped", () => {
  const a = {type: "polygon", points: [0, 0, 10, 0, 10, 10]};
  const b = {type: "polygon", points: [0.2, 0, 10, 0.3, 10, 10]};
  const c = {type: "polygon", points: [0, 0, 20, 0, 20, 20]};
  assert.equal(uniqueShapes([a, null, b, c, undefined]).length, 2);
});

test("a wall sweep without area gives no shape", () => {
  assert.equal(sweepShape(undefined), null);
  assert.equal(sweepShape([0, 0, 1, 1]), null);
  assert.ok(sweepShape([0, 0, 100, 0, 100, 100, 0, 100]));
});
