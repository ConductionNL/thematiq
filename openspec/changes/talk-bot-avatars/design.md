# Design: Talk bot avatars

## Context
Talk's web client renders a bot's avatar in `AvatarWrapper.vue`: for actor type `bots` it passes `isNoUser` to `NcAvatar` and fills the icon slot with the text `>_` in a `div.avatar.bot`. The bot's actor id (`bot-<url_hash>`) is never written to the page. Above each message group Talk writes the author as `<li class="messages__author">Weather Bot (Bot)</li>`; the suffix is translated.

Talk keeps its bots in the table `talk_bots_server` (`id`, `name`, `url`, `url_hash`, `description`, `state`, ...). `url_hash` is `sha1(url)` and stays the same for as long as the bot is installed.

## Decisions

### Read the bots from Talk's table
Talk has an admin endpoint that lists bots (`GET /ocs/v2.php/apps/spreed/api/v1/bot/admin`), but calling it from PHP means an HTTP request to the own server. Talk's `BotServerMapper` is not a public API. The table is read through `IDBConnection` instead, only the columns this feature shows, after checking the table exists. Without Talk, or when the read fails, the list is empty and the failure is logged.

### Key avatars by `url_hash`
The numeric id changes when a bot is reinstalled. The `url_hash` is the bot's identity in every message (`bot-<url_hash>`), so the avatar follows the bot. An avatar whose bot is uninstalled stays stored but is not handed to any page; reinstalling the bot with the same URL brings it back.

### Match on the author name in the page
The page carries no bot id, so the script recognises a bot by the author line of its group: the name alone, or the name followed by ` (`. The name is matched exactly, so "Weather Bot Pro (Bot)" never matches "Weather Bot". Two installed bots with the same name cannot be told apart, so the server leaves that name out and both keep `>_`. Asking Talk's chat API which actor wrote each message id would be exact, but costs a request per group and depends on the same page structure.

### Style the avatar from the script
`config.yaml` asks for CSS-only theming. That is not possible here: which image a bot gets depends on a name the stylesheet cannot read. The script sets the image and its sizing as inline styles with `!important` on Talk's `div.avatar.bot`, marks it with `data-thematiq-bot-avatar`, and leaves Talk's nodes in place, so Vue keeps patching its own DOM. A MutationObserver redraws groups Talk adds later.

### Load only on Talk pages with an avatar
A separate listener, not ThemeInjectionListener: a bot avatar is not part of the house style, so it applies also where theming is turned off for Talk. It acts only when the rendered app is `spreed` and at least one installed bot with a unique name has an avatar.

### Public images
The images are served like the workspace icons: `#[PublicPage]` with `#[AnonRateLimit]`, because guests in a public conversation see the bots. They are instance-wide images, the same for every visitor.

## Risks
- The script depends on Talk's page structure (`.avatar.bot`, `.messages__author`, `li.wrapper`). A Talk release that changes it brings `>_` back; nothing breaks.
- New routes 404 on a warm instance until Nextcloud's route cache for the host expires.
