/**
 * @file Escolha do endereço: which link of the Jogador the shared screen shows,
 * in text and as a QR code, when the notebook has more than one address.
 */

/**
 * @typedef {Object} PlayerLink
 * @property {string} name - Network interface, e.g. `Wi-Fi`.
 * @property {string} url - Page of the Jogador at that address.
 */

/**
 * Picks the link to show: the one the Anfitrião chose while it still exists,
 * otherwise the first, which the server puts Wi-Fi first.
 *
 * @param {PlayerLink[]} links - Links the server offers.
 * @param {string | null} chosenUrl - The Anfitrião's last choice, if any.
 * @returns {PlayerLink | null} The link to show; `null` with no network address.
 */
export function chooseLink(links, chosenUrl) {
  return links.find((link) => link.url === chosenUrl) ?? links[0] ?? null;
}
