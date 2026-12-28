/** @file Shows a Category by its name, with the color and icon of its own. Used by both pages. */

/**
 * @param {HTMLElement} element - Painted by `categories.css`.
 * @param {import('../../src/game/categories.js').Category | null} category
 * @param {string} [fallback] - Plain text for when there is no Category.
 */
export function drawCategory(element, category, fallback = '') {
  element.textContent = category?.name ?? fallback;
  if (category) element.dataset.category = category.id;
  else delete element.dataset.category;
}
