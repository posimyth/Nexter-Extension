import { nxtInstallCall } from '../apicall';
import './install-ext.scss';
import { __ } from '@wordpress/i18n';

const Install_Ext = (props) => {
    const features = [
        'Replace 50+ individual plugins with one modular, performance-focused suite',
        'Secure your site with 2FA, Captcha, and smart login protection',
        'Speed up pages with self-hosted Google Fonts & optimized asset loading',
        'Build headers, footers, singles & archives directly with Theme Builder',
        'Add custom HTML, CSS, JS & PHP safely through Code Snippets'
    ];
    return (
        <section className="nxt-install-ext-sec">
            <div className='nxt-ins-ext-cover'>
                <div className="nxt-ins-ext-inner">
                    <span className="badge">
                        {__('50+ WordPress Extensions', 'nexter-extension')}
                    </span>
                    <h1 className="nxt-ins-heading">
                        {__(
                            'Replace 50+ WordPress Plugins by Enabling Nexter Extension',
                            'nexter-extension'
                        )}
                    </h1>
                    <p className='nxt-ins-desc'>
                        {__(
                            'Skip the hassle of managing dozens of separate plugins. Nexter Extension gives you everything you need in one lightweight, modular package security tools, performance boosters, advanced site controls, and design flexibility without slowing down your site or breaking your workflow.',
                            'nexter-extension'
                        )}
                    </p>
                    <div className="nxt-ins-btns">
                        <button onClick={(e) => nxtInstallCall(e, true,"nexter-extension")} className="ins-btn-primary">
                            {__('Install Nexter Extension', 'nexter-extension')}
                        </button>
                        <a href="https://nexterwp.com/nexter-extension/features/#code%20snippets" rel="noopener noreferrer" target="_blank"  className="ins-btn-outline">
                            {__('Explore All Features', 'nexter-extension')}
                        </a>
                    </div>
                    <ul className="nxt-feature-list">
                        {features.map((f, i) => (
                            <li key={i}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="15" fill="none" viewBox="0 0 14 15"><path fill="#1717cc" d="M6.373.505a7.13 7.13 0 0 0-3.7 1.474c-.535.41-1.228 1.183-1.628 1.813a9.6 9.6 0 0 0-.63 1.29c-.135.367-.28.931-.351 1.367-.085.534-.085 1.547 0 2.081a6.9 6.9 0 0 0 .65 2.04c.361.738.736 1.26 1.34 1.866a6.5 6.5 0 0 0 1.866 1.34 7 7 0 0 0 2.042.649c.534.084 1.548.084 2.083 0a7 7 0 0 0 2.041-.65 6.5 6.5 0 0 0 1.867-1.339 6.5 6.5 0 0 0 1.34-1.865c.241-.49.362-.81.493-1.304C13.96 8.61 14 8.251 14 7.49c0-.762-.041-1.12-.214-1.778a6.3 6.3 0 0 0-.493-1.304 6.5 6.5 0 0 0-1.34-1.865 6.5 6.5 0 0 0-1.867-1.34A6.8 6.8 0 0 0 8.058.56C7.655.497 6.756.467 6.373.505"/><path fill="#fff" d="M10.673 4.482c.137.044.348.249.406.4a.76.76 0 0 1-.017.561c-.088.178-4.599 4.654-4.802 4.766a.66.66 0 0 1-.624-.003c-.116-.06-2.193-1.92-2.547-2.279a.68.68 0 0 1-.205-.506c.005-.414.31-.693.72-.666.1.008.22.033.267.06.074.036 1.458 1.282 1.907 1.712l.129.126 2.05-2.046c1.126-1.123 2.086-2.062 2.135-2.087a.7.7 0 0 1 .58-.038"/></svg>
                                {__(f, 'nexter-extension')}
                            </li>
                        ))}
                    </ul>
                </div>
                <div className="nxt-ins-ext-img">
                    <img
                        src={nxt_code_snippet_data.assets + "images/install-nexter-extension.png"}
                        alt={__('Nexter Extension', 'nexter-extension')}
                    />
                </div>
            </div>
        </section>
    );
};

export default Install_Ext;