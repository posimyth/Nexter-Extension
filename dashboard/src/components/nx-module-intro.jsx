/**
 * Module intro - the screen for a module that is a single switch (SEO, Code
 * Snippets). A lone feature card on an empty page read as a screen that had
 * failed to load, so the module gets a hero on one row and, beneath it, what
 * the module gives you.
 *
 *   <NxModuleIntro
 *       icon={ ICON } title="SEO" badge="BETA" isOn={ false }
 *       description="…" actions={ <NxButton variant="primary">Enable SEO</NxButton> }
 *       items={ [ { key, icon, title, desc, badge } ] }
 *   />
 *
 * The hero reuses the feature card's icon tile, title and description, so it
 * reads as the same card laid out wide.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';
import { NxSection } from './nx-page';

const NxModuleIntro = ( {
	icon,
	title,
	badge,
	isOn = false,
	description,
	actions,
	includedTitle,
	items = [],
} ) => (
	<div className="nxt_module_intro">
		<div className="nxt_module_intro__hero">
			<span className="nxt_feature__icon" aria-hidden="true">{ icon }</span>

			<div className="nxt_feature__meta nxt_module_intro__meta">
				<span className="nxt_feature__title">
					{ title }
					{ badge && <span className="nx-badge nx-badge--sm nx-badge--primary">{ badge }</span> }
					{ isOn
						? <span className="nx-badge nx-badge--sm nx-badge--success">{ __( 'On', 'nexter-extension' ) }</span>
						: <span className="nx-badge nx-badge--sm nx-badge--outline">{ __( 'Off', 'nexter-extension' ) }</span>
					}
				</span>
				{ description && <p className="nxt_feature__desc">{ description }</p> }
			</div>

			{ actions && <div className="nxt_module_intro__actions">{ actions }</div> }
		</div>

		{ items.length > 0 &&
			<NxSection title={ includedTitle || __( 'What\'s Included', 'nexter-extension' ) }>
				<ul className="nxt_module_intro__grid">
					{ items.map( ( item ) => (
						<li key={ item.key } className="nxt_module_intro__tile">
							<span className="nxt_module_intro__tile_icon" aria-hidden="true">{ item.icon }</span>
							<span className="nxt_module_intro__tile_title">
								{ item.title }
								{ item.badge && <span className="nx-badge nx-badge--sm nx-badge--primary">{ item.badge }</span> }
							</span>
							<p className="nxt_module_intro__tile_desc">{ item.desc }</p>
						</li>
					) ) }
				</ul>
			</NxSection>
		}
	</div>
);

export default NxModuleIntro;
