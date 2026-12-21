/**
 * Feature card — icon and switch on the top row, then the name, a one-line
 * description, and a footer of actions.
 *
 * Built from design-system parts (.nx-switch, .nx-btn, .nx-badge) rather than
 * the package's FeatureToggleCard, whose markup is fixed and whose switch,
 * badge and gear button are its own rather than the design system's.
 *
 * The switch sits away from the footer on purpose: enabling a feature and
 * configuring it are different actions, and in the old card they were adjacent
 * controls where one did nothing until the other was on.
 */
import React from 'react';
import { __ } from '@wordpress/i18n';

const LockIcon = () => (
	<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
		<path d="M16.5 10.5V6.5a4.5 4.5 0 1 0-9 0v4" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
		<path d="M5.5 10.5h13a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.5" />
	</svg>
);

/**
 * Descriptions arrive from the plugin's own PHP already marked up - entities
 * for apostrophes and ampersands, and the odd <b> around a class name - so as
 * plain text they render as "don&#039;t" and "<b>nxt-lazy-load</b>". They are
 * authored by the plugin rather than entered by anyone using it, which is the
 * same trust level as the rest of this screen's data.
 *
 * Only strings that actually carry markup take this path.
 */
const Description = ( { text } ) => {
	if ( 'string' !== typeof text ) return <p className="nxt_feature__desc">{ text }</p>;
	if ( ! /[<&]/.test( text ) ) return <p className="nxt_feature__desc">{ text }</p>;
	return <p className="nxt_feature__desc" dangerouslySetInnerHTML={ { __html: text } } />;
};

const NxFeatureCard = ( {
	icon,
	title,
	description,
	badge,
	planLabel,
	isEnabled,
	isLocked = false,
	onChange,
	onSettingsClick,
	settingsLabel,
	docsHref,
	docsLabel,
	/* Some screens give a card one action rather than a pair. It fills the
	   footer instead of sitting in half of it looking truncated. */
	hideConfigure = false,
	/* Where a feature is configured on a screen of its own rather than in a
	   panel - Code Snippets and SEO both live at their own admin page. */
	manageHref,
	manageLabel,
	/* A card that is a way in rather than something to turn on - Import/Export
	   has no state of its own to show. */
	hideSwitch = false,
	/* Something to show top-right instead of the switch - a status badge on
	   a card that reports state rather than toggling it (the SEO modules). */
	topEnd,
	/* Opens in the same tab and is not tied to the switch - the SEO module
	   cards link to screens inside this dashboard. */
	linkHref,
	linkLabel,
	/* Clicking the locked plan badge ("PRO") opens the upgrade popup. Screens that
	   only pass onSettingsClick get the same, since theirs already routes a locked
	   card to the popup. */
	onUpgradeClick,
} ) => {
	const configureLabel = settingsLabel || __( 'Configure', 'nexter-extension' );
	/* A screen passes no handler when a feature has nothing to configure - it
	   is a switch and no more. Offering the button anyway gives the reader
	   something that looks like a way in and does nothing when clicked. */
	const showConfigure = ! hideConfigure && ! manageHref && ( !! onSettingsClick || ( isLocked && !! onUpgradeClick ) );
	const actionCount = ( showConfigure ? 1 : 0 ) + ( manageHref ? 1 : 0 ) + ( docsHref ? 1 : 0 ) + ( linkHref ? 1 : 0 );
	const single = actionCount === 1;
	const upgrade = onUpgradeClick || onSettingsClick;

	return (
		<div className={ 'nxt_feature' + ( isLocked ? ' is-locked' : '' ) }>
			<div className="nxt_feature__top">
				<span className="nxt_feature__icon" aria-hidden="true">{ icon }</span>

				{ topEnd ? topEnd : hideSwitch ? null : isLocked && planLabel
					? ( upgrade
						? <button type="button" className="nx-badge nx-badge--sm nx-badge--primary nxt_feature__plan nxt_feature__plan--action" onClick={ upgrade } data-nxt-panel-keep><LockIcon />{ planLabel }</button>
						: <span className="nx-badge nx-badge--sm nx-badge--primary nxt_feature__plan"><LockIcon />{ planLabel }</span> )
					: (
						<label className="nx-switch" data-nxt-panel-keep>
							<input
								type="checkbox"
								checked={ !! isEnabled }
								onChange={ ( e ) => {
									/* A locked card (Pro feature, or its product not installed) cannot be
									   switched; clicking the switch says why, as the old dashboard did. */
									if ( isLocked && upgrade ) {
										e.preventDefault();
										upgrade();
										return;
									}
									onChange && onChange( e );
								} }
								/* translators: %s: feature name */
								aria-label={ title }
							/>
							<span className="nx-switch__track" />
						</label>
					)
				}
			</div>

			<div className="nxt_feature__meta">
				<span className="nxt_feature__title">
					{ title }
					{ badge && <span className="nx-badge nx-badge--sm nx-badge--primary">{ badge }</span> }
				</span>
				{ description && <Description text={ description } /> }
			</div>

			{ /* No footer at all when there is nothing to put in it - the rule
			     would otherwise sit under the description with empty space
			     below it, reading as a card that failed to load. */ }
			{ actionCount > 0 &&
			<div className={ 'nxt_feature__actions' + ( single ? ' nxt_feature__actions--single' : '' ) }>
				{ /* Configure stays in place whether or not the feature is on, so the
				     footer does not reflow as rows are toggled; it is only reachable
				     once there is something to configure. */ }
				{ showConfigure &&
					<button
						type="button"
						className="nx-btn nx-btn--secondary nx-btn--sm"
						onClick={ isLocked && onUpgradeClick ? onUpgradeClick : onSettingsClick }
						disabled={ ! isEnabled && ! isLocked }
						data-nxt-panel-keep
					>
						{ configureLabel }
					</button>
				}

				{ manageHref && ! isLocked &&
					<a
						className="nx-btn nx-btn--secondary nx-btn--sm"
						href={ isEnabled ? manageHref : undefined }
						aria-disabled={ ! isEnabled }
						/* Not reachable until the feature is on, the same rule
						   Configure follows - there is nothing to manage yet. */
						tabIndex={ isEnabled ? undefined : -1 }
					>
						{ manageLabel || __( 'Manage', 'nexter-extension' ) }
					</a>
				}

				{ linkHref &&
					<a className="nx-btn nx-btn--secondary nx-btn--sm" href={ linkHref }>
						<span className="nx-btn__label">{ linkLabel || __( 'Open', 'nexter-extension' ) }</span>
					</a>
				}

				{ docsHref &&
					<a
						className="nx-btn nx-btn--secondary nx-btn--sm"
						href={ docsHref }
						target="_blank"
						rel="noopener noreferrer"
					>
						{ docsLabel || __( 'Read Docs', 'nexter-extension' ) }
					</a>
				}
			</div>
			}
		</div>
	);
};

export default NxFeatureCard;
