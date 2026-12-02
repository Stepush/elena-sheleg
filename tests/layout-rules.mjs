// Inspect each declaration, rather than only the last winner: loading order must not matter.
export const cssProperty = (rule, name) => rule.match(new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`))?.[1].trim();
const target = selector => selector.trim().split(/[\s>+~]+/).at(-1);
const header = /\.(?:site-header|header-home)\b/;
const owned = /\.(?:site-header|header-home|header-inner|header-space(?:-home)?|mobile-menu|desktop-nav|menu-toggle|brand-name|brand-sub)\b/;
export const rules = css => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selectors, declarations]) => ({selectors:selectors.split(','), declarations}));
export const ownedHeaderRules = css => rules(css).filter(rule => rule.selectors.some(selector => owned.test(target(selector))));

export function headerStyleViolations(css) {
 const errors = [];
 let fixed = false;
 for (const {selectors, declarations} of rules(css)) {
  const isHeader = selectors.some(selector => header.test(target(selector)));
  if (isHeader) {
   const position = cssProperty(declarations, 'position');
   if (position === 'fixed') fixed = true;
   else if (position) errors.push(`Conflicting header position: ${position}`);
   for (const [property, forbidden] of [['display','none'],['visibility','hidden'],['opacity','0']]) {
    if (cssProperty(declarations, property) === forbidden) errors.push(`Header is hidden with ${property}`);
   }
  }
  const isAncestor = selectors.some(selector => /^(?:html|body)$|\.(?:home-page|header-space(?:-home)?)\b/.test(target(selector)));
  if (isAncestor) {
   for (const property of ['transform','translate','rotate','scale','filter','perspective']) {
    const value = cssProperty(declarations, property);
    if (value && value !== 'none') errors.push(`Header ancestor changes its containing block: ${property}`);
   }
   if (/layout|paint|strict|content/.test(cssProperty(declarations, 'contain') || '')) errors.push('Header ancestor uses layout/paint containment');
   if (/transform|filter|perspective/.test(cssProperty(declarations, 'will-change') || '')) errors.push('Header ancestor creates a containing block with will-change');
  }
  const changesFlowOnScroll = selectors.some(selector => selector.includes('.is-compact') && /^(?:body|main)$|\.(?:header-space(?:-home)?)\b/.test(target(selector)));
  if (changesFlowOnScroll && /(?:^|;)\s*(?:height|min-height|margin(?:-\w+)?|padding(?:-\w+)?)\s*:/.test(declarations)) errors.push('Compact header changes reserved page space');
 }
 if (!fixed) errors.push('Fixed header declaration is missing');
 return errors;
}
