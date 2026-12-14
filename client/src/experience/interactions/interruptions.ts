// Interaction interruptions (Phase 02.4). A tiny DOM event contract with no dependencies, so the
// production shell can announce interruptions without loading any motion code.
// ModalDialog dispatches MODAL_OPEN_EVENT when a modal (site menu, showreel, any dialog) opens;
// interaction controllers (holds) cancel their temporary or unfinished state when they hear it.

export const MODAL_OPEN_EVENT = "zt:modal-open";

export function announceModalOpen(source: string) {
  window.dispatchEvent(new CustomEvent(MODAL_OPEN_EVENT, { detail: { source } }));
}
