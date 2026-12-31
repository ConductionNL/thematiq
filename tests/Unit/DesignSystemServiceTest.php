<?php

/**
 * Unit tests for DesignSystemService's icon-pack resolver.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/icon-packs/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit;

use OCA\Thematiq\Service\DesignSystemService;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Covers `openspec/specs/icon-packs/spec.md`: `getIconPacks()` normalization,
 * `resolveActiveIconPacks()` precedence (admin override > token-set override >
 * design-system default > empty), and `resolveIconPath()` lookup + traversal
 * safety — against a temp app dir with a controlled design-systems.json,
 * token-sets.json, and img/icons/ fixture tree.
 */
class DesignSystemServiceTest extends TestCase {

	/**
	 * The temp app directory standing in for the nldesign app path.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * Set up a temp app dir with fixture manifests and icon files.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/nldesign-icon-packs-test-' . uniqid();

		mkdir($this->appDir . '/img/icons/rvo', 0777, true);
		mkdir($this->appDir . '/img/icons/open-gemeenten', 0777, true);
		mkdir($this->appDir . '/img/icons/den-haag', 0777, true);
		mkdir($this->appDir . '/img/icons/dsfr', 0777, true);

		file_put_contents($this->appDir . '/img/icons/rvo/rvo-home.svg', '<svg></svg>');
		// Present in both rvo and open-gemeenten, to test ordered-list precedence.
		file_put_contents($this->appDir . '/img/icons/rvo/shared-name.svg', '<svg>rvo</svg>');
		file_put_contents($this->appDir . '/img/icons/open-gemeenten/shared-name.svg', '<svg>og</svg>');
		file_put_contents($this->appDir . '/img/icons/dsfr/arrow-right-line.svg', '<svg></svg>');

		file_put_contents(
			$this->appDir . '/design-systems.json',
			(string)json_encode(
				[
					['id' => 'none', 'name' => 'Stock', 'description' => '', 'stylesheets' => []],
					[
						'id' => 'nldesign',
						'name' => 'NL Design',
						'description' => '',
						'stylesheets' => [],
						'icon_pack' => ['rvo', 'open-gemeenten', 'den-haag'],
					],
					[
						'id' => 'lasuite',
						'name' => 'La Suite',
						'description' => '',
						'stylesheets' => [],
						'icon_pack' => 'dsfr',
					],
				]
			)
		);

		file_put_contents(
			$this->appDir . '/token-sets.json',
			(string)json_encode(
				[
					['id' => 'rijkshuisstijl', 'design_system' => 'nldesign'],
					['id' => 'lasuite', 'design_system' => 'lasuite'],
					['id' => 'nextcloud', 'design_system' => 'none'],
					['id' => 'ghost-system', 'design_system' => 'does-not-exist'],
					// A real Dutch municipality set: the manifest OMITS
					// design_system, relying on the app-wide 'nldesign' default.
					['id' => 'gemeente-zonder-ds'],
				]
			)
		);
	}//end setUp()

	/**
	 * Remove the temp app dir after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->rrmdir(dir: $this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Recursively remove a directory tree.
	 *
	 * @param string $dir The directory to remove.
	 *
	 * @return void
	 */
	private function rrmdir(string $dir): void {
		if (is_dir($dir) === false) {
			return;
		}

		foreach (scandir($dir) as $entry) {
			if ($entry === '.' || $entry === '..') {
				continue;
			}

			$path = $dir . '/' . $entry;
			if (is_dir($path) === true) {
				$this->rrmdir(dir: $path);
			} else {
				unlink($path);
			}
		}

		rmdir($dir);
	}//end rrmdir()

	/**
	 * Build a service against the temp app dir, with a controllable appconfig
	 * `icon_pack` override.
	 *
	 * @param string|null $override The appconfig `icon_pack` value (null = unset).
	 *
	 * @return DesignSystemService
	 */
	private function service(?string $override = null): DesignSystemService {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static function (string $appName, string $key, $default = '') use ($override) {
				if ($key === 'icon_pack') {
					return $override ?? $default;
				}

				return $default;
			}
		);

		return new DesignSystemService(appManager: $appManager, config: $config);
	}//end service()

	/**
	 * getIconPacks() normalizes a scalar `icon_pack` to a one-element list.
	 *
	 * @return void
	 */
	public function testGetIconPacksNormalizesScalarToList(): void {
		$this->assertSame(expected: ['dsfr'], actual: $this->service()->getIconPacks('lasuite'));
	}//end testGetIconPacksNormalizesScalarToList()

	/**
	 * getIconPacks() preserves an already-ordered array `icon_pack`.
	 *
	 * @return void
	 */
	public function testGetIconPacksPreservesOrderedArray(): void {
		$this->assertSame(expected: ['rvo', 'open-gemeenten', 'den-haag'], actual: $this->service()->getIconPacks('nldesign'));
	}//end testGetIconPacksPreservesOrderedArray()

	/**
	 * getIconPacks() returns [] for a design system with no `icon_pack` field.
	 *
	 * @return void
	 */
	public function testGetIconPacksAbsentFieldReturnsEmpty(): void {
		$this->assertSame(expected: [], actual: $this->service()->getIconPacks('none'));
	}//end testGetIconPacksAbsentFieldReturnsEmpty()

	/**
	 * getIconPacks() returns [] (never throws) for an unknown design system id.
	 *
	 * @return void
	 */
	public function testGetIconPacksUnknownDesignSystemReturnsEmpty(): void {
		$this->assertSame(expected: [], actual: $this->service()->getIconPacks('does-not-exist'));
	}//end testGetIconPacksUnknownDesignSystemReturnsEmpty()

	/**
	 * An active French (`lasuite`) theme resolves the DSFR pack.
	 *
	 * @return void
	 * @spec openspec/specs/icon-packs/spec.md#scenario-active-french-theme-resolves-the-dsfr-pack
	 */
	public function testResolveActiveIconPacksLasuiteDefault(): void {
		$this->assertSame(expected: ['dsfr'], actual: $this->service()->resolveActiveIconPacks('lasuite'));
	}//end testResolveActiveIconPacksLasuiteDefault()

	/**
	 * An active Dutch (`nldesign`) theme resolves the ordered Dutch packs.
	 *
	 * @return void
	 * @spec openspec/specs/icon-packs/spec.md#scenario-active-dutch-theme-resolves-the-dutch-packs
	 */
	public function testResolveActiveIconPacksNldesignDefault(): void {
		$this->assertSame(expected: ['rvo', 'open-gemeenten', 'den-haag'], actual: $this->service()->resolveActiveIconPacks('rijkshuisstijl'));
	}//end testResolveActiveIconPacksNldesignDefault()

	/**
	 * A token set that OMITS design_system (the ~33 Dutch municipality sets)
	 * must default to the `nldesign` design system — and therefore resolve
	 * the Dutch icon packs, not an empty list. Regression: the resolver
	 * previously returned [] for a missing field, silently stripping the
	 * Dutch government's own icons.
	 *
	 * @return void
	 */
	public function testResolveActiveIconPacksDefaultsMissingDesignSystemToNldesign(): void {
		$this->assertSame(
			expected: ['rvo', 'open-gemeenten', 'den-haag'],
			actual: $this->service()->resolveActiveIconPacks('gemeente-zonder-ds')
		);
	}//end testResolveActiveIconPacksDefaultsMissingDesignSystemToNldesign()

	/**
	 * A `none` (stock) design system resolves to no pack.
	 *
	 * @return void
	 * @spec openspec/specs/icon-packs/spec.md#scenario-unknown-or-pack-less-theme-resolves-to-no-pack
	 */
	public function testResolveActiveIconPacksNoneDesignSystemReturnsEmpty(): void {
		$this->assertSame(expected: [], actual: $this->service()->resolveActiveIconPacks('nextcloud'));
	}//end testResolveActiveIconPacksNoneDesignSystemReturnsEmpty()

	/**
	 * An unknown token set (absent from token-sets.json) degrades to [], never throws.
	 *
	 * @return void
	 */
	public function testResolveActiveIconPacksUnknownTokenSetReturnsEmpty(): void {
		$this->assertSame(expected: [], actual: $this->service()->resolveActiveIconPacks('unknown-token-set-xyz'));
	}//end testResolveActiveIconPacksUnknownTokenSetReturnsEmpty()

	/**
	 * A token set whose design_system is itself unknown degrades to [], never throws.
	 *
	 * @return void
	 */
	public function testResolveActiveIconPacksUnknownDesignSystemOnTokenSetReturnsEmpty(): void {
		$this->assertSame(expected: [], actual: $this->service()->resolveActiveIconPacks('ghost-system'));
	}//end testResolveActiveIconPacksUnknownDesignSystemOnTokenSetReturnsEmpty()

	/**
	 * A valid appconfig `icon_pack` override wins regardless of the active
	 * token set's design system.
	 *
	 * @return void
	 * @spec openspec/specs/icon-packs/spec.md#scenario-admin-override-wins-over-the-design-system-default
	 */
	public function testResolveActiveIconPacksAdminOverrideWins(): void {
		$this->assertSame(expected: ['dsfr'], actual: $this->service(override: 'dsfr')->resolveActiveIconPacks('rijkshuisstijl'));
	}//end testResolveActiveIconPacksAdminOverrideWins()

	/**
	 * An override naming a directory that does not exist under img/icons/ is
	 * ignored — resolution falls through to the design-system default.
	 *
	 * @return void
	 */
	public function testResolveActiveIconPacksInvalidOverrideFallsThrough(): void {
		$service = $this->service(override: 'does-not-exist-on-disk');
		$this->assertSame(expected: ['rvo', 'open-gemeenten', 'den-haag'], actual: $service->resolveActiveIconPacks('rijkshuisstijl'));
	}//end testResolveActiveIconPacksInvalidOverrideFallsThrough()

	/**
	 * resolveIconPath() finds a name within the active pack.
	 *
	 * @return void
	 */
	public function testResolveIconPathFindsFileInActivePack(): void {
		$this->assertSame(expected: 'icons/dsfr/arrow-right-line.svg', actual: $this->service()->resolveIconPath('arrow-right-line', 'lasuite'));
	}//end testResolveIconPathFindsFileInActivePack()

	/**
	 * resolveIconPath() returns the FIRST pack (declared order) containing a
	 * name present in more than one pack of the active ordered list.
	 *
	 * @return void
	 */
	public function testResolveIconPathFirstPackWinsAcrossOrderedList(): void {
		$this->assertSame(expected: 'icons/rvo/shared-name.svg', actual: $this->service()->resolveIconPath('shared-name', 'rijkshuisstijl'));
	}//end testResolveIconPathFirstPackWinsAcrossOrderedList()

	/**
	 * resolveIconPath() returns null for a name absent from every active pack.
	 *
	 * @return void
	 */
	public function testResolveIconPathMissingNameReturnsNull(): void {
		$this->assertNull(actual: $this->service()->resolveIconPath('does-not-exist', 'lasuite'));
	}//end testResolveIconPathMissingNameReturnsNull()

	/**
	 * resolveIconPath() rejects traversal / separator input without touching
	 * the filesystem outside img/icons/.
	 *
	 * @return void
	 */
	public function testResolveIconPathRejectsTraversalAndSeparators(): void {
		$service = $this->service();
		$this->assertNull(actual: $service->resolveIconPath('../../secret', 'lasuite'));
		$this->assertNull(actual: $service->resolveIconPath('foo/bar', 'lasuite'));
		$this->assertNull(actual: $service->resolveIconPath('foo\\bar', 'lasuite'));
		$this->assertNull(actual: $service->resolveIconPath('', 'lasuite'));
	}//end testResolveIconPathRejectsTraversalAndSeparators()

	/**
	 * resolveIconPath() returns null when no pack is active for the token set.
	 *
	 * @return void
	 */
	public function testResolveIconPathNoActivePackReturnsNull(): void {
		$this->assertNull(actual: $this->service()->resolveIconPath('rvo-home', 'nextcloud'));
	}//end testResolveIconPathNoActivePackReturnsNull()

	/**
	 * An id design-systems.json does not ship resolves to an empty bundle,
	 * so no design-system stylesheet is loaded and nothing throws.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-unknown-design-system-falls-back-safely
	 *
	 * @return void
	 */
	public function testGetDesignSystemUnknownIdFallsBackToNoStylesheets(): void {
		$system = $this->service()->getDesignSystem('does-not-exist');

		$this->assertSame(expected: 'does-not-exist', actual: $system['id']);
		$this->assertSame(expected: [], actual: $system['stylesheets']);
	}//end testGetDesignSystemUnknownIdFallsBackToNoStylesheets()

	/**
	 * design-systems.json is read once per service instance (one request):
	 * a second call answers from the cache even after the file changed.
	 *
	 * @spec openspec/specs/css-architecture/spec.md#scenario-design-systems-are-cached-per-request
	 *
	 * @return void
	 */
	public function testGetDesignSystemsReadsTheManifestOncePerInstance(): void {
		$service = $this->service();
		$first = $service->getDesignSystems();
		$this->assertArrayHasKey(key: 'nldesign', array: $first);

		file_put_contents($this->appDir . '/design-systems.json', '[]');

		$this->assertSame(expected: $first, actual: $service->getDesignSystems());
		// A fresh instance (a new request) does read the changed file.
		$this->assertSame(expected: [], actual: $this->service()->getDesignSystems());
	}//end testGetDesignSystemsReadsTheManifestOncePerInstance()
	/**
	 * A token set's own icon_pack wins over its design system's default.
	 *
	 * @return void
	 */
	public function testResolveActiveIconPacksTokenSetPackWins(): void {
		file_put_contents(
			$this->appDir . '/token-sets.json',
			(string)json_encode([['id' => 'eigen', 'design_system' => 'nldesign', 'icon_pack' => 'dsfr']])
		);

		$this->assertSame(expected: ['dsfr'], actual: $this->service()->resolveActiveIconPacks('eigen'));
	}//end testResolveActiveIconPacksTokenSetPackWins()

	/**
	 * An override that is not a safe path segment is ignored, even when it would reach a directory.
	 *
	 * @return void
	 */
	public function testResolveActiveIconPacksUnsafeOverrideFallsThrough(): void {
		$this->assertSame(expected: ['dsfr'], actual: $this->service(override: '../icons/dsfr')->resolveActiveIconPacks('lasuite'));
	}//end testResolveActiveIconPacksUnsafeOverrideFallsThrough()

	/**
	 * The list form carries the same design systems, in manifest order.
	 *
	 * @return void
	 */
	public function testGetDesignSystemsListIsTheManifestInOrder(): void {
		$list = $this->service()->getDesignSystemsList();

		$this->assertSame(expected: ['none', 'nldesign', 'lasuite'], actual: array_column($list, 'id'));
		$this->assertTrue(condition: array_is_list($list));
	}//end testGetDesignSystemsListIsTheManifestInOrder()
}//end class
