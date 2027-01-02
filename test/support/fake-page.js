/**
 * @file Enough of a browser to run the modules of a page over its real HTML: what is hidden or
 * collapsed, what it says and what a tap does. Only finds elements by id.
 */
import { readFileSync } from 'node:fs';

const TAG = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/gi;
const VOID_TAGS = new Set(['meta', 'link', 'img', 'input', 'br']);

class FakeElement extends EventTarget {
  parent = null;
  children = [];
  dataset = {};
  hidden = false;
  disabled = false;
  #isOpen = false;
  #text = '';

  constructor(tagName) {
    super();
    this.tagName = tagName;
  }

  get open() {
    return this.#isOpen;
  }

  set open(value) {
    if (value === this.#isOpen) return;
    this.#isOpen = value;
    this.dispatchEvent(new Event('toggle'));
  }

  get textContent() {
    return this.#text + this.children.map(({ textContent }) => textContent).join(' ');
  }

  set textContent(value) {
    this.children = [];
    this.#text = String(value);
  }

  append(...children) {
    for (const child of children) child.parent = this;
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.textContent = '';
    this.append(...children);
  }

  scrollIntoView() {}
}

/**
 * @param {URL} address - Of the HTML file.
 * @returns {{document: object, listButtons: (id: string) => string[], tap: (id: string,
 *   label: string) => void, textOf: (id: string) => string}} `listButtons` gives the labels of
 *   the buttons on sight and enabled inside an element, collapsed panels included, and `tap`
 *   taps one of them.
 */
export function openFakePage(address) {
  const byId = new Map();
  const root = new FakeElement('root');
  let current = root;
  for (const [, isEnd, tagName, attributes, text] of readFileSync(address, 'utf8').matchAll(TAG)) {
    if (text?.trim()) {
      const words = new FakeElement('#text');
      words.textContent = text.trim();
      current.append(words);
    }
    if (!tagName) continue;
    if (isEnd) {
      current = current.parent;
      continue;
    }
    const element = new FakeElement(tagName);
    element.hidden = /\shidden\b/.test(attributes);
    current.append(element);
    const id = /\sid="([^"]+)"/.exec(attributes)?.[1];
    if (id) byId.set(`#${id}`, element);
    if (!VOID_TAGS.has(tagName)) current = element;
  }

  const isOnSight = (element) =>
    element === null || (!element.hidden && isOnSight(element.parent));
  const listInside = (element) => [element, ...element.children.flatMap(listInside)];
  const findButtons = (id) =>
    listInside(byId.get(id)).filter(
      (element) => element.tagName === 'button' && !element.disabled && isOnSight(element),
    );
  return {
    document: {
      querySelector: (selector) => byId.get(selector) ?? null,
      createElement: (tagName) => new FakeElement(tagName),
    },
    listButtons: (id) => findButtons(id).map(({ textContent }) => textContent),
    tap(id, label) {
      const button = findButtons(id).find(({ textContent }) => textContent === label);
      if (!button) throw new Error(`no button "${label}" on sight`);
      button.dispatchEvent(new Event('click'));
    },
    textOf: (id) => byId.get(id).textContent,
  };
}
