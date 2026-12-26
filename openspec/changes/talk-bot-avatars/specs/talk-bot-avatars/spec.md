## ADDED Requirements

### Requirement: An administrator sets an avatar per Talk bot
The Brands panel MUST list every bot installed in Nextcloud Talk with its name, its description and its Talk actor id (`bot-` followed by the bot's `url_hash`). An administrator MUST be able to upload, replace and remove an avatar per bot: PNG, JPEG, WebP or an SVG without script, at most 1 MB. Any other file MUST be refused with the reason. An avatar MUST be kept by the bot's `url_hash`, so it stays with the bot when the bot is reinstalled with the same URL under a new id. Uploading for a bot that is not installed MUST be refused. Only an administrator MUST be able to change avatars. Without Talk the block MUST say that Talk is not installed.

#### Scenario: An avatar for an installed bot
@e2e exclude covered by tests/Unit/Service/TalkBotAvatarServiceTest.php::testAnAvatarIsKeptByTheBotsUrlHash (phpunit)
- GIVEN Talk lists the bot "Weather Bot"
- WHEN an administrator uploads a PNG as its avatar
- THEN the list MUST show the bot with the avatar's address
- AND the image MUST be served under `/api/talk-bot-avatars/<url_hash>`

#### Scenario: A file that is not an image
@e2e exclude covered by tests/Unit/Service/TalkBotAvatarServiceTest.php::testAnUnusableImageIsRefused (phpunit)
- WHEN an administrator uploads a text file as a bot's avatar
- THEN it MUST be refused with "Upload a PNG, JPEG or WebP image, or an SVG without script."

#### Scenario: A bot that is not installed
@e2e exclude covered by tests/Unit/Service/TalkBotAvatarServiceTest.php::testABotThatIsNotInstalledIsRefused (phpunit)
- GIVEN no bot with this `url_hash` is installed in Talk
- WHEN an administrator uploads an avatar for it
- THEN it MUST be refused with 404

### Requirement: Talk conversations show the avatar of a bot
On a Talk page, a message group whose author is a bot with an avatar MUST show that avatar instead of Talk's `>_` icon. A bot MUST be recognised by its display name as Talk writes it above the group, alone or followed by a suffix in parentheses (`Weather Bot (Bot)`). A bot whose name another installed bot shares MUST keep Talk's icon, because the page cannot tell the two apart. Groups Talk draws later, when a conversation opens or a message arrives, MUST get their avatar too. Other avatars MUST stay as Talk draws them.

#### Scenario: Two bots, one with an avatar
@e2e exclude covered by tests/vitest/talkBotAvatars.spec.js::draws the avatar of a bot that has one and leaves the other bot alone (vitest)
- GIVEN "Weather Bot" has an avatar and "Deploy Bot" has none
- WHEN a conversation shows a message of each
- THEN the Weather Bot group MUST show its avatar
- AND the Deploy Bot group MUST keep `>_`

#### Scenario: A message that arrives later
@e2e exclude covered by tests/vitest/talkBotAvatars.spec.js::draws the avatar on a group Talk adds later (vitest)
- GIVEN the conversation is open
- WHEN a new message of "Weather Bot" arrives
- THEN its group MUST show the avatar

#### Scenario: Two bots with the same name
@e2e exclude covered by tests/Unit/Service/TalkBotAvatarServiceTest.php::testABotWhoseNameIsSharedGetsNoAvatarOnThePage (phpunit)
- GIVEN two installed bots are both called "Helper" and one of them has an avatar
- WHEN a Talk page is drawn
- THEN no avatar MUST be handed to the page for "Helper"

### Requirement: The avatars load only where they are used
The avatar list and its script MUST load only on Talk pages, and only when at least one installed bot has an avatar. A failure MUST be logged and leave Talk as it draws itself. The avatar images MUST be readable without a session, because guests in a public conversation see the bots too.

#### Scenario: No avatars set
@e2e exclude covered by tests/Unit/Service/TalkBotAvatarServiceTest.php::testNothingLoadsWithoutAvatars (phpunit)
- GIVEN no bot has an avatar
- WHEN a Talk page renders
- THEN no initial state MUST be provided and no script loaded

#### Scenario: Another app
@e2e exclude covered by tests/Unit/Service/TalkBotAvatarServiceTest.php::testOnlyTalkPagesLoadTheAvatars (phpunit)
- GIVEN a bot has an avatar
- WHEN a Files page renders
- THEN no initial state MUST be provided and no script loaded
