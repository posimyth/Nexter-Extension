import React, { useState, useEffect, useMemo } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { nxtdash_fetch_api } from '../../apicall';
import NxPage, { NxFeatureGrid, NxSection } from '../../components/nx-page';
import NxFeatureCard from '../../components/nx-feature-card';
import Modal from '../../components/nx-modal-panel';
import NxSwitch from '../../components/nx-switch';
import { NxPanelGroup, NxPanelRow, NxPanelFooter } from '../../components/nx-panel';
import { NxToasts, useNxToasts } from '../../components/nx-toast';
import { NxIcon } from '../../components/nx-ui-icons';
import { Alert, Badge, Segmented, Spinner } from '../../components/nx-controls';
import './ai_access.scss';

const TAG_BADGE = { read: 'success', undoable: 'primary', 'no-undo': 'danger' };

const PRESET_ICON = { closed: NxIcon.lock, reads: NxIcon.eye, reversible: NxIcon.refresh, open: NxIcon.power };

const GROUP_ICON = {
    'content-types': NxIcon.grid, 'field-groups': NxIcon.list, 'field-values': NxIcon.edit, model: NxIcon.sparkle,
    snippets: NxIcon.code, templates: NxIcon.file, settings: NxIcon.settings, images: NxIcon.image,
    extensions: NxIcon.power, activity: NxIcon.clock, guidance: NxIcon.info,
};

// Mirrors nexter_ext_mcp_preset_allows(): what a preset opens before any override.
const presetAllows = ( preset, ability ) => {
    if ( 'closed' === preset ) {
        return false;
    }
    if ( 'open' === preset ) {
        return true;
    }
    if ( 'read' === ability.tag ) {
        return true;
    }
    return 'reversible' === preset && ability.reversible;
};

const post = ( action, fields = {} ) => {
    const formData = new FormData();
    formData.append( 'action', action );
    formData.append( 'nexter_nonce', nxtext_ajax_object.ajax_nonce );
    Object.keys( fields ).forEach( ( k ) => formData.append( k, fields[ k ] ) );
    return nxtdash_fetch_api( formData );
};

const AI_Access = () => {
    const toasts = useNxToasts();
    const [ data, setData ] = useState( null );
    const [ preset, setPreset ] = useState( 'reads' );
    const [ open, setOpen ] = useState( {} );
    const [ panel, setPanel ] = useState( null );
    const [ draft, setDraft ] = useState( {} );
    const [ filter, setFilter ] = useState( 'all' );
    const [ saving, setSaving ] = useState( false );
    const [ error, setError ] = useState( '' );

    useEffect( () => {
        post( 'nexter_ai_access_get' ).then( ( res ) => {
            if ( ! res?.success ) {
                setError( res?.data?.content || res?.data?.message || __( 'Could not load AI access settings.', 'nexter-extension' ) );
                return;
            }
            setData( res.data );
            setPreset( res.data.preset );
            const map = {};
            ( res.data.abilities || [] ).forEach( ( a ) => { map[ a.name ] = !! a.open; } );
            setOpen( map );
        } ).catch( () => setError( __( 'Could not load AI access settings.', 'nexter-extension' ) ) );
    }, [] );

    const abilities = data?.abilities || [];

    const save = async ( nextPreset, nextOpen ) => {
        setSaving( true );
        try {
            const names = abilities.filter( ( a ) => nextOpen[ a.name ] ).map( ( a ) => a.name );
            const res = await post( 'nexter_ai_access_save', { preset: nextPreset, open: JSON.stringify( names ) } );
            if ( res?.success ) {
                setPreset( nextPreset );
                setOpen( nextOpen );
                toasts.push( { tone: 'success', title: __( 'AI access saved', 'nexter-extension' ) } );
                return true;
            }
            toasts.push( { tone: 'error', title: res?.data?.content || res?.data?.message || __( 'Could not save AI access.', 'nexter-extension' ) } );
        } catch ( e ) {
            toasts.push( { tone: 'error', title: __( 'Could not save AI access.', 'nexter-extension' ) } );
        } finally {
            setSaving( false );
        }
        return false;
    };

    // Choosing a level saves at once and resets every switch to that level's default.
    const choosePreset = ( key ) => {
        const map = {};
        abilities.forEach( ( a ) => { map[ a.name ] = presetAllows( key, a ); } );
        save( key, map );
    };

    const openPanel = ( group ) => {
        setDraft( { ...open } );
        setFilter( 'all' );
        setPanel( group );
    };

    const savePanel = async () => {
        if ( await save( preset, draft ) ) {
            setPanel( null );
        }
    };

    const groups = useMemo( () => ( data?.groups || [] ).map( ( g ) => {
        const items = abilities.filter( ( a ) => a.group === g.key );
        return {
            ...g,
            items,
            openCount: items.filter( ( a ) => open[ a.name ] ).length,
            openWrites: items.filter( ( a ) => 'read' !== a.tag && open[ a.name ] ).length,
        };
    } ), [ data, open ] );

    const openCount = abilities.filter( ( a ) => open[ a.name ] ).length;
    const openWrites = abilities.filter( ( a ) => 'read' !== a.tag && open[ a.name ] ).length;

    if ( error ) {
        return <NxPage title={ __( 'AI Access', 'nexter-extension' ) }><Alert variant="error">{ error }</Alert></NxPage>;
    }
    if ( ! data ) {
        return <NxPage title={ __( 'AI Access', 'nexter-extension' ) }><Spinner /></NxPage>;
    }

    const panelItems = panel ? abilities.filter( ( a ) => a.group === panel.key && ( 'all' === filter || a.tag === filter ) ) : [];

    return (
        <NxPage title={ __( 'AI Access', 'nexter-extension' ) }>
            <div className="nxt-ai-access">
                { ! data.adapter &&
                    <Alert variant="warning">
                        { __( 'No MCP adapter is active on this site, so no assistant can connect yet. These settings apply once one is installed.', 'nexter-extension' ) }
                    </Alert>
                }

                <NxSection
                    title={ __( 'Access level', 'nexter-extension' ) }
                    description={ __( 'Choose what an AI assistant connected over MCP may do on this site.', 'nexter-extension' ) }
                >
                    <NxFeatureGrid className="nxt-ai-access__levels">
                        { ( data.presets || [] ).map( ( p ) => {
                            const active = p.key === preset;
                            const Icon = PRESET_ICON[ p.key ] || NxIcon.settings;
                            return (
                                <NxFeatureCard
                                    key={ p.key }
                                    icon={ <Icon size={ 24 } /> }
                                    title={ p.label }
                                    description={ p.description }
                                    hideSwitch
                                    topEnd={ active ? <Badge variant="success">{ __( 'Active', 'nexter-extension' ) }</Badge> : null }
                                    isEnabled={ ! active && ! saving }
                                    settingsLabel={ active ? __( 'Current level', 'nexter-extension' ) : __( 'Use this level', 'nexter-extension' ) }
                                    onSettingsClick={ () => choosePreset( p.key ) }
                                />
                            );
                        } ) }
                    </NxFeatureGrid>
                </NxSection>

                <NxSection
                    title={ __( 'Abilities', 'nexter-extension' ) }
                    description={ sprintf(
                        /* translators: 1: open abilities, 2: total abilities, 3: open writes */
                        __( '%1$d of %2$d open, %3$d of them writes. Manage a group to switch single abilities on or off.', 'nexter-extension' ),
                        openCount, abilities.length, openWrites
                    ) }
                >
                    <NxFeatureGrid>
                        { groups.map( ( g ) => {
                            const Icon = GROUP_ICON[ g.key ] || NxIcon.settings;
                            return (
                                <NxFeatureCard
                                    key={ g.key }
                                    icon={ <Icon size={ 24 } /> }
                                    title={ g.label }
                                    description={ sprintf(
                                        /* translators: 1: open abilities, 2: abilities in group, 3: open writes */
                                        __( '%1$d of %2$d abilities open, %3$d of them writes.', 'nexter-extension' ),
                                        g.openCount, g.items.length, g.openWrites
                                    ) }
                                    hideSwitch
                                    topEnd={ <Badge variant={ g.openCount ? 'primary' : 'default' }>{ g.openCount + '/' + g.items.length }</Badge> }
                                    isEnabled
                                    settingsLabel={ __( 'Manage', 'nexter-extension' ) }
                                    onSettingsClick={ () => openPanel( g ) }
                                />
                            );
                        } ) }
                    </NxFeatureGrid>
                </NxSection>
            </div>

            { panel &&
                <Modal
                    open={ !! panel }
                    title={ panel.label }
                    byline={ __( 'Switch an ability on or off to override the access level.', 'nexter-extension' ) }
                    onClose={ () => setPanel( null ) }
                    footer={ <NxPanelFooter onSave={ savePanel } saving={ saving } disabled={ saving } saveLabel={ __( 'Save', 'nexter-extension' ) } /> }
                >
                    <div className="nxt_panel_stack">
                        <Segmented
                            value={ filter }
                            onChange={ setFilter }
                            options={ [
                                { value: 'all', label: __( 'All', 'nexter-extension' ) },
                                { value: 'read', label: __( 'Read', 'nexter-extension' ) },
                                { value: 'undoable', label: __( 'Undoable', 'nexter-extension' ) },
                                { value: 'no-undo', label: __( 'No undo', 'nexter-extension' ) },
                            ] }
                        />
                        <NxPanelGroup>
                            { panelItems.length ? panelItems.map( ( a ) => (
                                <NxPanelRow
                                    key={ a.name }
                                    label={ <>{ a.label } <Badge variant={ TAG_BADGE[ a.tag ] }>{ a.kind }</Badge></> }
                                    description={ a.description }
                                    control={
                                        <NxSwitch
                                            checked={ !! draft[ a.name ] }
                                            label={ a.label }
                                            onChange={ ( v ) => setDraft( ( prev ) => ( { ...prev, [ a.name ]: v } ) ) }
                                        />
                                    }
                                />
                            ) ) : <p className="nxt-ai-access__empty">{ __( 'No abilities of this kind in this group.', 'nexter-extension' ) }</p> }
                        </NxPanelGroup>
                    </div>
                </Modal>
            }
            <NxToasts items={ toasts.items } dismiss={ toasts.dismiss } />
        </NxPage>
    );
};

export default AI_Access;
