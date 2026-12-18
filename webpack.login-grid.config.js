/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * Bundles src/loginGrid.js, the login page's widget grid (CnWidgetGrid from @conduction/nextcloud-vue
 * in its public host mode), into js/vendor/loginGrid.js. LoginCopyService adds it to the login page
 * only when the page's set or the administrator configured a grid. Gitignored, like the other
 * bundles. nextcloud-vue's built-in widgets are swapped for an empty map: the public host never reads
 * them, and they need a session. No stylesheet of the package is loaded: the grid's few rules live
 * in css/workplace-login.css, so nothing else on the login page changes.
 *
 * Run with `npm run build:login-grid`.
 *
 * @spec openspec/changes/login-widget-grid/design.md#d3-one-bundle-loaded-only-when-there-is-a-grid
 */

const path = require('path')
const webpack = require('webpack')

module.exports = {
	mode: 'production',
	entry: path.join(__dirname, 'src', 'loginGrid.js'),
	output: {
		path: path.join(__dirname, 'js', 'vendor'),
		filename: 'loginGrid.js',
	},
	resolve: {
		alias: {
			[path.join(
				path.dirname(
					require.resolve('@conduction/nextcloud-vue/dist/esm/components/CnWidgetGrid/CnWidgetGrid.vue.js'),
				),
				'builtInWidgets.js',
			)]: path.join(__dirname, 'src', 'loginGrid', 'noBuiltInWidgets.js'),
			'vue-material-design-icons/AlertCircleOutline.vue$': path.join(
				__dirname,
				'src',
				'icons',
				'AlertCircleOutline.js',
			),
		},
	},
	plugins: [
		new webpack.DefinePlugin({
			__VUE_OPTIONS_API__: 'true',
			__VUE_PROD_DEVTOOLS__: 'false',
			__VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
		}),
	],
	performance: {
		hints: false,
	},
}
