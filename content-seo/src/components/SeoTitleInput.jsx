import React, { useEffect, useMemo, useRef, useState } from "react";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { OnChangePlugin } from "@lexical/react/LexicalOnChangePlugin";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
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
} from "lexical";

/** Join truthy class fragments (replaces the clsx dependency). */
function cx( ...parts ) {
	return parts.filter( Boolean ).join( " " );
}

// Simple DecoratorNode for inline chips.
class TokenNode extends DecoratorNode {
	static getType() {
		return "seo-token";
	}

	static clone( node ) {
		return new TokenNode( node.__label, node.__value, node.__key );
	}

	static importJSON( serializedNode ) {
		const { label, value } = serializedNode;
		return new TokenNode( label, value );
	}

	exportJSON() {
		return {
			type: "seo-token",
			version: 1,
			label: this.__label,
			value: this.__value,
		};
	}

	constructor( label, value, key ) {
		super( key );
		this.__label = label;
		this.__value = value;
	}

	getLabel() {
		return this.__label;
	}

	getValue() {
		return this.__value;
	}

	createDOM() {
		const span = document.createElement( "span" );
		span.className = "nxp-inline-flex nxp-items-center";
		return span;
	}

	updateDOM() {
		return false;
	}

	decorate( editor ) {
		const onRemove = () => {
			editor.update( () => {
				this.remove();
			} );
		};

		return (
			<span className="nxp-inline-flex nxp-items-center nxp-gap-4 nxp-rounded-sm nxp-bg-muted nxp-px-8 nxp-py-4 nxp-text-sm nxp-text-default">
				<span>{ this.__label }</span>
				<button
					type="button"
					className="nxp-inline-flex nxp-items-center nxp-text-muted nxp-text-hover"
					onClick={ ( e ) => {
						e.preventDefault();
						e.stopPropagation();
						onRemove();
					} }
					aria-label={ `Remove ${ this.__label }` }
				>
					×
				</button>
			</span>
		);
	}
}

function $createTokenNode( label, value ) {
	return new TokenNode( label, value );
}

// Lexical command for inserting tokens from the dropdown.
export const INSERT_TOKEN_COMMAND = createCommand( "INSERT_TOKEN_COMMAND" );

// Parse template string -> Lexical nodes.
function parseTemplateToEditor( template, options ) {
	const valueToLabel = new Map( options.map( ( o ) => [ o.value, o.label ] ) );
	const root = $getRoot();
	root.clear();

	const paragraph = $createParagraphNode();
	root.append( paragraph );

	if ( ! template ) {
		return;
	}

	const regex = /\{[^}]+\}/g;
	let lastIndex = 0;
	let match;

	while ( ( match = regex.exec( template ) ) !== null ) {
		const tokenValue = match[ 0 ];

		if ( match.index > lastIndex ) {
			paragraph.append(
				$createTextNode( template.slice( lastIndex, match.index ) )
			);
		}

		const label = valueToLabel.get( tokenValue );
		if ( label ) {
			paragraph.append( $createTokenNode( label, tokenValue ) );
		} else {
			paragraph.append( $createTextNode( tokenValue ) );
		}

		lastIndex = regex.lastIndex;
	}

	if ( lastIndex < template.length ) {
		paragraph.append( $createTextNode( template.slice( lastIndex ) ) );
	}
}

// Lexical nodes -> template string.
function editorToTemplate() {
	const root = $getRoot();
	const blocks = root.getChildren();
	let out = "";

	blocks.forEach( ( block ) => {
		const children = block.getChildren ? block.getChildren() : [];
		children.forEach( ( node ) => {
			if ( node instanceof TokenNode ) {
				out += node.getValue();
			} else if ( node instanceof TextNode ) {
				out += node.getTextContent();
			}
		} );
	} );

	return out;
}

// Mention / variable suggestions plugin.
function MentionPlugin( { options, mentionQueryPattern } ) {
	const [ editor ] = useLexicalComposerContext();
	const [ open, setOpen ] = useState( false );
	const [ query, setQuery ] = useState( "" );
	const [ highlight, setHighlight ] = useState( 0 );

	const filtered = useMemo( () => {
		if ( ! query ) return options;
		const q = query.toLowerCase();
		return options.filter( ( opt ) =>
			opt.label.toLowerCase().includes( q ) ||
			String( opt.value ).toLowerCase().includes( q )
		);
	}, [ query, options ] );

	// Detect "@query" while typing.
	useEffect( () => editor.registerUpdateListener( ( { editorState } ) => {
		editorState.read( () => {
			const selection = $getSelection();
			if ( ! $isRangeSelection( selection ) ) {
				setOpen( false );
				return;
			}

			const anchor = selection.anchor;
			const node = anchor.getNode();
			const text = node.getTextContent().slice( 0, anchor.offset );
			const qpat = mentionQueryPattern || "[\\w-]*";
			const match = new RegExp( `@(${ qpat })$` ).exec( text );

			if ( match ) {
				setQuery( match[ 1 ] );
				setOpen( true );
				setHighlight( 0 );
			} else {
				setOpen( false );
			}
		} );
	} ), [ editor, mentionQueryPattern ] );

	// Handle INSERT_TOKEN_COMMAND.
	useEffect(
		() => editor.registerCommand(
			INSERT_TOKEN_COMMAND,
			( payload ) => {
				const qpat = mentionQueryPattern || "[\\w-]*";
				editor.update( () => {
					const selection = $getSelection();
					if ( ! $isRangeSelection( selection ) ) return;

					const anchor = selection.anchor;
					const node = anchor.getNode();
					const text = node.getTextContent();
					const beforeCursor = text.slice( 0, anchor.offset );
					const afterCursor = text.slice( anchor.offset );

					const match = new RegExp( `@(${ qpat })$` ).exec( beforeCursor );
					const cutIndex = match ? match.index : beforeCursor.length;

					const before = beforeCursor.slice( 0, cutIndex );
					const after = afterCursor;

					const nodes = [];
					if ( before ) {
						nodes.push( $createTextNode( before ) );
					}
					nodes.push( $createTokenNode( payload.label, payload.value ) );
					if ( after ) {
						nodes.push( $createTextNode( after ) );
					} else {
						nodes.push( $createTextNode( " " ) );
					}

					let prev = nodes[ 0 ];
					node.replace( prev );
					for ( let i = 1; i < nodes.length; i++ ) {
						prev.insertAfter( nodes[ i ] );
						prev = nodes[ i ];
					}

					// Move the caret to the END of the trailing text node so it lands AFTER the
					// inserted token. Without an explicit selection Lexical leaves the caret on the
					// replaced node, which renders before the new token.
					const lastInserted = nodes[ nodes.length - 1 ];
					if ( lastInserted instanceof TextNode ) {
						const endOffset = lastInserted.getTextContentSize();
						lastInserted.select( endOffset, endOffset );
					}
				} );

				setOpen( false );
				setQuery( "" );
				return true;
			},
			COMMAND_PRIORITY_EDITOR
		),
		[ editor, mentionQueryPattern ]
	);

	// Enter must be handled inside Lexical so it wins over the default newline behavior.
	useEffect( () => {
		if ( ! open || filtered.length === 0 ) {
			return;
		}
		return editor.registerCommand(
			KEY_ENTER_COMMAND,
			( event ) => {
				const opt = filtered[ highlight ];
				if ( ! opt ) {
					return false;
				}
				if ( event && typeof event.preventDefault === "function" ) {
					event.preventDefault();
				}
				editor.dispatchCommand( INSERT_TOKEN_COMMAND, opt );
				return true;
			},
			COMMAND_PRIORITY_HIGH
		);
	}, [ editor, open, filtered, highlight ] );

	// Keyboard navigation when dropdown is open (arrows / escape on window).
	useEffect( () => {
		if ( ! open ) return;

		const handler = ( e ) => {
			if ( ! open ) return;

			if ( e.key === "ArrowDown" ) {
				e.preventDefault();
				setHighlight( ( idx ) =>
					idx < filtered.length - 1 ? idx + 1 : idx
				);
			} else if ( e.key === "ArrowUp" ) {
				e.preventDefault();
				setHighlight( ( idx ) => ( idx > 0 ? idx - 1 : 0 ) );
			} else if ( e.key === "Escape" ) {
				e.preventDefault();
				setOpen( false );
			}
		};

		window.addEventListener( "keydown", handler );
		return () => window.removeEventListener( "keydown", handler );
	}, [ open, filtered, editor ] );

	if ( ! open || filtered.length === 0 ) {
		return null;
	}

	return (
		<div
			className="nxp-absolute nxp-z-20 nxp-mt-2 nxp-w-full nxp-overflow-y-auto nxp-rounded-lg nxp-border nxp-bg-default"
			style={ { left: 0, top: "100%", maxHeight: "10rem", boxShadow: "var(--nxp-shadow-lg, 0 10px 25px rgba(0,0,0,0.12))" } }
		>
			{ filtered.map( ( opt, idx ) => (
				<button
					key={ opt.value }
					type="button"
					className={ cx(
						"nxp-flex nxp-w-full nxp-items-center nxp-px-12 nxp-py-8 nxp-text-left nxp-text-sm",
						idx === highlight ? "nxp-bg-muted nxp-text-default" : "nxp-text-default"
					) }
					onMouseEnter={ () => setHighlight( idx ) }
					onClick={ () => editor.dispatchCommand( INSERT_TOKEN_COMMAND, opt ) }
				>
					{ opt.label }
				</button>
			) ) }
		</div>
	);
}

// Initial template -> editor state. Only sync when value is externally changed (not from our onChange).
function InitialValuePlugin( { value, options, lastEmittedRef } ) {
	const [ editor ] = useLexicalComposerContext();

	useEffect( () => {
		if ( lastEmittedRef && lastEmittedRef.current === value ) {
			return;
		}
		editor.update( () => {
			const root = $getRoot();
			if ( root.getChildren().length === 0 ) {
				root.append( $createParagraphNode() );
			}
			parseTemplateToEditor( value, options );
		} );
	}, [ editor, value, options, lastEmittedRef ] );

	return null;
}

// Character count plugin.
// Counts the RESOLVED template length when a `resolveTemplate` callback is
// provided (so `%post_title%` is replaced with the actual title before
// counting), keeping the inline counter consistent with the SERP/Google
// previews shown elsewhere in the UI. Falls back to raw template length when
// no resolver is supplied (e.g. schema fields where tokens are intentional).
//
// Color thresholds (UI-06):
//   • count <  60% of max  → muted   (too short / informational)
//   • count >= 60% & <= 100% → success (good length)
//   • count > 100%         → error    (over limit)
function CharacterCountPlugin( { maxLength, resolveTemplate } ) {
	const [ editor ] = useLexicalComposerContext();
	const [ count, setCount ] = useState( 0 );

	useEffect( () => editor.registerUpdateListener( ( { editorState } ) => {
		editorState.read( () => {
			const tpl = editorToTemplate();
			const resolved = typeof resolveTemplate === 'function' ? resolveTemplate( tpl ) : tpl;
			setCount( typeof resolved === 'string' ? resolved.length : 0 );
		} );
	} ), [ editor, resolveTemplate ] );

	let colorClass = 'nxp-text-muted';
	if ( typeof maxLength === 'number' && maxLength > 0 ) {
		const pct = ( count / maxLength ) * 100;
		if ( count > maxLength ) {
			colorClass = 'nxp-text-error';
		} else if ( pct >= 60 ) {
			colorClass = 'nxp-text-success';
		}
	}

	return (
		<div className={ cx( 'nxp-text-xs nxp-text-left nxp-mt-4', colorClass ) }>
			{ count }/{ maxLength }
		</div>
	);
}

// Main component API.
export default function SeoTitleInput( {
	value,
	onChange,
	options,
	maxLength,
	className,
	mentionQueryPattern,
	placeholder: placeholderText = '',
	resolveTemplate,
} ) {
	const lastEmittedRef = useRef( null );

	const initialConfig = useMemo( () => ( {
		namespace: "SeoTitleInput",
		theme: {
			paragraph: "",
		},
		nodes: [ TokenNode ],
		onError( error ) {
			// eslint-disable-next-line no-console
			console.error( error );
		},
	} ), [] );

	const handleChange = ( editorState ) => {
		editorState.read( () => {
			const template = editorToTemplate();
			if ( typeof maxLength === "number" && template.length > maxLength ) {
				return;
			}
			if ( template !== value && onChange ) {
				lastEmittedRef.current = template;
				onChange( template );
			}
		} );
	};

	const Placeholder = () => (
		<div className="nxp-absolute nxp-text-sm nxp-text-faint" style={ { left: "12px", pointerEvents: "none" } }>
			{ placeholderText }
		</div>
	);

	return (
		<div className={ cx( "nxt-seo-editor-input nxp-w-full", className ) }>
			<LexicalComposer initialConfig={ initialConfig }>
				<div className="nxp-relative nxp-bg-default nxp-flex nxp-flex-wrap nxp-items-center nxp-border nxp-rounded-sm nxp-px-12 nxp-py-8 nxp-border-hover-brand" style={{minHeight: '44px'}}>
					<RichTextPlugin
						contentEditable={ (
							<ContentEditable className="nxt-seo-editor-content-editable nxp-flex-1 nxp-flex nxp-flex-wrap nxp-items-center nxp-gap-8 nxp-text-sm nxp-text-default" />
						) }
						placeholder={ <Placeholder /> }
						ErrorBoundary={ LexicalErrorBoundary }
					/>
					<HistoryPlugin />
					<OnChangePlugin onChange={ handleChange } />
					<MentionPlugin options={ options } mentionQueryPattern={ mentionQueryPattern } />
					<InitialValuePlugin value={ value } options={ options } lastEmittedRef={ lastEmittedRef } />
				</div>

				{ typeof maxLength === "number" && (
					<CharacterCountPlugin maxLength={ maxLength } resolveTemplate={ resolveTemplate } />
				) }
			</LexicalComposer>
		</div>
	);
}
