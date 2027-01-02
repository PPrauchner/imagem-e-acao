/** @file Runs on its own, before the rest of the page loads, to leave the key in sight less. */
import { keepHostKey } from './host-key.js';

keepHostKey();

// The link with the key opened over this same page does not load it again by itself.
addEventListener('hashchange', () => {
  keepHostKey();
  location.reload();
});
