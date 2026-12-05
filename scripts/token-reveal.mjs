/**
 * Reveal from the token (GM): two buttons in the Token HUD, one for the room around the token, one for a circle.
 * Both work without a tool change. With several tokens selected they reveal around each of them. Alt (or the hide
 * mode) hides instead. The change goes to the chosen players like the tools' changes and can be undone the same way.
 */

import {LAYER, MODULE_ID, setting, t} from "./config.mjs";
import {changeShapes} from "./actions.mjs";
import {hideMode} from "./layer.mjs";
import {RADIUS, circleAround, clampRadius, hudTokenIds, sweepShape, uniqueShapes} from "./token-logic.mjs";
import {tipUsed} from "./tips.mjs";
import {checkFirst, holdChange} from "./view.mjs";

/**
 * The circle around a point, cut by walls that block movement when the setting asks for it (the way a light of that
 * radius would reach). Without walls, or when the sweep fails, a plain circle.
 * @param {{x: number, y: number}} center
 * @returns {object|null}
 */
export function circleAt(center) {
  const squares = clampRadius(setting("hudRadius"));
  const plain = circleAround(center, squares, canvas.grid.size);
  if ( !setting("hudWalls") ) return plain;
  try {
    const backend = CONFIG.Canvas.polygonBackends.move;
    const polygon = backend.create({x: center.x, y: center.y},
      {type: "move", radius: squares * canvas.grid.size, level: canvas.level});
    return sweepShape(polygon.points) ?? plain;
  } catch(err) {
    console.warn(`${MODULE_ID} | The circle could not be cut by walls`, err);
    return plain;
  }
}

/**
 * The shapes around tokens.
 * @param {"hudRoom"|"hudCircle"} kind
 * @param {Token[]} tokens
 * @returns {object[]}
 */
export function shapesAround(kind, tokens) {
  const layer = canvas[LAYER];
  return uniqueShapes(tokens.map(token => {
    const center = token.center ?? {x: token.x, y: token.y};
    return (kind === "hudRoom") ? layer?.roomAt(center) : circleAt(center);
  }));
}

/**
 * Reveal or hide the room or the circle around tokens for the chosen players.
 * @param {"hudRoom"|"hudCircle"} kind
 * @param {Token[]} tokens
 * @param {{hide?: boolean}} [options]
 * @returns {Promise<object|null>}   The history entry
 */
export async function revealAround(kind, tokens, {hide = false} = {}) {
  if ( !game.user.isGM || !tokens?.length ) return null;
  const shapes = shapesAround(kind, tokens);
  if ( !shapes.length ) {
    ui.notifications.warn(t("SMK.Notice.noRoom"));
    return null;
  }
  tipUsed(MODULE_ID, "hudRoom");
  if ( checkFirst() && await holdChange(shapes, {hide, kind}) ) return null;
  return changeShapes(shapes, {hide, kind});
}

/**
 * Hook "renderTokenHUD": the two buttons (GM). The HUD hands over an element on Foundry 14.
 * @param {foundry.applications.hud.TokenHUD} hud
 * @param {HTMLElement} element
 */
export function onRenderTokenHUD(hud, element) {
  if ( !game.user?.isGM || !setting("hudButtons") ) return;
  const root = element instanceof HTMLElement ? element : element?.[0];
  const column = root?.querySelector(".col.right") ?? root?.querySelector(".col.left");
  if ( !column || column.querySelector(".smk-hud-button") || !hud.document ) return;
  const squares = clampRadius(setting("hudRadius"));
  const make = (kind, icon, label) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `control-icon smk-hud-button smk-hud-${kind}`;
    button.dataset.action = `smk-${kind}`;
    button.dataset.tooltip = label;
    button.dataset.tooltipDirection = "LEFT";
    button.setAttribute("aria-label", label);
    button.innerHTML = `<i class="${icon}" inert></i>`;
    button.addEventListener("click", event => {
      event.preventDefault();
      event.stopPropagation();
      const alt = event.altKey || !!game.keyboard?.isModifierActive?.("Alt");
      const ids = hudTokenIds(hud.document.id, canvas.tokens.controlled.map(token => token.id));
      const tokens = ids.map(id => canvas.tokens.get(id)).filter(Boolean);
      if ( !tokens.length ) return;
      revealAround(kind, tokens, {hide: hideMode() !== alt});
    });
    return button;
  };
  column.append(
    make("hudRoom", "fa-solid fa-door-open", t("SMK.Hud.room")),
    make("hudCircle", "fa-solid fa-bullseye", t("SMK.Hud.circle", {count: squares}))
  );
}

export const __test__ = {RADIUS};
