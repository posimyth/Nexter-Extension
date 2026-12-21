// Import the default Webpack configuration from WordPress scripts
const defaults = require('@wordpress/scripts/config/webpack.config');
const webpack = require('webpack');

const path = require('path');

/* Theme Builder and Code Snippets are bundled into the dashboard too (they open
   inside it). Their source imports these from their own node_modules; the
   dashboard's copies win, so there is one router, one UI kit and one toast
   container - two copies of react-router would each have their own context.
   Exact-match aliases (name$) so subpaths - react-router/dom, a package's
   CSS - still resolve normally. */
const shared = (name) => path.resolve(__dirname, 'node_modules', name);

/* Where the other apps' source lives in this plugin (SEO borrows a few of the
   content SEO app's helpers). The dashboard imports them by these names, so its
   source is the same in Nexter Extension and Nexter Blocks, which keep them in
   different folders. */
const apps = {
  'nxt-dashboard': path.resolve(__dirname, 'src'),
  'nxt-theme-builder': path.resolve(__dirname, '../theme-builder/src'),
  'nxt-code-snippets': path.resolve(__dirname, '../code-snippets/src'),
  'nxt-content-seo': path.resolve(__dirname, '../content-seo/src'),
  'nxt-content-fields': path.resolve(__dirname, '../content-fields/src'),
};

module.exports = {
  ...defaults,
  // Admin-only single bundles; the 244 KiB web-performance hint does not apply.
  performance: { hints: false },
  resolve: {
    ...defaults.resolve,
    /* content-fields has no node_modules of its own, so its bare imports (react-redux,
       @reduxjs/toolkit, @hello-pangea/dnd, react-toastify's CSS subpath) resolve here.
       Appended, not prepended: the apps that DO carry their own copies keep winning with
       them, so adding this cannot change what theme-builder or code-snippets bundle. */
    modules: ['node_modules', path.resolve(__dirname, 'node_modules')],
    alias: {
      ...(defaults.resolve && defaults.resolve.alias),
      'react-router-dom$': shared('react-router-dom'),
      'react-router$': shared('react-router'),
      'nexter-ui-component$': shared('nexter-ui-component'),
      'react-toastify$': shared('react-toastify'),
      ...apps,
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