#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Conduction B.V.
# SPDX-License-Identifier: EUPL-1.2
#
# Seeds what the TqEigenSets and TqLettertypen boards draw a dialog over, so
# their rows in admin-boards.tsv have a row to open Delete on. Run it against a
# disposable instance; it writes, compdiff itself never does.
#
#   seed.sh          the Zuiddrecht set active, an own token set
#                    "Zuiddrecht koningsdag" (TqEigenSets), and two planned
#                    switches to own sets (TqWissels), three own tokens and
#                    two deprecations (TqEigenTokens), and the gallery, daily
#                    token check, custom CSS and assistant mark switched on
#                    (TqGalerij, TqEigenCss, TqAiAssistent), and the email
#                    template (TqEmailDocumenten), and four groups mapped to a
#                    set, two delegated to the subadmin Anouk Bakker (TqGroepen,
#                    TqPersoonlijk). Run before runall.sh.
#   seed.sh font     an uploaded font "Zuiddrecht Text" (TqLettertypen). An
#                    uploaded font becomes the body face of EVERY page, so it
#                    skews every other board: measure TqLettertypen on its own.
#   seed.sh unfont   removes that font again.
#
# The font file is a bundled WOFF2 under another name.
#
# Usage: BASE=http://localhost:8095 NC_USER=admin NC_PASS=admin tests/compdiff/seed.sh [font|unfont]
set -euo pipefail
BASE=${BASE:-http://localhost:8080}
NC_USER=${NC_USER:-admin}
NC_PASS=${NC_PASS:-admin}
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
api() { curl -sS -u "$NC_USER:$NC_PASS" -H 'OCS-APIRequest: true' "$@"; echo; }

case "${1:-}" in
font)
	api -F 'name=Zuiddrecht Text' -F 'role=body' \
		-F "font=@$DIR/css/systems/lasuite/fonts/marianne/Marianne-Bold.woff2;type=font/woff2;filename=ZuiddrechtText.woff2" \
		"$BASE/index.php/apps/thematiq/settings/fonts/upload"
	;;
unfont)
	api -X DELETE "$BASE/index.php/apps/thematiq/settings/fonts/custom-zuiddrecht-text"
	;;
*)
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokenset" -d 'tokenSet=zuiddrecht'
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/from-colours" \
		--data-urlencode 'name=Zuiddrecht koningsdag' \
		--data-urlencode 'primary=#E17000' \
		--data-urlencode 'background=#FFFFFF' \
		--data-urlencode 'action=#1E7A3C'
	# TqWissels draws planned switches in its table; without them the empty
	# row is measured. A second own set to switch to, then two switches, only
	# when none is planned yet so a second run adds no duplicates.
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/from-colours" \
		--data-urlencode 'name=Zuiddrecht elections' \
		--data-urlencode 'primary=#3669A5' \
		--data-urlencode 'background=#FFFFFF' \
		--data-urlencode 'action=#234A78'
	if ! api "$BASE/index.php/apps/thematiq/settings/scheduled-switches" | grep -q '"status":"planned"'; then
		api -X POST "$BASE/index.php/apps/thematiq/settings/scheduled-switches" \
			--data-urlencode 'tokenSet=custom-zuiddrecht-elections' \
			--data-urlencode 'startAt=2027-03-02T07:00' \
			--data-urlencode 'endAt=2027-03-19T23:59'
		api -X POST "$BASE/index.php/apps/thematiq/settings/scheduled-switches" \
			--data-urlencode 'tokenSet=custom-zuiddrecht-koningsdag' \
			--data-urlencode 'startAt=2027-04-26T18:00' \
			--data-urlencode 'endAt=2027-04-28T08:00'
	fi
	# TqEigenTokens draws three own tokens and two deprecations. A second run
	# is refused per token as a duplicate and changes nothing.
	own() { api -X POST "$BASE/index.php/apps/thematiq/settings/tokens/own" "$@"; }
	own --data-urlencode 'slug=brand-accent' --data-urlencode 'label=Brand accent' \
		--data-urlencode 'type=color' --data-urlencode 'value=#CC0000' --data-urlencode 'darkValue=#F43535' \
		--data-urlencode 'description=Red stripe in the top bar and on folders'
	own --data-urlencode 'slug=campaign-surface' --data-urlencode 'label=Campaign panel' \
		--data-urlencode 'type=color' --data-urlencode 'value=#FFF4DE' \
		--data-urlencode 'description=Campaign banner background'
	own --data-urlencode 'slug=hero-transition' --data-urlencode 'label=Header image transition' \
		--data-urlencode 'type=duration' --data-urlencode 'value=240ms' \
		--data-urlencode 'description=How fast the header image on the website changes'
	deprecate() { api -X POST "$BASE/index.php/apps/thematiq/settings/tokens/deprecations" "$@"; }
	deprecate --data-urlencode 'token=--nldesign-org-header-stripe' --data-urlencode 'severity=warning' \
		--data-urlencode 'replacement=--nldesign-org-brand-accent' --data-urlencode 'removalDate=2027-01-01' \
		--data-urlencode 'message=Use the brand accent, the stripe no longer gets its own colour.'
	deprecate --data-urlencode 'token=--nldesign-color-legacy-link' --data-urlencode 'severity=info' \
		--data-urlencode 'replacement=--color-primary-element' \
		--data-urlencode 'message=Links follow the Nextcloud primary colour.'
	# TqGalerij, TqEigenCss and TqAiAssistent draw their switches on.
	json() { api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/thematiq/settings/$1" -d "$2"; }
	json gallery '{"enabled":true}'
	json upstream-freshness '{"enabled":true}'
	json custom-css '{"enabled":true,"css":"/* Campaign banner on the dashboard */\n.zd-banner {\n  border-top: 4px solid var(--nldesign-org-brand-accent);\n  background: var(--nldesign-org-campaign-surface);\n}\n"}'
	json assistant-mark '{"enabled":true,"organisation":"Municipality of Zuiddrecht","logo":""}'
	# TqEmailDocumenten draws the email template on (writes mail_template_class).
	json email-theming '{"enabled":true,"orgName":"Municipality of Zuiddrecht","accessibilityUrl":"","privacyUrl":""}'
	# TqGroepen draws four mapped groups, the first two delegated. TqPersoonlijk is
	# the subadmin of those two: Anouk Bakker, measured with --login groupadmin
	# (COMPDIFF_GROUPADMIN_USER=anouk, COMPDIFF_GROUPADMIN_PASSWORD=$GROUPADMIN_PASS).
	GROUPADMIN_PASS=${GROUPADMIN_PASS:-Zuiddrecht-groepen-2026}
	ocs() { api -X POST "$BASE/ocs/v2.php/cloud/$1?format=json" "${@:2}"; }
	for group in 'woo-informatie|Woo and information' 'jongerenraad|Youth council' \
		'participatie|Participation team' 'toegankelijkheid|Accessibility'; do
		ocs groups --data-urlencode "groupid=${group%%|*}" --data-urlencode "displayname=${group#*|}"
	done
	ocs users --data-urlencode 'userid=anouk' --data-urlencode "password=$GROUPADMIN_PASS" \
		--data-urlencode 'displayName=Anouk Bakker' --data-urlencode 'groups[]=woo-informatie' \
		--data-urlencode 'groups[]=jongerenraad'
	for group in woo-informatie jongerenraad; do
		ocs users/anouk/subadmins --data-urlencode "groupid=$group"
	done
	# The block's endpoints need the delegated setting (Administration privileges).
	api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/settings/settings/authorizedgroups/saveSettings" \
		-d '{"newGroups":[{"gid":"woo-informatie"},{"gid":"jongerenraad"}],"class":"OCA\\Thematiq\\Settings\\GroupHouseStyle"}'
	json group-theming '{"mapping":[
		{"group":"woo-informatie","tokenSet":"zuiddrecht","delegated":true,"allowedTokenSets":["zuiddrecht","hoog-contrast"]},
		{"group":"jongerenraad","tokenSet":"custom-zuiddrecht-elections","delegated":true,"allowedTokenSets":["zuiddrecht","custom-zuiddrecht-elections"]},
		{"group":"participatie","tokenSet":"custom-zuiddrecht-koningsdag"},
		{"group":"toegankelijkheid","tokenSet":"hoog-contrast"}]}'
	;;
esac
