#!/usr/bin/env bash
# SPDX-License-Identifier: EUPL-1.2
# SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
#
# Seed the content the core-apps check opens: a Talk conversation with a
# bulleted list, a code block, a quote and a link, a note, a Files folder, a
# calendar event and a contact. Tables and Deck content is created through
# their own OCS/REST APIs when the app answers.
#
#   NC_URL=http://localhost:8810 NC_USER=noor NC_PASS='...' npm run seed:core-apps
#
# Idempotent by name: it skips what already carries the "core-apps check" name.
# Writes to the instance. Never point it at cloud.conduction.nl.
set -uo pipefail
: "${NC_URL:?set NC_URL}" "${NC_USER:?set NC_USER}" "${NC_PASS:?set NC_PASS}"
NAME="core-apps check"
A=(-s -u "$NC_USER:$NC_PASS" -H 'OCS-APIRequest: true' -H 'Accept: application/json')

# Nextcloud's first-run wizard opens over the first page a new user loads and
# keeps the focus (Escape does not close it during its intro), so the search
# focus check measured the wizard, not the set. Mark it seen for this user.
echo "firstrunwizard: mark seen"
curl "${A[@]}" -X DELETE "$NC_URL/apps/firstrunwizard/wizard" -o /dev/null -w '%{http_code}\n'

echo "files: folder"
curl "${A[@]}" -X MKCOL "$NC_URL/remote.php/dav/files/$NC_USER/${NAME// /%20}" -o /dev/null -w '%{http_code}\n'

echo "talk: conversation"
ROOM=$(curl "${A[@]}" "$NC_URL/ocs/v2.php/apps/spreed/api/v4/room" | python3 -c "
import json,sys
d=json.load(sys.stdin)['ocs']['data']
print(next((r['token'] for r in d if r.get('displayName')=='$NAME'),''))" 2>/dev/null)
if [ -z "$ROOM" ]; then
	ROOM=$(curl "${A[@]}" -X POST -d "roomType=2&roomName=$NAME" "$NC_URL/ocs/v2.php/apps/spreed/api/v4/room" | python3 -c "import json,sys;print(json.load(sys.stdin)['ocs']['data']['token'])" 2>/dev/null)
fi
if [ -n "$ROOM" ]; then
	post() { curl "${A[@]}" -X POST --data-urlencode "message=$1" "$NC_URL/ocs/v2.php/apps/spreed/api/v1/chat/$ROOM" -o /dev/null -w 'msg %{http_code}\n'; }
	post $'Agenda for today:\n- first item\n- second item\n- third item'
	post $'Steps:\n1. open the file\n2. check the list\n3. close it'
	post $'```\nocc thematiq:theme:set conduction-new\n```'
	post '> A quote that must stay readable on every set.'
	post 'A link: https://conduction.nl and **bold** and `inline code`.'
else
	echo "talk: not available, skipped"
fi

echo "notes: note"
curl "${A[@]}" -X POST -H 'Content-Type: application/json' -d "{\"title\":\"$NAME\",\"content\":\"# $NAME\\n\\n- a list\\n- with items\\n\\n> a quote\\n\\n[a link](https://conduction.nl)\\n\",\"category\":\"\"}" "$NC_URL/index.php/apps/notes/api/v1/notes" -o /dev/null -w '%{http_code}\n'

echo "tables: table"
curl "${A[@]}" -X POST -H 'Content-Type: application/json' -d "{\"title\":\"$NAME\",\"template\":\"todo\",\"emoji\":\"\"}" "$NC_URL/ocs/v2.php/apps/tables/api/2/tables" -o /dev/null -w '%{http_code}\n'

echo "deck: board"
curl "${A[@]}" -X POST -H 'Content-Type: application/json' -d "{\"title\":\"$NAME\",\"color\":\"0082c9\"}" "$NC_URL/index.php/apps/deck/boards" -o /dev/null -w '%{http_code}\n'

echo "calendar: event (this week)"
START=$(date -u +%Y%m%dT100000Z); END=$(date -u +%Y%m%dT110000Z)
curl -s -u "$NC_USER:$NC_PASS" -X PUT -H 'Content-Type: text/calendar' \
	--data-binary $'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//thematiq//core-apps//EN\r\nBEGIN:VEVENT\r\nUID:core-apps-check@thematiq\r\nDTSTAMP:'"$START"$'\r\nDTSTART:'"$START"$'\r\nDTEND:'"$END"$'\r\nSUMMARY:'"$NAME"$'\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n' \
	"$NC_URL/remote.php/dav/calendars/$NC_USER/personal/core-apps-check.ics" -o /dev/null -w '%{http_code}\n'

echo "contacts: contact"
curl -s -u "$NC_USER:$NC_PASS" -X PUT -H 'Content-Type: text/vcard' \
	--data-binary $'BEGIN:VCARD\r\nVERSION:3.0\r\nUID:core-apps-check\r\nFN:Core Apps Check\r\nN:Check;Core Apps;;;\r\nEMAIL:core-apps@example.org\r\nEND:VCARD\r\n' \
	"$NC_URL/remote.php/dav/addressbooks/users/$NC_USER/contacts/core-apps-check.vcf" -o /dev/null -w '%{http_code}\n'
echo done
