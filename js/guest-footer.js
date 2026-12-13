/**
 * The footer line of the guest pages in the light workplace.
 *
 * Nextcloud's footer joins the organisation's name and the slogan with a
 * dash ("Conduction – Demo-omgeving"). The boards, and the language rules of
 * the sets drawn with them, join them with a middle dot
 * ("Conduction · werkplek op Nextcloud"), as the login page's own footer
 * line does. This script swaps that one separator, after the name's link,
 * and leaves every other word and Nextcloud's legal links as they are.
 *
 * Loaded on the login page and every guest page (403, 404, 500,
 * maintenance, the password reset) while the layout is light
 * (LoginCopyService::injectGuestFooter()). Text only, never markup.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
;(function thematiqGuestFooterInit() {
	var DASH = /^\s*[–—-]\s*/

	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', thematiqGuestFooterMain)
	} else {
		thematiqGuestFooterMain()
	}

	/**
	 * Swap the dash after the name's link for a middle dot.
	 *
	 * @return {void}
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	function thematiqGuestFooterMain() {
		var name = document.querySelector('footer.guest-box p.info a.entity-name')
		var node = name ? name.nextSibling : null
		if (node === null || node.nodeType !== 3 || !DASH.test(node.nodeValue)) {
			return
		}
		node.nodeValue = node.nodeValue.replace(DASH, ' · ')
	}
})()
