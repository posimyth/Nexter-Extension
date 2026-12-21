/* ==========================================================================
   Nexter Design System - component spec registry.
   One entry per component, shaped after the UiChemy showroom Entry type:
     { id, label, group, title, desc, meta, blocks }
   A block is { t: title, stage: html, col?: bool, measure?: [[k,v],...] }
   Keeping specs as data (not hand-written pages) means the sidebar, the
   per-component pages and the overview all read from one source.
   ========================================================================== */

/* --- tiny helpers used by the specs ------------------------------------- */
const cell = (label, html) => `<div class="sr-cell">${html}<span class="sr-cell__l">${label}</span></div>`;
const matrix = (...cells) => `<div class="sr-matrix">${cells.join('')}</div>`;
const ico = (d, w = 15, sw = 2) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

/* Hugeicons Pro "Stroke Standard", vendored from the TPAE site's icon set.
   The path data carries its own stroke, width and caps, so the wrapper only
   supplies the box - do not add stroke attributes here or they will fight. */
const hi = (inner, w = 16) =>
  `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${inner}</svg>`;

/* raw inner markup, so a call site can request a different box size */
const rawInner = (svg) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
const I = {
  plus: hi('<path d="M12 4V20M20 12H4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  search: hi('<path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  check: hi('<path d="M4.25 13.5L8.75 18L19.75 6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  x: hi('<path d="M18 6L6.00081 17.9992M17.9992 18L6 6.00085" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  chev: hi('<path d="M5.99977 9.00005L11.9998 15L17.9998 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  dots: hi('<path d="M6.00058 12V11.5M18.0006 12V11.5M12.0006 12V11.5M7.00058 12C7.00058 11.4478 6.55286 11 6.00058 11C5.44829 11 5.00058 11.4478 5.00058 12C5.00058 12.5523 5.44829 13 6.00058 13C6.55286 13 7.00058 12.5523 7.00058 12ZM19.0006 12C19.0006 11.4478 18.5529 11 18.0006 11C17.4483 11 17.0006 11.4478 17.0006 12C17.0006 12.5523 17.4483 13 18.0006 13C18.5529 13 19.0006 12.5523 19.0006 12ZM13.0006 12C13.0006 11.4478 12.5529 11 12.0006 11C11.4483 11 11.0006 11.4478 11.0006 12C11.0006 12.5523 11.4483 13 12.0006 13C12.5529 13 13.0006 12.5523 13.0006 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  edit: hi('<path d="M12 12V21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14 6.5C14 6.5 13 7 12 7C11 7 10 6.5 10 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 21L18 12L12 3L6 12V21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M6 12L9 13.5L12 12L15 13.5L18 12" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>'),
  trash: hi('<path d="M19.5 5.5L18.6139 20.121C18.5499 21.1766 17.6751 22 16.6175 22H7.38246C6.32488 22 5.4501 21.1766 5.38612 20.121L4.5 5.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 5.5H8M21 5.5H16M16 5.5L14.7597 2.60608C14.6022 2.2384 14.2406 2 13.8406 2H10.1594C9.75937 2 9.39783 2.2384 9.24025 2.60608L8 5.5M16 5.5H8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M9.5 16.5L9.5 10.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14.5 16.5L14.5 10.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  copy: hi('<path d="M7 16V4C7 2.89543 7.89543 2 9 2H19C20.1046 2 21 2.89543 21 4V16C21 17.1046 20.1046 18 19 18H9C7.89543 18 7 17.1046 7 16Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 6V20C3 21.1046 3.89543 22 5 22H17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  up: hi('<path d="M18 15L12 9L6 15" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  down: hi('<path d="M5.99977 9.00005L11.9998 15L17.9998 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  info: hi('<circle cx="12" cy="12" r="10" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 16V12" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 8.25H12M12.25 8.25C12.25 8.11193 12.1381 8 12 8C11.8619 8 11.75 8.11193 11.75 8.25C11.75 8.38807 11.8619 8.5 12 8.5C12.1381 8.5 12.25 8.38807 12.25 8.25Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  warn: hi('<path d="M3.58485 21H20.4152C21.2904 21 22 20.2904 22 19.4152C22 19.143 21.9299 18.8754 21.7965 18.6382L13.4903 3.87158C13.1874 3.33318 12.6177 3 12 3C11.3823 3 10.8126 3.33318 10.5097 3.87158L2.20353 18.6382C2.0701 18.8754 2 19.143 2 19.4152C2 20.2904 2.70956 21 3.58485 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 9V13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.125 16.75H12M12.25 16.75C12.25 16.6119 12.1381 16.5 12 16.5C11.8619 16.5 11.75 16.6119 11.75 16.75C11.75 16.8881 11.8619 17 12 17C12.1381 17 12.25 16.8881 12.25 16.75Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  err: hi('<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14.9994 15L9 9M9.00064 15L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  upload: hi('<path d="M20.9999 17V19.5C20.9999 20.3284 20.3284 21 19.4999 21L4.49994 21C3.67151 21 2.99994 20.3284 2.99994 19.5V17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M7.5 7.5L12 3L16.5 7.5M12 4L12 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  image: hi('<circle cx="8" cy="8" r="1.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21.5 19.5V4.5C21.5 3.39543 20.6046 2.5 19.5 2.5H4.5C3.39543 2.5 2.5 3.39543 2.5 4.5V19.5C2.5 20.6046 3.39543 21.5 4.5 21.5H19.5C20.6046 21.5 21.5 20.6046 21.5 19.5Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M5.5 21.5L14.3453 13.5393C15.0247 12.9278 16.0321 12.8547 16.7926 13.3617L21.5 16.5" stroke="currentColor" stroke-width="1.5"/>'),
  file: hi('<path d="M7.99976 7H15.9998" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M7.99976 11H11.9998" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.9955 22.0015H6C4.89421 22.0015 3.99828 21.1042 4 19.9984L4.02496 3.99688C4.02668 2.89353 4.92161 2 6.02496 2H17.9969C19.1014 2 19.9969 2.89543 19.9969 4V15.0145L12.9955 22.0015Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 15H15C13.8954 15 13 15.8954 13 17V22" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>'),
  settings: hi('<path d="M15.5 12C15.5 13.933 13.933 15.5 12 15.5C10.067 15.5 8.5 13.933 8.5 12C8.5 10.067 10.067 8.5 12 8.5C13.933 8.5 15.5 10.067 15.5 12Z" stroke="currentColor" stroke-width="1.5"/><path d="M9.77208 2.68377L9 5L7.44016 5.98656L4.88796 5.35506C4.46009 5.2492 4.01337 5.43595 3.78816 5.81484L2.42396 8.10993C2.17813 8.52353 2.26167 9.05356 2.62281 9.37147L4.41294 10.9474V13.0526L2.62337 14.6285C2.26231 14.9464 2.17882 15.4764 2.42463 15.8899L3.78888 18.1851C4.01409 18.564 4.46082 18.7508 4.88868 18.6449L7.44089 18.0134L8.91858 18.8421L9.62394 21.2781C9.74775 21.7057 10.1393 22 10.5845 22H13.4163C13.8614 22 14.253 21.7057 14.3768 21.2781L15.0822 18.8421L16.5591 18.0134L19.1113 18.6449C19.5392 18.7508 19.9859 18.564 20.2111 18.1851L21.6011 15.8466C21.8352 15.4528 21.7717 14.9502 21.4471 14.627L19.6409 12.8287L19.6416 11.1713L21.4478 9.37298C21.7725 9.04974 21.836 8.54721 21.6019 8.15339L20.2118 5.81484C19.9866 5.43595 19.5399 5.2492 19.112 5.35506L16.5598 5.98656L15 5L14.2279 2.68377C14.0918 2.27543 13.7097 2 13.2792 2H10.7208C10.2903 2 9.90819 2.27543 9.77208 2.68377Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  sort: hi('<path d="M17 4V20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 17L16.9998 20.0001L14 17" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M4 7L6.99977 4L10 7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M7 20V4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  link: hi('<path d="M9.14339 10.691L9.35031 10.4841C11.329 8.50532 14.5372 8.50532 16.5159 10.4841C18.4947 12.4628 18.4947 15.671 16.5159 17.6497L13.6497 20.5159C11.671 22.4947 8.46279 22.4947 6.48405 20.5159C4.50532 18.5372 4.50532 15.329 6.48405 13.3503L6.9484 12.886" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M17.0516 11.114L17.5159 10.6497C19.4947 8.67095 19.4947 5.46279 17.5159 3.48405C15.5372 1.50532 12.329 1.50532 10.3503 3.48405L7.48405 6.35031C5.50532 8.32904 5.50532 11.5372 7.48405 13.5159C9.46279 15.4947 12.671 15.4947 14.6497 13.5159L14.8566 13.309" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  user: hi('<path d="M20 21.0001C19.713 17.269 16.7289 14.3151 12.995 14.0662L12 13.9999C11.6446 14.0096 11.3134 14.0225 11.0008 14.0378C7.3 14.2192 4.28417 17.3057 4 21.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><circle cx="12" cy="6.99988" r="4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  bell: hi('<path d="M2.52753 16.761C2.56056 16.557 2.65157 16.367 2.78946 16.2143C4.19021 14.753 5.50003 13.1988 5.50003 8.3999C5.50003 4.86533 8.36536 2 11.8999 2H12.1001C15.6347 2 18.5 4.86533 18.5 8.3999C18.5 13.1988 19.8349 14.753 21.2388 16.2154C21.3765 16.3683 21.4673 16.5583 21.5 16.7623C21.5328 16.9664 21.5062 17.1757 21.4235 17.3647C21.3407 17.5538 21.2054 17.7144 21.0339 17.8272C20.8625 17.94 20.6623 18 20.4577 17.9999H3.56848C3.36388 17.9998 3.16374 17.9395 2.9924 17.8265C2.82106 17.7136 2.6859 17.5527 2.60337 17.3635C2.52084 17.1744 2.49449 16.965 2.52753 16.761Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16 18C16 20.2091 14.2091 22 12 22C9.79086 22 8 20.2091 8 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  eye: hi('<path d="M22 8C22 8 17.5228 3 12 3C6.47715 3 2 8 2 8" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 7C7.08671 7 3.43133 11.7818 2 14C3.43133 16.2182 7.08671 21 12 21C16.9133 21 20.5687 16.2182 22 14C20.5687 11.7818 16.9133 7 12 7Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M15 14C15 12.3431 13.6569 11 12 11C10.3431 11 9 12.3431 9 14C9 15.6569 10.3431 17 12 17C13.6569 17 15 15.6569 15 14Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  lock: hi('<path d="M22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 13C13.1046 13 14 12.1046 14 11C14 9.89543 13.1046 9 12 9C10.8954 9 10 9.89543 10 11C10 12.1046 10.8954 13 12 13ZM12 13V16.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  home: hi('<path d="M9.5 3H4C3.44772 3 3 3.44772 3 4V9.5C3 10.0523 3.44772 10.5 4 10.5H9.5C10.0523 10.5 10.5 10.0523 10.5 9.5V4C10.5 3.44772 10.0523 3 9.5 3Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 3H14.5C13.9477 3 13.5 3.44772 13.5 4V9.5C13.5 10.0523 13.9477 10.5 14.5 10.5H20C20.5523 10.5 21 10.0523 21 9.5V4C21 3.44772 20.5523 3 20 3Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M9.5 13.5H4C3.44772 13.5 3 13.9477 3 14.5V20C3 20.5523 3.44772 21 4 21H9.5C10.0523 21 10.5 20.5523 10.5 20V14.5C10.5 13.9477 10.0523 13.5 9.5 13.5Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M20 13.5H14.5C13.9477 13.5 13.5 13.9477 13.5 14.5V20C13.5 20.5523 13.9477 21 14.5 21H20C20.5523 21 21 20.5523 21 20V14.5C21 13.9477 20.5523 13.5 20 13.5Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>'),
  blocks: hi('<path d="M19 3H5C3.89543 3 3 3.89543 3 5V19C3 20.1046 3.89543 21 5 21H19C20.1046 21 21 20.1046 21 19V5C21 3.89543 20.1046 3 19 3Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/><path d="M12 3V21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21.0059 11.9941H3.00586" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  templates: hi('<path d="M2.5 9H21.5" stroke="currentColor" stroke-width="1.5"/><path d="M8 21.5V9" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 21.5H18.5C20.1569 21.5 21.5 20.1569 21.5 18.5V5.5C21.5 3.84315 20.1569 2.5 18.5 2.5H5.5C3.84315 2.5 2.5 3.84315 2.5 5.5V18.5C2.5 20.1569 3.84315 21.5 5.5 21.5Z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/>'),
  themeBuilder: hi('<path d="M11.5343 2.24513L4.18134 6.11508C3.46901 6.49 3.46901 7.51 4.18134 7.88492L11.5343 11.7549C11.8258 11.9083 12.1742 11.9083 12.4657 11.7549L19.8187 7.88492C20.531 7.51 20.531 6.49 19.8187 6.11508L12.4657 2.24513C12.1742 2.09169 11.8258 2.09169 11.5343 2.24513Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3.5 11L3.45978 11.0402C2.98334 11.5167 3.10489 12.3184 3.70116 12.6322L11.5343 16.7549C11.8258 16.9084 12.1742 16.9084 12.4657 16.7549L20.2988 12.6322C20.8951 12.3184 21.0167 11.5167 20.5402 11.0402L20.5 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3.5 16L3.45978 16.0402C2.98334 16.5167 3.10489 17.3184 3.70116 17.6322L11.5343 21.7549C11.8258 21.9084 12.1742 21.9084 12.4657 21.7549L20.2988 17.6322C20.8951 17.3184 21.0167 16.5167 20.5402 16.0402L20.5 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  seo: hi('<path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
  security: hi('<path d="M21 5C18.8786 3.17002 15.6351 2 12 2C8.36494 2 5.12137 3.17002 3 5V11C3 19 12 22 12 22C12 22 21 19 21 11L21 5Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'),
};
const I_check_inner = rawInner(I.check), I_err_inner = rawInner(I.err),
      I_info_inner  = rawInner(I.info),  I_sort_inner = rawInner(I.sort),
      I_image_inner = rawInner(I.image), I_trash_inner = rawInner(I.trash);

/* BoardUI's tooltip arrow: a 12x7 triangle carrying the card's own fill and
   border stroke, plus a drop-shadow so it reads as part of the card edge. */
const tipArrow = '<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg>';

const SPECS = [];

/* ======================= FOUNDATIONS ==================================== */
const STEPS = [50,100,200,300,400,500,600,700,800,900,950];
const ramp = (k) => `<div style="display:grid;grid-template-columns:repeat(11,1fr);gap:3px;width:100%">${
  STEPS.map(s => `<div style="height:52px;border-radius:7px;border:1px solid rgb(0 0 0 /.07);background:var(--nx-${k}-${s});position:relative">
    <span style="position:absolute;inset:auto 0 -16px;text-align:center;font-size:8.5px;font-family:var(--nx-font-mono);color:var(--nx-text-muted)">${s}</span></div>`).join('')
}</div>`;

SPECS.push({
  id: 'color', label: 'Color', group: 'Foundations',
  title: 'Color', meta: '6 families · 11 steps',
  desc: 'Every ramp is generated in OKLCH from a single anchor so lightness steps are perceptually even and strictly monotonic. The shipped brand #1717cc lands exactly on brand-600. Components never reference a ramp directly — they go through the semantic layer.',
  blocks: [
    { t: 'Brand — #1717cc sits at 600', stage: ramp('brand'), col: true,
      measure: [['anchor','#1717cc'],['oklch','L .399 C .253 H 267'],['on white','10.34:1'],['step','600']] },
    { t: 'Neutral — text, borders, surfaces', stage: ramp('neutral'), col: true,
      measure: [['body text','neutral-950'],['muted','neutral-500'],['border','neutral-200']] },
    { t: 'Success', stage: ramp('success'), col: true, measure: [['solid fill','600'],['reason','500 is 3.26:1 — fails AA']] },
    { t: 'Warning', stage: ramp('warning'), col: true, measure: [['solid fill','700']] },
    { t: 'Danger', stage: ramp('danger'), col: true, measure: [['solid fill','600'],['reason','500 is 3.35:1 — fails AA']] },
    { t: 'Accent — secondary brand red', stage: ramp('accent'), col: true, measure: [['anchor','#f12d2d'],['use','sparingly']] },
    { t: 'Semantic roles on both themes', col: true, stage: `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%">
        ${['light','dark'].map(th => `<div data-theme="${th}" style="padding:14px;border-radius:14px;background:var(--nx-bg);border:1px solid var(--nx-border)">
          <p style="font-size:10px;font-family:var(--nx-font-mono);color:var(--nx-text-muted);margin:0 0 9px;text-transform:uppercase;letter-spacing:.07em">${th}</p>
          <div style="display:flex;flex-wrap:wrap;gap:5px">
            ${['primary','success','warning','danger','info'].map(r =>
              `<span style="display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:7px;background:var(--nx-${r}-subtle);border:1px solid var(--nx-${r}-border);color:var(--nx-${r}-text);font-size:11px">${r}</span>`).join('')}
          </div>
          <div style="display:flex;gap:5px;margin-top:8px">
            ${['primary','success','warning','danger'].map(r =>
              `<span style="padding:4px 9px;border-radius:7px;background:var(--nx-${r});color:var(--nx-${r}-fg);font-size:11px;font-weight:500">${r}</span>`).join('')}
          </div>
        </div>`).join('')}
      </div>`,
      measure: [['dark brand','lifts to brand-400'],['why','brand-600 is too dark on near-black']] },
  ],
});

SPECS.push({
  id: 'typography', label: 'Typography', group: 'Foundations',
  title: 'Typography', meta: 'Inter · 11–36px',
  desc: 'Inter throughout, with tracking tightened as size grows so large text does not feel loose. Tabular numerals are on by default, which keeps counters and tables from shifting as values change.',
  blocks: [
    { t: 'Scale', col: true, stage: `
      <p class="nx-display">Display 36 — dashboard hero</p>
      <p class="nx-title">Title 24 — page heading</p>
      <p class="nx-heading">Heading 18 — section</p>
      <p class="nx-subheading">Subheading 16</p>
      <p class="nx-body">Body 14 — the default reading size across the dashboard.</p>
      <p class="nx-caption">Caption 12 — hints, metadata and helper text.</p>
      <p class="nx-mono">Mono 12 — code, tokens and identifiers</p>`,
      measure: [['family','Inter'],['base','14px'],['tracking','-0.011em'],['numerals','tabular']] },
    { t: 'Weights', stage: [['400','regular'],['500','medium'],['600','semibold'],['700','bold']]
        .map(([w,n]) => cell(n, `<span style="font-size:19px;font-weight:${w}">Ag</span>`)).join('') },
    { t: 'Inline link', col: true, stage: `
      <p class="nx-body" style="max-width:56ch">Structure your Figma layers first — see the
        <a class="nx-link" href="#">optimisation guide</a> before exporting. Links sit on the
        primary token and gain an underline only on hover, so body copy stays quiet until pointed at.</p>
      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-top:4px">
        ${cell('default','<a class="nx-link" href="#">Read the docs</a>')}
        ${cell('focus','<a class="nx-link sim-focus" href="#">Read the docs</a>')}
      </div>`,
      measure: [['color','primary / brand-600'],['hover','brand-700 + underline'],['offset','2px']] },
    { t: 'Line height', col: true, stage: [['tight','1.25'],['snug','1.4'],['normal','1.5'],['relaxed','1.65']]
        .map(([n,v]) => `<div><span class="sr-cell__l">${n} · ${v}</span><p style="line-height:${v};margin:3px 0 0;max-width:52ch;font-size:13px">Structure your Figma layers before export so UiChemy can map them cleanly to blocks.</p></div>`).join('') },
  ],
});

SPECS.push({
  id: 'spacing', label: 'Spacing', group: 'Foundations',
  title: 'Spacing', meta: '4px base',
  desc: 'A 4px base scale. Every gap, pad and inset in the system resolves to one of these steps — nothing is nudged by an arbitrary value.',
  blocks: [
    { t: 'Scale', stage: `<div style="display:flex;align-items:flex-end;gap:9px">${
      [[4,20],[8,28],[12,36],[16,44],[24,52],[32,60],[48,68],[64,76],[80,84]].map(([w,h],i) =>
        `<div style="display:flex;flex-direction:column;align-items:center;gap:6px">
          <div style="width:${w}px;height:${h}px;background:var(--nx-brand-${200 + i*80 > 800 ? 800 : 200 + i*80});border-radius:4px"></div>
          <span class="sr-cell__l">${w}</span></div>`).join('')}</div>`,
      measure: [['base','4px'],['steps','0 1 2 3 4 5 6 8 10 12 16 20']] },
  ],
});

SPECS.push({
  id: 'radius', label: 'Radius', group: 'Foundations',
  title: 'Radius', meta: 'BoardUI geometry',
  desc: 'Controls use 10px and cards 16–28px, following the BoardUI reference. The result reads soft without tipping into fully rounded.',
  blocks: [
    { t: 'Scale', stage: [['xs','4px'],['sm','6px'],['md','8px'],['ctrl','10px'],['lg','12px'],['xl','16px'],['2xl','20px'],['card','28px'],['full','9999px']]
        .map(([n,v]) => cell(`${n} · ${v}`, `<div style="width:56px;height:56px;background:var(--nx-brand-100);border:1px solid var(--nx-brand-200);border-radius:${v}"></div>`)).join(''),
      measure: [['button / input','10px'],['card','16px'],['gallery card','28px'],['pill','full']] },
  ],
});

SPECS.push({
  id: 'elevation', label: 'Elevation', group: 'Foundations',
  title: 'Elevation', meta: '5 steps',
  desc: 'Deliberately restrained. xs is the resting state for controls; lg and xl are reserved for things that genuinely float above the page.',
  blocks: [
    { t: 'Shadows', stage: ['xs','sm','md','lg','xl']
        .map(n => cell(n, `<div style="width:76px;height:54px;background:var(--nx-surface);border:1px solid var(--nx-border);border-radius:10px;box-shadow:var(--nx-shadow-${n})"></div>`)).join(''),
      measure: [['resting','xs'],['raised card','md'],['overlay','lg / xl']] },
  ],
});

SPECS.push({
  id: 'motion', label: 'Motion', group: 'Foundations',
  title: 'Motion', meta: '5 durations · 4 easings',
  desc: 'Short and purposeful. Everything here collapses to near-zero under prefers-reduced-motion, so the whole system degrades in one place rather than per component.',
  blocks: [
    { t: 'Easings', col: true, stage: [['ease','var(--nx-ease)','primary'],['ease-out','var(--nx-ease-out)','success'],['ease-spring','var(--nx-ease-spring)','warning']]
        .map(([n,e,c]) => `<div style="width:100%"><span class="sr-cell__l">${n}</span>
          <div style="height:6px;background:var(--nx-bg-emphasis);border-radius:3px;overflow:hidden;margin-top:5px">
            <div style="height:100%;width:34%;border-radius:3px;background:var(--nx-${c});animation:mo-run 2.4s ${e} infinite"></div></div></div>`).join(''),
      measure: [['instant','80ms'],['fast','120ms'],['hover','160ms'],['base','220ms'],['slow','380ms']] },
  ],
});

/* ======================= ACTIONS ======================================== */
SPECS.push({
  id: 'button', label: 'Button', group: 'Actions',
  title: 'Button', meta: 'base: <button>',
  desc: 'Seven variants across three sizes. Disabled drops the shadow and swaps the fill rather than lowering opacity, so the label stays legible instead of turning grey-on-grey.',
  blocks: [
    { t: 'Variants', stage: matrix(
        cell('primary',   '<button class="nx-btn nx-btn--primary"><span class="nx-btn__label">Primary</span></button>'),
        cell('secondary', '<button class="nx-btn nx-btn--secondary"><span class="nx-btn__label">Secondary</span></button>'),
        cell('soft',      '<button class="nx-btn nx-btn--soft"><span class="nx-btn__label">Soft</span></button>'),
        cell('ghost',     '<button class="nx-btn nx-btn--ghost"><span class="nx-btn__label">Ghost</span></button>'),
        cell('danger',    '<button class="nx-btn nx-btn--danger"><span class="nx-btn__label">Delete</span></button>'),
        cell('link',      '<button class="nx-btn nx-btn--link"><span class="nx-btn__label">Learn more</span></button>')),
      measure: [['height','36px'],['padding-x','14px'],['radius','10px'],['font','14 / 500']] },
    { t: 'States — primary', stage: matrix(
        cell('default',  '<button class="nx-btn nx-btn--primary"><span class="nx-btn__label">Save</span></button>'),
        cell('hover',    '<button class="nx-btn nx-btn--primary sim-hover"><span class="nx-btn__label">Save</span></button>'),
        cell('active',   '<button class="nx-btn nx-btn--primary sim-active"><span class="nx-btn__label">Save</span></button>'),
        cell('focus',    '<button class="nx-btn nx-btn--primary sim-focus"><span class="nx-btn__label">Save</span></button>'),
        cell('loading',  '<button class="nx-btn nx-btn--primary nx-btn--loading"><span class="nx-btn__label">Save</span></button>'),
        cell('disabled', '<button class="nx-btn nx-btn--primary" disabled><span class="nx-btn__label">Save</span></button>')),
      measure: [['hover','primary-hover'],['active','primary-active + 0.5px'],['focus','3px ring @ 18%']] },
    { t: 'States — secondary', stage: matrix(
        cell('default',  '<button class="nx-btn nx-btn--secondary"><span class="nx-btn__label">Cancel</span></button>'),
        cell('hover',    '<button class="nx-btn nx-btn--secondary sim-hover"><span class="nx-btn__label">Cancel</span></button>'),
        cell('active',   '<button class="nx-btn nx-btn--secondary sim-active"><span class="nx-btn__label">Cancel</span></button>'),
        cell('focus',    '<button class="nx-btn nx-btn--secondary sim-focus"><span class="nx-btn__label">Cancel</span></button>'),
        cell('disabled', '<button class="nx-btn nx-btn--secondary" disabled><span class="nx-btn__label">Cancel</span></button>')) },
    { t: 'Sizes', stage: matrix(
        cell('sm · 32', '<button class="nx-btn nx-btn--primary nx-btn--sm"><span class="nx-btn__label">Small</span></button>'),
        cell('md · 36', '<button class="nx-btn nx-btn--primary"><span class="nx-btn__label">Medium</span></button>'),
        cell('lg · 40', '<button class="nx-btn nx-btn--primary nx-btn--lg"><span class="nx-btn__label">Large</span></button>')),
      measure: [['sm','32px / 13px / r8'],['md','36px / 14px / r10'],['lg','40px / 14px / r10']] },
    { t: 'With icon and full width', col: true, stage: `
      <div style="display:flex;gap:9px;flex-wrap:wrap">
        <button class="nx-btn nx-btn--primary">${I.plus}<span class="nx-btn__label">Add block</span></button>
        <button class="nx-btn nx-btn--secondary"><span class="nx-btn__label">Export</span>${I.chev}</button>
        <button class="nx-btn nx-btn--danger">${I.trash}<span class="nx-btn__label">Delete</span></button>
      </div>
      <button class="nx-btn nx-btn--primary nx-btn--block" style="max-width:280px"><span class="nx-btn__label">Block — full width</span></button>`,
      measure: [['icon gap','8px'],['icon size','15px']] },
    { t: 'On dark', stage: `
        <button class="nx-btn nx-btn--primary"><span class="nx-btn__label">Primary</span></button>
        <button class="nx-btn nx-btn--secondary"><span class="nx-btn__label">Secondary</span></button>
        <button class="nx-btn nx-btn--ghost"><span class="nx-btn__label">Ghost</span></button>
        <button class="nx-btn nx-btn--danger"><span class="nx-btn__label">Delete</span></button>`, dark: true },
  ],
});

SPECS.push({
  id: 'icon-button', label: 'Icon Button', group: 'Actions',
  title: 'Icon Button', meta: 'needs aria-label',
  desc: 'Square, icon-only action. It carries no text, so an aria-label is mandatory — every example here has one.',
  blocks: [
    { t: 'Variants and states', stage: matrix(
        cell('ghost',    `<button class="nx-iconbtn" aria-label="More">${I.dots}</button>`),
        cell('hover',    `<button class="nx-iconbtn sim-hover" aria-label="More">${I.dots}</button>`),
        cell('bordered', `<button class="nx-iconbtn nx-iconbtn--bordered" aria-label="Edit">${I.edit}</button>`),
        cell('focus',    `<button class="nx-iconbtn nx-iconbtn--bordered sim-focus" aria-label="Edit">${I.edit}</button>`),
        cell('disabled', `<button class="nx-iconbtn nx-iconbtn--bordered" aria-label="Delete" disabled>${I.trash}</button>`)),
      measure: [['size','36 × 36'],['radius','10px'],['icon','15–16px']] },
    { t: 'Sizes', stage: matrix(
        cell('sm · 32', `<button class="nx-iconbtn nx-iconbtn--bordered nx-iconbtn--sm" aria-label="Close">${I.x}</button>`),
        cell('md · 36', `<button class="nx-iconbtn nx-iconbtn--bordered" aria-label="Close">${I.x}</button>`),
        cell('lg · 40', `<button class="nx-iconbtn nx-iconbtn--bordered nx-iconbtn--lg" aria-label="Close">${I.x}</button>`)) },
  ],
});

SPECS.push({
  id: 'button-group', label: 'Button Group', group: 'Actions',
  title: 'Button Group', meta: 'aria-pressed',
  desc: 'A fused row for related actions. Selection lives on the ARIA attribute rather than a class, so the styling and assistive tech can never disagree. For exclusive choice, use the segmented variant on the Tabs page.',
  blocks: [
    { t: 'Button group', stage: `<div class="nx-btngroup">
        <button class="nx-btn nx-btn--secondary" aria-pressed="true"><span class="nx-btn__label">Day</span></button>
        <button class="nx-btn nx-btn--secondary"><span class="nx-btn__label">Week</span></button>
        <button class="nx-btn nx-btn--secondary"><span class="nx-btn__label">Month</span></button></div>`,
      measure: [['overlap','-1px'],['selected','aria-pressed']] },
  ],
});

SPECS.push({
  id: 'social-button', label: 'Social Button', group: 'Actions',
  title: 'Social Button', meta: 'brand marks stay full colour',
  desc: 'Provider sign-in buttons. The mark keeps its own brand colour on the neutral secondary surface — recolouring a provider logo is usually against their brand terms.',
  blocks: [
    { t: 'Providers', col: true, stage: `
      <div style="max-width:280px;display:flex;flex-direction:column;gap:8px">
        <button class="nx-btn nx-btn--secondary nx-btn--block"><svg width="15" height="15" viewBox="0 0 24 24"><path fill="#4285F4" d="M22 12.2c0-.7-.1-1.4-.2-2H12v4h5.6a4.8 4.8 0 0 1-2 3.1v2.6h3.2c1.9-1.7 3.2-4.3 3.2-7.7Z"/><path fill="#34A853" d="M12 23c2.7 0 5-.9 6.7-2.4l-3.2-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.2H2.9v2.7A10 10 0 0 0 12 23Z"/><path fill="#FBBC05" d="M6.2 14.8a6 6 0 0 1 0-3.8V8.3H2.9a10 10 0 0 0 0 9l3.3-2.5Z"/><path fill="#EA4335" d="M12 5.8c1.5 0 2.9.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 8.3l3.3 2.6C7 8.5 9.3 5.8 12 5.8Z"/></svg>Continue with Google</button>
        <button class="nx-btn nx-btn--secondary nx-btn--block"><svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.4-3.4-1.4-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.5 2.3 1.1 2.9.8.1-.6.3-1.1.6-1.3-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .3.3.7 1 .7 2v2.9c0 .3.2.6.7.5A10 10 0 0 0 12 2Z"/></svg>Continue with GitHub</button>
        <div class="nx-divider--label">or</div>
        <button class="nx-btn nx-btn--primary nx-btn--block"><span class="nx-btn__label">Sign in</span></button>
      </div>`,
      measure: [['width','block'],['logo','15px, unmodified']] },
  ],
});

/* ======================= FORMS ========================================== */
SPECS.push({
  id: 'input', label: 'Input', group: 'Forms',
  title: 'Input', meta: 'base: <input>',
  desc: 'Text field with leading/trailing icons and addons. Placeholder uses neutral-500 rather than the 400 the reference uses — neutral-400 measures 2.52:1 on white and fails AA.',
  blocks: [
    { t: 'States', col: true, stage: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;width:100%">
        <div class="nx-field"><label class="nx-label">Default</label><input class="nx-input" placeholder="you@posimyth.com"></div>
        <div class="nx-field"><label class="nx-label">Hover</label><input class="nx-input sim-hover" placeholder="you@posimyth.com"></div>
        <div class="nx-field"><label class="nx-label">Focus</label><input class="nx-input sim-focus" value="kishan@posimyth.com"></div>
        <div class="nx-field"><label class="nx-label">Filled</label><input class="nx-input" value="nexterwp.com"></div>
        <div class="nx-field"><label class="nx-label">Disabled</label><input class="nx-input" value="Locked" disabled></div>
        <div class="nx-field"><label class="nx-label">Read only</label><input class="nx-input" value="wp-content/plugins" readonly></div>
      </div>`,
      measure: [['height','36px'],['padding-x','12px'],['radius','10px'],['placeholder','neutral-500']] },
    { t: 'Validation', col: true, stage: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;width:100%">
        <div class="nx-field"><label class="nx-label">Error <span class="nx-label__req">*</span></label>
          <input class="nx-input nx-input--error" value="not-an-email">
          <span class="nx-error">${hi(I_err_inner, 12)}Enter a valid email address</span></div>
        <div class="nx-field"><label class="nx-label">Success</label><input class="nx-input nx-input--success" value="kishan@posimyth.com">
          <span class="nx-hint">Looks good.</span></div>
        <div class="nx-field"><label class="nx-label">With hint</label><input class="nx-input" placeholder="my-block"><span class="nx-hint">Lowercase, hyphens only.</span></div>
      </div>`,
      measure: [['error border','danger-600'],['error ring','danger @ 20%']] },
    { t: 'Icons and addons', col: true, stage: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;width:100%">
        <div class="nx-inputwrap"><span class="nx-inputwrap__icon">${I.search}</span><input class="nx-input" placeholder="Search blocks…"></div>
        <div class="nx-inputwrap nx-inputwrap--trail"><span class="nx-inputwrap__icon">${I.chev}</span><input class="nx-input" placeholder="Trailing icon"></div>
        <div class="nx-inputgroup"><span class="nx-inputgroup__addon">https://</span><input class="nx-input" value="nexterwp.com"></div>
        <div class="nx-inputgroup"><input class="nx-input" value="nexter-block"><span class="nx-inputgroup__addon">.php</span></div>
      </div>`,
      measure: [['icon inset','11px'],['text inset','34px']] },
    { t: 'Sizes', stage: `<div style="display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap">
        ${cell('sm · 32','<input class="nx-input nx-input--sm" style="width:140px" placeholder="Small">')}
        ${cell('md · 36','<input class="nx-input" style="width:140px" placeholder="Medium">')}
        ${cell('lg · 40','<input class="nx-input nx-input--lg" style="width:140px" placeholder="Large">')}
      </div>` },
  ],
});

SPECS.push({
  id: 'textarea', label: 'Textarea', group: 'Forms',
  title: 'Textarea & Select', meta: '<textarea> / <select>',
  desc: 'Textarea resizes vertically only, so it can never break a column. Select carries its chevron as an inline background SVG, which means it needs no wrapper element.',
  blocks: [
    { t: 'Textarea', col: true, stage: `
      <div style="max-width:380px;width:100%"><div class="nx-field">
        <label class="nx-label">Description</label>
        <textarea class="nx-input nx-textarea" placeholder="Describe what this block does…"></textarea>
        <span class="nx-textarea-count">0 / 120</span></div></div>`,
      measure: [['min-height','84px'],['resize','vertical'],['padding','10px 12px']] },
    { t: 'Select', stage: matrix(
        cell('default',  '<select class="nx-select" style="width:150px"><option>Gutenberg</option><option>Elementor</option></select>'),
        cell('focus',    '<select class="nx-select sim-focus" style="width:150px"><option>Gutenberg</option></select>'),
        cell('disabled', '<select class="nx-select" style="width:150px" disabled><option>Unavailable</option></select>')),
      measure: [['chevron','inline SVG background'],['padding-right','32px']] },
  ],
});

SPECS.push({
  id: 'checkbox', label: 'Checkbox', group: 'Forms',
  title: 'Checkbox', meta: 'native input + styled box',
  desc: 'Selected removes the border entirely and paints a gradient with an inset white highlight. The tick is an SVG path that draws itself via stroke-dashoffset, not a scaled-in pseudo-element. The native input stays in the DOM for keyboard and form semantics — it is only visually hidden.',
  blocks: [
    { t: 'States', stage: matrix(
        cell('unchecked',     '<label class="nx-check"><input type="checkbox"><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Enable</label>'),
        cell('checked',       '<label class="nx-check"><input type="checkbox" checked><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Enable</label>'),
        cell('indeterminate', '<label class="nx-check"><input type="checkbox" class="ind"><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Some</label>'),
        cell('disabled',      '<label class="nx-check"><input type="checkbox" disabled><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Locked</label>'),
        cell('disabled + on', '<label class="nx-check"><input type="checkbox" checked disabled><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Locked</label>')),
      measure: [['box','16 × 16'],['radius','4px'],['border','1px neutral-300'],['selected','gradient + inset highlight'],['tick','draw .2s cubic-bezier(.65,0,.35,1)']] },
    { t: 'Card variant', col: true, stage: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;width:100%">
        <label class="nx-check-card"><input type="checkbox" checked hidden><span class="nx-check__box" style="margin-top:2px"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>
          <span><strong style="font-size:13px">Performance mode</strong><br><span class="nx-caption">Defer unused block CSS until needed.</span></span></label>
        <label class="nx-check-card"><input type="checkbox" hidden><span class="nx-check__box" style="margin-top:2px"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>
          <span><strong style="font-size:13px">Debug logging</strong><br><span class="nx-caption">Write verbose output to debug.log.</span></span></label>
      </div>`,
      measure: [['selected','primary border + subtle fill']] },
  ],
});

SPECS.push({
  id: 'radio', label: 'Radio', group: 'Forms',
  title: 'Radio', meta: 'native input + styled box',
  desc: 'The checkbox built round, and the same way: the native input stays in the DOM for keyboard and form semantics and is only visually hidden, while the box beside it is what you see. Selected drops the border and paints the same gradient, and the dot scales in rather than appearing. It shares the checkbox\u2019s border and selected-shadow tokens \u2014 the two sit side by side in forms and would look wrong drawn from different greys.',
  blocks: [
    { t: 'States', stage: matrix(
        cell('unselected',     '<label class="nx-radio"><input type="radio" name="dsrBalanced"><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Balanced</label>'),
        cell('selected',       '<label class="nx-radio"><input type="radio" name="dsrBalanced" checked><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Balanced</label>'),
        cell('disabled',       '<label class="nx-radio"><input type="radio" name="dsrLocked" disabled><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Locked</label>'),
        cell('disabled + on',  '<label class="nx-radio"><input type="radio" name="dsrLocked" checked disabled><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Locked</label>')),
      measure: [['box','16 \u00d7 16'],['radius','full'],['border','1px neutral-300'],['selected','gradient + inset highlight'],['dot','6px, scale .2s']] },
    { t: 'Group', col: true, stage: `
      <div class="nx-radiogroup" role="radiogroup" style="max-width:320px">
        <label class="nx-radio"><input type="radio" name="dsrStripmetadata" checked><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Strip metadata</label>
        <label class="nx-radio"><input type="radio" name="dsrKeepmetadata"><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Keep metadata</label>
        <label class="nx-radio"><input type="radio" name="dsrAskeachtime" disabled><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>Ask each time</label>
      </div>`,
      measure: [['gap','8px stacked'],['inline','16px, --inline modifier'],['name','shared, so arrow keys move between them']] },
    { t: 'Card variant', col: true, stage: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px;width:100%">
        <label class="nx-radio nx-radio-card"><input type="radio" name="dscard" checked><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>
          <span><strong style="font-size:13px">Balanced</strong><br><span class="nx-caption">Noticeably smaller, still sharp.</span></span></label>
        <label class="nx-radio nx-radio-card"><input type="radio" name="dscard"><span class="nx-radio__box"><span class="nx-radio__dot"></span></span>
          <span><strong style="font-size:13px">Lossless</strong><br><span class="nx-caption">No visual data removed at all.</span></span></label>
      </div>`,
      measure: [['selected','primary border + subtle fill']] },
  ],
});

SPECS.push({
  id: 'switch', label: 'Switch', group: 'Forms',
  title: 'Switch & Slider', meta: 'checkbox / range',
  desc: 'Three sizes. The thumb is inset evenly and moved with the translate property, and carries its own vertical gradient rather than a flat white. When on, the track takes the same 500-600 gradient and inset highlight as the checkbox, scaled per size. The gradient stops are registered with @property so the colour change actually animates.',
  blocks: [
    { t: 'States', stage: matrix(
        cell('off',          '<label class="nx-switch"><input type="checkbox"><span class="nx-switch__track"></span></label>'),
        cell('on',           '<label class="nx-switch"><input type="checkbox" checked><span class="nx-switch__track"></span></label>'),
        cell('disabled',     '<label class="nx-switch"><input type="checkbox" disabled><span class="nx-switch__track"></span></label>'),
        cell('disabled + on','<label class="nx-switch"><input type="checkbox" checked disabled><span class="nx-switch__track"></span></label>'),
        cell('with label',   '<label class="nx-switch"><input type="checkbox" checked><span class="nx-switch__track"></span>Lazy load</label>')),
      measure: [['track','42 × 24'],['thumb','18px'],['travel','18px'],['transition','.2s cubic-bezier(.4,0,.2,1)']] },
    { t: 'Sizes', stage: matrix(
        cell('sm · 28 × 16', '<label class="nx-switch nx-switch--sm"><input type="checkbox" checked><span class="nx-switch__track"></span></label>'),
        cell('md · 42 × 24', '<label class="nx-switch"><input type="checkbox" checked><span class="nx-switch__track"></span></label>'),
        cell('lg · 56 × 32', '<label class="nx-switch nx-switch--lg"><input type="checkbox" checked><span class="nx-switch__track"></span></label>')),
      measure: [['sm','thumb 12 / travel 12'],['md','thumb 18 / travel 18'],['lg','thumb 24 / travel 24']] },
    { t: 'Slider', col: true, stage: `
      <div style="max-width:320px;width:100%;display:flex;flex-direction:column;gap:12px">
        <div><span class="sr-cell__l">default · 62</span><input class="nx-slider" type="range" value="62"></div>
        <div><span class="sr-cell__l">disabled · 30</span><input class="nx-slider" type="range" value="30" disabled></div>
      </div>`,
      measure: [['track','5px'],['thumb','16px'],['hover','scale 1.12']] },
  ],
});

SPECS.push({
  id: 'otp', label: 'Input OTP', group: 'Forms',
  title: 'Input OTP', meta: 'one cell per digit',
  desc: 'Tabular numerals keep the digits from shifting width as they are typed, which is what makes the boxes feel stable during entry.',
  blocks: [
    { t: 'States', col: true, stage: `
      <div style="display:flex;flex-direction:column;gap:14px">
        <div><span class="sr-cell__l">empty</span><div class="nx-otp" style="margin-top:5px">${'<input class="nx-otp__cell" maxlength="1">'.repeat(4)}</div></div>
        <div><span class="sr-cell__l">focus on first</span><div class="nx-otp" style="margin-top:5px"><input class="nx-otp__cell sim-focus" maxlength="1" value="4">${'<input class="nx-otp__cell" maxlength="1">'.repeat(3)}</div></div>
        <div><span class="sr-cell__l">verified</span><div class="nx-otp nx-otp--filled" style="margin-top:5px">${[4,8,2,6].map(d=>`<input class="nx-otp__cell" maxlength="1" value="${d}">`).join('')}</div>
          <span class="nx-error" style="color:var(--nx-success-text);margin-top:6px">${I.check}Code verified</span></div>
      </div>`,
      measure: [['cell','40 × 44'],['gap','8px'],['numerals','tabular']] },
  ],
});

SPECS.push({
  id: 'upload', label: 'File Upload', group: 'Forms',
  title: 'File Upload', meta: 'dropzone + progress ring',
  desc: 'Four layers over one 164px zone. The dashed border fades out once a file is in flight and an SVG takes over, drawing the progress around the perimeter from top centre, clockwise. The percentage pill sits 9.5px above the top edge. Content cross-fades with a staggered blur and slide.',
  blocks: [
    { t: 'Live — pick or drop a file', col: true, stage: `
      <div style="max-width:533px;width:100%">
        <label class="nx-upload" data-upload>
          <input type="file" multiple>
          <span class="nx-upload__dashes"></span>
          <svg class="nx-upload__ring" preserveAspectRatio="none" aria-hidden="true" data-ring></svg>
          <span class="nx-upload__pct" data-pct>0%</span>
          <span class="nx-upload__layer nx-upload__layer--idle is-shown">
            <span class="nx-upload__icon nx-stagger-line nx-stagger-line--1">${I.upload}</span>
            <span class="nx-stagger-line nx-stagger-line--2" style="font-size:var(--nx-body-size)">Drag and drop to upload or <span class="nx-upload__pick">select</span></span>
            <span class="nx-upload__hint nx-stagger-line nx-stagger-line--3">PDF, JPG, PNG, XLSX (max 8 MB)</span>
          </span>
          <span class="nx-upload__layer nx-upload__layer--busy" data-busy>
            <span class="nx-upload__icon nx-upload__icon--file nx-stagger-line nx-stagger-line--1">${hi(I_image_inner, 22)}</span>
            <span class="nx-upload__name nx-stagger-line nx-stagger-line--2" data-name>file.png</span>
            <span class="nx-upload__status nx-stagger-line nx-stagger-line--3" data-status>Uploading…</span>
          </span>
        </label>
        <div class="nx-upload__list" data-upload-list hidden></div>
      </div>`,
      measure: [['zone','164px / radius 16'],['dashes','2px neutral-300'],['ring','2px, pathLength 100'],['ring motion','stroke-dasharray .2s linear'],['pill','-9.5px, accent 400']] },
    { t: 'Stagger timing', col: true, stage: `
      <p class="nx-body-2 nx-muted" style="max-width:62ch">Each line starts 12px lower, blurred by 3px and fully transparent, then settles over .5s on cubic-bezier(.22, 1, .36, 1). Lines two and three are delayed 40ms and 80ms, so the group resolves as a cascade rather than all at once.</p>`,
      measure: [['distance','12px'],['blur','3px'],['duration','.5s'],['easing','cubic-bezier(.22,1,.36,1)'],['step','40ms']] },
  ],
});

SPECS.push({
  id: 'badge', label: 'Badge', group: 'Data display',
  title: 'Badge, Chip & Kbd', meta: 'inline status',
  desc: 'Subtle fills throughout. Solid is deliberately rare — it is reserved for the one thing on a screen that has to win attention.',
  blocks: [
    { t: 'Semantic tones', stage: matrix(
        cell('neutral','<span class="nx-badge">Neutral</span>'),
        cell('primary','<span class="nx-badge nx-badge--primary">Primary</span>'),
        cell('success','<span class="nx-badge nx-badge--success">Active</span>'),
        cell('warning','<span class="nx-badge nx-badge--warning">Pending</span>'),
        cell('danger','<span class="nx-badge nx-badge--danger">Failed</span>'),
        cell('info','<span class="nx-badge nx-badge--info">Info</span>')),
      measure: [['height','22px'],['radius','full'],['font','12 / 500']] },
    { t: 'Styles and sizes', stage: matrix(
        cell('solid','<span class="nx-badge nx-badge--solid">Solid</span>'),
        cell('outline','<span class="nx-badge nx-badge--outline">Outline</span>'),
        cell('square','<span class="nx-badge nx-badge--square">Square</span>'),
        cell('sm','<span class="nx-badge nx-badge--sm">sm</span>'),
        cell('md','<span class="nx-badge">md</span>'),
        cell('lg','<span class="nx-badge nx-badge--lg">lg</span>')) },
    { t: 'With status dot', stage: `
        <span class="nx-badge nx-badge--success"><span class="nx-dot nx-dot--success"></span>Live</span>
        <span class="nx-badge nx-badge--warning"><span class="nx-dot nx-dot--warning"></span>Draft</span>
        <span class="nx-badge"><span class="nx-dot"></span>Archived</span>
        <span class="nx-badge nx-badge--primary"><span class="nx-dot nx-dot--primary nx-dot--pulse"></span>Syncing</span>`,
      measure: [['dot','8px'],['pulse','1.8s ease-out']] },
    { t: 'Chip — removable', stage: `
        <span class="nx-chip">Gutenberg<button class="nx-chip__x" aria-label="Remove">×</button></span>
        <span class="nx-chip nx-chip--selected">Elementor<button class="nx-chip__x" aria-label="Remove">×</button></span>
        <span class="nx-chip">WooCommerce<button class="nx-chip__x" aria-label="Remove">×</button></span>`,
      measure: [['height','28px'],['pad','0 6px 0 10px']] },
    { t: 'Keyboard', stage: `<kbd class="nx-kbd">⌘</kbd><kbd class="nx-kbd">K</kbd>
        <span class="nx-caption">then</span><kbd class="nx-kbd">Esc</kbd><kbd class="nx-kbd">⇧</kbd><kbd class="nx-kbd">Tab</kbd>`,
      measure: [['height','22px'],['border-bottom','2px']] },
  ],
});

SPECS.push({
  id: 'avatar', label: 'Avatar', group: 'Data display',
  title: 'Avatar', meta: 'initials fallback',
  desc: 'Five sizes with an initials fallback, a presence dot, and an overlapping group that ends in an overflow count.',
  blocks: [
    { t: 'Sizes', stage: matrix(
        cell('xs · 20','<span class="nx-avatar nx-avatar--xs nx-avatar--brand">K</span>'),
        cell('sm · 28','<span class="nx-avatar nx-avatar--sm nx-avatar--brand">KP</span>'),
        cell('md · 36','<span class="nx-avatar nx-avatar--brand">KP</span>'),
        cell('lg · 44','<span class="nx-avatar nx-avatar--lg nx-avatar--brand">KP</span>'),
        cell('xl · 56','<span class="nx-avatar nx-avatar--xl nx-avatar--brand">KP</span>'),
        cell('square','<span class="nx-avatar nx-avatar--lg nx-avatar--square">NX</span>')),
      measure: [['radius','full / 12px square'],['fallback','initials']] },
    { t: 'Presence and group', stage: matrix(
        cell('online','<span class="nx-avatar nx-avatar--brand">KP<span class="nx-avatar__status"></span></span>'),
        cell('away','<span class="nx-avatar">SR<span class="nx-avatar__status" style="background:var(--nx-warning)"></span></span>'),
        cell('offline','<span class="nx-avatar">LP<span class="nx-avatar__status" style="background:var(--nx-neutral-400)"></span></span>'),
        cell('group','<span class="nx-avatar-group"><span class="nx-avatar nx-avatar--sm nx-avatar--brand">KP</span><span class="nx-avatar nx-avatar--sm">SR</span><span class="nx-avatar nx-avatar--sm">LP</span><span class="nx-avatar nx-avatar--sm">+6</span></span>')),
      measure: [['status','11px, 2px ring'],['overlap','-10px']] },
  ],
});

SPECS.push({
  id: 'card', label: 'Card', group: 'Data display',
  title: 'Card & Stat', meta: 'header / body / footer',
  desc: 'Three optional slots. The footer sits on the subtle wash so it separates from the body without needing a heavy rule.',
  blocks: [
    { t: 'Stat cards', col: true, stage: `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;width:100%">
        <div class="nx-card"><div class="nx-card__body nx-stat"><span class="nx-stat__label">Total blocks</span><span class="nx-stat__value">90</span>
          <span class="nx-stat__delta nx-stat__delta--up">${I.up}+14.8%</span></div></div>
        <div class="nx-card"><div class="nx-card__body nx-stat"><span class="nx-stat__label">Load time</span><span class="nx-stat__value">1.2<span style="font-size:15px;color:var(--nx-text-muted)">s</span></span>
          <span class="nx-stat__delta nx-stat__delta--down">${I.down}-3.2%</span></div></div>
        <div class="nx-card"><div class="nx-card__body nx-stat"><span class="nx-stat__label">Extensions</span><span class="nx-stat__value">50</span>
          <span class="nx-stat__delta nx-muted">no change</span></div></div>
      </div>`,
      measure: [['value','24 / 600'],['delta','success / danger text']] },
    { t: 'Slots', col: true, stage: `
      <div style="max-width:380px;width:100%" class="nx-card">
        <div class="nx-card__header"><strong style="font-size:13px">Block settings</strong><span class="nx-badge nx-badge--success nx-badge--sm">Active</span></div>
        <div class="nx-card__body"><p class="nx-caption" style="margin:0">Body content sits on the raised surface with a 16px inset.</p></div>
        <div class="nx-card__footer"><span class="nx-caption">Footer sits on the subtle wash.</span></div>
      </div>`,
      measure: [['radius','16px'],['body pad','16px'],['shadow','xs']] },
  ],
});

SPECS.push({
  id: 'table', label: 'Table', group: 'Data display',
  title: 'Table', meta: 'sortable header',
  desc: 'Header sits on the subtle wash with hairline row rules. Row hover is intentionally faint so it does not compete with the status badges inside the rows.',
  blocks: [
    { t: 'Default', col: true, stage: `
      <div class="nx-card" style="border-radius:12px;width:100%">
        <table class="nx-table">
          <thead><tr><th><span class="nx-table__sort">Name ${hi(I_sort_inner, 11)}</span></th><th>Role</th><th>Status</th><th></th></tr></thead>
          <tbody>
            ${[['OR','Olivia Rhye','Product Designer','success','Active'],
               ['PB','Phoenix Baker','Engineer','success','Active'],
               ['LS','Lana Steiner','Design Lead','warning','Invited']].map(([i,n,r,t,s]) =>
              `<tr><td><span style="display:flex;align-items:center;gap:8px"><span class="nx-avatar nx-avatar--sm${i==='OR'?' nx-avatar--brand':''}">${i}</span>${n}</span></td>
               <td class="nx-muted">${r}</td><td><span class="nx-badge nx-badge--${t} nx-badge--sm">${s}</span></td>
               <td style="text-align:right"><button class="nx-iconbtn nx-iconbtn--sm" aria-label="Row actions">${I.dots}</button></td></tr>`).join('')}
          </tbody></table></div>`,
      measure: [['row pad','11px 14px'],['head pad','9px 14px'],['rule','border-subtle']] },
  ],
});

SPECS.push({
  id: 'skeleton', label: 'Skeleton', group: 'Data display',
  title: 'Skeleton', meta: 'loading placeholder',
  desc: 'A 1.4s shimmer that matches the shape of the content it stands in for. It stops entirely under prefers-reduced-motion rather than slowing down.',
  blocks: [
    { t: 'Shapes', col: true, stage: `
      <div style="max-width:380px;width:100%;display:flex;flex-direction:column;gap:12px">
        <div style="display:flex;gap:10px;align-items:center">
          <div class="nx-skeleton nx-skeleton--circle" style="width:36px;height:36px"></div>
          <div style="flex:1"><div class="nx-skeleton nx-skeleton--text" style="width:45%"></div><div class="nx-skeleton nx-skeleton--text" style="width:70%;margin-top:7px"></div></div>
        </div>
        <div class="nx-skeleton" style="height:70px;border-radius:12px"></div>
        <div style="display:flex;gap:7px"><div class="nx-skeleton" style="width:64px;height:28px;border-radius:10px"></div><div class="nx-skeleton" style="width:64px;height:28px;border-radius:10px"></div></div>
      </div>`,
      measure: [['cycle','1.4s'],['reduced-motion','stops']] },
  ],
});

/* ======================= NAVIGATION ===================================== */
SPECS.push({
  id: 'tabs', label: 'Tabs', group: 'Navigation',
  title: 'Tabs', meta: 'underline + pill + segmented',
  desc: 'Three variants. All move a sliding indicator rather than repainting the active item, and all animate over .2s cubic-bezier(.4, 0, .2, 1). Underline slides a 2px bar along the rule under the row; pill keeps that row and slides a filled shape behind the selected tab instead, resizing to it; segmented drops the rule and sits the whole control in a track.',
  blocks: [
    { t: 'Underline', col: true, stage: `
      <div class="nx-tabs" data-tabs style="width:100%;max-width:520px">
        <div class="nx-tabs__list" role="tablist">
          <button class="nx-tabs__tab" role="tab" aria-selected="true"><span class="nx-tabs__label">Banners</span><span class="nx-tabs__count">152</span></button>
          <button class="nx-tabs__tab" role="tab" aria-selected="false"><span class="nx-tabs__label">Posts</span><span class="nx-tabs__count">32</span></button>
          <button class="nx-tabs__tab" role="tab" aria-selected="false"><span class="nx-tabs__label">QR Codes</span><span class="nx-tabs__count">14</span></button>
          <button class="nx-tabs__tab" role="tab" aria-selected="false"><span class="nx-tabs__label">Members</span></button>
          <button class="nx-tabs__tab" role="tab" disabled><span class="nx-tabs__label">Settings</span></button>
        </div>
        <span class="nx-tabs__bar" data-tab-bar></span>
      </div>`,
      measure: [['tab','36px / pad 8 10'],['gap','4px'],['label','14 / 400 -> 500'],['bar','2px'],['motion','transform + width .2s']] },
    { t: 'Pill', col: true, stage: `
      <div class="nx-tabs nx-tabs--pill" data-tabs style="width:100%;max-width:520px">
        <div class="nx-tabs__list" role="tablist">
          <button class="nx-tabs__tab" role="tab" aria-selected="true"><span class="nx-tabs__label">My tasks</span><span class="nx-tabs__count">2</span></button>
          <button class="nx-tabs__tab" role="tab" aria-selected="false"><span class="nx-tabs__label">All tasks</span><span class="nx-tabs__count">2</span></button>
          <button class="nx-tabs__tab" role="tab" aria-selected="false"><span class="nx-tabs__label">Done</span><span class="nx-tabs__count">0</span></button>
          <button class="nx-tabs__tab" role="tab" disabled><span class="nx-tabs__label">Archived</span></button>
        </div>
        <span class="nx-tabs__bar" data-tab-bar></span>
      </div>`,
      measure: [['tab','36px / pad 8 10'],['pill','radius 8 / bg emphasis'],['label','stays text, no accent'],['count','badge, as underline'],['motion','transform + width + height .2s']] },
    { t: 'Segmented', col: true, stage: `
      <div class="nx-segmented" data-segmented role="tablist">
        <span class="nx-segmented__thumb" data-seg-thumb></span>
        <button class="nx-segmented__item" role="tab" aria-selected="true">Weekly</button>
        <button class="nx-segmented__item" role="tab" aria-selected="false">Monthly</button>
        <button class="nx-segmented__item" role="tab" aria-selected="false">Yearly</button>
      </div>
      <div class="nx-segmented" data-segmented role="tablist">
        <span class="nx-segmented__thumb" data-seg-thumb></span>
        <button class="nx-segmented__item" role="tab" aria-selected="true">Preview</button>
        <button class="nx-segmented__item" role="tab" aria-selected="false">Code</button>
      </div>
      <div class="nx-segmented" data-segmented role="tablist">
        <span class="nx-segmented__thumb" data-seg-thumb></span>
        <button class="nx-segmented__item" role="tab" aria-selected="true">Grid</button>
        <button class="nx-segmented__item" role="tab" aria-selected="false">List</button>
        <button class="nx-segmented__item" role="tab" disabled>Kanban</button>
      </div>`,
      measure: [['group','36px / pad 4 / radius 10'],['item','28px / pad 4 10 / radius 6'],['gap','2px'],['thumb','white + shadow-2xs'],['motion','transform + width + height .2s']] },
  ],
});

SPECS.push({
  id: 'breadcrumb', label: 'Breadcrumb', group: 'Navigation',
  title: 'Breadcrumb & Pagination', meta: 'aria-current',
  desc: 'The current location is marked with aria-current in both, so the visual treatment and assistive technology always agree.',
  blocks: [
    { t: 'Breadcrumb', col: true, stage: `
      <nav class="nx-crumbs" aria-label="Breadcrumb">
        <ol class="nx-crumbs__list">
          <li class="nx-crumbs__item"><a class="nx-crumbs__link" href="#">Dashboard</a><svg class="nx-crumbs__sep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></li>
          <li class="nx-crumbs__item"><a class="nx-crumbs__link" href="#">Blocks</a><svg class="nx-crumbs__sep" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></li>
          <li class="nx-crumbs__item" aria-current="page"><span class="nx-crumbs__current">Accordion</span></li>
        </ol>
      </nav>`,
      measure: [['text','12 / 500'],['gap','10px'],['link','pad 2 4 / radius 6'],['link colour','tertiary'],['current','secondary'],['separator','12px chevron']] },
    { t: 'Pagination', stage: `<nav class="nx-pagination">
        <button class="nx-pagination__item" disabled>←</button>
        <button class="nx-pagination__item" aria-current="page">1</button>
        <button class="nx-pagination__item">2</button><button class="nx-pagination__item">3</button>
        <span class="nx-pagination__gap">…</span><button class="nx-pagination__item">10</button>
        <button class="nx-pagination__item">→</button></nav>`,
      measure: [['item','32px min'],['current','primary fill']] },
  ],
});

SPECS.push({
  id: 'stepper', label: 'Stepper', group: 'Navigation',
  title: 'Stepper', meta: 'done / active / upcoming',
  desc: 'The active dot carries the focus ring, which is what makes it read as the live step rather than just another filled circle.',
  blocks: [
    { t: 'Progress', col: true, stage: `
      <div class="nx-stepper">
        <span class="nx-stepper__step nx-stepper__step--done"><span class="nx-stepper__dot">${hi(I_check_inner, 12)}</span></span>
        <span class="nx-stepper__bar nx-stepper__bar--done"></span>
        <span class="nx-stepper__step nx-stepper__step--done"><span class="nx-stepper__dot">${hi(I_check_inner, 12)}</span></span>
        <span class="nx-stepper__bar"></span>
        <span class="nx-stepper__step nx-stepper__step--active"><span class="nx-stepper__dot">3</span></span>
        <span class="nx-stepper__bar"></span>
        <span class="nx-stepper__step"><span class="nx-stepper__dot">4</span></span>
      </div>
      <p class="nx-caption">Step 3 of 4 — Configure blocks</p>`,
      measure: [['dot','24px'],['bar','44 × 2'],['active','focus ring']] },
  ],
});

SPECS.push({
  id: 'accordion', label: 'Accordion', group: 'Navigation',
  title: 'Accordion', meta: 'aria-expanded',
  desc: 'Chevron rotation is driven entirely off aria-expanded, so the only state in the component lives in that attribute.',
  blocks: [
    { t: 'Items', col: true, stage: `
      <div class="nx-accordion" data-accordion style="width:100%;max-width:460px">
        <div class="nx-accordion__item">
          <button class="nx-accordion__trigger" aria-expanded="true">How does licensing work?<span class="nx-accordion__chev">${I.chev}</span></button>
          <div class="nx-accordion__panel"><div class="nx-accordion__panel-inner"><div class="nx-accordion__panel-body">One licence key activates both Nexter Blocks Pro and Nexter Extensions Pro on the same site.</div></div></div></div>
        <div class="nx-accordion__item">
          <button class="nx-accordion__trigger" aria-expanded="false">Can I use it with Elementor?<span class="nx-accordion__chev">${I.chev}</span></button>
          <div class="nx-accordion__panel"><div class="nx-accordion__panel-inner"><div class="nx-accordion__panel-body">Nexter Blocks targets the block editor. For Elementor, use The Plus Addons for Elementor - the licence covers both.</div></div></div></div>
        <div class="nx-accordion__item">
          <button class="nx-accordion__trigger" aria-expanded="false">Where is the changelog?<span class="nx-accordion__chev">${I.chev}</span></button>
          <div class="nx-accordion__panel"><div class="nx-accordion__panel-inner"><div class="nx-accordion__panel-body">Every release is listed in readme.txt, and the dashboard shows the notes for the version you are running.</div></div></div></div>
      </div>`,
      measure: [['trigger','13px 15px'],['chevron','220ms ease']] },
  ],
});

/* ======================= FEEDBACK ======================================= */
SPECS.push({
  id: 'alert', label: 'Alert', group: 'Feedback',
  title: 'Alert & Banner', meta: 'inline, non-blocking',
  desc: 'Four semantic tones for inline messaging, plus a banner for product news. The icon colour tracks the tone so the meaning survives even in greyscale.',
  blocks: [
    { t: 'Tones', col: true, stage: `
      <div style="display:flex;flex-direction:column;gap:9px;width:100%;max-width:460px">
        <div class="nx-alert nx-alert--info"><span class="nx-alert__icon">${I.info}</span><div><p class="nx-alert__title">Two new blocks</p><p class="nx-alert__body">Carousel and Input OTP are installable today.</p></div></div>
        <div class="nx-alert nx-alert--success"><span class="nx-alert__icon">${I.check}</span><div><p class="nx-alert__title">Settings saved</p><p class="nx-alert__body">Your block defaults were updated.</p></div></div>
        <div class="nx-alert nx-alert--warning"><span class="nx-alert__icon">${I.warn}</span><div><p class="nx-alert__title">Rebuild required</p><p class="nx-alert__body">Changes in src/ are not in build/ yet.</p></div></div>
        <div class="nx-alert nx-alert--danger"><span class="nx-alert__icon">${I.err}</span><div><p class="nx-alert__title">Activation failed</p><p class="nx-alert__body">Nexter Extension must be active first.</p></div></div>
        <div class="nx-alert"><span class="nx-alert__icon">${I.info}</span><div><p class="nx-alert__body">Neutral — no tone, for plain informational copy.</p></div></div>
      </div>`,
      measure: [['pad','12px 14px'],['radius','12px'],['icon','18px']] },
    { t: 'Banner', col: true, stage: `
      <div style="display:flex;flex-direction:column;gap:9px;width:100%;max-width:460px">
        <div class="nx-banner nx-banner--gradient"><span class="nx-dot" style="background:#fff"></span><span style="flex:1">Nexter Blocks 10.0 is available.</span><button class="nx-btn nx-btn--sm" style="background:rgb(255 255 255 /.18);color:#fff"><span class="nx-btn__label">Update</span></button></div>
        <div class="nx-banner nx-banner--brand"><span style="flex:1">Brand banner</span><button class="nx-iconbtn nx-iconbtn--sm" aria-label="Dismiss" style="color:#fff">${I.x}</button></div>
        <div class="nx-banner"><span style="flex:1">Neutral banner — maintenance window Sunday 02:00 UTC.</span></div>
      </div>` },
  ],
});

SPECS.push({
  id: 'toast', label: 'Notification', group: 'Feedback',
  title: 'Notification', meta: '400px · role=status/alert',
  desc: 'A 400px card with a 40px tone badge, a 44px right inset reserved for the close button, and an optional 3px countdown pinned to the bottom edge that empties with scaleX from a left origin. Entering and leaving animate opacity, blur and lift together.',
  blocks: [
    { t: 'Trigger one', col: true, stage: `
      <div style="display:flex;flex-wrap:wrap;gap:8px">
        <button class="nx-btn nx-btn--secondary nx-btn--sm" data-toast="info"><span class="nx-btn__label">Information</span></button>
        <button class="nx-btn nx-btn--secondary nx-btn--sm" data-toast="error"><span class="nx-btn__label">Error</span></button>
        <button class="nx-btn nx-btn--secondary nx-btn--sm" data-toast="success"><span class="nx-btn__label">Success</span></button>
        <button class="nx-btn nx-btn--secondary nx-btn--sm" data-toast="avatar"><span class="nx-btn__label">With avatar</span></button>
        <button class="nx-btn nx-btn--secondary nx-btn--sm" data-toast="buttons"><span class="nx-btn__label">With buttons</span></button>
      </div>
      <p class="nx-caption">They stack bottom-right and dismiss themselves when the countdown empties.</p>`,
      measure: [['card','400px / radius 16'],['pad','16 / 44 right'],['badge','40px, icon 20'],['countdown','3px scaleX'],['enter','opacity + blur 3px + 12px lift']] },
    { t: 'Variants', col: true, stage: `
      <div style="display:flex;flex-direction:column;gap:10px;max-width:400px">
        <div class="nx-toast">
          <span class="nx-toast__badge">${hi(I_info_inner, 20)}</span>
          <div class="nx-toast__content">
            <div class="nx-toast__head"><p class="nx-toast__title">New version available</p><span class="nx-toast__time">2m ago</span></div>
            <p class="nx-toast__body">Refresh to start using the latest dashboard updates.</p>
          </div>
          <button class="nx-toast__close" aria-label="Dismiss">${I.x}</button>
          <span class="nx-toast__progress" style="transform:scaleX(.62)"></span>
        </div>
        <div class="nx-toast nx-toast--error">
          <span class="nx-toast__badge">${hi(I_err_inner, 20)}</span>
          <div class="nx-toast__content">
            <div class="nx-toast__head"><p class="nx-toast__title">Upload failed</p></div>
            <p class="nx-toast__body">The file could not be uploaded. Check the size limit and try again.</p>
          </div>
          <button class="nx-toast__close" aria-label="Dismiss">${I.x}</button>
          <span class="nx-toast__progress" style="transform:scaleX(.35)"></span>
        </div>
        <div class="nx-toast nx-toast--success">
          <span class="nx-toast__badge">${hi(I_check_inner, 20)}</span>
          <div class="nx-toast__content">
            <div class="nx-toast__head"><p class="nx-toast__title">You're in!</p></div>
            <p class="nx-toast__body">You're on the list. We'll be in touch.</p>
          </div>
          <button class="nx-toast__close" aria-label="Dismiss">${I.x}</button>
        </div>
        <div class="nx-toast">
          <span class="nx-toast__badge nx-toast__badge--avatar">KP</span>
          <div class="nx-toast__content">
            <div class="nx-toast__head"><p class="nx-toast__title">Kishan commented</p><span class="nx-toast__time">just now</span></div>
            <p class="nx-toast__body">"Can we ship the token layer first?"</p>
          </div>
          <button class="nx-toast__close" aria-label="Dismiss">${I.x}</button>
        </div>
        <div class="nx-toast">
          <span class="nx-toast__badge">${hi(I_info_inner, 20)}</span>
          <div class="nx-toast__content">
            <div class="nx-toast__head"><p class="nx-toast__title">Rebuild required</p></div>
            <p class="nx-toast__body">Changes in src/ are not in build/ yet.</p>
            <div class="nx-toast__actions">
              <button class="nx-btn nx-btn--primary nx-btn--sm"><span class="nx-btn__label">Rebuild</span></button>
              <button class="nx-btn nx-btn--plain nx-btn--sm"><span class="nx-btn__label">Later</span></button>
            </div>
          </div>
          <button class="nx-toast__close" aria-label="Dismiss">${I.x}</button>
        </div>
      </div>`,
      measure: [['title','14 / 500'],['body','14 / 400 secondary'],['badge tones','info / error / success'],['close','20px, top-right 12'],['gap','12px']] },
  ],
});

SPECS.push({
  id: 'progress', label: 'Progress', group: 'Feedback',
  title: 'Progress & Spinner', meta: 'bar · ring · spinner',
  desc: 'Indeterminate slides rather than filling, so it never implies a percentage it does not know.',
  blocks: [
    { t: 'Bars', col: true, stage: `
      <div style="display:flex;flex-direction:column;gap:12px;width:100%;max-width:380px">
        <div><span class="sr-cell__l">determinate · 68%</span><div class="nx-progress" style="margin-top:5px"><div class="nx-progress__bar" style="width:68%"></div></div></div>
        <div><span class="sr-cell__l">success · complete</span><div class="nx-progress nx-progress--success" style="margin-top:5px"><div class="nx-progress__bar" style="width:100%"></div></div></div>
        <div><span class="sr-cell__l">danger · over quota</span><div class="nx-progress nx-progress--danger" style="margin-top:5px"><div class="nx-progress__bar" style="width:92%"></div></div></div>
        <div><span class="sr-cell__l">indeterminate</span><div class="nx-progress nx-progress--indeterminate" style="margin-top:5px"><div class="nx-progress__bar"></div></div></div>
      </div>`,
      measure: [['height','6px'],['radius','full']] },
    { t: 'Spinner and ring', stage: matrix(
        cell('sm','<span class="nx-spinner nx-spinner--sm"></span>'),
        cell('md','<span class="nx-spinner"></span>'),
        cell('lg','<span class="nx-spinner nx-spinner--lg"></span>'),
        cell('ring · 72%','<svg class="nx-ring" width="42" height="42" viewBox="0 0 42 42"><circle class="nx-ring__track" cx="21" cy="21" r="17" fill="none" stroke-width="4"/><circle class="nx-ring__bar" cx="21" cy="21" r="17" fill="none" stroke-width="4" stroke-dasharray="106.8" stroke-dashoffset="29.9"/></svg>')),
      measure: [['spin','0.6s linear'],['ring stroke','4px']] },
  ],
});

SPECS.push({
  id: 'empty', label: 'Empty State', group: 'Feedback',
  title: 'Empty State', meta: 'cause + way out',
  desc: 'Always names the cause and offers the way out. A bare “no results” leaves the user with nothing to do next.',
  blocks: [
    { t: 'No results', col: true, stage: `
      <div class="nx-card" style="width:100%;max-width:420px"><div class="nx-empty">
        <span class="nx-empty__art">${I.search}</span>
        <strong style="font-size:14px">No blocks match “carousel”</strong>
        <p class="nx-caption" style="max-width:34ch">Try a different search term, or clear the filter to see all 90 blocks.</p>
        <div style="display:flex;gap:8px;margin-top:9px"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Clear filter</span></button><button class="nx-btn nx-btn--primary nx-btn--sm"><span class="nx-btn__label">Browse all</span></button></div>
      </div></div>`,
      measure: [['art','46px'],['pad','34px 20px']] },
  ],
});

/* ======================= OVERLAYS ======================================= */
SPECS.push({
  id: 'tooltip', label: 'Tooltip', group: 'Overlays',
  title: 'Tooltip', meta: 'two sizes · max 240px',
  desc: 'A white bordered card rather than a dark chip, carrying the dropdown shadow. The arrow is a filled SVG triangle with the same border stroke and its own drop-shadow, so it reads as part of the card edge. Entering and exiting use the identical treatment: scale from .9, fade from 0 and blur 4px over .2s ease-out.',
  blocks: [
    { t: 'Hover a trigger', col: true, stage: `
      <div style="display:flex;flex-wrap:wrap;gap:34px;padding:18px 0">
        ${cell('top', '<span class="nx-tip nx-tip--top"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Duplicate</span></button><span class="nx-tip__layer"><span class="nx-tooltip nx-tooltip--top">Duplicate block' + tipArrow + '</span></span></span>')}
        ${cell('bottom', '<span class="nx-tip nx-tip--bottom"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Copy</span></button><span class="nx-tip__layer"><span class="nx-tooltip nx-tooltip--bottom">Copy to clipboard' + tipArrow + '</span></span></span>')}
        ${cell('left', '<span class="nx-tip nx-tip--left"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Remove</span></button><span class="nx-tip__layer"><span class="nx-tooltip nx-tooltip--left">Remove' + tipArrow + '</span></span></span>')}
        ${cell('right', '<span class="nx-tip nx-tip--right"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Settings</span></button><span class="nx-tip__layer"><span class="nx-tooltip nx-tooltip--right">Open settings' + tipArrow + '</span></span></span>')}
        ${cell('small', '<span class="nx-tip nx-tip--top"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Small</span></button><span class="nx-tip__layer"><span class="nx-tooltip nx-tooltip--sm nx-tooltip--top">Duplicate block' + tipArrow + '</span></span></span>')}
      </div>
      <p class="nx-caption">Hover or tab to a trigger — the tooltip scales, fades and unblurs in, and leaves the same way.</p>`,
      measure: [['offset','8px from trigger'],['shows on','hover + focus-within'],['enter/exit','.2s ease-out']] },
    { t: 'Sizes', stage: matrix(
        cell('small',  '<span class="nx-tooltip nx-tooltip--sm nx-tooltip--top">Duplicate block<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg></span>'),
        cell('medium', '<span class="nx-tooltip nx-tooltip--top">Duplicate block<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg></span>')),
      measure: [['sm','pad 6 10 / r8 / 12-16'],['md','pad 8 12 / r10 / 14-20'],['max-width','240px'],['surface','white + border']] },
    { t: 'Placements', stage: matrix(
        cell('top',    '<span class="nx-tooltip nx-tooltip--top">Top<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg></span>'),
        cell('bottom', '<span class="nx-tooltip nx-tooltip--bottom">Bottom<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg></span>'),
        cell('left',   '<span class="nx-tooltip nx-tooltip--left">Left<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg></span>'),
        cell('right',  '<span class="nx-tooltip nx-tooltip--right">Right<svg class="nx-tooltip__arrow" width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0 L6 6 L12 0"/></svg></span>'),
        cell('no arrow', '<span class="nx-tooltip nx-tooltip--noarrow">No arrow</span>')),
      measure: [['arrow','12 × 7 SVG'],['arrow fill','surface + border stroke'],['arrow shadow','drop-shadow 0 1.5px 1px']] },
    { t: 'Enter and exit', col: true, stage: `
      <div style="display:flex;gap:26px;align-items:center;flex-wrap:wrap">
        ${cell('resting', '<span class="nx-tooltip nx-tooltip--top">Search' + tipArrow + '</span>')}
        ${cell('entering / exiting', '<span class="nx-tooltip nx-tooltip--top is-entering">Search' + tipArrow + '</span>')}
      </div>
      <p class="nx-caption">Both directions share one treatment, so a tooltip leaves exactly the way it arrived.</p>`,
      measure: [['scale','.9 → 1'],['opacity','0 → 1'],['blur','4px → 0'],['duration','.2s'],['easing','ease-out']] },
  ],
});

SPECS.push({
  id: 'menu', label: 'Dropdown Menu', group: 'Overlays',
  title: 'Dropdown Menu', meta: 'shown inline here',
  desc: 'Group label, icons, shortcut hints, disabled and destructive items — the full range a row can take.',
  blocks: [
    { t: 'Items', col: true, stage: `
      <div class="nx-menu" style="width:100%;max-width:240px">
        <p class="nx-menu__label">Block actions</p>
        <button class="nx-menu__item sim-hover">${I.copy}Duplicate<kbd class="nx-kbd" style="margin-left:auto">⌘D</kbd></button>
        <button class="nx-menu__item">${I.edit}Rename</button>
        <button class="nx-menu__item" disabled>${I.upload}Export (Pro)</button>
        <hr class="nx-menu__sep">
        <button class="nx-menu__item nx-menu__item--danger">${I.trash}Delete block</button>
      </div>`,
      measure: [['min-width','200px'],['item','7px 9px'],['radius','12px'],['shadow','lg']] },
  ],
});

SPECS.push({
  id: 'modal', label: 'Modal', group: 'Overlays',
  title: 'Modal', meta: 'scrim shown inline',
  desc: 'A destructive confirm. The scrim is drawn inside the stage here; in real use it covers the viewport and traps focus.',
  blocks: [
    { t: 'Destructive confirm', col: true, stage: `
      <div style="position:relative;width:100%;padding:22px;border-radius:14px;overflow:hidden">
        <div class="nx-scrim"></div>
        <div class="nx-modal nx-modal--danger" style="position:relative;margin:0 auto;max-width:400px">
          <div class="nx-modal__header">
            <span class="nx-modal__icon">${hi(I_trash_inner, 20)}</span>
            <p class="nx-modal__title">Delete this block?</p></div>
          <p class="nx-modal__body">This removes the block from 3 pages. Saved content using it will fall back to a placeholder.</p>
          <div class="nx-modal__footer"><button class="nx-btn nx-btn--secondary nx-btn--sm"><span class="nx-btn__label">Cancel</span></button><button class="nx-btn nx-btn--danger nx-btn--sm"><span class="nx-btn__label">Delete</span></button></div>
        </div></div>`,
      measure: [['width','440px'],['radius','16px'],['icon','40px round, 20px glyph'],['title','18 / 600'],['scrim','neutral-950 @ 45%']] },
  ],
});

SPECS.push({
  id: 'popover', label: 'Popover', group: 'Overlays',
  title: 'Popover & Drawer', meta: 'shown inline here',
  desc: 'Popover for a small focused task next to its trigger; drawer for a side panel that stays put while the user works.',
  blocks: [
    { t: 'Popover', col: true, stage: `
      <div class="nx-popover" style="max-width:260px">
        <p class="nx-heading" style="font-size:14px;margin-bottom:5px">Filter blocks</p>
        <p class="nx-caption" style="margin-bottom:11px">Narrow the library by category.</p>
        <label class="nx-check" style="margin-bottom:7px"><input type="checkbox" checked><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Essential</label>
        <label class="nx-check"><input type="checkbox"><span class="nx-check__box"><svg class="nx-check__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path class="nx-check__tick" d="M4 7.7002L6.64645 10.3466C6.84171 10.5419 7.15829 10.5419 7.35355 10.3466L12 5.7002" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/><path class="nx-check__dash" d="M4.5 8H8H11.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></span>Creative</label>
      </div>`,
      measure: [['min-width','240px'],['pad','14px'],['radius','16px']] },
    { t: 'Drawer', col: true, stage: `
      <div class="nx-drawer" style="width:100%;max-width:260px;height:190px;border-radius:14px;border:1px solid var(--nx-border)">
        <div style="padding:14px;border-bottom:1px solid var(--nx-border);display:flex;align-items:center;justify-content:space-between">
          <strong style="font-size:13px">Settings</strong>
          <button class="nx-iconbtn nx-iconbtn--sm" aria-label="Close panel">${I.x}</button></div>
        <div style="padding:14px;display:flex;flex-direction:column;gap:11px">
          <label class="nx-switch"><input type="checkbox" checked><span class="nx-switch__track"></span><span style="font-size:12.5px">Lazy load</span></label>
          <label class="nx-switch"><input type="checkbox"><span class="nx-switch__track"></span><span style="font-size:12.5px">Minify CSS</span></label>
        </div></div>`,
      measure: [['width','300px'],['shadow','xl']] },
  ],
});


SPECS.push({
  id: 'sidebar', label: 'Sidebar', group: 'Navigation',
  title: 'Sidebar', meta: '260px · 36px rows',
  desc: 'A raised panel whose border is lighter than its fill, which is what makes it read as lifted rather than outlined. Rows sit on a 4px rhythm, and the selected row takes the same 500-600 gradient and inset highlight the buttons and controls use, so selection is one gesture across the whole system.',
  blocks: [
    { t: 'Grouped by product', col: true, stage: `
      <div class="nx-sidebar" style="height:520px">
        <div>
          <div class="nx-sidebar__group">
            <a class="nx-sidebar__item is-active" href="#"><span class="nx-sidebar__lead">${I.home}<span class="nx-sidebar__label">Home</span></span></a>
          </div>
          <div class="nx-sidebar__section">Nexter Blocks<span class="nx-sidebar__status nx-sidebar__status--active">Active</span></div>
          <div class="nx-sidebar__group">
            <a class="nx-sidebar__item" href="#"><span class="nx-sidebar__lead">${I.blocks}<span class="nx-sidebar__label">Blocks</span></span><span class="nx-sidebar__count">90</span></a>
            <a class="nx-sidebar__item" href="#"><span class="nx-sidebar__lead">${I.templates}<span class="nx-sidebar__label">WordPress Templates</span></span></a>
            <a class="nx-sidebar__item" href="#"><span class="nx-sidebar__lead">${I.settings}<span class="nx-sidebar__label">Settings</span></span></a>
          </div>
          <hr class="nx-sidebar__divider">
          <div class="nx-sidebar__section">Nexter Extension<span class="nx-sidebar__status nx-sidebar__status--install">Install</span></div>
          <div class="nx-sidebar__group">
            <button class="nx-sidebar__item" disabled><span class="nx-sidebar__lead">${I.themeBuilder}<span class="nx-sidebar__label">Theme Builder</span></span><span class="nx-sidebar__lock">${I.lock}</span></button>
            <button class="nx-sidebar__item" disabled><span class="nx-sidebar__lead">${I.seo}<span class="nx-sidebar__label">SEO</span></span><span class="nx-sidebar__lock">${I.lock}</span></button>
            <button class="nx-sidebar__item" disabled><span class="nx-sidebar__lead">${I.security}<span class="nx-sidebar__label">Security</span></span><span class="nx-sidebar__lock">${I.lock}</span></button>
          </div>
        </div>
      </div>`,
      measure: [['panel','260 / pad 12 / r24'],['border','white, lighter than the fill'],['row','36px / pad 8 / r10'],['rhythm','4px'],['icon','20px, gap 8']] },
    { t: 'Row states', col: true, stage: `
      <div class="nx-sidebar" style="height:auto">
        <div class="nx-sidebar__group">
          <a class="nx-sidebar__item is-active" href="#"><span class="nx-sidebar__lead">${I.home}<span class="nx-sidebar__label">Selected</span></span><span class="nx-sidebar__count">12</span></a>
          <a class="nx-sidebar__item" href="#"><span class="nx-sidebar__lead">${I.blocks}<span class="nx-sidebar__label">Default</span></span><span class="nx-sidebar__count">4</span></a>
          <a class="nx-sidebar__item" href="#" style="background:var(--nx-neutral-200);color:var(--nx-text)"><span class="nx-sidebar__lead">${I.settings}<span class="nx-sidebar__label">Hover</span></span></a>
          <button class="nx-sidebar__item" disabled><span class="nx-sidebar__lead">${I.security}<span class="nx-sidebar__label">Locked</span></span><span class="nx-sidebar__lock">${I.lock}</span></button>
        </div>
      </div>`,
      measure: [['selected','gradient 500-600'],['highlight','inset 0 1px 0 rgba(255,255,255,.25)'],['hover','neutral-200'],['locked','opacity .55'],['motion','.3s cubic-bezier(.4,0,.2,1)']] },
  ],
});

/* --- groups, in sidebar order ------------------------------------------- */
const GROUPS = ['Foundations','Actions','Forms','Data display','Navigation','Feedback','Overlays'];
