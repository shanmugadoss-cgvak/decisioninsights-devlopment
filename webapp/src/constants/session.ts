/**
 * Idle timeout (DI-FR-LG-05, FedRAMP AC-11 / AC-12). The warning appears after 15 minutes
 * without activity; the adjudicator is signed out if they don't respond within the
 * countdown. The countdown length is Proposed (`Q3`).
 */
export const IDLE_WARNING_AFTER_MS = 15 * 60 * 1000;
export const IDLE_SIGN_OUT_AFTER_WARNING_MS = 2 * 60 * 1000;

/** The role every adjudicator route requires (DI-FR-LG-03). */
export const ADJUDICATOR_ROLE = 'adjudicator';
