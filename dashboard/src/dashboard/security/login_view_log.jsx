import { useMemo, useState } from 'react';
import { __, sprintf } from '@wordpress/i18n';
import { NxPanelGroup, NxPanelRow } from '../../components/nx-panel';
import { NxIcon } from '../../components/nx-ui-icons';

const PAGE_SIZE = 8;

/**
 * Failed login attempts, as a list the side panel can hold: a four-column
 * table did not fit 356px. Each attempt is a row - the IP and when, with its
 * username, attempt and lockout counts beneath - searchable and paged.
 */
export default function LoginAttemptTable({ data = [] }) {
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);

    const filteredRows = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) {
            return data;
        }
        return data.filter((row) =>
            Object.values(row).some((value) =>
                String(value ?? '').toLowerCase().includes(query)
            )
        );
    }, [data, search]);

    const totalPages = Math.max(1, Math.ceil(filteredRows.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const pageRows = filteredRows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    return (
        <div className="nxt_panel_stack">
            <div className="nx-inputwrap">
                <span className="nx-inputwrap__icon" aria-hidden="true"><NxIcon.search size={16} /></span>
                <input
                    type="search"
                    className="nx-input"
                    aria-label={__('Search logs', 'nexter-extension')}
                    placeholder={__('Search', 'nexter-extension')}
                    value={search}
                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
            </div>

            <NxPanelGroup
                title={__('View Logs', 'nexter-extension')}
                actions={filteredRows.length > 0 && <span className="nx-hint">{sprintf(
                    /* translators: %d: number of log entries */
                    __('%d entries', 'nexter-extension'),
                    filteredRows.length
                )}</span>}
            >
                {pageRows.length > 0 ? pageRows.map((row, i) => (
                    <NxPanelRow
                        key={`${row.ip_address}-${row.cur_time}-${i}`}
                        label={row.ip_address}
                        description={[
                            row.cur_time,
                            row.username,
                        ].filter(Boolean).join(' · ')}
                        control={
                            <span className="nxt_item_actions">
                                <span className="nx-badge nx-badge--sm" title={__('Attempt', 'nexter-extension')}>{row.attempt}</span>
                                <span className={'nx-badge nx-badge--sm' + (Number(row.lockouts) > 0 ? ' nx-badge--danger' : '')} title={__('Lockouts', 'nexter-extension')}>{row.lockouts}</span>
                            </span>
                        }
                    />
                )) : (
                    <NxPanelRow
                        description={search.trim()
                            ? __('No matching logs found.', 'nexter-extension')
                            : __('There is no data available to view the logs', 'nexter-extension')}
                    />
                )}
            </NxPanelGroup>

            {totalPages > 1 && (
                <div className="nxt_pager">
                    <button type="button" className="nx-iconbtn nx-iconbtn--sm nx-iconbtn--bordered" aria-label={__('Previous page', 'nexter-extension')} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>
                        <NxIcon.chevLeft size={16} />
                    </button>
                    <span className="nx-hint">{sprintf(
                        /* translators: 1: current page, 2: total pages */
                        __('Page %1$d of %2$d', 'nexter-extension'),
                        currentPage,
                        totalPages
                    )}</span>
                    <button type="button" className="nx-iconbtn nx-iconbtn--sm nx-iconbtn--bordered" aria-label={__('Next page', 'nexter-extension')} disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>
                        <NxIcon.chevRight size={16} />
                    </button>
                </div>
            )}
        </div>
    );
}
