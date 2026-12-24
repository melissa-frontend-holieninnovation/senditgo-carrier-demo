// Feedback on every screen, and from a tour step's card: several marks in one feedback, and one report for a whole flow.
// The tool is the shared one in feedback/; feedback/site.js holds what is the demo's own.
import { openFeedback as open } from './feedback/tool.js';

/** The tool adds itself to the page when it is loaded. */
export function mount() {}
/** Opens the panel beside the tour card whose Feedback button was pressed. */
export const openFeedback = (_win, options) => open(options);
