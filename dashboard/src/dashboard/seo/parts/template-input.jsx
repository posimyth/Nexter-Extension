/**
 * Template input - text with variables in it ("%post_title% - %site_name%").
 *
 * Variables show as chips rather than %codes%, so a template reads the way
 * its output will. Two ways in: type @ for a filtered list, or the Insert
 * variable button at the end of the field, because nobody discovers @ on
 * their own.
 *
 * Built on Lexical, like the editor sidebar's version of this field, and drawn
 * from the design system: the field is .nx-input's surface and focus ring, a
 * variable is an .nx-chip, the list is an .nx-menu.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { LexicalComposer } from '@lexical/react/LexicalComposer';
import { PlainTextPlugin } from '@lexical/react/LexicalPlainTextPlugin';
import { ContentEditable } from '@lexical/react/LexicalContentEditable';
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary';
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin';
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin';
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext';
import {
	$getRoot,
	$getSelection,
	$isRangeSelection,
	$createParagraphNode,
	$createTextNode,
	TextNode,
	DecoratorNode,
	createCommand,
	COMMAND_PRIORITY_EDITOR,
	COMMAND_PRIORITY_HIGH,
	KEY_ENTER_COMMAND,
	KEY_ARROW_DOWN_COMMAND,
	KEY_ARROW_UP_COMMAND,
	KEY_ESCAPE_COMMAND,
	BLUR_COMMAND,
	COMMAND_PRIORITY_LOW,
} from 'lexical';
import { NxIcon } from '../../../components/nx-ui-icons';

/* ---- The chip ----------------------------------------------------------- */

class VariableNode extends DecoratorNode {
	static getType() {
		return 'nxt-seo-variable';
	}

	static clone( node ) {
		return new VariableNode( node.__label, node.__value, node.__key );
	}

	static importJSON( json ) {
		return new VariableNode( json.label, json.value );
	}

	exportJSON() {
		return { type: 'nxt-seo-variable', version: 1, label: this.__label, value: this.__value };
	}

	constructor( label, value, key ) {
		super( key );
		this.__label = label;
		this.__value = value;
	}

	getValue() {
		return this.__value;
	}

	getTextContent() {
		return this.__value;
	}

	isInline() {
		return true;
	}

	createDOM() {
		const span = document.createElement( 'span' );
		span.className = 'nxt_tpl__chipwrap';
		return span;
	}

	updateDOM() {
		return false;
	}

	decorate( editor ) {
		const remove = ( e ) => {
			e.preventDefault();
			e.stopPropagation();
			editor.update( () => this.remove() );
		};
		return (
			<span className="nx-chip nx-chip--selected nxt_tpl__chip" contentEditable={ false } title={ this.__label }>
				<span className="nxt_tpl__chiplabel">{ this.__label }</span>
				<button
					type="button"
					className="nx-chip__x"
					onMouseDown={ ( e ) => e.preventDefault() }
					onClick={ remove }
					aria-label={ sprintf( /* translators: %s: name of the item to remove */ __( 'Remove %s', 'nexter-extension' ), this.__label ) }
				>
					×
				</button>
			</span>
		);
	}
}

const INSERT_VARIABLE = createCommand( 'NXT_SEO_INSERT_VARIABLE' );

/* ---- Template <-> editor ------------------------------------------------ */

const TOKEN_RE = /\{[^}]+\}/g;

function readTemplate( template, options ) {
	const labelOf = new Map( options.map( ( o ) => [ o.value, o.label ] ) );
	const root = $getRoot();
	root.clear();
	const p = $createParagraphNode();
	root.append( p );
	if ( ! template ) return;

	let last = 0;
	let m;
	TOKEN_RE.lastIndex = 0;
	while ( ( m = TOKEN_RE.exec( template ) ) !== null ) {
		if ( m.index > last ) p.append( $createTextNode( template.slice( last, m.index ) ) );
		const label = labelOf.get( m[ 0 ] );
		p.append( label ? new VariableNode( label, m[ 0 ] ) : $createTextNode( m[ 0 ] ) );
		last = TOKEN_RE.lastIndex;
	}
	if ( last < template.length ) p.append( $createTextNode( template.slice( last ) ) );
}

function writeTemplate() {
	let out = '';
	$getRoot().getChildren().forEach( ( block ) => {
		( block.getChildren ? block.getChildren() : [] ).forEach( ( node ) => {
			if ( node instanceof VariableNode ) out += node.getValue();
			else if ( node instanceof TextNode ) out += node.getTextContent();
		} );
	} );
	return out;
}

/* ---- Plugins ------------------------------------------------------------ */

/** Loads the value into the editor, but not an echo of what it just emitted. */
const ValuePlugin = ( { value, options, emitted } ) => {
	const [ editor ] = useLexicalComposerContext();
	useEffect( () => {
		if ( emitted.current === value ) return;
		editor.update( () => readTemplate( value, options ) );
	}, [ editor, value, options, emitted ] );
	return null;
};

/** The variable list: opened by @ while typing, or by the button. */
const VariablesPlugin = ( { options, menuOpen, setMenuOpen, pattern = '[\\w-]*' } ) => {
	const atRe = useMemo( () => new RegExp( `@(${ pattern })$` ), [ pattern ] );
	const [ editor ] = useLexicalComposerContext();
	const [ query, setQuery ] = useState( null );
	const [ active, setActive ] = useState( 0 );
	const listRef = useRef( null );

	const typed = null !== query;
	const open = typed || menuOpen;

	const filtered = useMemo( () => {
		if ( ! query ) return options;
		const q = query.toLowerCase();
		return options.filter( ( o ) => o.label.toLowerCase().includes( q ) || o.value.toLowerCase().includes( q ) );
	}, [ query, options ] );

	/* Watch for "@word" right before the caret. */
	useEffect( () => editor.registerUpdateListener( ( { editorState } ) => {
		editorState.read( () => {
			const sel = $getSelection();
			if ( ! $isRangeSelection( sel ) || ! sel.isCollapsed() ) {
				setQuery( null );
				return;
			}
			const node = sel.anchor.getNode();
			const before = node.getTextContent().slice( 0, sel.anchor.offset );
			const m = atRe.exec( before );
			setQuery( m ? m[ 1 ] : null );
			if ( m ) setActive( 0 );
		} );
	} ), [ editor, atRe ] );

	/* Insert at the caret, replacing an "@word" if there is one; with no caret
	   (the button was clicked) it goes at the end. */
	useEffect( () => editor.registerCommand( INSERT_VARIABLE, ( opt ) => {
		editor.update( () => {
			let sel = $getSelection();
			if ( ! $isRangeSelection( sel ) ) {
				$getRoot().selectEnd();
				sel = $getSelection();
			}
			if ( ! $isRangeSelection( sel ) ) return;

			const anchor = sel.anchor.getNode();
			if ( anchor instanceof TextNode ) {
				const text = anchor.getTextContent();
				const before = text.slice( 0, sel.anchor.offset );
				const m = atRe.exec( before );
				if ( m ) {
					anchor.setTextContent( before.slice( 0, m.index ) + text.slice( sel.anchor.offset ) );
					anchor.select( m.index, m.index );
					sel = $getSelection();
				}
			}
			/* A variable never butts against the word before it: "writing!Site"
			   would print exactly that. */
			const at = sel.anchor.getNode();
			let prevText = '';
			let prevNode = null;
			if ( 'text' === sel.anchor.type ) {
				prevText = at.getTextContent().slice( 0, sel.anchor.offset );
				if ( ! prevText ) prevNode = at.getPreviousSibling();
			} else {
				const kids = at.getChildren ? at.getChildren() : [];
				prevNode = kids[ sel.anchor.offset - 1 ] || null;
			}
			if ( prevNode ) prevText = prevNode instanceof VariableNode ? '_' : prevNode.getTextContent();
			const needsGap = prevText.length > 0 && ! /\s$/.test( prevText );

			const chip = new VariableNode( opt.label, opt.value );
			const space = $createTextNode( ' ' );
			sel.insertNodes( needsGap ? [ $createTextNode( ' ' ), chip, space ] : [ chip, space ] );
			space.select( 1, 1 );
		} );
		setQuery( null );
		setMenuOpen( false );
		return true;
	}, COMMAND_PRIORITY_EDITOR ), [ editor, setMenuOpen, atRe ] );

	/* Keyboard while the list is open: arrows move, Enter picks, Escape closes. */
	useEffect( () => {
		if ( ! open || ! filtered.length ) return undefined;
		const offs = [
			editor.registerCommand( KEY_ARROW_DOWN_COMMAND, ( e ) => {
				e?.preventDefault();
				setActive( ( i ) => Math.min( filtered.length - 1, i + 1 ) );
				return true;
			}, COMMAND_PRIORITY_HIGH ),
			editor.registerCommand( KEY_ARROW_UP_COMMAND, ( e ) => {
				e?.preventDefault();
				setActive( ( i ) => Math.max( 0, i - 1 ) );
				return true;
			}, COMMAND_PRIORITY_HIGH ),
			editor.registerCommand( KEY_ENTER_COMMAND, ( e ) => {
				const opt = filtered[ active ];
				if ( ! opt ) return false;
				e?.preventDefault();
				editor.dispatchCommand( INSERT_VARIABLE, opt );
				return true;
			}, COMMAND_PRIORITY_HIGH ),
			editor.registerCommand( KEY_ESCAPE_COMMAND, () => {
				setQuery( null );
				setMenuOpen( false );
				return true;
			}, COMMAND_PRIORITY_HIGH ),
		];
		return () => offs.forEach( ( off ) => off() );
	}, [ editor, open, filtered, active, setMenuOpen ] );

	useEffect( () => {
		const item = listRef.current?.querySelector( '[aria-selected="true"]' );
		if ( item && item.scrollIntoView ) item.scrollIntoView( { block: 'nearest' } );
	}, [ active ] );

	/* A click outside closes the button-opened list. */
	useEffect( () => {
		if ( ! menuOpen ) return undefined;
		const onDown = ( e ) => {
			if ( ! e.target.closest( '.nxt_tpl' ) ) setMenuOpen( false );
		};
		document.addEventListener( 'mousedown', onDown );
		return () => document.removeEventListener( 'mousedown', onDown );
	}, [ menuOpen, setMenuOpen ] );

	if ( ! open ) return null;

	return (
		<div className="nx-menu nxt_tpl__menu" role="listbox" ref={ listRef } aria-label={ __( 'Variables', 'nexter-extension' ) }>
			<p className="nx-menu__label">{ typed && query ? __( 'Matching variables', 'nexter-extension' ) : __( 'Insert a variable', 'nexter-extension' ) }</p>
			{ filtered.length
				? filtered.map( ( opt, i ) => (
					<button
						key={ opt.value }
						type="button"
						role="option"
						aria-selected={ i === active }
						className="nx-menu__item nxt_tpl__option"
						onMouseEnter={ () => setActive( i ) }
						onMouseDown={ ( e ) => e.preventDefault() }
						onClick={ () => editor.dispatchCommand( INSERT_VARIABLE, opt ) }
					>
						{ opt.label }
						<span className="nx-mono nxt_tpl__code">{ opt.value.replace( /[{}]/g, '%' ) }</span>
					</button>
				) )
				: <p className="nx-caption nxt_tpl__none">{ __( 'No variable matches that.', 'nexter-extension' ) }</p>
			}
		</div>
	);
};

/**
 * Trailing spaces are trimmed when the field is left. Inserting a variable
 * adds one so typing can carry on, and it should not end up saved.
 */
const TrimOnBlurPlugin = () => {
	const [ editor ] = useLexicalComposerContext();
	useEffect( () => editor.registerCommand( BLUR_COMMAND, () => {
		editor.update( () => {
			const block = $getRoot().getLastChild();
			let node = block && block.getLastChild ? block.getLastChild() : null;
			while ( node instanceof TextNode && ! ( node instanceof VariableNode ) ) {
				const text = node.getTextContent();
				const trimmed = text.replace( /\s+$/, '' );
				if ( trimmed === text ) break;
				if ( trimmed ) {
					node.setTextContent( trimmed );
					break;
				}
				const prev = node.getPreviousSibling();
				node.remove();
				node = prev;
			}
		} );
		return false;
	}, COMMAND_PRIORITY_LOW ), [ editor ] );
	return null;
};

/** Characters in what the template will actually print. */
const CountPlugin = ( { resolve, onCount } ) => {
	const [ editor ] = useLexicalComposerContext();
	useEffect( () => editor.registerUpdateListener( ( { editorState } ) => {
		editorState.read( () => {
			const tpl = writeTemplate();
			const out = 'function' === typeof resolve ? resolve( tpl ) : tpl;
			onCount( 'string' === typeof out ? out.length : 0 );
		} );
	} ), [ editor, resolve, onCount ] );
	return null;
};

/* ---- The field ---------------------------------------------------------- */

/* A page can show several of these at once (SEO title and Meta description,
   each with their own "Insert a variable" button); each field manages its
   own open state, so nothing stopped two from being open together. This
   broadcasts which one just opened so every other field closes itself. */
const OPEN_EVENT = 'nxt-tpl-menu-open';
let nextInstanceId = 0;

const TemplateInput = ( { id, value, onChange, options = [], maxLength, placeholder, resolveTemplate, ariaLabel, multiline = false, mentionPattern } ) => {
	const emitted = useRef( null );
	const instanceId = useRef( ++nextInstanceId );
	const [ menuOpen, setMenuOpenState ] = useState( false );
	const [ count, setCount ] = useState( 0 );

	const setMenuOpen = ( updater ) => {
		setMenuOpenState( ( prev ) => {
			const next = 'function' === typeof updater ? updater( prev ) : updater;
			if ( next && 'undefined' !== typeof window ) {
				window.dispatchEvent( new CustomEvent( OPEN_EVENT, { detail: instanceId.current } ) );
			}
			return next;
		} );
	};

	useEffect( () => {
		const onOtherOpen = ( e ) => {
			if ( e.detail !== instanceId.current ) setMenuOpenState( false );
		};
		window.addEventListener( OPEN_EVENT, onOtherOpen );
		return () => window.removeEventListener( OPEN_EVENT, onOtherOpen );
	}, [] );

	const config = useMemo( () => ( {
		namespace: 'NxtSeoTemplate',
		theme: { paragraph: 'nxt_tpl__p' },
		nodes: [ VariableNode ],
		onError( error ) {
			// eslint-disable-next-line no-console
			console.error( error );
		},
	} ), [] );

	const handleChange = ( state ) => {
		state.read( () => {
			const tpl = writeTemplate();
			if ( tpl !== value && onChange ) {
				emitted.current = tpl;
				onChange( tpl );
			}
		} );
	};

	let tone = '';
	if ( maxLength ) {
		if ( count > maxLength ) tone = 'is-over';
		else if ( count >= maxLength * 0.6 ) tone = 'is-good';
	}

	return (
		<div className={ `nxt_tpl${ multiline ? ' nxt_tpl--multi' : '' }` }>
			<LexicalComposer initialConfig={ config }>
				<div className="nx-input nxt_tpl__field">
					<PlainTextPlugin
						contentEditable={
							<ContentEditable
								id={ id }
								className="nxt_tpl__editable"
								aria-label={ ariaLabel }
								aria-multiline={ multiline }
							/>
						}
						placeholder={ <span className="nxt_tpl__placeholder">{ placeholder || __( 'Type text, or @ for a variable', 'nexter-extension' ) }</span> }
						ErrorBoundary={ LexicalErrorBoundary }
					/>
					<HistoryPlugin />
					<OnChangePlugin onChange={ handleChange } ignoreSelectionChange />
					<ValuePlugin value={ value } options={ options } emitted={ emitted } />
					<CountPlugin max={ maxLength } resolve={ resolveTemplate } onCount={ setCount } />
					<TrimOnBlurPlugin />
					<button
						type="button"
						className="nx-iconbtn nx-iconbtn--sm nxt_tpl__add"
						aria-label={ __( 'Insert variable', 'nexter-extension' ) }
						aria-expanded={ menuOpen }
						onMouseDown={ ( e ) => e.preventDefault() }
						onClick={ () => setMenuOpen( ( o ) => ! o ) }
					>
						<NxIcon.plus size={ 16 } />
					</button>
					<VariablesPlugin options={ options } menuOpen={ menuOpen } setMenuOpen={ setMenuOpen } pattern={ mentionPattern } />
				</div>
			</LexicalComposer>
			{ !! maxLength &&
				<span className={ `nx-textarea-count nxt_tpl__count ${ tone }`.trim() } aria-live="polite">
					{ /* translators: 1: characters used, 2: recommended maximum */ sprintf( __( '%1$d / %2$d', 'nexter-extension' ), count, maxLength ) }
				</span>
			}
		</div>
	);
};

export default TemplateInput;
