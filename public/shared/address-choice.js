/** @file Which address of the notebook the shared screen shows, when there is more than one. */

/**
 * @param {import('../../src/network.js').PlayerLink[]} links - The server puts the Wi-Fi first.
 * @param {string | null} chosenUrl - What the Host chose last.
 * @returns {import('../../src/network.js').PlayerLink | null} The chosen one while it exists,
 *   otherwise the first; null without a network.
 */
export function chooseLink(links, chosenUrl) {
  return links.find(({ url }) => url === chosenUrl) ?? links[0] ?? null;
}
