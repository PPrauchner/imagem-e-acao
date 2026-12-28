/**
 * @file Endereços de rede: the links phones can use to reach the page of the
 * Jogador on this notebook, one per IPv4 address of the local network.
 */

/** Interface names of Wi-Fi adapters on Windows, Linux and the like. */
const WIFI_NAME = /wi-?fi|wlan|wireless|^wl/i;

/**
 * A link offered to the Jogadores.
 *
 * @typedef {Object} PlayerLink
 * @property {string} name - Network interface it belongs to, e.g. `Wi-Fi`.
 * @property {string} url - Page of the Jogador at that address.
 */

/**
 * Lists the links of the page of the Jogador, Wi-Fi first, since that is the
 * network the phones are on; the other interfaces keep their order.
 *
 * @param {NodeJS.Dict<import('node:os').NetworkInterfaceInfo[]>} interfaces - As `os.networkInterfaces()` returns.
 * @param {number} port - Port the server listens on.
 * @returns {PlayerLink[]} One link per external IPv4 address.
 */
export function playerLinks(interfaces, port) {
  const links = Object.entries(interfaces).flatMap(([name, addresses]) => (addresses ?? [])
    .filter((address) => address.family === 'IPv4' && !address.internal)
    .map((address) => ({ name, url: `http://${address.address}:${port}/jogador` })));
  const isWifi = (link) => WIFI_NAME.test(link.name);
  return [...links.filter(isWifi), ...links.filter((link) => !isWifi(link))];
}
