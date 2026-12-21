/**
 * Compile the design system into the dashboard bundle.
 *
 * The design system in dashboard/design-system/ is the single source of truth
 * for how the product looks. This reads it and emits one stylesheet the app
 * imports, so editing components.css or tokens.css there changes every screen
 * on the next build - no copying rules into a screen's SCSS.
 *
 * Every component selector is prefixed with the scope class, which is what
 * makes the design system actually win inside wp-admin. WordPress paints bare
 * elements with rules like `input[type="text"] { min-height: 40px }` - one
 * element plus one attribute - which outranks a lone `.nx-input`, whatever the
 * load order. Prefixing adds a class to every DS rule, putting it above
 * WordPress without a single !important.
 *
 * Run by `npm run build` and `npm run start`; also runnable on its own with
 * `npm run sync:ds`.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname( fileURLToPath( import.meta.url ) );
const ROOT = join( HERE, '..' );
const DS = join( ROOT, 'design-system' );
const OUT = join( ROOT, 'src', 'style', 'design-system.generated.css' );

/** The class the dashboard root carries. Keep in sync with App.js. */
const SCOPE = '.nxt-ds';

/**
 * Selectors that must not be scoped, because scoping them would either break
 * them (:root can never be a descendant) or let the design system repaint
 * WordPress's own chrome.
 */
const isRootish = ( sel ) => /^\s*(html|body)\b/.test( sel );

/**
 * Prefix one selector with the scope.
 *
 * `:root[data-theme="dark"] .nx-x` has to keep :root at the front and take the
 * scope after it, since the app root is a descendant of :root, never :root
 * itself. Everything else simply gains the scope as an ancestor.
 */
function scopeSelector( sel ) {
	const s = sel.trim();
	if ( ! s || isRootish( s ) ) return s;

	const root = s.match( /^(:root(?:\[[^\]]*\])?)\s+(.*)$/ );
	if ( root ) return `${ root[ 1 ] } ${ SCOPE } ${ root[ 2 ] }`;
	if ( /^:root(\[[^\]]*\])?$/.test( s ) ) return s;

	return `${ SCOPE } ${ s }`;
}

/**
 * Split a selector list on top-level commas only. A naive split breaks
 * `:is(:disabled, [aria-disabled="true"])` into two selectors and corrupts the
 * rule, so parens and brackets are tracked.
 */
function splitSelectors( list ) {
	const out = [];
	let depth = 0;
	let cur = '';
	let quote = null;

	for ( const ch of list ) {
		if ( quote ) {
			cur += ch;
			if ( ch === quote ) quote = null;
			continue;
		}
		if ( ch === '"' || ch === "'" ) { quote = ch; cur += ch; continue; }
		if ( ch === '(' || ch === '[' ) depth++;
		if ( ch === ')' || ch === ']' ) depth--;
		if ( ch === ',' && depth === 0 ) { out.push( cur ); cur = ''; continue; }
		cur += ch;
	}
	if ( cur.trim() ) out.push( cur );
	return out;
}

const scopeSelectorList = ( list ) =>
	splitSelectors( list )
		.map( ( s ) => scopeSelector( s ) )
		.filter( Boolean )
		.join( ', ' );

/**
 * Walk the stylesheet prefixing selectors. Depth is tracked so that at-rule
 * bodies (@media, @supports) get their inner selectors scoped too, while
 * @keyframes are left alone - their `from`/`to`/`50%` are not selectors and
 * scoping them produces keyframes that never fire.
 */
function scopeCss( css ) {
	let out = '';
	let i = 0;
	let buf = '';
	let inKeyframes = 0;
	let depth = 0;

	while ( i < css.length ) {
		const ch = css[ i ];

		if ( ch === '{' ) {
			/* a comment between rules lands in buf ahead of the selector; emit it
			   as-is so it does not become part of the selector text */
			const leading = [];
			let head = buf.replace( /\/\*[\s\S]*?\*\//g, ( c ) => {
				leading.push( c );
				return '';
			} ).trim();
			out += leading.join( '' );
			buf = '';

			if ( head.startsWith( '@' ) ) {
				if ( /^@(-\w+-)?keyframes\b/.test( head ) ) inKeyframes = depth + 1;
				out += `${ head } {`;
			} else if ( inKeyframes ) {
				out += `${ head } {`;
			} else {
				out += `${ head ? scopeSelectorList( head ) : head } {`;
			}

			depth++;
			i++;
			continue;
		}

		if ( ch === '}' ) {
			out += buf + '}';
			buf = '';
			depth--;
			if ( inKeyframes && depth < inKeyframes ) inKeyframes = 0;
			i++;
			continue;
		}

		/* comments pass through untouched so the DS's own notes survive */
		if ( ch === '/' && css[ i + 1 ] === '*' ) {
			const end = css.indexOf( '*/', i + 2 );
			const stop = end === -1 ? css.length : end + 2;
			buf += css.slice( i, stop );
			i = stop;
			continue;
		}

		buf += ch;
		i++;
	}

	return out + buf;
}

const banner = `/*
 * GENERATED - do not edit.
 *
 * Built from design-system/tokens.css and design-system/components.css by
 * scripts/sync-design-system.mjs. Edit those, not this file; the next build
 * regenerates it.
 */
`;

/**
 * WordPress styles bare elements across wp-admin. Inside the app those are our
 * elements, not WordPress's, so this rolls them back to browser defaults and
 * lets the design system be the only author CSS painting them.
 *
 * The doubled scope class clears WordPress's element-plus-attribute rules
 * outright rather than relying on load order to break a tie. :where() is
 * deliberate and must not become :is(): :is() would take the element's
 * specificity and make this reset OUTRANK the component rules below it, so
 * `all: revert` would win and every field would fall back to a plain white
 * browser input. With :where() the reset sits level with the components and
 * loses to them on source order, which is what we want - it clears WordPress,
 * then the design system paints.
 */
const reset = `
${ SCOPE }${ SCOPE } :where(input, select, textarea) {
	all: revert;
	box-sizing: border-box;
	margin: 0;
	font: inherit;
	color: inherit;
	line-height: inherit;
}

${ SCOPE }${ SCOPE } :where(input, select, textarea):focus {
	outline: none;
	box-shadow: none;
	border-color: transparent;
}
`;

const tokens = readFileSync( join( DS, 'tokens.css' ), 'utf8' );
const components = readFileSync( join( DS, 'components.css' ), 'utf8' );

mkdirSync( dirname( OUT ), { recursive: true } );
writeFileSync(
	OUT,
	`${ banner }\n/* ---- tokens (global: they only declare --nx-* custom properties) ---- */\n${ tokens }\n` +
		`\n/* ---- wp-admin reset, scoped ---- */\n${ reset }\n` +
		`\n/* ---- components, scoped to ${ SCOPE } ---- */\n${ scopeCss( components ) }\n`
);

const rules = ( components.match( /\{/g ) || [] ).length;
const surveyOut = join( ROOT, '../assets/css/admin/nexter-deactivation-components.css' );
mkdirSync( dirname( surveyOut ), { recursive: true } );
writeFileSync( surveyOut, banner + '\n' + tokens.replaceAll( ':root', SCOPE ) + '\n' + reset + '\n' + scopeCss( components ) );
console.log( `design system -> ${ OUT.replace( ROOT + '/', '' ) } (${ rules } component blocks scoped to ${ SCOPE })` );
