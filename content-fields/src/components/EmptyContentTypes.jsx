import React, { memo, useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Alert } from 'nxt-dashboard/components/nx-controls';
import { Container } from './ui/fields';
import { fetchImportSources } from '../api';
import { useBasePath } from '../App';

import { __ } from '@wordpress/i18n';

function ChevronIcon( { open } ) {
	return (
		<svg
			xmlns="http://www.w3.org/2000/svg"
			width="16"
			height="16"
			fill="none"
			viewBox="0 0 16 16"
			aria-hidden="true"
			style={ { transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .15s ease' } }
		>
			<path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.33" d="M12 6s-2.946 4-4 4-4-4-4-4" />
		</svg>
	);
}

function EmptyContentTypes() {
	const navigate = useNavigate();
	const basePath = useBasePath();
	const [ isOpen, setIsOpen ] = useState( false );
	const wrapRef = useRef( null );
	const menuRef = useRef( null );
	// Someone arriving here with ACF or Meta Box already installed almost certainly wants to bring that across
	// rather than rebuild it by hand, so say so at the point they would otherwise start from scratch.
	const [ migrateSources, setMigrateSources ] = useState( [] );

	useEffect( () => {
		let alive = true;
		fetchImportSources()
			.then( ( data ) => {
				if ( alive ) {
					setMigrateSources( ( data && data.sources ) || [] );
				}
			} )
			.catch( () => {} );
		return () => {
			alive = false;
		};
	}, [] );

	// Close the dropdown on outside click or Escape.
	useEffect( () => {
		if ( ! isOpen ) {
			return undefined;
		}
		const onPointerDown = ( e ) => {
			if ( wrapRef.current && ! wrapRef.current.contains( e.target ) ) {
				setIsOpen( false );
			}
		};
		const onKeyDown = ( e ) => {
			if ( 'Escape' === e.key ) {
				setIsOpen( false );
				// Return focus to the trigger that opened the menu.
				const trigger = wrapRef.current && wrapRef.current.querySelector( '[aria-haspopup]' );
				if ( trigger ) {
					trigger.focus();
				}
			}
		};
		document.addEventListener( 'mousedown', onPointerDown );
		document.addEventListener( 'keydown', onKeyDown );
		return () => {
			document.removeEventListener( 'mousedown', onPointerDown );
			document.removeEventListener( 'keydown', onKeyDown );
		};
	}, [ isOpen ] );

	// Move focus into the menu when it opens.
	useEffect( () => {
		if ( isOpen && menuRef.current ) {
			const first = menuRef.current.querySelector( '[role="menuitem"]' );
			if ( first ) {
				first.focus();
			}
		}
	}, [ isOpen ] );

	// Roving focus between menu items: Arrow Up/Down, Home, End.
	const onMenuKeyDown = ( e ) => {
		const nodes = Array.from( menuRef.current ? menuRef.current.querySelectorAll( '[role="menuitem"]' ) : [] );
		const at = nodes.indexOf( document.activeElement );
		let next = -1;
		if ( 'ArrowDown' === e.key ) {
			next = ( at + 1 ) % nodes.length;
		} else if ( 'ArrowUp' === e.key ) {
			next = ( at - 1 + nodes.length ) % nodes.length;
		} else if ( 'Home' === e.key ) {
			next = 0;
		} else if ( 'End' === e.key ) {
			next = nodes.length - 1;
		}
		if ( next >= 0 && nodes[ next ] ) {
			e.preventDefault();
			nodes[ next ].focus();
		}
	};

	const options = [
		{ key: 'cpt', label: __( 'Post Types', 'nexter-extension' ), path: '/cpt/new' },
		{ key: 'taxonomy', label: __( 'Taxonomies', 'nexter-extension' ), path: '/taxonomy/new' },
		{ key: 'group_fields', label: __( 'Group Fields', 'nexter-extension' ), path: '/group-fields/new' },
	];

	return (
		<Container direction="column" align="center" gap="lg" className="nxt_cf_empty">
			<h2 className="nxt_cf_empty__title">{ __( 'Welcome to Content Fields', 'nexter-extension' ) }</h2>
			<p className="nx-muted">
				{ __(
					'Easily add custom post types, taxonomies, and group fields to extend your website safely.',
					'nexter-extension'
				) }
			</p>

			<div className="nxt_cf_menuwrap" ref={ wrapRef }>
				<Button
					variant="primary"
					onClick={ () => setIsOpen( ( open ) => ! open ) }
					aria-haspopup="menu"
					aria-expanded={ isOpen }
				>
					{ __( 'Create Content Types', 'nexter-extension' ) }
					<ChevronIcon open={ isOpen } />
				</Button>

				{ isOpen && (
					<div
						className="nx-menu nxt_cf_menu"
						role="menu"
						ref={ menuRef }
						onKeyDown={ onMenuKeyDown }
>
						{ options.map( ( option ) => (
							<button
								key={ option.key }
								type="button"
								role="menuitem"
								tabIndex={ -1 }
								className="nx-menu__item"
								onClick={ () => {
									setIsOpen( false );
									navigate( basePath + option.path );
								} }
							>
								{ option.label }
							</button>
						) ) }
					</div>
				) }
			</div>

			{ migrateSources.length > 0 && (
				<Alert variant="info">
					<Container justify="between" align="center" gap="md" wrap="wrap">
						<span>
							{ migrateSources.map( ( s ) => s.label ).join( ', ' ) }
							{ ' — ' }
							{ __( 'found on this site. Bring the existing setup across instead of rebuilding it.', 'nexter-extension' ) }
						</span>
						<Button variant="secondary" onClick={ () => navigate( basePath + '/migrate' ) }>
							{ __( 'Migrate', 'nexter-extension' ) }
						</Button>
					</Container>
				</Alert>
			) }
		</Container>
	);
}

export default memo( EmptyContentTypes );
