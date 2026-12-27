<?php

/**
 * Thematiq Layout Option Values.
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
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * What each layout option is called, what it accepts and what it means when
 * nobody says anything: pure lookups with no dependencies, so the service
 * that resolves the options, the controller that stores them and the
 * configuration bundle that carries them all validate the same way.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/config-portability/spec.md
 */
final class LayoutOptionValues {

	/**
	 * The app config key holding the navigation width, in pixels.
	 *
	 * @var string
	 */
	public const NAVIGATION_WIDTH_KEY = 'navigation_width';

	/**
	 * The app config key holding the selected navigation entry's style.
	 *
	 * @var string
	 */
	public const NAVIGATION_ACTIVE_STYLE_KEY = 'navigation_active_style';

	/**
	 * The app config key holding how the navigation's entries are drawn. A set declares it; the settings
	 * page has no control for it, but a stored value (occ) wins over the set.
	 *
	 * @var string
	 */
	public const NAVIGATION_ENTRY_STYLE_KEY = 'navigation_entry_style';

	/**
	 * The app config key holding how the surfaces' corners are drawn. A set declares it; the settings
	 * page has no control for it, but a stored value (occ) wins over the set.
	 *
	 * @var string
	 */
	public const SURFACE_CORNERS_KEY = 'surface_corners';

	/**
	 * The app config key holding how the content container sits in the window. A set declares it; the settings
	 * page has no control for it, but a stored value (occ) wins over the set.
	 *
	 * @var string
	 */
	public const CONTENT_CONTAINER_KEY = 'content_container';

	/**
	 * The app config key holding where the brand stripe is drawn.
	 *
	 * @var string
	 */
	public const BRAND_STRIPE_PLACEMENT_KEY = 'brand_stripe_placement';

	/**
	 * The app config key holding which edge of the top bar the brand stripe runs along.
	 *
	 * @var string
	 */
	public const BRAND_STRIPE_EDGE_KEY = 'brand_stripe_edge';

	/**
	 * The app config key holding the login watermark choice.
	 *
	 * @var string
	 */
	public const LOGIN_WATERMARK_KEY = 'login_watermark';

	/**
	 * The app config key holding whether the page watermark is drawn behind the content of every
	 * signed-in page (`1`) or not (`0`, the default).
	 *
	 * @var string
	 */
	public const PAGE_WATERMARK_KEY = 'page_watermark';

	/**
	 * The app config key holding the top bar's style.
	 *
	 * @var string
	 */
	public const HEADER_STYLE_KEY = 'header_style';

	/**
	 * The app config key holding which logo the workplace brand block draws.
	 *
	 * @var string
	 */
	public const WORKPLACE_BAR_LOGO_KEY = 'workplace_bar_logo';

	/**
	 * The narrowest navigation an administrator may ask for, in pixels.
	 *
	 * @var int
	 */
	public const NAVIGATION_WIDTH_MIN = 200;

	/**
	 * The widest navigation an administrator may ask for, in pixels.
	 *
	 * @var int
	 */
	public const NAVIGATION_WIDTH_MAX = 480;

	/**
	 * The selected entry as Nextcloud draws it: the primary wash and stripe.
	 *
	 * @var string
	 */
	public const ACTIVE_STYLE_DEFAULT = 'default';

	/**
	 * The selected entry as a soft tint of the accent with the accent's dark
	 * text in a bold label; the primary wash where a set names no accent.
	 *
	 * @var string
	 */
	public const ACTIVE_STYLE_SOFT = 'soft';

	/**
	 * The selected entry on the primary's light tint, a straight 2px rail in
	 * the primary along its inline start and the primary as its bold label.
	 *
	 * @var string
	 */
	public const ACTIVE_STYLE_RAIL = 'rail';

	/**
	 * The navigation's entries as Nextcloud draws them, its settings foldout a full-width button.
	 *
	 * @var string
	 */
	public const ENTRY_STYLE_DEFAULT = 'default';

	/**
	 * The navigation's entries flat: the settings foldout above the footer drawn as one of the entries,
	 * an entry's name in the entry's own weight. The shared rules are in `css/navigation-entry-flat.css`.
	 *
	 * @var string
	 */
	public const ENTRY_STYLE_FLAT = 'flat';

	/**
	 * Surface corners as the set's tokens draw them.
	 *
	 * @var string
	 */
	public const CORNERS_DEFAULT = 'default';

	/**
	 * Square corners on cards, tabs, widgets and the content container. The shared rules are in
	 * `css/surface-corners-square.css`.
	 *
	 * @var string
	 */
	public const CORNERS_SQUARE = 'square';

	/**
	 * The content container as Nextcloud draws it, a card in from the window with rounded corners.
	 *
	 * @var string
	 */
	public const CONTAINER_DEFAULT = 'default';

	/**
	 * The content container flush with the window, no margin and no rounding. The shared rules are in
	 * `css/content-container-flush.css`.
	 *
	 * @var string
	 */
	public const CONTAINER_FLUSH = 'flush';

	/**
	 * The stripe on the top bar and along the top of the login card: how it
	 * has always been drawn.
	 *
	 * @var string
	 */
	public const PLACEMENT_HEADER_AND_LOGIN = 'header-and-login';

	/**
	 * The stripe on the top bar only.
	 *
	 * @var string
	 */
	public const PLACEMENT_HEADER = 'header';

	/**
	 * The stripe on the login card only.
	 *
	 * @var string
	 */
	public const PLACEMENT_LOGIN = 'login';

	/**
	 * The stripe along the bottom edge of the top bar: how it has always been drawn.
	 *
	 * @var string
	 */
	public const EDGE_BOTTOM = 'bottom';

	/**
	 * The stripe along the top edge of the top bar, a band above everything in it.
	 *
	 * @var string
	 */
	public const EDGE_TOP = 'top';

	/**
	 * The brand block draws the set's square emblem: how it has always been drawn.
	 *
	 * @var string
	 */
	public const BAR_LOGO_EMBLEM = 'emblem';

	/**
	 * The brand block draws the organisation's full logo from Nextcloud theming
	 * (its header logo) first, then a divider, then the organisation and the app's name.
	 *
	 * @var string
	 */
	public const BAR_LOGO_WORDMARK = 'wordmark';

	/**
	 * The brand block draws no logo, only the organisation and the app's name.
	 *
	 * @var string
	 */
	public const BAR_LOGO_NONE = 'none';

	/**
	 * The top bar as Nextcloud draws it: its logo, the current app's name,
	 * its own avatar.
	 *
	 * @var string
	 */
	public const HEADER_STYLE_DEFAULT = 'default';

	/**
	 * The workplace top bar (the DqHeader board): no logo and no app name, the
	 * search beside the grid button, and the bell, a divider and the name
	 * and role of the signed-in person at the end. Only drawn with the light
	 * workplace layout.
	 *
	 * @var string
	 */
	public const HEADER_STYLE_WORKPLACE = 'workplace';

	/**
	 * The hairline top bar (the La Frankendesk Header board): the workplace bar
	 * with a white ground and a 1px line under it, the logo with its wordmark
	 * at the start, the search as a button and a light active app. It loads the
	 * workplace bar and draws its differences over it. Only drawn with the light
	 * workplace layout.
	 *
	 * @var string
	 */
	public const HEADER_STYLE_HAIRLINE = 'hairline';

	/**
	 * The dark workplace bar (boards officeeu/Header and Main): the workplace bar
	 * drawn on the set's own header colour, with light text and icons and a light
	 * search field. Loads `css/header-dark.css` right after the workplace bar.
	 * Only drawn with the light workplace layout.
	 *
	 * @var string
	 */
	public const HEADER_STYLE_DARK = 'dark';

	/**
	 * The header styles that draw the workplace bar: the hairline bar is the
	 * workplace bar with its own differences on top.
	 *
	 * @var array<int, string>
	 */
	public const WORKPLACE_HEADER_STYLES = [self::HEADER_STYLE_WORKPLACE, self::HEADER_STYLE_HAIRLINE, self::HEADER_STYLE_DARK];

	/**
	 * The layout options, with their values, that together draw the workplace top bar: the light
	 * workplace layout and the workplace header.
	 *
	 * @var array<string, string>
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
	 */
	public const WORKPLACE_TOP_BAR = [
		LayoutOptionsService::WORKPLACE_LAYOUT_KEY => LayoutOptionsService::LAYOUT_LIGHT,
		self::HEADER_STYLE_KEY => self::HEADER_STYLE_WORKPLACE,
	];

	/**
	 * The values each option may hold, by app config key, the two older
	 * options included. The navigation width is a whole number of pixels in
	 * its range instead, and is not listed.
	 *
	 * @var array<string, array<int, string>>
	 */
	public const VALUES = [
		LayoutOptionsService::WORKPLACE_LAYOUT_KEY => LayoutOptionsService::LAYOUTS,
		LayoutOptionsService::BRAND_STRIPE_KEY => ['1', '0'],
		self::NAVIGATION_ACTIVE_STYLE_KEY => [self::ACTIVE_STYLE_DEFAULT, self::ACTIVE_STYLE_SOFT, self::ACTIVE_STYLE_RAIL],
		self::NAVIGATION_ENTRY_STYLE_KEY => [self::ENTRY_STYLE_DEFAULT, self::ENTRY_STYLE_FLAT],
		self::SURFACE_CORNERS_KEY => [self::CORNERS_DEFAULT, self::CORNERS_SQUARE],
		self::CONTENT_CONTAINER_KEY => [self::CONTAINER_DEFAULT, self::CONTAINER_FLUSH],
		self::BRAND_STRIPE_PLACEMENT_KEY => [self::PLACEMENT_HEADER_AND_LOGIN, self::PLACEMENT_HEADER, self::PLACEMENT_LOGIN],
		self::BRAND_STRIPE_EDGE_KEY => [self::EDGE_BOTTOM, self::EDGE_TOP],
		self::LOGIN_WATERMARK_KEY => ['1', '0'],
		self::PAGE_WATERMARK_KEY => ['1', '0'],
		self::HEADER_STYLE_KEY => [self::HEADER_STYLE_DEFAULT, self::HEADER_STYLE_WORKPLACE, self::HEADER_STYLE_HAIRLINE, self::HEADER_STYLE_DARK],
		self::WORKPLACE_BAR_LOGO_KEY => [self::BAR_LOGO_EMBLEM, self::BAR_LOGO_WORDMARK, self::BAR_LOGO_NONE],
	];

	/**
	 * What each of the newer options resolves to when neither the
	 * administrator nor the set says anything: the behaviour every set had
	 * before the option existed. The navigation width is Nextcloud's own.
	 *
	 * @var array<string, string>
	 */
	public const DEFAULTS = [
		self::NAVIGATION_WIDTH_KEY => '',
		self::NAVIGATION_ACTIVE_STYLE_KEY => self::ACTIVE_STYLE_DEFAULT,
		self::BRAND_STRIPE_PLACEMENT_KEY => self::PLACEMENT_HEADER_AND_LOGIN,
		self::LOGIN_WATERMARK_KEY => '1',
		self::HEADER_STYLE_KEY => self::HEADER_STYLE_DEFAULT,
		self::BRAND_STRIPE_EDGE_KEY => self::EDGE_BOTTOM,
		self::WORKPLACE_BAR_LOGO_KEY => self::BAR_LOGO_EMBLEM,
		self::PAGE_WATERMARK_KEY => '0',
		self::NAVIGATION_ENTRY_STYLE_KEY => self::ENTRY_STYLE_DEFAULT,
		self::SURFACE_CORNERS_KEY => self::CORNERS_DEFAULT,
		self::CONTENT_CONTAINER_KEY => self::CONTAINER_DEFAULT,
	];

	/**
	 * The nine layout options as the configuration bundle names them under
	 * `config.layoutOptions`, with the app config key each is stored under.
	 *
	 * @var array<string, string>
	 */
	public const BUNDLE_KEYS = [
		'workplaceLayout' => LayoutOptionsService::WORKPLACE_LAYOUT_KEY,
		'brandStripe' => LayoutOptionsService::BRAND_STRIPE_KEY,
		'navigationWidth' => self::NAVIGATION_WIDTH_KEY,
		'navigationActiveStyle' => self::NAVIGATION_ACTIVE_STYLE_KEY,
		'brandStripePlacement' => self::BRAND_STRIPE_PLACEMENT_KEY,
		'loginWatermark' => self::LOGIN_WATERMARK_KEY,
		'headerStyle' => self::HEADER_STYLE_KEY,
		'brandStripeEdge' => self::BRAND_STRIPE_EDGE_KEY,
		'workplaceBarLogo' => self::WORKPLACE_BAR_LOGO_KEY,
	];

	/**
	 * A manifest value or a stored string as the option's string form, or
	 * null when it is not one the option accepts. A width may be declared as
	 * a number (`264`) or a string (`"264"`); a flag may be a boolean, the way
	 * a manifest says `"brand_stripe": true`; the empty string always means
	 * "follow the theme".
	 *
	 * @param string $key The app config key.
	 * @param mixed $value The declared or stored value.
	 *
	 * @return string|null The accepted string form, or null.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 */
	public static function accepted(string $key, mixed $value): ?string {
		if ($value === LayoutOptionsService::FOLLOW_SET) {
			return LayoutOptionsService::FOLLOW_SET;
		}

		if ($key === self::NAVIGATION_WIDTH_KEY) {
			return self::acceptedWidth(value: $value);
		}

		return self::acceptedChoice(key: $key, value: $value);
	}//end accepted()

	/**
	 * A value of a listed option: a boolean for a flag, or one of its listed strings.
	 *
	 * @param string $key The app config key.
	 * @param mixed $value The declared or stored value.
	 *
	 * @return string|null The accepted string form, or null.
	 */
	private static function acceptedChoice(string $key, mixed $value): string|null {
		$choices = (self::VALUES[$key] ?? []);
		if (is_bool($value) === true && in_array('1', $choices, true) === true) {
			return self::flag(value: $value);
		}

		if (is_string($value) === true && in_array($value, $choices, true) === true) {
			return $value;
		}

		return null;
	}//end acceptedChoice()

	/**
	 * A width as its string form, when it is a whole number of pixels in range.
	 *
	 * @param mixed $value The declared or stored value.
	 *
	 * @return string|null The width, or null.
	 */
	private static function acceptedWidth(mixed $value): ?string {
		if (self::isWholeNumber(value: $value) === false) {
			return null;
		}

		$width = (int)$value;
		if ($width < self::NAVIGATION_WIDTH_MIN || $width > self::NAVIGATION_WIDTH_MAX) {
			return null;
		}

		return (string)$width;
	}//end acceptedWidth()

	/**
	 * Whether a value is an integer or a string of digits only.
	 *
	 * @param mixed $value The value.
	 *
	 * @return bool True for a whole number.
	 */
	private static function isWholeNumber(mixed $value): bool {
		return is_int($value) === true || (is_string($value) === true && preg_match('/^[0-9]+$/', $value) === 1);
	}//end isWholeNumber()

	/**
	 * A boolean as the stored flag.
	 *
	 * @param bool $value The flag.
	 *
	 * @return string `1` or `0`.
	 */
	private static function flag(bool $value): string {
		if ($value === true) {
			return '1';
		}

		return '0';
	}//end flag()

	/**
	 * The `config.layoutOptions` section of a bundle as the values to store,
	 * by app config key. A missing section or key is "follow the theme"; a
	 * value an option refuses is reported and read as "follow" too, so the
	 * caller writes nothing.
	 *
	 * @param mixed $options The decoded section, or null.
	 * @param array<int, array<string, mixed>> $errors Accumulator, appended to on failure.
	 *
	 * @return array<string, string> App config key to the value to store.
	 *
	 * @spec openspec/specs/config-portability/spec.md#requirement-the-layout-options-travel-in-the-bundle
	 */
	public static function fromBundle(mixed $options, array &$errors): array {
		$options = self::bundleOptions(options: $options, errors: $errors);
		$resolved = [];
		foreach (self::BUNDLE_KEYS as $name => $key) {
			$value = ($options[$name] ?? '');
			if (is_string($value) === false || self::accepted(key: $key, value: $value) === null) {
				$errors[] = ['section' => 'config', 'message' => '"config.layoutOptions.' . $name . '" is not a value the option accepts.'];
				$value = '';
			}

			$resolved[$key] = $value;
		}

		return $resolved;
	}//end fromBundle()

	/**
	 * The bundle's `config.layoutOptions` as an object; absent is none, anything else is reported and read as none.
	 *
	 * @param mixed $options The section.
	 * @param array<int, array{section: string, message: string}> $errors Appended to.
	 *
	 * @return array<array-key, mixed> The options.
	 */
	private static function bundleOptions(mixed $options, array &$errors): array {
		if (is_array($options) === true) {
			return $options;
		}

		if ($options !== null) {
			$errors[] = ['section' => 'config', 'message' => '"config.layoutOptions" must be an object.'];
		}

		return [];
	}//end bundleOptions()
}//end class
