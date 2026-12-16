/**
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * Bundles src/loginHexWave.js, the animated hex grid behind the login page (nextcloud-vue's
 * framework-free mountHexWave and its stylesheet, read as text), into js/vendor/loginHexWave.js.
 * LoginCopyService adds it only when the page's set has a `hex_wave` block. Gitignored, like the
 * other bundles. No Vue: the grid is plain DOM and CSS.
 *
 * Run with `npm run build:login-hexwave`.
 *
 * @spec openspec/changes/login-hex-wave/specs/login-hex-wave/spec.md
 */

const path = require('path')

module.exports = {
	mode: 'production',
	entry: path.join(__dirname, 'src', 'loginHexWave.js'),
	output: {
		path: path.join(__dirname, 'js', 'vendor'),
		filename: 'loginHexWave.js',
	},
	module: {
		rules: [
			{
				test: /hex-wave\.css$/,
				type: 'asset/source',
			},
		],
	},
	performance: {
		hints: false,
	},
}
