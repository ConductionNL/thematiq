<?php

/**
 * Thematiq apps menu: the texts of the Menu settings dialog.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-menu-settings-dialog
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCP\IL10N;

/**
 * The dialog's texts in the request's language, sent when the dialog opens so pages that never
 * open it do not carry them.
 *
 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-menu-settings-dialog
 */
final class AppMenuDialogLabels {

	/**
	 * The texts, by key.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-menu-settings-dialog
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-create-button-and-the-create-row-switch-on-and-off-independently-req-tqqt-001
	 */
	public static function labels(IL10N $l): array {
		return self::createLabels(l: $l) + self::titleLabels(l: $l) + self::policyLabels(l: $l)
			+ self::menuLabels(l: $l) + self::formLabels(l: $l);
	}//end labels()

	/**
	 * The texts of the menu parts of the dialog.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function menuLabels(IL10N $l): array {
		return array_merge(
			self::frameLabels(l: $l),
			self::appLabels(l: $l),
			self::externalLabels(l: $l),
			self::menuStyleLabels(l: $l),
			self::rowLabels(l: $l),
			self::sectionLabels(l: $l),
			self::shapeLabels(l: $l),
		);
	}//end menuLabels()

	/**
	 * The texts of the display, the external app form and the preview.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function formLabels(IL10N $l): array {
		return array_merge(
			self::displayLabels(l: $l),
			self::saveLabels(l: $l),
			self::externalFormLabels(l: $l),
			self::iconUploadLabels(l: $l),
			self::iconNameLabels(l: $l),
			self::iconMoreNameLabels(l: $l),
			self::previewLabels(l: $l),
		);
	}//end formLabels()

	/**
	 * The texts of the frame of the dialog: title, scope and tabs.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function frameLabels(IL10N $l): array {
		return [
			'title' => $l->t('Menu settings'),
			'close' => $l->t('Close'),
			'scope' => $l->t('Set for'),
			'everyone' => $l->t('For everyone'),
			'onlyMe' => $l->t('Only for me'),
			'everyoneHelp' => $l->t('You set the default for the whole organisation. People change their own menu items themselves.'),
			'onlyMeHelp' => $l->t('You change your own menu items. The rest follows the organisation\'s settings.'),
			'tabs' => $l->t('Parts of the menu settings'),
			'tabItems' => $l->t('Menu items'),
			'tabConfiguration' => $l->t('Configuration'),
			'tabTheming' => $l->t('Theming'),
		];
	}//end frameLabels()

	/**
	 * The texts of the apps list and its row actions.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function appLabels(IL10N $l): array {
		return [
			'apps' => $l->t('Apps'),
			'appsHelp' => $l->t('Drag or use Alt with an arrow key to reorder. Pinned to the top bar: {count} of {max}.'),
			'moveUp' => $l->t('Move {app} up'),
			'moveDown' => $l->t('Move {app} down'),
			'pin' => $l->t('Pin {app} to the top bar'),
			'show' => $l->t('Show {app}'),
			'edit' => $l->t('Edit {app}'),
			'delete' => $l->t('Delete {app}'),
		];
	}//end appLabels()

	/**
	 * The texts of the external apps section.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function externalLabels(IL10N $l): array {
		return [
			'external' => $l->t('External apps'),
			'externalHelp' => $l->t('Links to other systems. They always open in a new tab.'),
			'addExternal' => $l->t('Add external app'),
			'noExternal' => $l->t('No external apps yet.'),
		];
	}//end externalLabels()

	/**
	 * The texts of the menu style and the grid size controls.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function menuStyleLabels(IL10N $l): array {
		return [
			'menuStyle' => $l->t('Menu style'),
			'workplace' => $l->t('Workplace menu'),
			'workplaceHelp' => $l->t('A grid of apps under the All apps button, with sections and create actions.'),
			'classic' => $l->t('Classic Nextcloud menu'),
			'classicHelp' => $l->t('A row of app icons in the top bar, as Nextcloud ships it.'),
			'grid' => $l->t('Grid'),
			'gridHelp' => $l->t('The preview follows the numbers.'),
			'columns' => $l->t('Columns'),
			'columnsHelp' => $l->t('2 to 5 side by side'),
			'fewerColumns' => $l->t('Fewer columns'),
			'moreColumns' => $l->t('More columns'),
		];
	}//end menuStyleLabels()

	/**
	 * The texts of the rows and the rows above More.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function rowLabels(IL10N $l): array {
		return [
			'rows' => $l->t('Rows'),
			'rowsHelp' => $l->t('The total, after that the menu scrolls'),
			'fewerRows' => $l->t('Fewer rows'),
			'moreRows' => $l->t('More rows'),
			'rowsAboveFold' => $l->t('Rows above More'),
			'rowsAboveFoldHelp' => $l->t('The rest sits below the fold'),
			'fewerRowsAboveFold' => $l->t('Fewer rows above More'),
			'moreRowsAboveFold' => $l->t('More rows above More'),
			'moreApps' => $l->t('More'),
		];
	}//end rowLabels()

	/**
	 * The texts of the grid preview and the sections.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function sectionLabels(IL10N $l): array {
		return [
			'gridPreview' => $l->t('Preview: {columns} columns, {fold} rows above More, {rows} rows in total. More scrolls.'),
			'sections' => $l->t('Sections'),
			'showExternalApps' => $l->t('Show external apps'),
			'showExternalAppsHelp' => $l->t('The External apps section under the apps.'),
			'manageApps' => $l->t('Manage apps'),
			'newTab' => $l->t('(opens in a new tab)'),
			'adminsOnly' => $l->t('Admins only'),
			'manageHelp' => $l->t('Installing or disabling apps happens in the Nextcloud admin settings.'),
			'setByAdmin' => $l->t('Your administrator sets the configuration.'),
		];
	}//end sectionLabels()

	/**
	 * The texts of the shape and tiles of the items.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function shapeLabels(IL10N $l): array {
		return [
			'shape' => $l->t('Shape of the items'),
			'round' => $l->t('Round'),
			'square' => $l->t('Square'),
			'look' => $l->t('Display'),
			'tiles' => $l->t('Show items as tiles'),
			'tilesHelp' => $l->t('Each item gets a card with a border and background.'),
		];
	}//end shapeLabels()

	/**
	 * The texts of the payoff, icon size and icon colour.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function displayLabels(IL10N $l): array {
		return [
			'payoff' => $l->t('Show payoff'),
			'payoffHelp' => $l->t('The line under the name, for example Cases and Woo.'),
			'iconSize' => $l->t('Icon size'),
			'small' => $l->t('Small'),
			'large' => $l->t('Large'),
			'iconColour' => $l->t('Icon colour'),
			'brand' => $l->t('Brand colour'),
			'neutral' => $l->t('Neutral'),
			'preview' => $l->t('Preview'),
		];
	}//end displayLabels()

	/**
	 * The texts of reset, cancel, save and their failures.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function saveLabels(IL10N $l): array {
		return [
			'reset' => $l->t('Reset to default'),
			'resetEveryone' => $l->t('Reset the menu for everyone to the shipped default?'),
			'resetOnlyMe' => $l->t('Reset your menu items to the organisation\'s default?'),
			'cancel' => $l->t('Cancel'),
			'save' => $l->t('Save'),
			'saveFailed' => $l->t('The settings could not be saved.'),
			'loadFailed' => $l->t('The settings could not be loaded.'),
		];
	}//end saveLabels()

	/**
	 * The texts of the title, payoff and URL of the external app form.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function externalFormLabels(IL10N $l): array {
		return [
			'editExternal' => $l->t('Edit external app'),
			'fieldTitle' => $l->t('Title'),
			'fieldTitleHelp' => $l->t('The name in the menu.'),
			'fieldPayoff' => $l->t('Payoff'),
			'fieldPayoffHelp' => $l->t('The line under the name. May stay empty.'),
			'fieldUrl' => $l->t('URL'),
			'fieldUrlHelp' => $l->t('Starts with https://.'),
		];
	}//end externalFormLabels()

	/**
	 * The texts of the icon choice and the form validation.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function iconUploadLabels(IL10N $l): array {
		return [
			'icon' => $l->t('Icon'),
			'iconLibrary' => $l->t('Icon from the library'),
			'upload' => $l->t('Upload your own icon'),
			'uploadHelp' => $l->t('SVG or PNG, square, up to 100 kB'),
			'uploaded' => $l->t('Your own icon'),
			'uploadFailed' => $l->t('The icon could not be uploaded. Use an SVG or PNG of at most 100 kB.'),
			'formPreview' => $l->t('How it looks in the menu'),
			'alwaysNewTab' => $l->t('An external app always opens in a new tab.'),
			'add' => $l->t('Add'),
			'titleRequired' => $l->t('Enter a title.'),
			'urlRequired' => $l->t('Enter an address that starts with https://.'),
		];
	}//end iconUploadLabels()

	/**
	 * The texts of the names of the first library icons.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function iconNameLabels(IL10N $l): array {
		return [
			'iconLink' => $l->t('Link'),
			'iconGlobe' => $l->t('Globe'),
			'iconBuilding' => $l->t('Building'),
			'iconNews' => $l->t('News'),
			'iconBook' => $l->t('Book'),
			'iconChart' => $l->t('Chart'),
			'iconMap' => $l->t('Map'),
		];
	}//end iconNameLabels()

	/**
	 * The texts of the names of the remaining library icons.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function iconMoreNameLabels(IL10N $l): array {
		return [
			'iconPeople' => $l->t('People'),
			'iconSupport' => $l->t('Support'),
			'iconEuro' => $l->t('Euro'),
			'iconScales' => $l->t('Scales'),
			'iconTruck' => $l->t('Truck'),
			'iconKey' => $l->t('Key'),
			'iconShield' => $l->t('Shield'),
			'iconTree' => $l->t('Tree'),
			'iconStar' => $l->t('Star'),
		];
	}//end iconMoreNameLabels()

	/**
	 * The texts of the preview sentence and its parts.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The texts, by key.
	 */
	private static function previewLabels(IL10N $l): array {
		return [
			'previewSentence' => $l->t('{shape}, {size} icons in {colour}, {payoff} and {tiles}.'),
			'sizeLarge' => $l->t('large'),
			'sizeSmall' => $l->t('small'),
			'colourBrand' => $l->t('the brand colour'),
			'colourNeutral' => $l->t('grey'),
			'withPayoff' => $l->t('with payoff'),
			'withoutPayoff' => $l->t('without payoff'),
			'withTiles' => $l->t('with tiles'),
			'withoutTiles' => $l->t('without tiles'),
		];
	}//end previewLabels()

	/**
	 * The labels and notes of the two create switches and the contacts menu switch in
	 * Configuration, Sections.
	 *
	 * @param IL10N $l The language of this request.
	 *
	 * @return array<string, string> The labels, by key.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-create-button-and-the-create-row-switch-on-and-off-independently-req-tqqt-001
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-contacts-menu-in-the-top-bar-switches-off-for-a-person-req-tqcm-001
	 */
	private static function createLabels(IL10N $l): array {
		return [
			'showCreateButton' => $l->t('Create button in the top bar'),
			'showCreateButtonHelp' => $l->t('The plus button before the notifications, on every page.'),
			'showCreateRow' => $l->t('Create row in the apps menu'),
			'showCreateRowHelp' => $l->t('The Create row at the bottom of the menu.'),
			'showContactsMenu' => $l->t('Contacts button in the top bar'),
			'showContactsMenuHelp' => $l->t('The address book next to the notifications. Off: the button disappears, the Contacts app stays in the menu.'),
			'createSwitchesPersonal' => $l->t('People can change these for themselves in Menu settings.'),
		];
	}//end createLabels()

	/**
	 * The texts of the personal policy (apps-menu-personal-policy).
	 *
	 * @param IL10N $l The app's translations.
	 *
	 * @return array<string, string> Key to text.
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-menu-settings-show-what-a-person-may-not-change-req-tqpp-004
	 */
	private static function policyLabels(IL10N $l): array {
		return [
			'policyTitle' => $l->t('What people may change'),
			'policyHelp' => $l->t('For each part of the menu: people may change it, only add to it, or it is fixed for everyone.'),
			'policyFree' => $l->t('People may change this'),
			'policyAdditive' => $l->t('Only add'),
			'policyFixed' => $l->t('Fixed'),
			'policyOrder' => $l->t('Order of the apps'),
			'policyPinned' => $l->t('Pinned apps'),
			'policyHidden' => $l->t('Hidden apps'),
			'policySetByAdmin' => $l->t('Set by the administrator'),
			'policySetByAdminItems' => $l->t('Some of these are set by the administrator.'),
		];
	}//end policyLabels()

	/**
	 * The texts of Show titles and Show titles in the top bar (apps-menu-show-titles).
	 *
	 * @param IL10N $l The app's translations.
	 *
	 * @return array<string, string> Key to text.
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-and-the-setup-wizard-offer-show-titles-req-tqmt-004
	 */
	private static function titleLabels(IL10N $l): array {
		return [
			'titles' => $l->t('Show titles'),
			'titlesHelp' => $l->t('The name of the app under or next to the icon. Off: icons only, the name appears as a tooltip.'),
			'topBarTitles' => $l->t('Show titles in the top bar'),
			'topBarTitlesHelp' => $l->t('The name next to the icon of every pinned app in the top bar. Off: icons only, the name appears as a tooltip.'),
			'payoffNeedsTitles' => $l->t('Only with Show titles.'),
			'withoutTitles' => $l->t('without titles'),
		];
	}//end titleLabels()
}//end class
