/**
 * Pure helpers for the Token HUD buttons (reveal the room or a circle around a token): the radius setting, the
 * tokens an action reaches and the circle drawn without walls. No Foundry or PIXI here, so the tests can run them.
 */

import {ellipseShape, polygonShape} from "./shapes.mjs";

/** The radius of the circle in grid squares: the default, the smallest and the largest choice. */
export const RADIUS = {default: 6, min: 1, max: 30};

/**
 * The radius setting as a usable number of grid squares.
 * @param {*} value
 * @returns {number}
 */
export function clampRadius(value) {
  const n = Number(value);
  if ( !Number.isFinite(n) ) return RADIUS.default;
  return Math.min(RADIUS.max, Math.max(RADIUS.min, Math.round(n * 2) / 2));
}

/**
 * The tokens an action from the HUD reaches: all selected tokens when the HUD's token is one of them, otherwise only
 * the HUD's token.
 * @param {string} hudId
 * @param {string[]} controlledIds
 * @returns {string[]}
 */
export function hudTokenIds(hudId, controlledIds = []) {
  const controlled = [...new Set(controlledIds)];
  if ( hudId && !controlled.includes(hudId) ) return [hudId];
  return controlled.length ? controlled : (hudId ? [hudId] : []);
}

/**
 * A circle around a point as a shape, the radius given in grid squares (what a wall-free reveal draws).
 * @param {{x: number, y: number}} center
 * @param {number} squares
 * @param {number} gridSize    Pixels per grid square
 * @returns {object|null}
 */
export function circleAround(center, squares, gridSize) {
  const r = clampRadius(squares) * gridSize;
  if ( !(r > 0) ) return null;
  return ellipseShape({x: center.x - r, y: center.y - r}, {x: center.x + r, y: center.y + r}, {circle: true});
}

/**
 * Drop shapes that repeat another one (two tokens in one room give the room once).
 * @param {(object|null)[]} shapes
 * @returns {object[]}
 */
export function uniqueShapes(shapes) {
  const seen = new Set();
  const out = [];
  for ( const shape of shapes ) {
    if ( !shape?.points ) continue;
    const key = shape.points.map(n => Math.round(n)).join(",");
    if ( seen.has(key) ) continue;
    seen.add(key);
    out.push(shape);
  }
  return out;
}

/**
 * The shape from points that a wall sweep returned, or null.
 * @param {number[]|undefined} points
 * @returns {object|null}
 */
export function sweepShape(points) {
  return polygonShape(points ?? []);
}
