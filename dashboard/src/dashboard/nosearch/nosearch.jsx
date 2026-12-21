import React from 'react';
import { __ } from '@wordpress/i18n';
import { Container, EmptyState, Typography, Button } from 'nexter-ui-component';

const NoResultsIcon = () => (
    <svg width="28" height="27" viewBox="0 0 28 27" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M13.995 0C21.2523 0 27.1379 5.88553 27.1379 13.1429C27.1379 20.4002 21.2523 26.2857 13.995 26.2857C6.73768 26.2857 0.852142 20.4002 0.852142 13.1429C0.852142 5.88553 6.73768 0 13.995 0ZM12.587 14.2738V7.50935C12.587 6.73386 13.2195 6.10131 13.995 6.10131C14.7705 6.10131 15.403 6.73974 15.403 7.50935V14.2738C15.403 15.0434 14.7705 15.6819 13.995 15.6819C13.2195 15.6819 12.587 15.0493 12.587 14.2738ZM13.9889 17.192C14.8702 17.192 15.5849 17.9068 15.5849 18.7879C15.5849 19.6692 14.8702 20.3839 13.9889 20.3839C13.1078 20.3839 12.393 19.6692 12.393 18.7879C12.393 17.9068 13.1078 17.192 13.9889 17.192Z"
            fill="#FF5A6E"
        />
    </svg>
);

const BlocksLibraryIcon = ({ uid }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="33" height="32" fill="none" aria-hidden="true">
        <circle cx="16.665" cy="16" r="15.68" fill="#fff" stroke={`url(#bl-a-${uid})`} strokeWidth=".64" />
        <path
            fill={`url(#bl-b-${uid})`}
            fillRule="evenodd"
            d="M18.263 9.334c-.737 0-1.334.596-1.334 1.333V14c0 .736.597 1.334 1.334 1.334h3.333c.736 0 1.333-.598 1.333-1.334v-3.333c0-.737-.597-1.333-1.333-1.333h-3.333Zm0 1.333h3.333V14h-3.333v-3.333ZM10.93 12a1.334 1.334 0 0 0-1.334 1.333v8a1.333 1.333 0 0 0 1.334 1.334h8a1.333 1.333 0 0 0 1.333-1.334V18a1.333 1.333 0 0 0-1.333-1.333h-3.334v-3.334A1.333 1.333 0 0 0 14.263 12H10.93Zm0 9.333V18h3.333v3.333H10.93Zm0-4.666h3.333v-3.334H10.93v3.334Zm4.666 4.666V18h3.334v3.333h-3.334Z"
            clipRule="evenodd"
        />
        <defs>
            <linearGradient id={`bl-a-${uid}`} x1="16.665" x2="16.665" y1="0" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
            <linearGradient id={`bl-b-${uid}`} x1="16.263" x2="16.263" y1="9.334" y2="22.667" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
        </defs>
    </svg>
);

const DeveloperBlockIcon = ({ uid }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" fill="none" aria-hidden="true">
        <circle cx="15.995" cy="16" r="15.68" fill="#fff" stroke={`url(#dev-a-${uid})`} strokeWidth=".64" />
        <path
            fill={`url(#dev-b-${uid})`}
            fillRule="evenodd"
            d="M17.488 10.02c.357.09.575.451.485.809l-2.666 10.666a.667.667 0 1 1-1.294-.323l2.667-10.667a.667.667 0 0 1 .808-.485Zm-4.357 2.842c.26.26.26.682 0 .943L10.936 16l2.195 2.195a.667.667 0 0 1-.943.943l-2.666-2.666a.667.667 0 0 1 0-.943l2.666-2.667c.26-.26.683-.26.943 0Zm5.724 0c.26-.26.683-.26.943 0l2.667 2.667a.667.667 0 0 1 0 .943l-2.667 2.666a.667.667 0 1 1-.943-.943L21.05 16l-2.195-2.195a.667.667 0 0 1 0-.943Z"
            clipRule="evenodd"
        />
        <defs>
            <linearGradient id={`dev-a-${uid}`} x1="15.995" x2="15.995" y1="0" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
            <linearGradient id={`dev-b-${uid}`} x1="15.993" x2="15.993" y1="10" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
        </defs>
    </svg>
);

const RequestBlockIcon = ({ uid }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="33" height="32" fill="none" aria-hidden="true">
        <circle cx="16.325" cy="16" r="15.68" fill="#fff" stroke={`url(#req-a-${uid})`} strokeWidth=".64" />
        <path stroke={`url(#req-b-${uid})`} strokeWidth=".08" d="M8.365 8.04h15.92v15.92H8.365z" />
        <path
            fill={`url(#req-c-${uid})`}
            d="M12.325 13.056a.29.29 0 0 0 .023.127c.017.04.043.077.077.108a.381.381 0 0 0 .256.096h1.217a.396.396 0 0 0 .392-.335c.133-.877.797-1.516 1.98-1.516 1.012 0 1.938.459 1.938 1.562 0 .848-.551 1.239-1.423 1.832-.993.654-1.78 1.418-1.723 2.657l.004.29a.32.32 0 0 0 .11.233.39.39 0 0 0 .26.096h1.195a.389.389 0 0 0 .261-.098.319.319 0 0 0 .108-.236v-.14c0-.96.403-1.24 1.49-1.987.899-.62 1.835-1.306 1.835-2.749 0-2.02-1.882-2.996-3.943-2.996-1.869 0-3.916.789-4.057 3.056Zm2.297 7.705c0 .712.627 1.239 1.49 1.239.899 0 1.517-.527 1.517-1.24 0-.737-.62-1.256-1.518-1.256-.862 0-1.489.519-1.489 1.257Z"
        />
        <defs>
            <linearGradient id={`req-a-${uid}`} x1="16.325" x2="16.325" y1="0" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
            <linearGradient id={`req-b-${uid}`} x1="16.325" x2="16.325" y1="8" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
            <linearGradient id={`req-c-${uid}`} x1="16.325" x2="16.325" y1="10" y2="22" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6D68FE" />
                <stop offset="1" stopColor="#B446FF" />
            </linearGradient>
        </defs>
    </svg>
);

const cardData = [
    {
        Icon: BlocksLibraryIcon,
        title: __('WordPress Blocks Library from WDesignKit', 'nexter-extension'),
        description: __('Explore our curated selection of pre-built blocks for Gutenberg from the WDesignKit Blocks Library.', 'nexter-extension'),
        buttonLabel: __('View Blocks Library*', 'nexter-extension'),
        buttonLink: 'https://wdesignkit.com/widgets?builder=2',
        note: __('* WDesignKit Plugin Required', 'nexter-extension'),
    },
    {
        Icon: DeveloperBlockIcon,
        title: __('Developer? Create Your Custom Gutenberg Block', 'nexter-extension'),
        description: __('With WDesignKit, you can easily convert your custom code into a Gutenberg block.', 'nexter-extension'),
        buttonLabel: __('View Blocks Library*', 'nexter-extension'),
        buttonLink: 'https://wdesignkit.com/widget-builder/gutenberg-blocks-builder',
        note: __('* WDesignKit Plugin Required', 'nexter-extension'),
    },
    {
        Icon: RequestBlockIcon,
        title: __('Request for Block', 'nexter-extension'),
        description: __('We’re always looking to improve our Block Library. Share your ideas, and we’ll consider adding them based on user demand.', 'nexter-extension'),
        buttonLabel: __('Request Blocks*', 'nexter-extension'),
        buttonLink: 'https://roadmap.nexterwp.com/boards/feature-requests',
        note: '',
    },
];

const NosearchHtml = () => {
    return (
        <Container
            containerType="flex"
            direction="column"
            gap="none"
            className="nxp-bg-default nxp-rounded-md"
            style={{ boxShadow: '0 10px 10px rgba(0, 0, 0, 0.03)' }}
        >
            <EmptyState
                icon={<NoResultsIcon />}
                title={__('Oops, No Blocks Found!!', 'nexter-extension')}
                description={__('Please try searching with an alternative or more common term!', 'nexter-extension')}
                className="nxp-w-full nxp-p-32"
                bodyClassName="nxp-m-0 nxp-mt-4"
            />

            <Container
                containerType="flex"
                direction="row"
                wrap="wrap"
                justify="center"
                align="stretch"
                gap="xl"
                className="nxp-p-20 nxp-w-full"
            >
                {cardData.map((card, index) => {
                    const { Icon } = card;
                    return (
                        <Container
                            key={index}
                            containerType="flex"
                            direction="column"
                            align="center"
                            gap="md"
                            className="nxp-bg-default nxp-p-20 nxp-text-center nxp-flex-1"
                            style={{ minWidth: 220, flex: '1 1 220px' }}
                        >
                            <Icon uid={String(index)} />
                            <Typography variant="h5" as="h5" className="nxp-lh-22">
                                {card.title}
                            </Typography>
                            <Typography variant="sm" color="muted">
                                {card.description}
                            </Typography>
                            <Button href={card.buttonLink} target="_blank" variant="secondary" size="md">
                                {card.buttonLabel}
                            </Button>
                            {card.note ? (
                                <Typography variant="xs" color="muted">
                                    {card.note}
                                </Typography>
                            ) : null}
                        </Container>
                    );
                })}
            </Container>
        </Container>
    );
};

export default NosearchHtml;
