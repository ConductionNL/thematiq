#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2026 Conduction B.V.
# SPDX-License-Identifier: EUPL-1.2
#
# Seeds what the TqOwnSets and TqFonts boards draw a dialog over, so
# their rows in admin-boards.tsv have a row to open Delete on. Run it against a
# disposable instance; it writes, compdiff itself never does.
#
#   seed.sh          the Zuiddrecht set active, an own token set
#                    "Zuiddrecht koningsdag" (TqOwnSets), and two planned
#                    switches to own sets (TqSwitches), three own tokens and
#                    two deprecations (TqOwnTokens), and the gallery, daily
#                    token check, custom CSS and assistant mark switched on
#                    (TqGallery, TqOwnCss, TqAiAssistant), the gallery
#                    reading tests/compdiff/gallery/index.json (TqGallery;
#                    GALLERY_INDEX_URL overrides it), and the email
#                    template (TqEmailDocuments), and four groups mapped to a
#                    set, two delegated to the subadmin Anouk Bakker (TqGroups,
#                    TqPersonal), the own component "Campaign banner"
#                    (TqOwnComponent), and the own set "Zuiddrecht
#                    jongerenraad" with an incomplete-set and a contrast
#                    warning (TqApplyTokenSet), and a version naming a
#                    heading font that is no longer uploaded
#                    (TqRestoreVersion), and background jobs on Cron after
#                    one real run of the switch job (TqSwitches). Run before
#                    runall.sh.
#   seed.sh font     an uploaded font "Zuiddrecht Text" (TqFonts). An
#                    uploaded font becomes the body face of EVERY page, so it
#                    skews every other board: measure TqFonts on its own.
#   seed.sh unfont   removes that font again.
#   seed.sh unfollow switches "Keep the Nextcloud theme in line with the set"
#                    off; seed.sh follow switches it on again (the default
#                    run's state, as TqTheming draws it). TqTokensetToepassen
#                    draws the apply dialog with its Nextcloud theme section,
#                    which the dialog only has while the theme does not follow
#                    the set (REQ-TQFS-013): measure that row on its own
#                    between unfollow and follow.
#   seed.sh licence  Gemeente Amsterdam in use with nobody's confirmation and
#                    Gemeente Epe confirmed (TqTokenSet's house styles card);
#                    seed.sh unlicence undoes both. Measure TqTokenSet between
#                    them: the Activity app carries the Amsterdam brand meanwhile.
#   seed.sh log      on a FRESH instance, before the default run: the seven
#                    changes TqLog draws (tokens written, an own set added,
#                    tokens written again, that set deleted, a group theme,
#                    a token set switch, the tokens cleared). The log lists
#                    its newest 20 entries and the default run writes more
#                    than that board draws, which makes the Changes card
#                    taller than compdiff's page-column limit, so it reads as
#                    missing. Measure TqLog right after this mode, then run
#                    the default seed for every other row.
#   seed.sh tour     resets the apps menu tour for the measuring user, so the
#                    next waffle click starts it at step 1. Run it before EACH
#                    TqMenuTour* row (COMPDIFF_HEALTH can run it): a
#                    measured tour is marked seen, and a tour left halfway
#                    leaves a progress key that a reset of the seen version
#                    alone does not clear.
#
# The default run also switches off Nextcloud's first-run wizard: on a fresh
# instance it opens over the first page each user loads, no board draws it, and
# it covers the waffle the tour rows click, so those rows time out on the click.
#
# Rows whose board draws a state the page reaches without a write play steps
# in admin-boards.tsv: TqLayout picks two layout choices, so "Changes in this
# session" lists them; TqRestoreVersion opens the second newest version of
# the log, because the newest is the current configuration and its dialog has
# nothing to list.
#
# TqTheming draws the version card's environment chip. Declare it on the
# instance before measuring (production marks no page):
#   occ config:system:set thematiq.environment --value=production
#
# The default run also sets the measuring user's language to plain English
# ("en"). thematiq ships no en_GB catalogue, so for an en_GB user Nextcloud
# picks thematiq's server-side language from the browser, and compdiff's
# browser asks for Dutch: the tour, the menu labels and aria-labels such as
# "Actions for Zuiddrecht koningsdag" then come out in Dutch. The tour boards
# no longer pair, and TqOwnSets' first click finds nothing.
#
# It also fills the apps menu with ten external apps, as the boards draw a full
# menu. The tour leaves out the steps for parts that are not drawn: with nine
# apps or fewer there is no More toggle, the tour has six steps instead of
# seven, and every later tour row lands one step ahead of its board.
#
# The font file is a bundled WOFF2 under another name.
#
# Usage: BASE=http://localhost:8095 NC_USER=admin NC_PASS=admin tests/compdiff/seed.sh [log|font|unfont|unfollow|follow|licence|unlicence|tour]
set -euo pipefail
BASE=${BASE:-http://localhost:8080}
NC_USER=${NC_USER:-admin}
NC_PASS=${NC_PASS:-admin}
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
api() { curl -sS -u "$NC_USER:$NC_PASS" -H 'OCS-APIRequest: true' "$@"; echo; }

case "${1:-}" in
log)
	jsonapi() { api -H 'Content-Type: application/json' "$@"; }
	overrides() { jsonapi -X POST "$BASE/index.php/apps/thematiq/settings/overrides" -d "{\"overrides\":{$1}}"; }
	api -X PUT "$BASE/ocs/v2.php/cloud/users/$NC_USER?format=json" -d 'key=language' -d 'value=en'
	api -X PUT "$BASE/ocs/v2.php/cloud/users/$NC_USER?format=json" -d 'key=locale' -d 'value=en_GB'
	overrides '"--color-primary":"#154273","--color-primary-hover":"#0F3157","--color-primary-light":"#E8EEF5","--color-primary-element":"#154273","--color-primary-element-hover":"#0F3157","--color-primary-element-light":"#E8EEF5","--color-primary-text":"#FFFFFF","--color-primary-element-text":"#FFFFFF","--color-primary-light-text":"#154273","--color-background-hover":"#F2F4F7"'
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/from-colours" \
		--data-urlencode 'name=Integrity test' --data-urlencode 'primary=#154273' \
		--data-urlencode 'background=#FFFFFF' --data-urlencode 'action=#154273'
	overrides '"--color-primary":"#154273","--color-primary-hover":"#0F3157"'
	api -X DELETE "$BASE/index.php/apps/thematiq/settings/tokensets/custom/custom-integrity-test"
	api -X POST "$BASE/ocs/v2.php/cloud/groups?format=json" -d 'groupid=wilgenboom' -d 'displayname=Basisschool De Wilgenboom'
	jsonapi -X POST "$BASE/index.php/apps/thematiq/settings/group-theming" \
		-d '{"mapping":[{"group":"wilgenboom","tokenSet":"hoog-contrast"}]}'
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokenset" -d 'tokenSet=zuiddrecht'
	overrides ''
	;;
font)
	api -F 'name=Zuiddrecht Text' -F 'role=body' \
		-F "font=@$DIR/css/systems/lasuite/fonts/marianne/Marianne-Bold.woff2;type=font/woff2;filename=ZuiddrechtText.woff2" \
		"$BASE/index.php/apps/thematiq/settings/fonts/upload"
	;;
unfont)
	api -X DELETE "$BASE/index.php/apps/thematiq/settings/fonts/custom-zuiddrecht-text"
	;;
unfollow | follow)
	api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/thematiq/settings/core-theming-follows" \
		-d "{\"follows\":$([ "$1" = follow ] && echo true || echo false)}"
	;;
licence)
	# TqTokenSet draws Gemeente Amsterdam in use with nobody's confirmation (a set
	# applied before it was restricted) and Gemeente Epe confirmed. The seed
	# confirms Amsterdam, brands Activity with it, then removes that confirmation
	# from the stored ones. Measure TqTokenSet between licence and unlicence.
	jsonapi() { api -H 'Content-Type: application/json' "$@"; }
	for set in amsterdam epe; do
		jsonapi -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/$set/licence/confirmation" -d '{"confirmed":true}'
	done
	api -X POST "$BASE/index.php/apps/thematiq/settings/app-brands/activity" --data-urlencode 'tokenSet=amsterdam'
	config="$BASE/ocs/v2.php/apps/provisioning_api/api/v1/config/apps/thematiq/restricted_set_confirmations?format=json"
	kept=$(api "$config" | python3 -c 'import json,sys; v=json.loads(json.load(sys.stdin)["ocs"]["data"]["data"] or "{}"); v.pop("amsterdam", None); print(json.dumps(v, separators=(",", ":")))')
	api -X POST "$config" --data-urlencode "value=$kept"
	;;
unlicence)
	api -X DELETE "$BASE/index.php/apps/thematiq/settings/app-brands/activity"
	api -X DELETE "$BASE/index.php/apps/thematiq/settings/tokensets/epe/licence/confirmation"
	;;
tour)
	for key in apps_menu_walkthrough_seen_version apps_menu_walkthrough_seen_version-progress; do
		api -X PUT "$BASE/index.php/apps/thematiq/api/preferences/$key" -d 'value='
	done
	;;
*)
	api -X PUT "$BASE/ocs/v2.php/cloud/users/$NC_USER?format=json" -d 'key=language' -d 'value=en'
	# The boards write dates day first ("2 March", "7 Oct 2026, 14:12"): the
	# admin pages format dates in the user's Nextcloud locale, so the measuring
	# user gets British English as locale (the language stays "en").
	api -X PUT "$BASE/ocs/v2.php/cloud/users/$NC_USER?format=json" -d 'key=locale' -d 'value=en_GB'
	# The boards draw the measuring user as Pieter Jansen, Communications
	# adviser: TqLayout's workplace bar shows the name and the profile role, and
	# a shorter name leaves room the board's bar does not have.
	api -X PUT "$BASE/ocs/v2.php/cloud/users/$NC_USER?format=json" -d 'key=displayname' --data-urlencode 'value=Pieter Jansen'
	api -X PUT "$BASE/ocs/v2.php/cloud/users/$NC_USER?format=json" -d 'key=role' --data-urlencode 'value=Communications adviser'
	api -X DELETE "$BASE/ocs/v2.php/cloud/apps/firstrunwizard?format=json"
	# Ten external apps: with the installed apps the menu holds more than nine
	# entries, so it draws the More toggle and the tour its More step.
	apps='{"settings":{"externalApps":['
	n=0
	for app in 'dossiq|Dossiq|Cases and Woo|building' 'pipelinq|Pipelinq|Customer contact|link' \
		'decidiq|Decidiq|Decision-making|book' 'learniq|Learniq|Education|book' \
		'portaliq|Portaliq|Website and My environment|globe' 'opencatalogi|Opencatalogi|Publications|news' \
		'planninq|Planninq|Planning|chart' 'filinq|Filinq|Documents|link' \
		'integriq|Integriq|Integrations|globe' 'humaniq|Humaniq|People|building'; do
		IFS='|' read -r id title payoff icon <<<"$app"
		[ "$n" -gt 0 ] && apps+=','
		apps+="{\"id\":\"zd-$id\",\"title\":\"$title\",\"payoff\":\"$payoff\",\"url\":\"https://example.org/$id\",\"icon\":{\"library\":\"$icon\"},\"visible\":true,\"order\":$n}"
		n=$((n + 1))
	done
	api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/thematiq/app-menu/defaults" -d "$apps]}}" >/dev/null
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokenset" -d 'tokenSet=zuiddrecht'
	# TqTheming draws "Keep the Nextcloud theme in line with the set" on, and the
	# boards' head and drawings carry the organisation's name.
	api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/thematiq/settings/core-theming-follows" \
		-d '{"follows":true}'
	api -X POST "$BASE/index.php/apps/theming/ajax/updateStylesheet" \
		--data-urlencode 'setting=name' --data-urlencode 'value=Municipality of Zuiddrecht'
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/from-colours" \
		--data-urlencode 'name=Zuiddrecht koningsdag' \
		--data-urlencode 'primary=#E17000' \
		--data-urlencode 'background=#FFFFFF' \
		--data-urlencode 'action=#1E7A3C'
	# TqSwitches draws planned switches in its table; without them the empty
	# row is measured. A second own set to switch to, then two switches, only
	# when none is planned yet so a second run adds no duplicates.
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/from-colours" \
		--data-urlencode 'name=Zuiddrecht elections' \
		--data-urlencode 'primary=#3669A5' \
		--data-urlencode 'background=#FFFFFF' \
		--data-urlencode 'action=#234A78'
	# TqUploadSet draws three own sets; the third is made from colours.
	api -X POST "$BASE/index.php/apps/thematiq/settings/tokensets/from-colours" \
		--data-urlencode 'name=Zuiddrecht participation' \
		--data-urlencode 'primary=#1F6F6B' \
		--data-urlencode 'background=#FFFFFF' \
		--data-urlencode 'action=#1F6F6B'
	# TqApplyTokenSet draws the apply dialog of "Zuiddrecht jongerenraad"
	# with an incomplete-set notice and one contrast warning. No shipped set
	# carries either, and an own set made here gets the audit of its own
	# colours, so the fixture comes in through the configuration bundle, which
	# keeps a set's warnings as written: export, add the set, import.
	# The row finds the set by typing its name into the set search, then picks
	# it with End: the dialog that opens takes the focus, so a second key press
	# on the select would not reach it.
	bundle=$(mktemp)
	api "$BASE/index.php/apps/thematiq/settings/config/export" > "$bundle"
	if ! jq -e '.customTokenSets[]? | select(.id == "custom-zuiddrecht-jongerenraad")' "$bundle" >/dev/null; then
		jq '.customTokenSets += [{
			"id": "custom-zuiddrecht-jongerenraad",
			"name": "Zuiddrecht jongerenraad",
			"description": "Youth council campaign",
			"css": ":root {\n  --nldesign-color-primary: #4A3F8F;\n  --nldesign-color-primary-hover: #3A3172;\n  --nldesign-color-primary-light: #ECEAF6;\n  --nldesign-color-background: #FBFAFE;\n  --nldesign-color-border: #DCD9EE;\n}\n",
			"warnings": [
				{"pair": "--color-primary-element-text vs --color-primary-element-hover", "ratio": 3.9, "threshold": 4.5, "level": "AA"},
				{"kind": "incomplete", "missing": ["--nldesign-color-focus", "--nldesign-space-block-md", "--nldesign-font-family-heading"], "foreign": [], "primaryMismatch": false, "declaredPrimary": null, "cssPrimary": null}
			]
		}]' "$bundle" > "$bundle.new"
		api -F "file=@$bundle.new;type=application/json;filename=bundle.json" \
			"$BASE/index.php/apps/thematiq/settings/config/import"
	fi
	rm -f "$bundle" "$bundle.new"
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
	# TqOwnTokens draws three own tokens and two deprecations. A second run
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
	# TqGallery, TqOwnCss and TqAiAssistant draw their switches on.
	json() { api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/thematiq/settings/$1" -d "$2"; }
	json gallery '{"enabled":true}'
	# TqGallery draws four packages; the shipped gallery/index.json is empty.
	# The gallery reads the fixture index next to this script as it reads the
	# real one (fetched, validated, cached), from development on GitHub.
	api -X POST "$BASE/ocs/v2.php/apps/provisioning_api/api/v1/config/apps/thematiq/gallery_index_url?format=json" \
		--data-urlencode "value=${GALLERY_INDEX_URL:-https://raw.githubusercontent.com/ConductionNL/thematiq/development/tests/compdiff/gallery/index.json}"
	json upstream-freshness '{"enabled":true}'
	json custom-css '{"enabled":true,"css":"/* Campaign banner on the dashboard */\n.zd-banner {\n  border-top: 4px solid var(--nldesign-org-brand-accent);\n  background: var(--nldesign-org-campaign-surface);\n}\n"}'
	# TqAiAssistant draws the mark with the set's emblem, the address the
	# capabilities name for it on this instance.
	emblem=$(api "$BASE/ocs/v2.php/cloud/capabilities?format=json" |
		python3 -c 'import json,sys; print(json.load(sys.stdin)["ocs"]["data"]["capabilities"].get("nldesign",{}).get("logos",{}).get("emblem",""))')
	json assistant-mark '{"enabled":true,"organisation":"Municipality of Zuiddrecht","logo":"'"$emblem"'"}'
	# TqBrandPerApp draws a mobile logo and a home screen icon (a square PNG of
	# at least 120 px, written here), and a brand for Learniq and Portaliq when
	# those apps are installed (a brand needs an installed app).
	icon=$(mktemp --suffix=.png)
	python3 - "$icon" <<'PY'
import struct, sys, zlib
w = h = 180
row = b'\x00' + bytes((0x36, 0x69, 0xA5)) * w
def chunk(kind, data):
    return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
png += chunk(b'IDAT', zlib.compress(row * h)) + chunk(b'IEND', b'')
open(sys.argv[1], 'wb').write(png)
PY
	api -F "file=@$DIR/img/logos/zuiddrecht-emblem.svg;type=image/svg+xml;filename=zuiddrecht-mobiel.svg" \
		"$BASE/index.php/apps/thematiq/settings/workspace-icons/mobile-logo"
	api -F "file=@$icon;type=image/png;filename=startscherm-180.png" \
		"$BASE/index.php/apps/thematiq/settings/workspace-icons/touch-icon"
	brands=$(api "$BASE/index.php/apps/thematiq/settings/app-brands")
	for brand in 'learniq|wilgenboom|1' 'portaliq|custom-zuiddrecht-participation|0'; do
		IFS='|' read -r app set small <<<"$brand"
		grep -q "\"id\":\"$app\"" <<<"$brands" || continue
		api -X POST "$BASE/index.php/apps/thematiq/settings/app-brands/$app" --data-urlencode "tokenSet=$set"
		api -F "file=@$DIR/img/logos/zuiddrecht.svg;type=image/svg+xml;filename=groot.svg" \
			"$BASE/index.php/apps/thematiq/settings/app-brands/$app/logo/large"
		[ "$small" = 1 ] && api -F "file=@$DIR/img/logos/zuiddrecht-emblem.svg;type=image/svg+xml;filename=klein.svg" \
			"$BASE/index.php/apps/thematiq/settings/app-brands/$app/logo/small"
	done
	rm -f "$icon"
	# TqEmailDocuments draws an uploaded document logo and an extra footer line.
	api -F "file=@$DIR/img/logos/zuiddrecht.svg;type=image/svg+xml;filename=zuiddrecht-brief.svg" \
		"$BASE/index.php/apps/thematiq/settings/document-style/logo"
	json document-style '{"footerLine":"Gemeente Zuiddrecht, Postbus 100, 2990 AA Zuiddrecht, telefoon 14 078"}'
	# TqEmailDocuments draws the email template on (writes mail_template_class).
	json email-theming '{"enabled":true,"orgName":"Municipality of Zuiddrecht","accessibilityUrl":"","privacyUrl":""}'
	# TqOwnComponent draws a saved own component, the campaign banner, that
	# reads three tokens. Saved under the same name, a second run overwrites it.
	api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/thematiq/settings/playground/components" \
		-d '{"name":"Campaign banner","html":"<div class=\"zd-banner\">\n  <h3>Vote on 17 March</h3>\n  <p>Where and when you vote, and what to bring.</p>\n  <a class=\"zd-banner__button\" href=\"#\">To the voting guide</a>\n</div>","css":".zd-banner {\n  border-top: 4px solid var(--nldesign-org-brand-accent);\n  background: var(--nldesign-org-campaign-surface);\n  padding: 16px 18px;\n  border-radius: 8px;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  max-width: 520px;\n}\n.zd-banner h3 { margin: 0; font-size: 18px; }\n.zd-banner p { margin: 0; font-size: 15px; }\n.zd-banner__button {\n  align-self: flex-start;\n  display: inline-flex;\n  align-items: center;\n  height: 36px;\n  padding: 0 14px;\n  border-radius: 8px;\n  background: var(--color-primary-element);\n  color: #ffffff;\n  font-weight: 600;\n  text-decoration: none;\n}"}'
	# TqGroups draws four mapped groups, the first two delegated. TqPersonal is
	# the subadmin of those two: Anouk Bakker, measured with --login groupadmin
	# (COMPDIFF_GROUPADMIN_USER=anouk, COMPDIFF_GROUPADMIN_PASSWORD=$GROUPADMIN_PASS).
	GROUPADMIN_PASS=${GROUPADMIN_PASS:-Zuiddrecht-groepen-2026}
	ocs() { api -X POST "$BASE/ocs/v2.php/cloud/$1?format=json" "${@:2}"; }
	for group in 'woo-informatie|Woo and information' 'jongerenraad|Youth council' \
		'participatie|Participation team' 'toegankelijkheid|Accessibility'; do
		ocs groups --data-urlencode "groupid=${group%%|*}" --data-urlencode "displayname=${group#*|}"
	done
	# TqGroups draws a new row searching 'afdeli' with four unlinked matches.
	for group in 'afdelingshoofd|afdelingshoofd' 'managers|Afdelingshoofd' \
		'afdelingshoofd-ro|afdelingshoofd-ro' 'afdelingshoofd-vth|afdelingshoofd-vth'; do
		ocs groups --data-urlencode "groupid=${group%%|*}" --data-urlencode "displayname=${group#*|}"
	done
	ocs users --data-urlencode 'userid=anouk' --data-urlencode "password=$GROUPADMIN_PASS" \
		--data-urlencode 'displayName=Anouk Bakker' --data-urlencode 'groups[]=woo-informatie' \
		--data-urlencode 'groups[]=jongerenraad'
	for group in woo-informatie jongerenraad; do
		ocs users/anouk/subadmins --data-urlencode "groupid=$group"
	done
	# TqPersonal is measured as Anouk: English, dates day first, as for the admin.
	for setting in 'language|en' 'locale|en_GB'; do
		api -X PUT "$BASE/ocs/v2.php/cloud/users/anouk?format=json" -d "key=${setting%%|*}" -d "value=${setting#*|}"
	done
	# The block's endpoints need the delegated setting (Administration privileges).
	api -H 'Content-Type: application/json' -X POST "$BASE/index.php/apps/settings/settings/authorizedgroups/saveSettings" \
		-d '{"newGroups":[{"gid":"woo-informatie"},{"gid":"jongerenraad"}],"class":"OCA\\Thematiq\\Settings\\GroupHouseStyle"}'
	mapping='{"mapping":[
		{"group":"woo-informatie","tokenSet":"zuiddrecht","delegated":true,"allowedTokenSets":["zuiddrecht","hoog-contrast"]},
		{"group":"jongerenraad","tokenSet":"custom-zuiddrecht-elections","delegated":true,"allowedTokenSets":["zuiddrecht","custom-zuiddrecht-elections"]},
		{"group":"participatie","tokenSet":"custom-zuiddrecht-koningsdag"},
		{"group":"toegankelijkheid","tokenSet":"hoog-contrast"}]}'
	json group-theming "$mapping"
	# TqRestoreVersion opens the second newest version, and its board draws
	# the notice for a heading font that is no longer uploaded. Uploading and
	# deleting a font writes no version, so the font is uploaded, a version is
	# written with it, the font is deleted and a newer version is written
	# without it. The font is gone again afterwards, so no other board sees it.
	api -F 'name=Zuiddrecht Sans' -F 'role=heading' \
		-F "font=@$DIR/css/systems/lasuite/fonts/marianne/Marianne-Bold.woff2;type=font/woff2;filename=ZuiddrechtSans.woff2" \
		"$BASE/index.php/apps/thematiq/settings/fonts/upload"
	json group-theming "$mapping"
	api -X DELETE "$BASE/index.php/apps/thematiq/settings/fonts/custom-zuiddrecht-sans"
	json group-theming "$mapping"
	# TqSwitches draws Background jobs on Cron with the time of the last run.
	# The switch job really runs once: in AJAX mode every cron.php request
	# runs one job, so the seed asks until the job reports its run, then sets
	# the mode to cron as Basic settings does.
	lastrun() {
		api "$BASE/index.php/apps/thematiq/settings/scheduled-switches" |
			python3 -c 'import json,sys; print((json.load(sys.stdin).get("status") or {}).get("lastRun") or "")'
	}
	for _ in $(seq 1 80); do
		[ -n "$(lastrun)" ] && break
		curl -sS -o /dev/null "$BASE/cron.php"
	done
	api -X POST "$BASE/ocs/v2.php/apps/provisioning_api/api/v1/config/apps/core/backgroundjobs_mode?format=json" -d 'value=cron'
	;;
esac
