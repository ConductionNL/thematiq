<?php

/**
 * Tests for CustomTokenSetLineage.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CustomTokenSetLineage;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * Over a temporary app directory and a mocked config.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
final class CustomTokenSetLineageTest extends TestCase {

	/**
	 * The temporary app directory.
	 *
	 * @var string
	 */
	private string $dir;

	/**
	 * The config.
	 *
	 * @var IConfig&MockObject
	 */
	private IConfig&MockObject $config;

	/**
	 * The lineage under test.
	 *
	 * @var CustomTokenSetLineage
	 */
	private CustomTokenSetLineage $lineage;

	/**
	 * A temporary app directory with a design-systems manifest, and the sources `{"src1": {...}}`.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->dir = sys_get_temp_dir() . '/thematiq-lineage-' . bin2hex(string: random_bytes(length: 6));
		mkdir(directory: $this->dir);
		file_put_contents(
			filename: $this->dir . '/design-systems.json',
			data: json_encode(value: [['id' => 'none'], ['id' => 'nldesign'], ['name' => 'no id'], ['id' => 7], 'text'])
		);

		$appManager = $this->createMock(type: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->dir);
		$this->config = $this->createMock(type: IConfig::class);
		$this->config->method('getAppValue')->willReturn(json_encode(value: ['src1' => ['url' => 'https://example.org']]));

		$this->lineage = new CustomTokenSetLineage(appManager: $appManager, config: $this->config);
	}//end setUp()

	/**
	 * Remove the temporary directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		if (is_file(filename: $this->dir . '/design-systems.json') === true) {
			unlink(filename: $this->dir . '/design-systems.json');
		}

		rmdir(directory: $this->dir);
	}//end tearDown()

	/**
	 * A design system the app ships is kept.
	 *
	 * @return void
	 */
	public function testDesignSystemKeepsAShippedId(): void {
		$this->assertSame(expected: 'nldesign', actual: $this->lineage->designSystem(set: ['design_system' => 'nldesign']));
	}//end testDesignSystemKeepsAShippedId()

	/**
	 * An unknown, non-text or absent design system is dropped.
	 *
	 * @return void
	 */
	public function testDesignSystemDropsWhatTheAppDoesNotShip(): void {
		$this->assertNull(actual: $this->lineage->designSystem(set: ['design_system' => 'invented']));
		$this->assertNull(actual: $this->lineage->designSystem(set: ['design_system' => 7]));
		$this->assertNull(actual: $this->lineage->designSystem(set: []));
	}//end testDesignSystemDropsWhatTheAppDoesNotShip()

	/**
	 * Without a readable manifest no design system is accepted.
	 *
	 * @return void
	 */
	public function testDesignSystemIsNullWhenTheManifestIsMissing(): void {
		unlink(filename: $this->dir . '/design-systems.json');

		$this->assertNull(actual: $this->lineage->designSystem(set: ['design_system' => 'nldesign']));
	}//end testDesignSystemIsNullWhenTheManifestIsMissing()

	/**
	 * A well formed provenance is returned whole.
	 *
	 * @return void
	 */
	public function testProvenanceKeepsEveryWellFormedField(): void {
		$provenance = [
			'galleryId' => 'zuiddrecht-set',
			'sourceUrl' => 'https://example.org/set',
			'licence' => 'EUPL-1.2 OR MIT',
			'sha256' => str_repeat(string: 'ab', times: 32),
			'installedOn' => '2026-12-30T10:11:12Z',
		];

		$this->assertSame(expected: $provenance, actual: $this->lineage->provenance(set: ['provenance' => $provenance]));
	}//end testProvenanceKeepsEveryWellFormedField()

	/**
	 * A field that does not match its pattern is dropped and the rest is kept.
	 *
	 * @return void
	 */
	public function testProvenanceDropsMalformedFieldsOnly(): void {
		$result = $this->lineage->provenance(
			set: [
				'provenance' => [
					'galleryId' => 'zuiddrecht-set',
					'sourceUrl' => 'http://insecure.example.org',
					'licence' => 'not a licence!',
					'sha256' => 'abc',
					'installedOn' => '30 Dec 2026',
					'extra' => 'kept out',
				],
			]
		);

		$this->assertSame(expected: ['galleryId' => 'zuiddrecht-set'], actual: $result);
	}//end testProvenanceDropsMalformedFieldsOnly()

	/**
	 * Without a valid gallery id there is no provenance at all.
	 *
	 * @return void
	 */
	public function testProvenanceIsNullWithoutAValidGalleryId(): void {
		$this->assertNull(actual: $this->lineage->provenance(set: ['provenance' => ['galleryId' => 'Not Valid', 'licence' => 'MIT']]));
		$this->assertNull(actual: $this->lineage->provenance(set: ['provenance' => ['licence' => 'MIT']]));
		$this->assertNull(actual: $this->lineage->provenance(set: ['provenance' => 'text']));
		$this->assertNull(actual: $this->lineage->provenance(set: []));
	}//end testProvenanceIsNullWithoutAValidGalleryId()

	/**
	 * A source this server has, with a clean brand key, is returned.
	 *
	 * @return void
	 */
	public function testSourceKeepsAKnownSourceAndBrand(): void {
		$this->assertSame(
			expected: ['id' => 'src1', 'brand' => 'Zuiddrecht\\Theme'],
			actual: $this->lineage->source(set: ['source' => ['id' => 'src1', 'brand' => 'Zuiddrecht\\Theme', 'x' => 1]])
		);
	}//end testSourceKeepsAKnownSourceAndBrand()

	/**
	 * A source this server does not have is dropped, since an update from it could only fail.
	 *
	 * @return void
	 */
	public function testSourceIsNullForAnUnknownSource(): void {
		$this->assertNull(actual: $this->lineage->source(set: ['source' => ['id' => 'other', 'brand' => 'b']]));
		$this->assertNull(actual: $this->lineage->source(set: ['source' => ['id' => 5, 'brand' => 'b']]));
	}//end testSourceIsNullForAnUnknownSource()

	/**
	 * An empty, non-text or control-character brand is dropped.
	 *
	 * @return void
	 */
	public function testSourceIsNullForAnInvalidBrand(): void {
		$this->assertNull(actual: $this->lineage->source(set: ['source' => ['id' => 'src1', 'brand' => '']]));
		$this->assertNull(actual: $this->lineage->source(set: ['source' => ['id' => 'src1', 'brand' => ['a']]]));
		$this->assertNull(actual: $this->lineage->source(set: ['source' => ['id' => 'src1', 'brand' => "bad\x07brand"]]));
		$this->assertNull(actual: $this->lineage->source(set: ['source' => ['id' => 'src1']]));
		$this->assertNull(actual: $this->lineage->source(set: ['source' => 'src1']));
		$this->assertNull(actual: $this->lineage->source(set: []));
	}//end testSourceIsNullForAnInvalidBrand()
}//end class
