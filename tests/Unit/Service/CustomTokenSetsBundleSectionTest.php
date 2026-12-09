<?php

/**
 * Unit tests for CustomTokenSetsBundleSection::validate(): every refusal of a
 * bundle's custom token set with its error, and the entry a valid set
 * resolves to.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomTokenSetLineage;
use OCA\Thematiq\Service\CustomTokenSetsBundleSection;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\MultiBrandImportService;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Pins the custom token set section's validation.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
final class CustomTokenSetsBundleSectionTest extends TestCase {

	/**
	 * The section over the real validator and parser and the repository's design systems.
	 *
	 * @param array<string, mixed> $sources The multi-brand source records this server has.
	 *
	 * @return CustomTokenSetsBundleSection
	 */
	private function section(array $sources = []): CustomTokenSetsBundleSection {
		$sets = $this->createMock(CustomTokenSetService::class);
		$sets->method('isCustomId')->willReturnCallback(static fn (string $id): bool => preg_match('/^custom-[a-z0-9-]+$/', $id) === 1);
		$apps = $this->createMock(IAppManager::class);
		$apps->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$config = $this->createMock(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			static fn (string $app, string $key, $default = '') => $key === MultiBrandImportService::SOURCES_KEY ? (string)json_encode((object)$sources) : $default
		);

		return new CustomTokenSetsBundleSection(
			customSets: $sets,
			validator: new CustomTokenSetValidator(),
			cssParser: new CssParserService(),
			lineage: new CustomTokenSetLineage(appManager: $apps, config: $config)
		);
	}//end section()

	/**
	 * A section that is not a list is one error and no sets.
	 *
	 * @return void
	 */
	public function testASectionThatIsNotAListIsRefused(): void {
		$errors = [];

		$this->assertSame([], $this->section()->validate(['customTokenSets' => 'nope'], $errors));
		$this->assertSame([['section' => 'customTokenSets', 'message' => '"customTokenSets" must be a list.']], $errors);
	}//end testASectionThatIsNotAListIsRefused()

	/**
	 * Each wrong set is one error naming its position and id; the valid ones resolve.
	 *
	 * @return void
	 */
	public function testEachSetIsValidatedAndResolved(): void {
		$css = ':root { --nldesign-color-primary: #154273; }';
		$bundle = [
			'customTokenSets' => [
				'x' => 'not an object',
				['id' => 'bad id', 'name' => 'A', 'css' => $css],
				['id' => 'custom-a', 'name' => '  ', 'css' => $css],
				['id' => 'custom-b', 'name' => 'B', 'css' => ''],
				['id' => 'custom-c', 'name' => 'C', 'css' => '.x { color: red; }'],
				['id' => 'custom-d', 'name' => 'D', 'css' => ':root { --nldesign-color-primary: expression(alert(1)); }'],
				[
					'id' => 'custom-e',
					'name' => ' Gemeente E ',
					'css' => $css,
					'description' => 'Huisstijl',
					'theming' => ['primary_color' => '#154273'],
					'warnings' => ['w'],
					'version' => '1.2.0',
					'importWarnings' => ['i'],
					'design_system' => 'nldesign',
					'origin' => ['kind' => 'file', 'input' => 'B', 'note' => 'dropped'],
				],
				['id' => 'custom-f', 'name' => 'F', 'css' => $css, 'theming' => 'not a map', 'warnings' => 'no list', 'importWarnings' => 'no', 'design_system' => 'evil', 'origin' => ['kind' => '<b>evil</b>']],
			],
		];
		$errors = [];

		$resolved = $this->section()->validate($bundle, $errors);

		$this->assertSame(
			[
				['section' => 'customTokenSets', 'index' => 0, 'message' => 'Entry must be an object.'],
				['section' => 'customTokenSets', 'index' => 1, 'id' => 'bad id', 'message' => 'Invalid custom token set id.'],
				['section' => 'customTokenSets', 'index' => 2, 'id' => 'custom-a', 'message' => 'Missing "name".'],
				['section' => 'customTokenSets', 'index' => 3, 'id' => 'custom-b', 'message' => 'Missing or invalid "css".'],
				['section' => 'customTokenSets', 'index' => 4, 'id' => 'custom-c', 'message' => 'The CSS contains a selector or at-rule other than :root.'],
			],
			array_slice($errors, 0, 5)
		);
		$this->assertCount(6, $errors);
		$this->assertSame(['section', 'index', 'id', 'message'], array_keys($errors[5]));
		$this->assertSame([5, 'custom-d'], [$errors[5]['index'], $errors[5]['id']]);
		$this->assertSame(
			[
				[
					'id' => 'custom-e',
					'entry' => [
						'name' => 'Gemeente E',
						'description' => 'Huisstijl',
						'theming' => ['primary_color' => '#154273'],
						'warnings' => ['w'],
						'version' => '1.2.0',
						'importWarnings' => ['i'],
						'design_system' => 'nldesign',
						'origin' => ['kind' => 'file', 'input' => 'B'],
					],
					'css' => (new CustomTokenSetValidator())->serialize(declarations: ['--nldesign-color-primary' => '#154273']),
				],
				[
					'id' => 'custom-f',
					'entry' => ['name' => 'F', 'description' => '', 'theming' => []],
					'css' => (new CustomTokenSetValidator())->serialize(declarations: ['--nldesign-color-primary' => '#154273']),
				],
			],
			$resolved
		);
	}//end testEachSetIsValidatedAndResolved()

	/**
	 * A set keeps the gallery entry and the multi-brand source it came from, in the shapes the
	 * app writes; a malformed field is dropped, never stored as the bundle has it.
	 *
	 * @return void
	 */
	public function testASetKeepsItsProvenanceAndSourceInTheirOwnShape(): void {
		$css = ':root { --nldesign-color-primary: #154273; }';
		$provenance = [
			'galleryId' => 'gemeente-x',
			'sourceUrl' => 'https://example.org/gemeente-x',
			'licence' => 'EUPL-1.2',
			'sha256' => str_repeat('a', 64),
			'installedOn' => '2026-11-30T10:00:00Z',
		];
		$bundle = [
			'customTokenSets' => [
				['id' => 'custom-g', 'name' => 'G', 'css' => $css, 'provenance' => $provenance + ['extra' => 'dropped'], 'source' => ['id' => 'huisstijlen', 'brand' => 'Gemeente <X>', 'extra' => 1]],
				[
					'id' => 'custom-h',
					'name' => 'H',
					'css' => $css,
					'provenance' => ['sourceUrl' => 'javascript:alert(1)', 'licence' => '<b>x</b>', 'sha256' => 'abc', 'installedOn' => 'gisteren'] + $provenance,
					'source' => ['id' => 'huisstijlen', 'brand' => ''],
				],
				['id' => 'custom-i', 'name' => 'I', 'css' => $css, 'provenance' => ['galleryId' => 'Not An Id'] + $provenance, 'source' => ['id' => '../etc', 'brand' => 'a']],
				['id' => 'custom-j', 'name' => 'J', 'css' => $css, 'provenance' => 'gallery', 'source' => ['id' => 'huisstijlen', 'brand' => "a\nb"]],
			],
		];
		$errors = [];

		$entries = array_column($this->section(sources: ['huisstijlen' => ['name' => 'Huisstijlen']])->validate($bundle, $errors), 'entry', 'id');

		$this->assertSame([], $errors);
		$this->assertSame($provenance, $entries['custom-g']['provenance']);
		$this->assertSame(['id' => 'huisstijlen', 'brand' => 'Gemeente <X>'], $entries['custom-g']['source']);
		$this->assertSame(['galleryId' => 'gemeente-x'], $entries['custom-h']['provenance']);
		$this->assertArrayNotHasKey('source', $entries['custom-h']);
		foreach (['custom-i', 'custom-j'] as $id) {
			$this->assertArrayNotHasKey('provenance', $entries[$id], $id);
			$this->assertArrayNotHasKey('source', $entries[$id], $id);
		}
	}//end testASetKeepsItsProvenanceAndSourceInTheirOwnShape()

	/**
	 * A set linked to a multi-brand source this server does not have loses the link: the
	 * source records do not travel in a bundle, so its update could only fail here.
	 *
	 * @return void
	 */
	public function testASetLinkedToASourceThisServerDoesNotHaveLosesTheLink(): void {
		$bundle = [
			'customTokenSets' => [
				['id' => 'custom-k', 'name' => 'K', 'css' => ':root { --nldesign-color-primary: #154273; }', 'source' => ['id' => 'elders', 'brand' => 'gemeente-k']],
			],
		];
		$errors = [];

		$known = $this->section(sources: ['elders' => ['name' => 'Elders']])->validate($bundle, $errors);
		$unknown = $this->section(sources: ['huisstijlen' => ['name' => 'Huisstijlen']])->validate($bundle, $errors);
		$none = $this->section()->validate($bundle, $errors);

		$this->assertSame([], $errors);
		$this->assertSame(['id' => 'elders', 'brand' => 'gemeente-k'], $known[0]['entry']['source']);
		$this->assertArrayNotHasKey('source', $unknown[0]['entry']);
		$this->assertArrayNotHasKey('source', $none[0]['entry']);
	}//end testASetLinkedToASourceThisServerDoesNotHaveLosesTheLink()

	/**
	 * Provenance is held to the gallery's own rules, so nothing the gallery accepts is lost:
	 * there is no length cap the gallery does not have.
	 *
	 * @return void
	 */
	public function testProvenanceAcceptsWhatTheGalleryAccepts(): void {
		$sourceUrl = 'https://example.org/' . str_repeat('a', 3000);
		$bundle = [
			'customTokenSets' => [
				['id' => 'custom-l', 'name' => 'L', 'css' => ':root { --nldesign-color-primary: #154273; }', 'provenance' => ['galleryId' => 'gemeente-l', 'sourceUrl' => $sourceUrl]],
			],
		];
		$errors = [];

		$resolved = $this->section()->validate($bundle, $errors);

		$this->assertSame(['galleryId' => 'gemeente-l', 'sourceUrl' => $sourceUrl], $resolved[0]['entry']['provenance']);
	}//end testProvenanceAcceptsWhatTheGalleryAccepts()

	/**
	 * A colours or gallery origin is kept as its kind alone; a file origin with an unknown input keeps an empty input.
	 *
	 * @return void
	 */
	public function testOriginsKeepOnlyWhatTheAppWrites(): void {
		$css = ':root { --nldesign-color-primary: #154273; }';
		$bundle = [
			'customTokenSets' => [
				['id' => 'custom-g', 'name' => 'G', 'css' => $css, 'origin' => ['kind' => 'gallery', 'extra' => 'dropped']],
				['id' => 'custom-h', 'name' => 'H', 'css' => $css, 'origin' => ['kind' => 'colours']],
				['id' => 'custom-i', 'name' => 'I', 'css' => $css, 'origin' => ['kind' => 'file', 'input' => 'Z']],
			],
		];
		$errors = [];

		$resolved = $this->section()->validate($bundle, $errors);

		$this->assertSame([], $errors);
		$this->assertSame(
			[['kind' => 'gallery'], ['kind' => 'colours'], ['kind' => 'file', 'input' => '']],
			array_map(static fn (array $set): array => $set['entry']['origin'], $resolved)
		);
	}//end testOriginsKeepOnlyWhatTheAppWrites()
}//end class
