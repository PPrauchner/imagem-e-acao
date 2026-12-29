/** @file What the Host chooses when the game opens with a saved Match, and the file's warning. */
import { sendFromHost } from './host-action.js';

const section = document.querySelector('#resume-choice');
const resumeButton = document.querySelector('#resume-button');
const discardButton = document.querySelector('#discard-button');
const error = document.querySelector('#resume-error');
const notice = document.querySelector('#notice');

let moment = null;

/** @param {import('../../src/server/view.js').View} view */
export function drawResumeChoice(view) {
  moment = view.moment;
  section.hidden = !view.resumeChoice;
  error.textContent = '';
  notice.hidden = view.notice === null;
  notice.textContent = view.notice ?? '';
}

export function listenToResumeChoice() {
  resumeButton.addEventListener('click', () =>
    sendFromHost(moment, { type: 'resume-match' }, error),
  );
  discardButton.addEventListener('click', () =>
    sendFromHost(moment, { type: 'start-over' }, error),
  );
}
