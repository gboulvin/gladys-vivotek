// Multi-language message helper: every text shown to the user (action messages,
// toasts, widget labels, connection status) carries en, fr, de and es.

/**
 * @param {string} en
 * @param {string} fr
 * @param {string} de
 * @param {string} es
 */
export function msg(en, fr, de, es) {
  return { en, fr, de, es };
}
