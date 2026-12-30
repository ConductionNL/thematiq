<?php

/**
 * Unit tests for TokenSetService laying captured branding over a set's theming.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetRuntime;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use OCP\App\IAppManager;
use OCP\ICache;
use OCP\ICacheFactory;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The branding a theme captured when it was saved is what applying the theme
 * brings back, so it replaces the set's own theming block — for a shipped set
 * (whose metadata is a read-only file) as much as for a custom one.
 */
class TokenSetServiceCapturedThemingTest extends TestCase {

	/**
	 * The temp app directory.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $values = [];

	/**
	 * The service under test.
	 *
	 * @var TokenSetService
	 */
	private TokenSetService $service;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->appDir = sys_get_temp_dir() . '/thematiq-captured-' . uniqid();
		mkdir($this->appDir . '/css/tokens', 0777, true);
		file_put_contents($this->appDir . '/css/tokens/amsterdam.css', ':root { --nldesign-color-primary: #ec0000; }');
		file_put_contents(
			$this->appDir . '/token-sets.json',
			json_encode([['id' => 'amsterdam', 'name' => 'Amsterdam', 'theming' => ['primary_color' => '#ec0000']]])
		);

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->values[$key] ?? $default)
		);

		$cacheFactory = $this->createMock(type: ICacheFactory::class);
		$cacheFactory->method('createDistributed')->willReturn($this->createMock(type: ICache::class));

		$this->service = new TokenSetService(
			setFiles: new TokenSetFiles(
				appManager: $appManager
			),
			runtime: new TokenSetRuntime(
				config: $config,
				cacheFactory: $cacheFactory,
				logger: $this->createMock(type: LoggerInterface::class)
			),
			audits: new TokenSetAudits(
				audit: new ShippedTokenSetAuditService(contrast: new ContrastService(), parser: new CssParserService()),
				vocabularyAudit: new TokenSetVocabularyAuditService(parser: new CssParserService())
			)
		);
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->appDir . '/css/tokens/amsterdam.css');
		@unlink($this->appDir . '/token-sets.json');
		@rmdir($this->appDir . '/css/tokens');
		@rmdir($this->appDir . '/css');
		@rmdir($this->appDir);
		parent::tearDown();
	}//end tearDown()

	/**
	 * The theming of a set, by id.
	 *
	 * @param string $id The set id.
	 *
	 * @return array<string, mixed>|null The theming block.
	 */
	private function themingOf(string $id): ?array {
		$byId = array_column($this->service->getAvailableTokenSets(), null, 'id');
		return ($byId[$id]['theming'] ?? null);
	}//end themingOf()

	/**
	 * A set's own theming is served while it captured nothing.
	 *
	 * @return void
	 */
	public function testAShippedSetKeepsItsOwnThemingUntilItCapturesAny(): void {
		$this->assertSame(expected: ['primary_color' => '#ec0000'], actual: $this->themingOf(id: 'amsterdam'));
	}//end testAShippedSetKeepsItsOwnThemingUntilItCapturesAny()

	/**
	 * Captured branding replaces the set's own theming.
	 *
	 * @return void
	 */
	public function testCapturedBrandingReplacesTheSetsOwn(): void {
		$captured = ['captured' => true, 'primary_color' => '#23845c', 'background_mode' => 'color'];
		$this->values['captured_theming'] = json_encode(['amsterdam' => $captured]);

		$this->assertSame(expected: $captured, actual: $this->themingOf(id: 'amsterdam'));
	}//end testCapturedBrandingReplacesTheSetsOwn()

	/**
	 * An unreadable captured store is ignored rather than breaking discovery.
	 *
	 * @return void
	 */
	public function testAnUnreadableStoreIsIgnored(): void {
		$this->values['captured_theming'] = 'not json';

		$this->assertSame(expected: ['primary_color' => '#ec0000'], actual: $this->themingOf(id: 'amsterdam'));
	}//end testAnUnreadableStoreIsIgnored()

	/**
	 * Rewrite the shipped manifest with the given sets.
	 *
	 * @param array<int, array<string, mixed>> $sets The manifest entries.
	 *
	 * @return void
	 */
	private function shipSets(array $sets): void {
		file_put_contents($this->appDir . '/token-sets.json', json_encode($sets));
		foreach ($sets as $set) {
			file_put_contents($this->appDir . '/css/tokens/' . $set['id'] . '.css', ':root { --nldesign-color-primary: #ec0000; }');
		}
	}//end shipSets()

	/**
	 * The listing carries a set's whole theming block, the dark logo included.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-theming-metadata-included-in-api-response
	 *
	 * @return void
	 */
	public function testTheListingCarriesTheFullThemingBlockWithTheDarkLogo(): void {
		$theming = ['primary_color' => '#004699', 'background_color' => '#ffffff', 'logo' => 'img/logos/a.svg', 'logo_dark' => 'img/logos/a-dark.svg'];
		$this->shipSets(sets: [['id' => 'full', 'name' => 'Full', 'theming' => $theming]]);

		$this->assertSame(expected: $theming, actual: $this->themingOf(id: 'full'));
	}//end testTheListingCarriesTheFullThemingBlockWithTheDarkLogo()

	/**
	 * A block with only a primary colour is served as it is, with no other field invented.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-partial-theming-metadata-accepted
	 *
	 * @return void
	 */
	public function testAPartialThemingBlockIsServedWithOnlyItsOwnFields(): void {
		$this->shipSets(sets: [['id' => 'partial', 'name' => 'Partial', 'theming' => ['primary_color' => '#004699']]]);

		$theming = $this->themingOf(id: 'partial');

		$this->assertSame(expected: ['primary_color' => '#004699'], actual: $theming);
		$this->assertArrayNotHasKey(key: 'logo_dark', array: $theming);
		$this->assertArrayNotHasKey(key: 'background_color', array: $theming);
	}//end testAPartialThemingBlockIsServedWithOnlyItsOwnFields()

	/**
	 * A set without theming metadata has no `theming` key in the listing, so the dialog is not offered.
	 *
	 * @spec openspec/specs/theming-sync/spec.md#scenario-token-set-without-theming-metadata
	 *
	 * @return void
	 */
	public function testASetWithoutThemingMetadataHasNoThemingKey(): void {
		$this->shipSets(sets: [['id' => 'plain', 'name' => 'Plain']]);

		$byId = array_column($this->service->getAvailableTokenSets(), null, 'id');

		$this->assertArrayHasKey(key: 'plain', array: $byId);
		$this->assertArrayNotHasKey(key: 'theming', array: $byId['plain']);
	}//end testASetWithoutThemingMetadataHasNoThemingKey()
}//end class
