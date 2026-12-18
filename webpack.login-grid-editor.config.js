/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * Bundles src/loginGridEditor.js, the admin editor of the login page's widget grid (CnWidgetGrid in
 * its editable GridStack mode), into js/vendor/loginGridEditor.js. templates/settings/admin.php adds
 * it when it is built. Gitignored, like the other bundles. Styles travel in the script: GridStack's
 * own stylesheet from the same installed copy (CnWidgetGrid's note) and the editor's.
 *
 * Run with `npm run build:login-grid-editor`.
 *
 * @spec openspec/changes/login-widget-grid/design.md#d6-editor
 */

const path = require('path')
const webpack = require('webpack')

const loader = path.join(__dirname, 'scripts', 'webpack', 'style-inject-loader.js')

module.exports = {
	mode: 'production',
	entry: path.join(__dirname, 'src', 'loginGridEditor.js'),
	output: {
		path: path.join(__dirname, 'js', 'vendor'),
		filename: 'loginGridEditor.js',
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
	module: {
		rules: [{ test: /\.css$/, use: [{ loader }] }],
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
