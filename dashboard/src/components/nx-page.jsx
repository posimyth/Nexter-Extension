/**
 * The shell every screen sits in.
 *
 * Lifted out of the Blocks and Security pages, which had grown the same
 * markup independently: a sticky head holding a title bar of fixed height,
 * then a body inset on three sides. Pages differ in what they put in the head
 * and the body, not in the frame around them, so the frame lives here.
 *
 *   <NxPage title="Security" actions={<Button/>}>
 *     <NxFeatureGrid>…</NxFeatureGrid>
 *   </NxPage>
 *
 * `head` is anything that belongs below the title bar but still inside the
 * sticky region - a search row, a tab rail - and carries its own inset.
 *
 * `narrow` is for screens with too little to fill the panel - a couple of
 * cards, one form. Their body sits in one centred column of
 * --nxt-page-narrow-w, so every such screen is the same width rather than
 * each stretching its few cards edge to edge. The title bar stays as it is
 * on every other screen.
 */
import React from 'react';

const NxPage = ( { title, actions, head, narrow = false, bodyClass = '', children } ) => (
	<div className={ `nxp-flex nxp-flex-col nxt_page${ narrow ? ' nxt_page--narrow' : '' }` }>
		<div className="nxt_page_head">
			<div className="nxp-section-cover nxp-flex-between nxt_page_titlebar">
				<h3 className="nxp-subheading">{ title }</h3>
				{ actions && <div className="nxt_page_actions">{ actions }</div> }
			</div>
			{ head }
		</div>

		<div className={ `nxt_page_body ${ bodyClass }`.trim() }>{ children }</div>
	</div>
);

/**
 * Three across by default, dropping to two and then one. The same grid on
 * every screen, so a card is the same size wherever it appears.
 *
 * `cols={4}` is for screens whose cards carry no description and are short
 * enough to take a narrower column - the block list, where three left a lot
 * of empty card.
 */
export const NxFeatureGrid = ( { cols = 3, className = '', children } ) => (
	<div className={ `nxt_feature_grid${ 4 === cols ? ' nxt_feature_grid--4' : '' } ${ className }`.trim() }>{ children }</div>
);

/** A titled run of cards, for screens whose features fall into groups. */
export const NxSection = ( { title, description, actions, children } ) => (
	<section className="nxt_section">
		{ ( title || actions ) &&
			<div className="nxt_section__head">
				<div className="nxt_section__heading">
					{ title && <h4 className="nxt_section__title">{ title }</h4> }
					{ description && <p className="nxt_section__desc">{ description }</p> }
				</div>
				{ actions && <div className="nxt_section__actions">{ actions }</div> }
			</div>
		}
		{ children }
	</section>
);

export default NxPage;
