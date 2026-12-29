/** @file The links that open the Player page on a phone, one per address of the notebook. */

/** Interface names of Wi-Fi adapters on Windows and Linux. */
const WIFI_NAME = /wi-?fi|wlan|wireless|^wl/i;

/**
 * @typedef {Object} PlayerLink
 * @property {string} network - Name of the network interface, such as `Wi-Fi`.
 * @property {string} url - The Player page at that address.
 */

/**
 * @param {NodeJS.Dict<import('node:os').NetworkInterfaceInfo[]>} interfaces - As returned by
 *   `os.networkInterfaces()`.
 * @param {number} port
 * @returns {PlayerLink[]} One per external IPv4 address, Wi-Fi first: the phones are on it.
 */
export function listPlayerLinks(interfaces, port) {
  const links = Object.entries(interfaces).flatMap(([network, addresses]) =>
    addresses
      .filter(({ family, internal }) => family === 'IPv4' && !internal)
      .map(({ address }) => ({ network, url: `http://${address}:${port}/` })),
  );
  const isWifi = ({ network }) => WIFI_NAME.test(network);
  return [...links.filter(isWifi), ...links.filter((link) => !isWifi(link))];
}
