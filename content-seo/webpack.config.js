// Import the default Webpack configuration from WordPress scripts
const path    = require( 'path' );
const defaults = require( '@wordpress/scripts/config/webpack.config' );

const existingExternals = defaults.externals || {};
const externals = typeof existingExternals === 'object' && ! Array.isArray( existingExternals )
	? {
		...existingExternals,
		react:             'React',
		'react-dom':       'ReactDOM',
		'react-dom/client': 'ReactDOM',
	}
	: existingExternals;

module.exports = {
	...defaults,
	// Admin-only single bundles; the 244 KiB web-performance hint does not apply.
	performance: { hints: false },
	externals,
	module: {
		...defaults.module,
		rules: [
			...defaults.module.rules,
			{
				// Rule to transpile JavaScript and JSX files with Babel
				test: /\.(js|jsx)$/,
				exclude: /node_modules/,
				use: {
					loader: 'babel-loader',
					options: {
						presets: [ '@babel/preset-env', '@babel/preset-react' ],
					},
				},
			},
		],
	},
	resolve: {
		...( defaults.resolve || {} ),
		alias: {
			...( defaults.resolve?.alias || {} ),
			// Point directly to dist/ so webpack can process it.
			// The package exports field maps "./index.css" → "./dist/index.css" but
			// @wordpress/scripts webpack does not always honour exports for CSS.
			'nexter-ui-component/index.css': path.resolve(
				__dirname,
				'node_modules/nexter-ui-component/dist/index.css'
			),
		},
	},
};
