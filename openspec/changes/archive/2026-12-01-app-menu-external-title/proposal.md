# Proposal: the apps menu's external section takes a configured title

## Why
Board kvk/AppMenu heads the external systems "KVK-systemen". The menu's external section is always titled
"External apps" (translated); its title is not configurable, so the KvK story cannot set it.

## What changes
`app_menu` (a set's manifest block) and `app_menu_config` (the administrator's override) accept one more text key,
`external_title`, with the same rules as `others_title`. When it resolves, it replaces the external section's title;
the "opens in a new tab" note stays. Without it nothing changes.

## Impact
`lib/Service/AppMenuService.php` only. No set ships the key, so every set's menu is unchanged until an administrator
or a set configures it. Generic: any organisation names its external systems.
