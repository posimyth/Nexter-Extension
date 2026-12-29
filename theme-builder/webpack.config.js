// Import the default Webpack configuration from WordPress scripts
const defaults = require('@wordpress/scripts/config/webpack.config');
const webpack = require('webpack');
const path = require('path');

/* The dashboard's shared components, imported by name so this source is the
   same in Nexter Extension and Nexter Blocks, which keep it in different folders. */

module.exports = {
  ...defaults,
  // Admin-only single bundles; the 244 KiB web-performance hint does not apply.
  performance: { hints: false },
  resolve: {
    ...defaults.resolve,
    alias: {
      ...(defaults.resolve && defaults.resolve.alias),
      'nxt-dashboard': path.resolve(__dirname, '../dashboard/src'),
    },
  },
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
            presets: ['@babel/preset-env', '@babel/preset-react'],
          },
        },
      }
    ],
  },
  /* resolve: {
    ...defaults.resolve,
    extensions: ['.js', '.jsx'],  // Allow resolving .js and .jsx extensions
    fallback: {
      process: require.resolve('process/browser'),  // Polyfill for `process`
    },
  }, */
};