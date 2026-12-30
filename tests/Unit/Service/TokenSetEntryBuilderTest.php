<?php

/**
 * Tests for the catalogue entry of one discovered token set.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetEntryBuilder;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetShippedWarnings;
use OCA\Thematiq\Service\TokenSetWarningsCache;
use OCP\App\IAppManager;
use OCP\ICache;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * The entry takes its name, theming, layout, provenance and warnings from the manifests that describe the set.
 */
class TokenSetEntryBuilderTest extends TestCase {

	/**
	 * The licence gate the builder asks.
	 *
	 * @var RestrictedSetGate&MockObject
	 */
	private RestrictedSetGate&MockObject $gate;

	/**
	 * The logger that hears of an id collision.
	 *
	 * @var LoggerInterface&MockObject
	 */
	private LoggerInterface&MockObject $logger;

	/**
	 * The local cache of the shipped sets' warnings.
	 *
	 * @var ICache&MockObject
	 */
	private ICache&MockObject $cache;

	/**
	 * Build the builder over a cache that holds no warnings and a gate that knows no licences.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->gate = $this->createMock(type: RestrictedSetGate::class);
		$this->logger = $this->createMock(type: LoggerInterface::class);
		$this->cache = $this->createMock(type: ICache::class);
		$this->cache->method('get')->willReturn([]);
	}//end setUp()

	/**
	 * The builder, with the cache and gate of this test.
	 *
	 * @return TokenSetEntryBuilder The builder.
	 */
	private function builder(): TokenSetEntryBuilder {
		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppVersion')->willReturn('1.0.0');

		$warnings = new TokenSetShippedWarnings(
			cache: new TokenSetWarningsCache(setFiles: new TokenSetFiles(appManager: $appManager), cache: $this->cache),
			audits: new TokenSetAudits()
		);

		return new TokenSetEntryBuilder(
			warnings: $warnings,
			hooks: ['logger' => $this->logger, 'licenceGate' => fn (): RestrictedSetGate => $this->gate]
		);
	}//end builder()

	/**
	 * A set without metadata is named after its id and belongs to the nldesign system.
	 *
	 * @return void
	 */
	public function testASetWithoutMetadataGetsNameAndDefaults(): void {
		$entry = $this->builder()->entry(id: 'blue-sky', sources: ['appPath' => '/nowhere']);

		$this->assertSame(expected: 'blue-sky', actual: $entry['id']);
		$this->assertSame(expected: 'Blue Sky', actual: $entry['name']);
		$this->assertSame(expected: 'Design tokens for Blue Sky', actual: $entry['description']);
		$this->assertSame(expected: 'nldesign', actual: $entry['design_system']);
		$this->assertArrayNotHasKey(key: 'extends', array: $entry);
		$this->assertArrayNotHasKey(key: 'warnings', array: $entry);
	}//end testASetWithoutMetadataGetsNameAndDefaults()

	/**
	 * Metadata overrides the defaults, and a named parent set is carried only when it is a non-empty string.
	 *
	 * @return void
	 */
	public function testMetadataOverridesDefaultsAndNamesTheParentSet(): void {
		$sources = [
			'appPath' => '/nowhere',
			'shipped' => ['child' => ['name' => 'Child', 'description' => 'A child', 'design_system' => 'cunningham', 'extends' => 'parent']],
		];
		$entry = $this->builder()->entry(id: 'child', sources: $sources);

		$this->assertSame(expected: 'Child', actual: $entry['name']);
		$this->assertSame(expected: 'A child', actual: $entry['description']);
		$this->assertSame(expected: 'cunningham', actual: $entry['design_system']);
		$this->assertSame(expected: 'parent', actual: $entry['extends']);

		$sources['shipped']['child']['extends'] = '';
		$this->assertArrayNotHasKey(key: 'extends', array: $this->builder()->entry(id: 'child', sources: $sources));
	}//end testMetadataOverridesDefaultsAndNamesTheParentSet()

	/**
	 * Captured branding wins over the manifest's theming block, which is used when nothing was captured.
	 *
	 * @return void
	 */
	public function testCapturedBrandingBeatsTheManifestTheming(): void {
		$sources = [
			'appPath' => '/nowhere',
			'shipped' => ['s' => ['theming' => ['color' => '#111111']]],
			'captured' => ['s' => ['color' => '#222222']],
		];
		$this->assertSame(expected: ['color' => '#222222'], actual: $this->builder()->entry(id: 's', sources: $sources)['theming']);

		unset($sources['captured']);
		$this->assertSame(expected: ['color' => '#111111'], actual: $this->builder()->entry(id: 's', sources: $sources)['theming']);
	}//end testCapturedBrandingBeatsTheManifestTheming()

	/**
	 * A layout block is carried whole, and its workplace layout is lifted onto the entry.
	 *
	 * @return void
	 */
	public function testALayoutBlockIsCarriedWithItsWorkplaceLayout(): void {
		$layout = ['workplace_layout' => 'kvk', 'columns' => 4];
		$sources = ['appPath' => '/nowhere', 'shipped' => ['s' => ['layout' => $layout]]];

		$entry = $this->builder()->entry(id: 's', sources: $sources);

		$this->assertSame(expected: $layout, actual: $entry['layout']);
		$this->assertSame(expected: 'kvk', actual: $entry['workplaceLayout']);
	}//end testALayoutBlockIsCarriedWithItsWorkplaceLayout()

	/**
	 * Upstream provenance is copied onto the entry.
	 *
	 * @return void
	 */
	public function testUpstreamProvenanceIsCopied(): void {
		$sources = ['appPath' => '/nowhere', 'shipped' => ['s' => ['upstreamVersion' => '1.2.0', 'upstreamRef' => 'abc123']]];

		$entry = $this->builder()->entry(id: 's', sources: $sources);

		$this->assertSame(expected: '1.2.0', actual: $entry['upstreamVersion']);
		$this->assertSame(expected: 'abc123', actual: $entry['upstreamRef']);
	}//end testUpstreamProvenanceIsCopied()

	/**
	 * A licence is carried with whether this instance confirmed it.
	 *
	 * @return void
	 */
	public function testALicenceIsCarriedWithItsConfirmation(): void {
		$this->gate->method('licenceOf')->willReturn(['holder' => 'Gemeente']);
		$this->gate->method('confirmation')->willReturnOnConsecutiveCalls(['by' => 'admin'], null);

		$sources = ['appPath' => '/nowhere'];
		$confirmed = $this->builder()->entry(id: 's', sources: $sources);
		$open = $this->builder()->entry(id: 's', sources: $sources);

		$this->assertSame(expected: ['holder' => 'Gemeente', 'confirmed' => true], actual: $confirmed['licence']);
		$this->assertSame(expected: ['holder' => 'Gemeente', 'confirmed' => false], actual: $open['licence']);
	}//end testALicenceIsCarriedWithItsConfirmation()

	/**
	 * When both manifests name the id, the shipped one wins and the clash is logged.
	 *
	 * @return void
	 */
	public function testTheShippedManifestWinsAnIdCollision(): void {
		$this->logger->expects($this->once())->method('warning');
		$sources = [
			'appPath' => '/nowhere',
			'shipped' => ['custom-x' => ['name' => 'Shipped']],
			'custom' => ['custom-x' => ['name' => 'Uploaded']],
		];

		$entry = $this->builder()->entry(id: 'custom-x', sources: $sources);

		$this->assertSame(expected: 'Shipped', actual: $entry['name']);
		$this->assertArrayNotHasKey(key: 'custom', array: $entry);
	}//end testTheShippedManifestWinsAnIdCollision()

	/**
	 * A genuine custom set is marked custom and keeps the warnings its uploader supplied, without an audit.
	 *
	 * @return void
	 */
	public function testACustomSetKeepsItsUploadedWarningsWithoutAnAudit(): void {
		$this->cache = $this->createMock(type: ICache::class);
		$this->cache->expects($this->never())->method('get');
		$sources = ['appPath' => '/nowhere', 'custom' => ['custom-x' => ['warnings' => [['code' => 'low-contrast']]]]];

		$entry = $this->builder()->entry(id: 'custom-x', sources: $sources);

		$this->assertTrue(condition: $entry['custom']);
		$this->assertSame(expected: [['code' => 'low-contrast']], actual: $entry['warnings']);
	}//end testACustomSetKeepsItsUploadedWarningsWithoutAnAudit()

	/**
	 * A shipped set takes the warnings of its audit, here from the local cache.
	 *
	 * @return void
	 */
	public function testAShippedSetTakesTheWarningsOfItsAudit(): void {
		$this->cache = $this->createMock(type: ICache::class);
		$this->cache->method('get')->willReturn([['code' => 'font-unavailable']]);

		$entry = $this->builder()->entry(id: 's', sources: ['appPath' => '/nowhere', 'shipped' => ['s' => ['name' => 'S']]]);

		$this->assertSame(expected: [['code' => 'font-unavailable']], actual: $entry['warnings']);
		$this->assertArrayNotHasKey(key: 'custom', array: $entry);
	}//end testAShippedSetTakesTheWarningsOfItsAudit()
}//end class
