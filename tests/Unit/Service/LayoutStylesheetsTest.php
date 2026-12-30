<?php

/**
 * Tests for the conditional stylesheets the layout options switch on.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LayoutStylesheets;
use PHPUnit\Framework\TestCase;

/**
 * Each option adds its own sheet in a fixed order, and a page that is not a signed-in user's adds the login sheets.
 */
class LayoutStylesheetsTest extends TestCase {

	/**
	 * The resolved options of a set that switches nothing on.
	 *
	 * @param array<string, mixed> $over Options to change.
	 *
	 * @return array<string, mixed> The options.
	 */
	private static function options(array $over = []): array {
		return array_merge(
			[
				'workplaceLayout' => 'default',
				'loginWatermark' => true,
				'headerStyle' => 'default',
				'workplaceBarLogo' => 'emblem',
				'brandStripe' => false,
				'brandStripePlacement' => 'header-and-login',
				'brandStripeEdge' => 'bottom',
				'navigationWidth' => null,
				'navigationActiveStyle' => 'default',
				'navigationEntryStyle' => 'default',
				'pageWatermark' => false,
			],
			$over
		);
	}//end options()

	/**
	 * Options that switch nothing on load no stylesheet.
	 *
	 * @return void
	 */
	public function testNothingSwitchedOnLoadsNothing(): void {
		$this->assertSame(expected: [], actual: (new LayoutStylesheets())->forOptions(resolved: self::options()));
	}//end testNothingSwitchedOnLoadsNothing()

	/**
	 * The light layout loads its sheet, the watermark switch-off, the workplace header and the bar logo, in that order.
	 *
	 * @return void
	 */
	public function testTheLightLayoutLoadsItsSheetsInOrder(): void {
		$files = (new LayoutStylesheets())->forOptions(
			resolved: self::options(
				over: ['workplaceLayout' => 'light', 'loginWatermark' => false, 'headerStyle' => 'workplace', 'workplaceBarLogo' => 'wordmark']
			)
		);

		$this->assertSame(
			expected: ['workplace-layout', 'login-watermark-off', 'header-workplace', 'navigation-collapse', 'header-bar-logo-wordmark'],
			actual: $files
		);
	}//end testTheLightLayoutLoadsItsSheetsInOrder()

	/**
	 * The hairline and dark bars add their differences after the workplace bar, and the emblem adds no logo sheet.
	 *
	 * @return void
	 */
	public function testTheHairlineAndDarkBarsFollowTheWorkplaceBar(): void {
		$hairline = (new LayoutStylesheets())->forOptions(
			resolved: self::options(over: ['workplaceLayout' => 'light', 'headerStyle' => 'hairline'])
		);
		$dark = (new LayoutStylesheets())->forOptions(
			resolved: self::options(over: ['workplaceLayout' => 'light', 'headerStyle' => 'dark', 'workplaceBarLogo' => 'none'])
		);

		$this->assertSame(expected: ['workplace-layout', 'header-workplace', 'header-hairline', 'navigation-collapse'], actual: $hairline);
		$this->assertSame(expected: ['workplace-layout', 'header-workplace', 'header-dark', 'navigation-collapse', 'header-bar-logo-none'], actual: $dark);
	}//end testTheHairlineAndDarkBarsFollowTheWorkplaceBar()

	/**
	 * The default layout loads none of the workplace sheets, whatever the header style says.
	 *
	 * @return void
	 */
	public function testTheDefaultLayoutLoadsNoWorkplaceSheets(): void {
		$files = (new LayoutStylesheets())->forOptions(resolved: self::options(over: ['headerStyle' => 'dark', 'loginWatermark' => false]));

		$this->assertSame(expected: [], actual: $files);
	}//end testTheDefaultLayoutLoadsNoWorkplaceSheets()

	/**
	 * The brand stripe adds its sheet, its placement sheet and its top edge, and nothing while it is off.
	 *
	 * @return void
	 */
	public function testTheBrandStripeAddsPlacementAndEdgeSheets(): void {
		$sheets = new LayoutStylesheets();

		$this->assertSame(expected: ['brand-stripe'], actual: $sheets->forOptions(resolved: self::options(over: ['brandStripe' => true])));
		$this->assertSame(
			expected: ['brand-stripe', 'brand-stripe-header-only', 'brand-stripe-top'],
			actual: $sheets->forOptions(
				resolved: self::options(over: ['brandStripe' => true, 'brandStripePlacement' => 'header', 'brandStripeEdge' => 'top'])
			)
		);
		$this->assertSame(
			expected: ['brand-stripe', 'brand-stripe-login-only'],
			actual: $sheets->forOptions(resolved: self::options(over: ['brandStripe' => true, 'brandStripePlacement' => 'login']))
		);
		$this->assertSame(
			expected: [],
			actual: $sheets->forOptions(
				resolved: self::options(over: ['brandStripe' => false, 'brandStripePlacement' => 'login', 'brandStripeEdge' => 'top'])
			)
		);
	}//end testTheBrandStripeAddsPlacementAndEdgeSheets()

	/**
	 * The navigation sheets follow the width, the active style and the flat entry style.
	 *
	 * @return void
	 */
	public function testTheNavigationSheetsFollowWidthActiveStyleAndEntryStyle(): void {
		$sheets = new LayoutStylesheets();

		$this->assertSame(
			expected: ['navigation-width', 'navigation-active-soft', 'navigation-entry-flat'],
			actual: $sheets->forOptions(
				resolved: self::options(over: ['navigationWidth' => 280, 'navigationActiveStyle' => 'soft', 'navigationEntryStyle' => 'flat'])
			)
		);
		$this->assertSame(
			expected: ['navigation-active-rail'],
			actual: $sheets->forOptions(resolved: self::options(over: ['navigationActiveStyle' => 'rail']))
		);
	}//end testTheNavigationSheetsFollowWidthActiveStyleAndEntryStyle()

	/**
	 * The page watermark sheet loads only while the option resolves to true, in either layout.
	 *
	 * @return void
	 */
	public function testThePageWatermarkLoadsOnlyWhenOn(): void {
		$sheets = new LayoutStylesheets();

		$this->assertSame(expected: ['page-watermark'], actual: $sheets->forOptions(resolved: self::options(over: ['pageWatermark' => true])));
		$this->assertSame(expected: [], actual: $sheets->forOptions(resolved: self::options(over: ['pageWatermark' => 'yes'])));
	}//end testThePageWatermarkLoadsOnlyWhenOn()

	/**
	 * The four groups are joined as layout, stripe, navigation, watermark.
	 *
	 * @return void
	 */
	public function testTheGroupsAreJoinedInOrder(): void {
		$files = (new LayoutStylesheets())->forOptions(
			resolved: self::options(over: ['workplaceLayout' => 'light', 'brandStripe' => true, 'navigationWidth' => 240, 'pageWatermark' => true])
		);

		$this->assertSame(expected: ['workplace-layout', 'brand-stripe', 'navigation-width', 'page-watermark'], actual: $files);
	}//end testTheGroupsAreJoinedInOrder()

	/**
	 * An app of its own gets its sheet in the light layout only, and no other app or layout gets one.
	 *
	 * @return void
	 */
	public function testAnAppGetsItsOwnSheetInTheLightLayoutOnly(): void {
		$sheets = new LayoutStylesheets();
		$light = self::options(over: ['workplaceLayout' => 'light']);

		$this->assertSame(expected: ['workplace-apps/deck'], actual: $sheets->forApp(resolved: $light, appId: 'deck'));
		$this->assertSame(expected: [], actual: $sheets->forApp(resolved: $light, appId: 'weather'));
		$this->assertSame(expected: [], actual: $sheets->forApp(resolved: $light, appId: null));
		$this->assertSame(expected: [], actual: $sheets->forApp(resolved: self::options(), appId: 'deck'));
	}//end testAnAppGetsItsOwnSheetInTheLightLayoutOnly()

	/**
	 * A signed-in user's page gets its sheets unchanged.
	 *
	 * @return void
	 */
	public function testASignedInUsersPageIsUnchanged(): void {
		$files = ['workplace-layout', 'brand-stripe'];

		$this->assertSame(
			expected: $files,
			actual: (new LayoutStylesheets())->withContext(files: $files, resolved: self::options(over: ['workplaceLayout' => 'light']), context: 'user')
		);
	}//end testASignedInUsersPageIsUnchanged()

	/**
	 * A guest page gets the login sheet right after the layout sheet, and the stripe motion after the last stripe sheet.
	 *
	 * @return void
	 */
	public function testAGuestPageGetsTheLoginSheetAndTheStripeMotion(): void {
		$resolved = self::options(over: ['workplaceLayout' => 'light', 'brandStripe' => true]);
		$files = (new LayoutStylesheets())->forOptions(resolved: $resolved);

		$this->assertSame(
			expected: ['workplace-layout', 'workplace-login', 'brand-stripe', 'brand-motion-stripe'],
			actual: (new LayoutStylesheets())->withContext(files: $files, resolved: $resolved, context: 'login')
		);
	}//end testAGuestPageGetsTheLoginSheetAndTheStripeMotion()

	/**
	 * The stripe motion goes after the last stripe sheet, and is not loaded when the stripe shows in the header only.
	 *
	 * @return void
	 */
	public function testTheStripeMotionFollowsTheLastStripeSheetAndSkipsHeaderOnly(): void {
		$sheets = new LayoutStylesheets();
		$login = self::options(over: ['brandStripe' => true, 'brandStripePlacement' => 'login', 'brandStripeEdge' => 'top']);
		$header = self::options(over: ['brandStripe' => true, 'brandStripePlacement' => 'header']);

		$this->assertSame(
			expected: ['brand-stripe', 'brand-stripe-login-only', 'brand-stripe-top', 'brand-motion-stripe'],
			actual: $sheets->withContext(files: $sheets->forOptions(resolved: $login), resolved: $login, context: 'guest')
		);
		$this->assertSame(
			expected: ['brand-stripe', 'brand-stripe-header-only'],
			actual: $sheets->withContext(files: $sheets->forOptions(resolved: $header), resolved: $header, context: 'guest')
		);
	}//end testTheStripeMotionFollowsTheLastStripeSheetAndSkipsHeaderOnly()

	/**
	 * Without the light layout sheet in the list, no login sheet is added.
	 *
	 * @return void
	 */
	public function testNoLoginSheetWithoutTheLightLayout(): void {
		$resolved = self::options();

		$this->assertSame(
			expected: ['navigation-width'],
			actual: (new LayoutStylesheets())->withContext(files: ['navigation-width'], resolved: $resolved, context: 'login')
		);
	}//end testNoLoginSheetWithoutTheLightLayout()
}//end class
