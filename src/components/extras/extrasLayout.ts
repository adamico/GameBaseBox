/** Sizing shared by the extras view and the Detail layouts' extras panels. */

/**
 * Height of the extras viewer in the Detail page: over half of the extras panel's scroll
 * area. `cqh` resolves against the nearest size container, which each Detail layout sets
 * on that scroll area (EXTRAS_SCROLL_AREA_CLASS).
 */
export const EXTRAS_VIEWER_HEIGHT = '65cqh';
/** The viewer never shrinks below this, so it stays usable in a very short panel. */
export const EXTRAS_VIEWER_MIN_PX = 160;

/** Classes for the extras panel's one scroll area: it scrolls and is the size container. */
export const EXTRAS_SCROLL_AREA_CLASS = 'min-h-0 flex-1 overflow-y-auto custom-scrollbar [container-type:size]';
