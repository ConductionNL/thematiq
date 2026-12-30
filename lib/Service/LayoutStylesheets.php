<?php

/**
 * Thematiq Layout Stylesheets.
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
 * The conditional stylesheets the resolved layout options switch on, in the
 * order a page loads them. Built by LayoutOptionsService.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
final class LayoutStylesheets {

	/**
	 * The apps with content of their own that a board draws, under `css/workplace-apps/`: what every
	 * app shares (the navigation rows, list rows, panels and the rail) is in `css/workplace-layout.css`,
	 * and the top bar's brand fallback in `css/header-workplace.css`, so only these three pay a sheet more.
	 *
	 * @var string[]
	 */
	public const array APP_LAYERS = ['mail', 'calendar', 'deck', 'notes', 'spreed', 'files', 'tables', 'tasks', 'contacts', 'settings'];

	/**
	 * The stylesheet the light layout adds for one app, only on that app's own pages: the app's own
	 * sheet under `css/workplace-apps/`, with what exists in that app alone.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 * @param string|null $appId The rendered app.
	 *
	 * @return array<int, string> No stylesheet, or the app's own.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-what-stays-app-specific-is-listed-req-tqss-006
	 */
	public function forApp(array $resolved, ?string $appId): array {
		if ($resolved['workplaceLayout'] !== LayoutOptionsService::LAYOUT_LIGHT || in_array($appId, self::APP_LAYERS, true) === false) {
			return [];
		}

		return ['workplace-apps/' . $appId];
	}//end forApp()

	/**
	 * The stylesheet of the light layout for the login page and the guest pages that share `#body-login`.
	 *
	 * @var string
	 */
	public const string LOGIN_STYLESHEET = 'workplace-login';

	/**
	 * The brand stripe's fill-in motion, loaded only on a page that is not a signed-in user's page.
	 *
	 * @var string
	 */
	public const string STRIPE_MOTION_STYLESHEET = 'brand-motion-stripe';

	/**
	 * The collapsed app navigation's sheet, loaded with the workplace header styles together with
	 * js/navigation-collapse.js (never with Nextcloud's own header).
	 *
	 * @var string
	 */
	public const string NAVIGATION_COLLAPSE_STYLESHEET = 'navigation-collapse';

	/**
	 * The hairline bar's differences, loaded right after the workplace bar
	 * (`header_style` = `hairline`, the La Frankendesk Header board).
	 *
	 * @var string
	 */
	public const string HEADER_HAIRLINE_STYLESHEET = 'header-hairline';

	/**
	 * The dark bar's differences, loaded right after the workplace bar
	 * (`header_style` = `dark`, boards officeeu/Header and Main).
	 *
	 * @var string
	 */
	public const string HEADER_DARK_STYLESHEET = 'header-dark';

	/**
	 * The page's stylesheets with the light layout's login sheet right after the layout's own, on every
	 * render that is not a signed-in user's page (the login page, a guest, error or public page, or a
	 * context Nextcloud adds later). A user's page never shows the login card, so it does not load it.
	 *
	 * @param array<int, string> $files The stylesheets {@see self::forOptions()} gave the page.
	 * @param array<string, mixed> $resolved The resolved options.
	 * @param string $context The render context.
	 *
	 * @return array<int, string> The stylesheets.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-no-page-pays-more-layout-css-than-mail-paid-req-tqss-007
	 */
	public function withContext(array $files, array $resolved, string $context): array {
		if ($context === 'user') {
			return $files;
		}

		$files = $this->withStripeMotion(files: $files, resolved: $resolved);
		$at = array_search(LayoutOptionsService::LIGHT_LAYOUT_STYLESHEET, $files, true);
		if ($at === false || $resolved['workplaceLayout'] !== LayoutOptionsService::LAYOUT_LIGHT) {
			return $files;
		}

		array_splice($files, ((int)$at + 1), 0, [self::LOGIN_STYLESHEET]);
		return $files;
	}//end withContext()

	/**
	 * The stripe's fill-in motion, right after the last brand stripe sheet, while the stripe shows on the
	 * login card. Only {@see self::withContext()} calls it, so a signed-in user's page never loads it.
	 *
	 * @param array<int, string> $files The stylesheets so far.
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> The stylesheets.
	 *
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-the-stripe-is-one-conditional-stylesheet
	 */
	private function withStripeMotion(array $files, array $resolved): array {
		if (in_array('brand-stripe', $files, true) === false
			|| ($resolved['brandStripePlacement'] ?? null) === LayoutOptionValues::PLACEMENT_HEADER
		) {
			return $files;
		}

		$last = 0;
		foreach ($files as $index => $file) {
			if (str_starts_with($file, 'brand-stripe') === true) {
				$last = $index;
			}
		}

		array_splice($files, ($last + 1), 0, [self::STRIPE_MOTION_STYLESHEET]);
		return $files;
	}//end withStripeMotion()

	/**
	 * The stylesheets of the workplace layout, the brand stripe and the navigation, in that order.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> The stylesheets.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md
	 */
	public function forOptions(array $resolved): array {
		return array_merge(
			$this->workplaceStylesheets(resolved: $resolved),
			$this->brandStripeStylesheets(resolved: $resolved),
			$this->navigationStylesheets(resolved: $resolved),
			$this->surfaceCornersStylesheets(resolved: $resolved),
			$this->pageWatermarkStylesheets(resolved: $resolved)
		);
	}//end forOptions()

	/**
	 * The stylesheets of the light workplace layout: the layout, the watermark switched off, the workplace header.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> The stylesheets.
	 */
	private function workplaceStylesheets(array $resolved): array {
		if ($resolved['workplaceLayout'] !== LayoutOptionsService::LAYOUT_LIGHT) {
			return [];
		}

		$files = [LayoutOptionsService::LIGHT_LAYOUT_STYLESHEET];
		if ($resolved['loginWatermark'] === false) {
			$files[] = 'login-watermark-off';
		}

		return array_merge($files, $this->headerStylesheets(resolved: $resolved), $this->barLogoStylesheets(resolved: $resolved));
	}//end workplaceStylesheets()

	/**
	 * The stylesheets of the workplace header style.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> The stylesheets.
	 */
	private function headerStylesheets(array $resolved): array {
		$files = [];
		if (in_array($resolved['headerStyle'], LayoutOptionValues::WORKPLACE_HEADER_STYLES, true) === true) {
			$files[] = LayoutOptionsService::HEADER_WORKPLACE_STYLESHEET;
			$files[] = self::NAVIGATION_COLLAPSE_STYLESHEET;
		}

		if ($resolved['headerStyle'] === LayoutOptionValues::HEADER_STYLE_HAIRLINE) {
			$files[] = self::HEADER_HAIRLINE_STYLESHEET;
		}

		if ($resolved['headerStyle'] === LayoutOptionValues::HEADER_STYLE_DARK) {
			$files[] = self::HEADER_DARK_STYLESHEET;
		}

		return $files;
	}//end headerStylesheets()

	/**
	 * The stylesheet of the logo the workplace brand block draws, only while a workplace header is on.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> `header-bar-logo-wordmark` or `header-bar-logo-none`; empty for the emblem.
	 *
	 * @spec openspec/specs/workplace-header-brand/spec.md
	 */
	private function barLogoStylesheets(array $resolved): array {
		if (in_array($resolved['headerStyle'], LayoutOptionValues::WORKPLACE_HEADER_STYLES, true) === false) {
			return [];
		}

		$logo = ($resolved['workplaceBarLogo'] ?? LayoutOptionValues::BAR_LOGO_EMBLEM);
		if ($logo === LayoutOptionValues::BAR_LOGO_WORDMARK || $logo === LayoutOptionValues::BAR_LOGO_NONE) {
			return ['header-bar-logo-' . $logo];
		}

		return [];
	}//end barLogoStylesheets()

	/**
	 * The stylesheets of the brand stripe, of where it is placed when not everywhere, and of its top edge.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> The stylesheets.
	 */
	private function brandStripeStylesheets(array $resolved): array {
		if ($resolved['brandStripe'] !== true) {
			return [];
		}

		$files = ['brand-stripe'];
		if ($resolved['brandStripePlacement'] === LayoutOptionValues::PLACEMENT_HEADER) {
			$files[] = 'brand-stripe-header-only';
		} elseif ($resolved['brandStripePlacement'] === LayoutOptionValues::PLACEMENT_LOGIN) {
			$files[] = 'brand-stripe-login-only';
		}

		if ($resolved['brandStripeEdge'] === LayoutOptionValues::EDGE_TOP) {
			$files[] = 'brand-stripe-top';
		}

		return $files;
	}//end brandStripeStylesheets()

	/**
	 * The stylesheet of the page watermark, while it resolves to on. In either layout: the sheet
	 * draws on Nextcloud's own content panel, and a set without the option loads nothing.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> `page-watermark`, or none.
	 *
	 * @spec openspec/changes/page-watermark/specs/workplace-layout/spec.md
	 */
	private function pageWatermarkStylesheets(array $resolved): array {
		if (($resolved['pageWatermark'] ?? false) !== true) {
			return [];
		}

		return ['page-watermark'];
	}//end pageWatermarkStylesheets()

	/**
	 * The stylesheet of the square surface corners, while the set declares them.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> `surface-corners-square`, or none.
	 */
	private function surfaceCornersStylesheets(array $resolved): array {
		if (($resolved['surfaceCorners'] ?? null) !== LayoutOptionValues::CORNERS_SQUARE) {
			return [];
		}

		return ['surface-corners-square'];
	}//end surfaceCornersStylesheets()

	/**
	 * The stylesheets of the navigation width, the active style and the flat entry style.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> The stylesheets.
	 */
	private function navigationStylesheets(array $resolved): array {
		$files = [];
		if ($resolved['navigationWidth'] !== null) {
			$files[] = 'navigation-width';
		}

		if ($resolved['navigationActiveStyle'] === LayoutOptionValues::ACTIVE_STYLE_SOFT) {
			$files[] = 'navigation-active-soft';
		}

		if ($resolved['navigationActiveStyle'] === LayoutOptionValues::ACTIVE_STYLE_RAIL) {
			$files[] = 'navigation-active-rail';
		}

		return [...$files, ...$this->navigationEntryStylesheets(resolved: $resolved)];
	}//end navigationStylesheets()

	/**
	 * The stylesheet of the flat navigation entry style, while the set declares it.
	 *
	 * @param array<string, mixed> $resolved The resolved options.
	 *
	 * @return array<int, string> `navigation-entry-flat` and `navigation-settings-icon-filled`, each while its option is set.
	 */
	private function navigationEntryStylesheets(array $resolved): array {
		$files = [];
		if (($resolved['navigationEntryStyle'] ?? null) === LayoutOptionValues::ENTRY_STYLE_FLAT) {
			$files[] = 'navigation-entry-flat';
		}

		if (($resolved['navigationSettingsIcon'] ?? null) === LayoutOptionValues::SETTINGS_ICON_FILLED) {
			$files[] = 'navigation-settings-icon-filled';
		}

		return $files;
	}//end navigationEntryStylesheets()
}//end class
