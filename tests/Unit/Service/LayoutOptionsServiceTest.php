<?php

/**
 * Unit tests for LayoutOptionsService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Service
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/brand-stripe/spec.md
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use InvalidArgumentException;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCA\Thematiq\Service\LayoutStylesheets;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * The two layout options resolve in three steps: a stored choice, else the
 * active set's default, else what every set had before the options existed.
 *
 * The set defaults are read from the SHIPPED token-sets.json, not from a
 * fixture: the claim under test is about the sets this release ships, and a
 * fixture would answer about itself.
 */
class LayoutOptionsServiceTest extends TestCase {

	/**
	 * The shipped sets that carry a layout block, each named on purpose.
	 *
	 * @var array<int, string>
	 */
	private const SETS_WITH_LAYOUT = [
		'frankendesk',
		'zuiddrecht',
		'wilgenboom',
		'vaartveld',
		'esdoornveen',
		'warmtepompacademie',
		'conduction-new',
		'northwind',
		'baarn',
		'zeeland',
		'kvk',
		'zuidwaard',
		'rijkshuisstijl',
		'commonground',
		'officeeu',
		'proxyservices',
	];

	/**
	 * The shipped sets that name one of the newer layout options.
	 *
	 * @var list<string>
	 */
	private const SETS_WITH_NEWER_DEFAULTS = [
		'frankendesk',
		'zuiddrecht',
		'conduction-new',
		'northwind',
		'baarn',
		'zeeland',
		'kvk',
		'zuidwaard',
		'rijkshuisstijl',
		'commonground',
		'officeeu',
		'proxyservices',
	];

	/**
	 * The stored app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The config mock, backed by {@see self::$stored}.
	 *
	 * @var IConfig&MockObject
	 */
	private $config;

	/**
	 * The service under test, reading the shipped manifest.
	 *
	 * @var LayoutOptionsService
	 */
	private LayoutOptionsService $service;

	/**
	 * Wire a config mock that remembers what is written, and a design-system
	 * mock that answers from the repository's own token-sets.json.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->stored = [];
		$this->config = $this->createMock(type: IConfig::class);
		$this->config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->stored[$key] ?? $default)
		);
		$this->config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->stored[$key] = $value;
			}
		);

		$manifest = $this->shippedManifest();
		$designSystems = $this->createMock(type: DesignSystemService::class);
		$designSystems->method('getTokenSetMeta')->willReturnCallback(
			static fn (string $tokenSetId): array => ($manifest[$tokenSetId] ?? [])
		);

		$this->service = new LayoutOptionsService(config: $this->config, designSystemService: $designSystems);
	}//end setUp()

	/**
	 * The shipped manifest, indexed by set id.
	 *
	 * @return array<string, array<string, mixed>> The entries.
	 */
	private function shippedManifest(): array {
		$decoded = json_decode((string)file_get_contents(\dirname(__DIR__, 3) . '/token-sets.json'), true);
		$this->assertIsArray(actual: $decoded, message: 'token-sets.json must decode.');

		$indexed = [];
		foreach ($decoded as $entry) {
			$indexed[(string)$entry['id']] = $entry;
		}

		return $indexed;
	}//end shippedManifest()

	/**
	 * Zuiddrecht carries both defaults, and wears them with nothing stored.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-wears-the-light-layout
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-wears-the-light-layout
	 */
	public function testZuiddrechtWearsTheLightLayoutAndTheStripe(): void {
		$this->assertSame(expected: '', actual: $this->service->workplaceLayoutSetting());
		$this->assertSame(expected: '', actual: $this->service->brandStripeSetting());
		$this->assertSame(expected: 'light', actual: $this->service->workplaceLayout(tokenSet: 'zuiddrecht'));
		$this->assertTrue(condition: $this->service->brandStripe(tokenSet: 'zuiddrecht'));
	}//end testZuiddrechtWearsTheLightLayoutAndTheStripe()

	/**
	 * The four school sets wear the light layout with nothing stored. Only
	 * esdoornveen, whose 6px motif fits inside the top bar the way
	 * zuiddrecht's 5px stripe does, also turns the stripe on; the other three
	 * leave it to the administrator.
	 *
	 * @spec openspec/specs/school-token-sets/spec.md#requirement-each-school-set-wears-the-light-workplace
	 *
	 * @return void
	 */
	public function testTheSchoolSetsWearTheLightLayout(): void {
		$expected = [
			'wilgenboom' => false,
			'vaartveld' => false,
			'esdoornveen' => true,
			'warmtepompacademie' => false,
		];
		foreach ($expected as $id => $stripe) {
			$this->assertSame(expected: 'light', actual: $this->service->workplaceLayout(tokenSet: $id), message: $id);
			$this->assertSame(expected: $stripe, actual: $this->service->brandStripe(tokenSet: $id), message: $id);
		}
	}//end testTheSchoolSetsWearTheLightLayout()

	/**
	 * No other shipped set changes: each resolves to the default layout and
	 * no stripe. Walks the whole manifest, so a set added later with a layout
	 * block has to be named here on purpose.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-every-other-shipped-set-stays-as-it-was
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-every-other-shipped-set-stays-as-it-was
	 */
	public function testEveryOtherShippedSetKeepsTheDefaultLayout(): void {
		$changed = [];
		$walked = 0;
		foreach (array_keys($this->shippedManifest()) as $id) {
			if (in_array($id, self::SETS_WITH_LAYOUT, true) === true) {
				continue;
			}

			$walked++;
			if ($this->service->workplaceLayout(tokenSet: $id) !== 'default' || $this->service->brandStripe(tokenSet: $id) === true) {
				$changed[] = $id;
			}
		}

		$this->assertGreaterThan(minimum: 50, actual: $walked, message: 'The walk must cover the shipped sets, not an empty list.');
		$this->assertSame(expected: [], actual: $changed);
	}//end testEveryOtherShippedSetKeepsTheDefaultLayout()

	/**
	 * An unknown set, and a set whose manifest entry is not there, resolve to
	 * the defaults rather than failing the page render.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 *
	 * @return void
	 */
	public function testAnUnknownSetResolvesToTheDefaults(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'default',
				'brandStripe' => false,
				'navigationWidth' => '',
				'navigationActiveStyle' => 'default',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => '1',
				'headerStyle' => 'default',
				'brandStripeEdge' => 'bottom',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => '0',
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			],
			actual: $this->service->setDefaults(tokenSet: 'custom-does-not-exist')
		);
	}//end testAnUnknownSetResolvesToTheDefaults()

	/**
	 * Zuiddrecht names a 264px navigation, the soft selected entry, the
	 * stripe on the login card only and the workplace top bar; it leaves the
	 * watermark to the built-in default.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-newer-layout-defaults
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-names-a-264px-navigation-and-the-soft-entry
	 *
	 * @return void
	 * @spec openspec/specs/workplace-header-brand/spec.md#scenario-a-set-that-names-nothing-keeps-the-emblem
	 */
	public function testZuiddrechtWearsTheNewerDefaults(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => 264,
				'navigationActiveStyle' => 'soft',
				'brandStripePlacement' => 'login',
				'loginWatermark' => true,
				'headerStyle' => 'workplace',
				'brandStripeEdge' => 'bottom',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'flat',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'square',
			],
			actual: $this->service->resolved(tokenSet: 'zuiddrecht')
		);
		$this->assertSame(
			expected: ['workplace-layout', 'header-workplace', 'brand-stripe', 'brand-stripe-login-only', 'navigation-width', 'navigation-active-soft', 'navigation-entry-flat', 'surface-corners-square'],
			actual: $this->service->stylesheets(tokenSet: 'zuiddrecht')
		);
		$this->assertSame(
			expected: [['id' => 'thematiq-navigation-width', 'css' => ':root { --thematiq-navigation-width: 264px; }']],
			actual: $this->service->inlineStyles(tokenSet: 'zuiddrecht')
		);
	}//end testZuiddrechtWearsTheNewerDefaults()

	/**
	 * KVK names the workplace top bar and the brand stripe along the bar's top
	 * edge, as kvk.nl and the kvk/Kop board draw it, and the 264px navigation
	 * of kvk/Sidebar; it leaves the rest to the built-in defaults.
	 *
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-which-edge-of-the-top-bar-the-stripe-runs-along-is-a-layout-option
	 *
	 * @return void
	 * @spec openspec/specs/workplace-header-brand/spec.md#scenario-a-set-names-the-wordmark
	 */
	public function testKvkWearsTheTopBand(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => 264,
				'navigationActiveStyle' => 'default',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'workplace',
				'brandStripeEdge' => 'top',
				'workplaceBarLogo' => 'wordmark',
				'pageWatermark' => true,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'filled',
				'surfaceCorners' => 'default',
			],
			actual: $this->service->resolved(tokenSet: 'kvk')
		);
		$this->assertSame(
			expected: ['workplace-layout', 'header-workplace', 'header-bar-logo-wordmark', 'brand-stripe', 'brand-stripe-top', 'navigation-width', 'navigation-settings-icon-filled', 'page-watermark'],
			actual: $this->service->stylesheets(tokenSet: 'kvk')
		);
		$this->assertSame(
			expected: [['id' => 'thematiq-navigation-width', 'css' => ':root { --thematiq-navigation-width: 264px; }']],
			actual: $this->service->inlineStyles(tokenSet: 'kvk')
		);
	}//end testKvkWearsTheTopBand()

	/**
	 * Baarn wears the light layout with the stripe on the header and the
	 * login, the soft selected entry, the 264px navigation and the workplace
	 * bar with the uploaded header logo in the brand block; everything else
	 * is the default.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-newer-layout-defaults
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-a-set-that-says-nothing-loads-nothing
	 *
	 * @return void
	 */
	public function testBaarnWearsTheLightLayoutAndTheSoftEntry(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => 264,
				'navigationActiveStyle' => 'soft',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'workplace',
				'brandStripeEdge' => 'bottom',
				'workplaceBarLogo' => 'wordmark',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'flat',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'square',
			],
			actual: $this->service->resolved(tokenSet: 'baarn')
		);
		$this->assertSame(
			expected: ['workplace-layout', 'header-workplace', 'header-bar-logo-wordmark', 'brand-stripe', 'navigation-width', 'navigation-active-soft', 'navigation-entry-flat', 'surface-corners-square'],
			actual: $this->service->stylesheets(tokenSet: 'baarn')
		);
		$this->assertSame(
			expected: [['id' => 'thematiq-navigation-width', 'css' => ':root { --thematiq-navigation-width: 264px; }']],
			actual: $this->service->inlineStyles(tokenSet: 'baarn')
		);
	}//end testBaarnWearsTheLightLayoutAndTheSoftEntry()

	/**
	 * Common Ground keeps Nextcloud's own bar, painted navy, with the seam
	 * along its top edge, the 264px navigation and the rail selected entry;
	 * everything else is the default.
	 *
	 * @spec openspec/specs/commonground-token-set/spec.md#requirement-the-seam-runs-along-the-top-of-the-navy-bar
	 *
	 * @return void
	 */
	public function testCommonGroundWearsTheSeamAndTheRail(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'default',
				'brandStripe' => true,
				'navigationWidth' => 264,
				'navigationActiveStyle' => 'rail',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'default',
				'brandStripeEdge' => 'top',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			],
			actual: $this->service->resolved(tokenSet: 'commonground')
		);
		$this->assertSame(
			expected: ['brand-stripe', 'brand-stripe-top', 'navigation-width', 'navigation-active-rail'],
			actual: $this->service->stylesheets(tokenSet: 'commonground')
		);
		$this->assertSame(
			expected: [['id' => 'thematiq-navigation-width', 'css' => ':root { --thematiq-navigation-width: 264px; }']],
			actual: $this->service->inlineStyles(tokenSet: 'commonground')
		);
	}//end testCommonGroundWearsTheSeamAndTheRail()

	/**
	 * Office EU wears the light workplace with the workplace header on its
	 * navy (Ruben, 17 Dec 2026: brand block, pins, raised search, name and
	 * role, design-system screens-src/officeeu/Shell.buildmap.md), the tag line
	 * along its top edge, the 264px navigation and the rail selected entry;
	 * everything else is the default.
	 *
	 * @spec openspec/specs/officeeu-token-set/spec.md#requirement-the-tag-line-runs-along-the-top-of-the-navy-bar
	 * @spec openspec/specs/officeeu-token-set/spec.md#requirement-the-tag-line-runs-along-the-top-of-the-navy-bar
	 *
	 * @return void
	 */
	public function testOfficeEuWearsTheTagLineTheDarkBarAndTheRail(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => 264,
				'navigationActiveStyle' => 'rail',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'workplace',
				'brandStripeEdge' => 'top',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			],
			actual: $this->service->resolved(tokenSet: 'officeeu')
		);
		$this->assertSame(
			expected: [
				'workplace-layout',
				'header-workplace',
				'brand-stripe',
				'brand-stripe-top',
				'navigation-width',
				'navigation-active-rail',
			],
			actual: $this->service->stylesheets(tokenSet: 'officeeu')
		);
		$this->assertSame(
			expected: [['id' => 'thematiq-navigation-width', 'css' => ':root { --thematiq-navigation-width: 264px; }']],
			actual: $this->service->inlineStyles(tokenSet: 'officeeu')
		);
	}//end testOfficeEuWearsTheTagLineTheDarkBarAndTheRail()

	/**
	 * Proxy Services wears the light workplace with the flame line under the
	 * white bar, the 264px navigation and the rail selected entry; everything
	 * else is the default.
	 *
	 * @spec openspec/specs/proxyservices-token-set/spec.md#requirement-the-flame-line-runs-under-the-white-bar
	 *
	 * @return void
	 */
	public function testProxyServicesWearsTheLightBarTheFlameLineAndTheRail(): void {
		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => 264,
				'navigationActiveStyle' => 'rail',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'workplace',
				'brandStripeEdge' => 'bottom',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			],
			actual: $this->service->resolved(tokenSet: 'proxyservices')
		);
		$this->assertSame(
			expected: ['workplace-layout', 'header-workplace', 'brand-stripe', 'navigation-width', 'navigation-active-rail'],
			actual: $this->service->stylesheets(tokenSet: 'proxyservices')
		);
		$this->assertSame(
			expected: [['id' => 'thematiq-navigation-width', 'css' => ':root { --thematiq-navigation-width: 264px; }']],
			actual: $this->service->inlineStyles(tokenSet: 'proxyservices')
		);
	}//end testProxyServicesWearsTheLightBarTheFlameLineAndTheRail()

	/**
	 * Every shipped set but zuiddrecht, frankendesk, conduction-new, baarn and kvk resolves the
	 * newer options to what it had before they existed: Nextcloud's navigation width, the default
	 * selected entry, the stripe in both places, the watermark drawn and
	 * Nextcloud's own top bar.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-newer-layout-defaults
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-every-other-shipped-set-stays-as-it-was-token-set-may-carry-the-newer-layout-defaults
	 *
	 * @return void
	 */
	public function testEveryOtherShippedSetKeepsTheNewerDefaults(): void {
		$changed = [];
		$walked = 0;
		foreach (array_keys($this->shippedManifest()) as $id) {
			if (in_array($id, self::SETS_WITH_NEWER_DEFAULTS, true) === true) {
				continue;
			}

			$walked++;
			$resolved = $this->service->resolved(tokenSet: $id);
			$newer = array_diff_key($resolved, ['workplaceLayout' => 1, 'brandStripe' => 1]);
			$expected = [
				'navigationWidth' => null,
				'navigationActiveStyle' => 'default',
				'brandStripePlacement' => 'header-and-login',
				'loginWatermark' => true,
				'headerStyle' => 'default',
				'brandStripeEdge' => 'bottom',
				'workplaceBarLogo' => 'emblem',
				'pageWatermark' => false,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			];
			if ($newer !== $expected) {
				$changed[] = $id;
			}

			$sheets = array_diff($this->service->stylesheets(tokenSet: $id), ['workplace-layout', 'brand-stripe']);
			if ($sheets !== [] || $this->service->inlineStyles(tokenSet: $id) !== []) {
				$changed[] = $id . ' (stylesheets)';
			}
		}

		$this->assertGreaterThan(minimum: 60, actual: $walked, message: 'The walk must cover the shipped sets, not an empty list.');
		$this->assertSame(expected: [], actual: $changed);
	}//end testEveryOtherShippedSetKeepsTheNewerDefaults()

	/**
	 * A stored choice wins over the set for each newer option, and the empty
	 * choice follows the set again.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 * @spec openspec/specs/brand-stripe/spec.md#scenario-a-stored-placement-wins-over-the-set
	 *
	 * @return void
	 */
	public function testAStoredNewerChoiceWinsOverTheSet(): void {
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'workplace_layout', value: 'light'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'brand_stripe', value: '1'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'navigation_width', value: '320'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'navigation_active_style', value: 'default'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'brand_stripe_placement', value: 'login'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'login_watermark', value: '0'));

		$resolved = $this->service->resolved(tokenSet: 'zuiddrecht');
		$this->assertSame(expected: 320, actual: $resolved['navigationWidth']);
		$this->assertSame(expected: 'default', actual: $resolved['navigationActiveStyle']);
		$this->assertSame(expected: 'login', actual: $resolved['brandStripePlacement']);
		$this->assertFalse(condition: $resolved['loginWatermark']);
		$this->assertSame(
			expected: ['workplace-layout', 'login-watermark-off', 'header-workplace', 'brand-stripe', 'brand-stripe-login-only', 'navigation-width', 'navigation-entry-flat', 'surface-corners-square'],
			actual: $this->service->stylesheets(tokenSet: 'zuiddrecht')
		);
		$this->assertSame(
			expected: ':root { --thematiq-navigation-width: 320px; }',
			actual: $this->service->inlineStyles(tokenSet: 'zuiddrecht')[0]['css']
		);

		$this->assertSame(expected: '320', actual: $this->service->setOption(key: 'navigation_width', value: ''));
		$this->assertSame(expected: 'login', actual: $this->service->setOption(key: 'brand_stripe_placement', value: 'header'));
		$this->assertSame(expected: 264, actual: $this->service->resolved(tokenSet: 'zuiddrecht')['navigationWidth']);
		$this->assertSame(
			expected: ['workplace-layout', 'login-watermark-off', 'header-workplace', 'brand-stripe', 'brand-stripe-header-only', 'navigation-width', 'navigation-entry-flat', 'surface-corners-square'],
			actual: $this->service->stylesheets(tokenSet: 'zuiddrecht')
		);
	}//end testAStoredNewerChoiceWinsOverTheSet()

	/**
	 * A set that names square corners loads the shared sheet until the administrator stores `default`.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/surface-corners-square/specs/workplace-layout/spec.md
	 */
	public function testTheAdministratorsCornerChoiceWinsOverTheSet(): void {
		$this->assertContains(needle: 'surface-corners-square', haystack: $this->service->stylesheets(tokenSet: 'baarn'));

		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'surface_corners', value: 'default'));

		$this->assertSame(expected: 'default', actual: $this->service->resolved(tokenSet: 'baarn')['surfaceCorners']);
		$this->assertNotContains(needle: 'surface-corners-square', haystack: $this->service->stylesheets(tokenSet: 'baarn'));
	}//end testTheAdministratorsCornerChoiceWinsOverTheSet()

	/**
	 * Scenario: the administrator's choice wins. Zuiddrecht names the flat
	 * entry style; a stored `default` drops the shared sheet, and the empty
	 * choice brings it back from the set.
	 *
	 * @spec openspec/changes/navigation-entry-flat/specs/workplace-layout/spec.md#requirement-the-navigation-entries-can-be-drawn-flat-from-one-shared-sheet
	 *
	 * @return void
	 */
	public function testAStoredDefaultEntryStyleDropsTheFlatSheet(): void {
		$this->assertContains(needle: 'navigation-entry-flat', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));

		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'navigation_entry_style', value: 'default'));
		$this->assertSame(expected: 'default', actual: $this->service->resolved(tokenSet: 'zuiddrecht')['navigationEntryStyle']);
		$this->assertNotContains(needle: 'navigation-entry-flat', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));

		$this->assertSame(expected: 'default', actual: $this->service->setOption(key: 'navigation_entry_style', value: ''));
		$this->assertSame(expected: 'flat', actual: $this->service->resolved(tokenSet: 'zuiddrecht')['navigationEntryStyle']);
		$this->assertContains(needle: 'navigation-entry-flat', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));
	}//end testAStoredDefaultEntryStyleDropsTheFlatSheet()

	/**
	 * Scenario: page watermark off. The kvk set switches the page watermark on;
	 * an administrator's stored `0` drops its sheet, so nothing sets
	 * `--thematiq-page-watermark-display` and kvk's look-ground mark stays at
	 * its `none` fallback.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-page-watermark-is-not-hidden-by-a-ground-inside-the-content-panel
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-page-watermark-off
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-page-watermark-off
	 */
	public function testAnAdministratorSwitchesTheKvkPageWatermarkOff(): void {
		$this->assertContains(needle: 'page-watermark', haystack: $this->service->stylesheets(tokenSet: 'kvk'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'page_watermark', value: '0'));
		$this->assertFalse(condition: $this->service->resolved(tokenSet: 'kvk')['pageWatermark']);
		$this->assertNotContains(needle: 'page-watermark', haystack: $this->service->stylesheets(tokenSet: 'kvk'));
	}//end testAnAdministratorSwitchesTheKvkPageWatermarkOff()

	/**
	 * Scenario: other sets draw no mark. Only frankendesk and kvk switch the
	 * page watermark on, so no other shipped set loads its sheet.
	 *
	 * @spec openspec/specs/frankendesk-token-set/spec.md#requirement-la-frankendesk-draws-the-europe-open-source-illustration-on-its-page-ground
	 *
	 * @return void
	 * @spec openspec/specs/frankendesk-token-set/spec.md#scenario-other-sets-draw-no-mark
	 */
	public function testNoOtherSetLoadsThePageWatermark(): void {
		$withMark = [];
		foreach (array_keys($this->shippedManifest()) as $tokenSet) {
			if (in_array(needle: 'page-watermark', haystack: $this->service->stylesheets(tokenSet: (string) $tokenSet), strict: true) === true) {
				$withMark[] = (string) $tokenSet;
			}
		}

		sort($withMark);
		$this->assertSame(expected: ['frankendesk', 'kvk'], actual: $withMark);
	}//end testNoOtherSetLoadsThePageWatermark()

	/**
	 * A value an option does not accept is refused and nothing is stored: a
	 * width outside 200 to 480 or not a whole number, an unknown style, an
	 * unknown placement, a watermark that is not 1 or 0, an unknown layout
	 * for an older option, an unknown key.
	 *
	 * @param string $key The app config key.
	 * @param string $value The value offered.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 */
	#[DataProvider('refusedNewerValueProvider')]
	public function testAValueAnOptionDoesNotAcceptIsRefused(string $key, string $value): void {
		$this->assertFalse(condition: $this->service->accepts(key: $key, value: $value));
		try {
			$this->service->setOption(key: $key, value: $value);
			$this->fail(message: 'Expected an InvalidArgumentException.');
		} catch (InvalidArgumentException $e) {
			$this->assertSame(expected: [], actual: $this->stored);
		}
	}//end testAValueAnOptionDoesNotAcceptIsRefused()

	/**
	 * Values each option refuses.
	 *
	 * @return array<string, array{0: string, 1: string}>
	 */
	public static function refusedNewerValueProvider(): array {
		return [
			'width below the range' => ['navigation_width', '199'],
			'width above the range' => ['navigation_width', '481'],
			'width with a unit' => ['navigation_width', '264px'],
			'width that is not a number' => ['navigation_width', 'wide'],
			'unknown style' => ['navigation_active_style', 'bold'],
			'unknown placement' => ['brand_stripe_placement', 'footer'],
			'watermark that is not a flag' => ['login_watermark', 'yes'],
			'an older option refuses an unknown value too' => ['workplace_layout', 'wide'],
			'unknown key' => ['navigation_colour', 'red'],
		];
	}//end refusedNewerValueProvider()

	/**
	 * A stored value the option no longer accepts, and a manifest default the
	 * option does not accept, both read as "follow": the page still renders.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-newer-layout-defaults
	 *
	 * @return void
	 */
	public function testAnUnreadableNewerValueFollowsTheBuiltInDefault(): void {
		$this->stored['navigation_width'] = '12';
		$this->stored['navigation_active_style'] = 'bold';
		$this->assertSame(expected: '', actual: $this->service->setting(key: 'navigation_width'));
		$this->assertSame(expected: '', actual: $this->service->setting(key: 'navigation_active_style'));
		$this->assertSame(expected: 264, actual: $this->service->resolved(tokenSet: 'zuiddrecht')['navigationWidth']);

		$designSystems = $this->createMock(type: DesignSystemService::class);
		$designSystems->method('getTokenSetMeta')->willReturn(
			['layout' => ['navigation_width' => 900, 'navigation_active_style' => 7, 'brand_stripe_placement' => 'roof', 'login_watermark' => 'no', 'header_style' => 'navy', 'brand_stripe_edge' => 'left', 'workplace_bar_logo' => 'banner', 'page_watermark' => 'always']]
		);
		$service = new LayoutOptionsService(config: $this->config, designSystemService: $designSystems);
		$this->stored = [];
		$this->assertSame(
			expected: ['navigationWidth' => '', 'navigationActiveStyle' => 'default', 'brandStripePlacement' => 'header-and-login', 'loginWatermark' => '1', 'headerStyle' => 'default', 'brandStripeEdge' => 'bottom', 'workplaceBarLogo' => 'emblem', 'pageWatermark' => '0', 'navigationEntryStyle' => 'default', 'navigationSettingsIcon' => 'default', 'surfaceCorners' => 'default'],
			actual: array_diff_key($service->setDefaults(tokenSet: 'odd'), ['workplaceLayout' => 1, 'brandStripe' => 1])
		);
	}//end testAnUnreadableNewerValueFollowsTheBuiltInDefault()

	/**
	 * A set may declare the width as a number or as a string, and may say
	 * the watermark is off and the stripe is on the login card only.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-newer-layout-defaults
	 *
	 * @return void
	 */
	public function testASetMayDeclareEveryNewerDefault(): void {
		$designSystems = $this->createMock(type: DesignSystemService::class);
		$designSystems->method('getTokenSetMeta')->willReturn(
			[
				'layout' => [
					'workplace_layout' => 'light',
					'brand_stripe' => true,
					'navigation_width' => '240',
					'navigation_active_style' => 'soft',
					'brand_stripe_placement' => 'login',
					'login_watermark' => false,
					'header_style' => 'workplace',
					'brand_stripe_edge' => 'top',
					'workplace_bar_logo' => 'none',
					'page_watermark' => true,
				],
			]
		);
		$service = new LayoutOptionsService(config: $this->config, designSystemService: $designSystems);

		$this->assertSame(
			expected: [
				'workplaceLayout' => 'light',
				'brandStripe' => true,
				'navigationWidth' => 240,
				'navigationActiveStyle' => 'soft',
				'brandStripePlacement' => 'login',
				'loginWatermark' => false,
				'headerStyle' => 'workplace',
				'brandStripeEdge' => 'top',
				'workplaceBarLogo' => 'none',
				'pageWatermark' => true,
				'navigationEntryStyle' => 'default',
				'navigationSettingsIcon' => 'default',
				'surfaceCorners' => 'default',
			],
			actual: $service->resolved(tokenSet: 'declares-all')
		);
		$this->assertSame(
			expected: ['workplace-layout', 'login-watermark-off', 'header-workplace', 'header-bar-logo-none', 'brand-stripe', 'brand-stripe-login-only', 'brand-stripe-top', 'navigation-width', 'navigation-active-soft', 'page-watermark'],
			actual: $service->stylesheets(tokenSet: 'declares-all')
		);
	}//end testASetMayDeclareEveryNewerDefault()

	/**
	 * The administrator's choice always wins, in both directions.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-layout-defaults
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-administrator-switches-it-off
	 *
	 * @return void
	 */
	public function testAStoredChoiceWinsOverTheSet(): void {
		$this->assertSame(expected: '', actual: $this->service->setWorkplaceLayout(layout: 'default'));
		$this->assertSame(expected: '', actual: $this->service->setBrandStripe(stripe: '0'));
		$this->assertSame(expected: 'default', actual: $this->service->workplaceLayout(tokenSet: 'zuiddrecht'));
		$this->assertFalse(condition: $this->service->brandStripe(tokenSet: 'zuiddrecht'));

		$this->assertSame(expected: 'default', actual: $this->service->setWorkplaceLayout(layout: 'light'));
		$this->assertSame(expected: '0', actual: $this->service->setBrandStripe(stripe: '1'));
		$this->assertSame(expected: 'light', actual: $this->service->workplaceLayout(tokenSet: 'utrecht'));
		$this->assertTrue(condition: $this->service->brandStripe(tokenSet: 'utrecht'));
	}//end testAStoredChoiceWinsOverTheSet()

	/**
	 * Storing the empty value hands the option back to the set.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-layout-is-an-admin-option
	 *
	 * @return void
	 */
	public function testTheEmptyChoiceFollowsTheSetAgain(): void {
		$this->service->setWorkplaceLayout(layout: 'light');
		$this->service->setBrandStripe(stripe: '1');
		$this->service->setWorkplaceLayout(layout: '');
		$this->service->setBrandStripe(stripe: '');

		$this->assertSame(expected: 'default', actual: $this->service->workplaceLayout(tokenSet: 'utrecht'));
		$this->assertFalse(condition: $this->service->brandStripe(tokenSet: 'utrecht'));
	}//end testTheEmptyChoiceFollowsTheSetAgain()

	/**
	 * A value outside the three is refused and nothing is written.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-layout-is-an-admin-option
	 *
	 * @return void
	 */
	public function testAnUnknownLayoutIsRefused(): void {
		try {
			$this->service->setWorkplaceLayout(layout: 'wide');
			$this->fail(message: 'An unknown layout must be refused.');
		} catch (InvalidArgumentException $e) {
			$this->assertArrayNotHasKey(key: 'workplace_layout', array: $this->stored);
		}

		$this->expectException(exception: InvalidArgumentException::class);
		$this->service->setBrandStripe(stripe: 'true');
	}//end testAnUnknownLayoutIsRefused()

	/**
	 * A value that reached the store some other way (an occ command, an old
	 * import) and is not one of the three is read as "follow the set".
	 *
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-the-brand-stripe-is-an-admin-option
	 *
	 * @return void
	 */
	public function testAnUnreadableStoredValueFollowsTheSet(): void {
		$this->stored = ['workplace_layout' => 'wide', 'brand_stripe' => 'yes'];

		$this->assertSame(expected: '', actual: $this->service->workplaceLayoutSetting());
		$this->assertSame(expected: '', actual: $this->service->brandStripeSetting());
		$this->assertSame(expected: 'light', actual: $this->service->workplaceLayout(tokenSet: 'zuiddrecht'));
		$this->assertFalse(condition: $this->service->brandStripe(tokenSet: 'utrecht'));
	}//end testAnUnreadableStoredValueFollowsTheSet()

	/**
	 * The workplace top bar loads only with the light layout: a set or an
	 * administrator that asks for it on Nextcloud's own coloured bar gets
	 * nothing, since the bar it places is the light one.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-header-style-is-a-layout-option
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-workplace-bar-needs-the-light-layout
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-the-workplace-bar-needs-the-light-layout
	 */
	public function testTheWorkplaceHeaderNeedsTheLightLayout(): void {
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'header_style', value: 'workplace'));
		$this->assertContains(needle: 'header-workplace', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));
		$this->assertNotContains(needle: 'header-workplace', haystack: $this->service->stylesheets(tokenSet: 'utrecht'));
		$this->assertSame(expected: 'workplace', actual: $this->service->resolved(tokenSet: 'utrecht')['headerStyle']);

		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'workplace_layout', value: 'default'));
		$this->assertNotContains(needle: 'header-workplace', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));

		$this->assertSame(expected: 'workplace', actual: $this->service->setOption(key: 'header_style', value: 'default'));
		$this->assertSame(expected: 'default', actual: $this->service->setOption(key: 'workplace_layout', value: ''));
		$this->assertNotContains(needle: 'header-workplace', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));
		$this->assertFalse(condition: $this->service->accepts(key: 'header_style', value: 'navy'));
	}//end testTheWorkplaceHeaderNeedsTheLightLayout()

	/**
	 * Zuiddrecht wears the workplace bar with nothing stored: the sheet is
	 * emitted after the workplace layout sheet, and without a stored choice
	 * the setting reads empty so the set's own value applies.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-header-style-is-a-layout-option
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-wears-the-workplace-bar
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-zuiddrecht-wears-the-workplace-bar
	 */
	public function testZuiddrechtWearsTheWorkplaceBarWithNothingStored(): void {
		$this->assertSame(expected: [], actual: $this->stored);
		$this->assertSame(expected: 'workplace', actual: $this->service->resolved(tokenSet: 'zuiddrecht')['headerStyle']);

		$sheets = $this->service->stylesheets(tokenSet: 'zuiddrecht');
		$layout = array_search('workplace-layout', $sheets, true);
		$header = array_search('header-workplace', $sheets, true);
		$this->assertIsInt(actual: $layout);
		$this->assertIsInt(actual: $header);
		$this->assertGreaterThan(minimum: $layout, actual: $header);
	}//end testZuiddrechtWearsTheWorkplaceBarWithNothingStored()

	/**
	 * La Frankendesk wears the light layout with the hairline bar, the 264px
	 * navigation and the rail entry, and no stripe: the hairline bar loads the
	 * workplace bar first and its own differences right after it. The page
	 * watermark (the Europe open source illustration on the ground) loads last.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-header-style-is-a-layout-option
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-la-frankendesk-names-the-rail
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-la-frankendesk-wears-the-hairline-bar
	 *
	 * @return void
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-la-frankendesk-names-the-rail
	 */
	public function testLaFrankendeskWearsTheHairlineBar(): void {
		$resolved = $this->service->resolved(tokenSet: 'frankendesk');
		$this->assertSame(expected: 'light', actual: $resolved['workplaceLayout']);
		$this->assertFalse(condition: $resolved['brandStripe']);
		$this->assertSame(expected: 264, actual: $resolved['navigationWidth']);
		$this->assertSame(expected: 'rail', actual: $resolved['navigationActiveStyle']);
		$this->assertSame(expected: 'hairline', actual: $resolved['headerStyle']);
		$this->assertSame(
			expected: ['workplace-layout', 'header-workplace', 'header-hairline', 'navigation-width', 'navigation-active-rail', 'navigation-entry-flat', 'navigation-settings-icon-filled', 'surface-corners-square', 'page-watermark'],
			actual: $this->service->stylesheets(tokenSet: 'frankendesk')
		);
	}//end testLaFrankendeskWearsTheHairlineBar()

	/**
	 * The hairline bar is an accepted header style that also loads the
	 * workplace bar; with the default layout neither loads.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-header-style-is-a-layout-option
	 *
	 * @return void
	 */
	public function testTheHairlineBarNeedsTheLightLayout(): void {
		$this->assertTrue(condition: $this->service->accepts(key: 'header_style', value: 'hairline'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'header_style', value: 'hairline'));
		$sheets = $this->service->stylesheets(tokenSet: 'zuiddrecht');
		$this->assertContains(needle: 'header-workplace', haystack: $sheets);
		$this->assertContains(needle: 'header-hairline', haystack: $sheets);
		$this->assertNotContains(needle: 'header-hairline', haystack: $this->service->stylesheets(tokenSet: 'utrecht'));
	}//end testTheHairlineBarNeedsTheLightLayout()

	/**
	 * The dark bar is an accepted header style that loads the workplace bar
	 * with its own differences right after it; with the default layout
	 * neither loads, and no shipped set names it yet.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-styles-load-the-workplace-bar
	 *
	 * @return void
	 */
	public function testTheDarkBarNeedsTheLightLayout(): void {
		$this->assertNotContains(needle: 'header-dark', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));
		$this->assertTrue(condition: $this->service->accepts(key: 'header_style', value: 'dark'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'header_style', value: 'dark'));
		$sheets = $this->service->stylesheets(tokenSet: 'zuiddrecht');
		$this->assertSame(
			expected: ['header-workplace', 'header-dark'],
			actual: array_values(array_intersect($sheets, ['header-workplace', 'header-dark', 'header-hairline']))
		);
		$this->assertNotContains(needle: 'header-dark', haystack: $this->service->stylesheets(tokenSet: 'utrecht'));
		$this->assertNotContains(needle: 'header-workplace', haystack: $this->service->stylesheets(tokenSet: 'utrecht'));
	}//end testTheDarkBarNeedsTheLightLayout()

	/**
	 * Mail, Calendar, Deck and Tables get their own stylesheet on their own pages, only
	 * with the light layout and whatever the header; any other app, Files
	 * included, and a page without an app, gets none.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layout-draws-mail-calendar-and-deck-as-the-boards
	 * @spec openspec/specs/workplace-layout/spec.md#scenario-another-app-loads-none
	 *
	 * @return void
	 */
	public function testMailCalendarAndDeckGetTheirOwnStylesheet(): void {
		foreach (['mail', 'calendar', 'deck', 'files', 'tables', 'settings'] as $app) {
			$this->assertSame(
				expected: ['workplace-apps/' . $app],
				actual: $this->appSheets(tokenSet: 'zuiddrecht', appId: $app)
			);
			$this->assertSame(expected: [], actual: $this->appSheets(tokenSet: 'utrecht', appId: $app));
		}

		$this->assertSame(expected: [], actual: $this->appSheets(tokenSet: 'zuiddrecht', appId: 'activity'));
		$this->assertSame(expected: [], actual: $this->appSheets(tokenSet: 'zuiddrecht', appId: null));

		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'header_style', value: 'default'));
		$this->assertSame(
			expected: ['workplace-apps/mail'],
			actual: $this->appSheets(tokenSet: 'zuiddrecht', appId: 'mail')
		);

		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'workplace_layout', value: 'default'));
		$this->assertSame(expected: [], actual: $this->appSheets(tokenSet: 'zuiddrecht', appId: 'mail'));
	}//end testMailCalendarAndDeckGetTheirOwnStylesheet()

	/**
	 * The light layout's login sheet follows its layout sheet on every render that is not a user's page,
	 * and never on a user's page or without the light layout.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-no-page-pays-more-layout-css-than-mail-paid-req-tqss-007
	 *
	 * @return void
	 */
	public function testTheLoginSheetLoadsOnlyOffAUsersPage(): void {
		$sheets = new LayoutStylesheets();
		$resolved = $this->service->resolved(tokenSet: 'zuiddrecht');
		$files = $this->service->stylesheets(tokenSet: 'zuiddrecht');

		$this->assertSame(expected: $files, actual: $sheets->withContext(files: $files, resolved: $resolved, context: 'user'));
		foreach (['login', 'guest', 'error', 'public', 'blank'] as $context) {
			$this->assertSame(
				expected: ['workplace-layout', 'workplace-login'],
				actual: array_slice($sheets->withContext(files: $files, resolved: $resolved, context: $context), 0, 2),
				message: $context
			);
		}

		$utrecht = $this->service->stylesheets(tokenSet: 'utrecht');
		$this->assertSame(
			expected: $utrecht,
			actual: $sheets->withContext(files: $utrecht, resolved: $this->service->resolved(tokenSet: 'utrecht'), context: 'login')
		);
	}//end testTheLoginSheetLoadsOnlyOffAUsersPage()

	/**
	 * The stripe's fill-in motion follows the last brand stripe sheet on every render that is not a user's
	 * page, and never on a user's page, so the layout budget of a signed-in page stays the same.
	 *
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-the-stripe-is-one-conditional-stylesheet
	 *
	 * @return void
	 */
	public function testTheStripeMotionLoadsOnlyOffAUsersPage(): void {
		$sheets = new LayoutStylesheets();
		$resolved = $this->service->resolved(tokenSet: 'zuiddrecht');
		$files = $this->service->stylesheets(tokenSet: 'zuiddrecht');

		$this->assertNotContains(needle: LayoutStylesheets::STRIPE_MOTION_STYLESHEET, haystack: $sheets->withContext(files: $files, resolved: $resolved, context: 'user'));
		$login = $sheets->withContext(files: $files, resolved: $resolved, context: 'login');
		$at = array_search(LayoutStylesheets::STRIPE_MOTION_STYLESHEET, $login, true);
		$this->assertNotFalse($at);
		$this->assertSame(expected: 'brand-stripe-login-only', actual: $login[((int)$at - 1)]);
	}//end testTheStripeMotionLoadsOnlyOffAUsersPage()

	/**
	 * The bar logo choice needs the workplace header: with the default header
	 * style no `header-bar-logo-*` sheet loads, whatever the stored choice.
	 *
	 * @spec openspec/specs/workplace-header-brand/spec.md#scenario-without-the-workplace-header-the-option-loads-nothing
	 *
	 * @return void
	 */
	public function testTheBarLogoNeedsTheWorkplaceHeader(): void {
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'workplace_bar_logo', value: 'wordmark'));
		$this->assertSame(expected: '', actual: $this->service->setOption(key: 'header_style', value: 'default'));
		$this->assertSame(expected: 'wordmark', actual: $this->service->resolved(tokenSet: 'zuiddrecht')['workplaceBarLogo']);
		$barLogoSheets = array_filter(
			$this->service->stylesheets(tokenSet: 'zuiddrecht'),
			static fn (string $sheet): bool => str_starts_with($sheet, 'header-bar-logo-')
		);
		$this->assertSame(expected: [], actual: array_values($barLogoSheets));

		// The control: the same choice under the workplace header loads its sheet.
		$this->service->setOption(key: 'header_style', value: 'workplace');
		$this->assertContains(needle: 'header-bar-logo-wordmark', haystack: $this->service->stylesheets(tokenSet: 'zuiddrecht'));
	}//end testTheBarLogoNeedsTheWorkplaceHeader()

	/**
	 * The app stylesheets a page of this app loads with this token set, as CssInjectionService picks them.
	 *
	 * @param string $tokenSet The token set.
	 * @param string|null $appId The rendered app.
	 *
	 * @return array<int, string> The stylesheets.
	 */
	private function appSheets(string $tokenSet, ?string $appId): array {
		return (new LayoutStylesheets())->forApp(resolved: $this->service->resolved(tokenSet: $tokenSet), appId: $appId);
	}//end appSheets()
}//end class
