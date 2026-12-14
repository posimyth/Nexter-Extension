import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { VerticalNavigationMenu } from 'nexter-ui-component';
import {
    ancestorGroupKeys,
    BLOCKS_SETTINGS_PATHS,
    buildBlocksSettingsMenu,
    buildNavMenuItems,
    buildThemeBuilderMenu,
    createExactIsActive,
    createNavigationMenuConfig,
    createNavIsActive,
    pathnameToActiveKey,
} from './navMenuConfig';
import { buildSeoMenu, createSeoIsActive } from '../seo/seo-routes';
import { isSeoActive } from '../seo/seo-state';
import ExtensionInstallPopup from '../extension_install_pop/ext_install_pop';
import BlocksInstallPopup from '../extension_install_pop/blocks_install_pop';

const adminUrl = nxtext_ajax_object?.adminUrl || '';

/* Which sidebar groups were open, kept for the browser tab across full page
   loads (Theme Builder and Code Snippets are separate admin pages). */
const OPEN_GROUPS_KEY = 'nxt_nav_open_groups';

/* Nexter Blocks starts open; once the user has opened or closed anything,
   their choice is what is remembered, so closing it keeps it closed. */
const DEFAULT_OPEN_GROUPS = ['grp-blocks'];

const readOpenGroups = () => {
    try {
        const raw = window.sessionStorage.getItem(OPEN_GROUPS_KEY);
        if (null === raw) return DEFAULT_OPEN_GROUPS;
        const saved = JSON.parse(raw);
        return Array.isArray(saved) ? saved.filter((k) => 'string' === typeof k) : DEFAULT_OPEN_GROUPS;
    } catch (e) {
        return DEFAULT_OPEN_GROUPS;
    }
};

const NavBox = () => {
    const location = useLocation();

    const dashData = nxtext_ajax_object?.dashData || {};
    const isPro = !!(nxtext_ajax_object.pro || nxtext_ajax_object.tpgb_pro);
    const whiteLabel = dashData?.whiteLabel || {};
    const whiteLabelData = dashData?.whiteLabelData || {};
    const keyStatus =
        dashData?.keyActmsg?.status || dashData?.tpgb_keyActmsg?.status || '';

    const handleThemeBuilderClick = useCallback(() => {
        window.location.href =
            nxtext_ajax_object.themebuilderStatus == '1' ||
            nxtext_ajax_object.themebuilderStatus == undefined
                ? `${adminUrl}admin.php?page=nxt_builder`
                : `${adminUrl}edit.php?post_type=nxt_builder`;
    }, []);

    const handleCodeSnippetsClick = useCallback(() => {
        window.location.href = `${adminUrl}admin.php?page=nxt_code_snippets`;
    }, []);

    const handlers = useMemo(
        () => ({
            handleThemeBuilderClick,
            handleCodeSnippetsClick,
        }),
        [handleThemeBuilderClick, handleCodeSnippetsClick]
    );

    const config = useMemo(
        () =>
            createNavigationMenuConfig({
                dashData,
                isPro,
                whiteLabel,
                whiteLabelData,
                keyStatus,
                handlers,
            }),
        [dashData, isPro, whiteLabel, whiteLabelData, keyStatus, handlers]
    );

    /* Two sections swap the main menu for their own: SEO (only once the
       module is on - with it off, /seo is the card that turns it on) and
       Nexter Blocks' Settings. Their screens are then one click away rather
       than buried a level down, and "Main menu" leads back. */
    const pathname = location.pathname;
    const seoMode = pathname.startsWith('/seo') && isSeoActive();
    const settingsMode = !seoMode && !!dashData?.tpgbinstall && BLOCKS_SETTINGS_PATHS.includes(pathname);
    const tbMode = /^\/theme-builder(\/|$)/.test(pathname);
    const mode = seoMode ? 'seo' : (settingsMode ? 'settings' : (tbMode ? 'themebuilder' : 'main'));

    /* Theme Builder's counts come from its screen, which owns the template
       list; kept on window so the menu has them again after a page change. */
    const [tbCounts, setTbCounts] = useState(() => window.__nxtTbCounts || null);
    useEffect(() => {
        const onCounts = (e) => setTbCounts(e.detail || null);
        window.addEventListener('nxt-tb-counts', onCounts);
        return () => window.removeEventListener('nxt-tb-counts', onCounts);
    }, []);

    /* Seen from the main menu, every settings screen is its Settings row. */
    const mainPath = BLOCKS_SETTINGS_PATHS.includes(pathname) ? '/blocks-settings' : pathname;

    const menuFor = useCallback(
        (m) => {
            if ('seo' === m) return buildSeoMenu();
            if ('settings' === m) return buildBlocksSettingsMenu();
            if ('themebuilder' === m) return buildThemeBuilderMenu(tbCounts);
            return config.menuItems;
        },
        [config.menuItems, tbCounts]
    );
    const activeKeyFor = useCallback(
        (m, items) => ('seo' === m || 'themebuilder' === m
            /* The pathname, not a key: the menu re-runs its "open the group
               that holds the current page" step whenever this changes. */
            ? pathname
            : pathnameToActiveKey('main' === m ? mainPath : pathname, items)),
        [pathname, mainPath]
    );
    const isActiveFor = useCallback(
        (m) => {
            if ('seo' === m) return createSeoIsActive(pathname);
            if ('themebuilder' === m) return createExactIsActive(pathname);
            return createNavIsActive('main' === m ? mainPath : pathname);
        },
        [pathname, mainPath]
    );

    const menuItems = useMemo(() => menuFor(mode), [menuFor, mode]);
    const activeKey = useMemo(() => activeKeyFor(mode, menuItems), [activeKeyFor, mode, menuItems]);
    const isActive = useMemo(() => isActiveFor(mode), [isActiveFor, mode]);

    /* Which main-menu groups are open. Held here rather than in the menu so
       the group holding the current page opens on load and whenever the page
       changes, and stays as the user left it after a drill-in. */
    const [openGroups, setOpenGroups] = useState(
        () => new Set([...readOpenGroups(), ...(ancestorGroupKeys(config.menuItems, mainPath) || [])])
    );

    /* Remembered for the tab, so leaving for Theme Builder or the snippets
       page and coming back finds the menu as it was left. */
    useEffect(() => {
        try {
            window.sessionStorage.setItem(OPEN_GROUPS_KEY, JSON.stringify([...openGroups]));
        } catch (e) { /* storage unavailable: the menu still works, it just forgets */ }
    }, [openGroups]);

    useEffect(() => {
        const path = ancestorGroupKeys(config.menuItems, mainPath);
        if (!path || path.every((k) => openGroups.has(k))) return;
        setOpenGroups((prev) => new Set([...prev, ...path]));
    }, [mainPath, config.menuItems]); // eslint-disable-line react-hooks/exhaustive-deps

    /* Entering or leaving a section menu pushes one menu off as the other
       slides in, the way a settings menu opens from a sidebar: forward goes
       right-to-left, back left-to-right. The outgoing menu is kept for the
       length of the slide as an inert copy laid over the live one; only the
       lists move, the logo strip above them is the same in both. Decided
       during render, so the copy is there in the same frame the live menu
       swaps. */
    const [shownMode, setShownMode] = useState(mode);
    const [leaving, setLeaving] = useState(null);

    if (shownMode !== mode) {
        setShownMode(mode);
        setLeaving({ mode: shownMode, dir: 'main' === mode ? 'back' : 'forward', id: Date.now() });
    }

    useEffect(() => {
        if (!leaving) return undefined;
        /* Matches --nxt-panel-dur, with room for the last frame. */
        const t = setTimeout(() => setLeaving(null), 340);
        return () => clearTimeout(t);
    }, [leaving]);

    /* The outgoing menu shows where you are heading, so the item you clicked
       stays highlighted as it slides away. */
    const ghost = useMemo(() => {
        if (!leaving) return null;
        const items = menuFor(leaving.mode);
        return { items, activeKey: activeKeyFor(leaving.mode, items), isActive: isActiveFor(leaving.mode) };
    }, [leaving, menuFor, activeKeyFor, isActiveFor]);

    const handleNavChange = useCallback(() => {
        /* Router Link handles `to` navigation; onClick-only items use item.onClick */
    }, []);

    /* An item of a product that is not installed is locked: the menu package leaves it
       dead. As in the old dashboard, clicking it offers to install the Extension. The
       lock is read off the row (the package marks it disabled) in the capture phase,
       so it is caught before the package swallows the click. */
    const [installPopup, setInstallPopup] = useState(false);
    const [blocksPopup, setBlocksPopup] = useState(false);
    const onLockedClick = useCallback((e) => {
        /* The package gives a disabled link pointer-events: none, so a real click lands on the
           row around it (.nxp-nav__item-wrap), not on the link: look for the link inside. */
        const wrap = e.target.closest && e.target.closest('.nxp-nav__item-wrap');
        /* Only the wrapper's own row: a group's wrapper also holds its children, and a locked child
           must not turn a click on the group header into a locked click (no toggle, a popup). */
        const row = e.target.closest('.nxp-nav__link--disabled') || (wrap && wrap.querySelector(':scope > .nxp-nav__link--disabled'));
        if (!row) return;
        e.preventDefault();
        e.stopPropagation();
        /* Which product is locked: the one that is not installed. With both missing the
           Extension is offered, as before. */
        const blocksMissing = !dashData?.tpgbinstall;
        const extMissing = !dashData?.extensioninstall;
        if (blocksMissing && !extMissing) setBlocksPopup(true);
        else setInstallPopup(true);
    }, [dashData]);

    return (
        <div className={'nxtext_navigation_cover' + (leaving ? ` nxt_nav_stage is-${leaving.dir}` : '')} onClickCapture={onLockedClick}>
            <VerticalNavigationMenu
                className="nxp-nav--dashboard"
                key={mode}
                menuItems={menuItems}
                openGroups={'main' === mode ? openGroups : undefined}
                onOpenGroupsChange={'main' === mode ? setOpenGroups : undefined}
                activeKey={activeKey}
                onChange={handleNavChange}
                linkComponent={Link}
                isActive={isActive}
                logo={config.logo}
                headerBadge={config.headerBadge}
                footer={config.footer}
            />

            {leaving && ghost &&
                <div className="nxt_nav_ghost" key={leaving.id} aria-hidden="true" inert="">
                    <VerticalNavigationMenu
                        className="nxp-nav--dashboard"
                        menuItems={ghost.items}
                        openGroups={'main' === leaving.mode ? openGroups : undefined}
                        activeKey={ghost.activeKey}
                        onChange={handleNavChange}
                        linkComponent={Link}
                        isActive={ghost.isActive}
                        logo={config.logo}
                        headerBadge={config.headerBadge}
                        footer={config.footer}
                    />
                </div>
            }

            {installPopup &&
                <ExtensionInstallPopup isPopupExtensionInstall={installPopup} setIsPopupExtensionInstall={setInstallPopup} />
            }
            {blocksPopup &&
                <BlocksInstallPopup isPopupBlocksInstall={blocksPopup} setIsPopupBlocksInstall={setBlocksPopup} />
            }
        </div>
    );
};

export default React.memo(NavBox);
