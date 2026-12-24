# Talk bot avatars

## Why
Nextcloud Talk draws every bot with the same `>_` icon. An organisation that runs several bots, such as a weather bot and a deploy bot, cannot tell them apart at a glance, and the icon carries none of the house style. Talk offers no setting, command or API for a bot's avatar: `talk:bot:install` takes none, the bot table has no column for one, and the web client writes `>_` for every bot. Thematiq already adds to every page and keeps images in app data, so it can give each bot its own avatar without a change to Talk.

## What changes
- The Brands panel gets a **Talk bot avatars** block. It lists the bots installed in Talk (name, description, actor id) and lets an administrator upload, replace or remove an avatar per bot.
- An avatar is kept in app data `talk-bot-avatars/<url_hash>.<ext>`, with its metadata in the app config key `talk_bot_avatars`. The `url_hash` is the bot's stable Talk identity (`bot-<url_hash>` is its actor id).
- On Talk pages, and only when a bot has an avatar, thematiq hands the page each bot's name and avatar address and loads `js/talk-bot-avatars.js`. The script finds Talk's `>_` avatars, reads the author name of their message group and draws the matching avatar, also on groups Talk adds later.
- The images are served at `/api/talk-bot-avatars/{urlHash}` without a session, for guests in public conversations.

## Impact
lib/Service/TalkBotDirectory.php, lib/Service/TalkBotAvatarService.php, lib/Controller/TalkBotAvatarController.php, lib/Listener/TalkBotAvatarListener.php, lib/AppInfo/Application.php, appinfo/routes.php, openapi.json, js/talk-bot-avatars.js, js/admin-talk-bot-avatars.js, templates/settings/admin.php, l10n, docs/features/admin-settings.md, tests/Unit/Service/TalkBotAvatarServiceTest.php, tests/vitest/talkBotAvatars.spec.js.

Out of reach: the Talk desktop, iOS and Android apps draw bots themselves and load nothing from thematiq, so they keep `>_`. Talk inside the Files sidebar keeps it too. A bot avatar in every client needs a bot avatar feature in Talk itself.
