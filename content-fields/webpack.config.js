// Standalone build for ?page=nxt_content_types; the dashboard bundles this same source.
const path = require('path');

/* Built with the dashboard's toolchain: src imports nxt-dashboard/* and the shared
   packages resolve from dashboard/node_modules, so both builds bundle the same copies. */
const dash = path.resolve(__dirname, '../dashboard');
const defaults = require(path.join(dash, 'node_modules/@wordpress/scripts/config/webpack.config'));
const shared = (name) => path.join(dash, 'node_modules', name);

module.exports = {
  ...defaults,
  // Admin-only single bundles; the 244 KiB web-performance hint does not apply.
  performance: { hints: false },
  resolve: {
    ...defaults.resolve,
    modules: ['node_modules', path.join(dash, 'node_modules')],
    alias: {
      ...(defaults.resolve && defaults.resolve.alias),
      'react-router-dom$': shared('react-router-dom'),
      'react-router$': shared('react-router'),
      'nexter-ui-component$': shared('nexter-ui-component'),
      'react-toastify$': shared('react-toastify'),
      'nxt-dashboard': path.join(dash, 'src'),
    },
  },
};
