<?php

/**
 * ShellCatalogueFonts against a scratch app root: which shipped families get no stated licence.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Service
 *
 * @author    Conduction Development Team <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 *
 * @link https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-a-font-is-redistributable-only-under-a-stated-licence
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CatalogueEvidence;
use OCA\Thematiq\Service\CatalogueFont;
use OCA\Thematiq\Service\FontStylesheet;
use OCA\Thematiq\Service\ReuseLicences;
use OCA\Thematiq\Service\ShellCatalogueFonts;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Unit tests for ShellCatalogueFonts.
 */
#[CoversClass(ShellCatalogueFonts::class)]
#[UsesClass(CatalogueEvidence::class)]
#[UsesClass(CatalogueFont::class)]
#[UsesClass(FontStylesheet::class)]
#[UsesClass(ReuseLicences::class)]
class ShellCatalogueFontsTest extends TestCase {

	/**
	 * The scratch app root.
	 *
	 * @var string
	 */
	private string $root;

	/**
	 * Files written under the scratch root, relative.
	 *
	 * @var array<int, string>
	 */
	private const FILES = ['css/fonts/acme-a.woff2', 'css/fonts/acme-b.woff2', 'css/fonts/beta.woff2', 'css/fonts/nameless.woff2'];

	/**
	 * Write the scratch root: one stylesheet with a nameless face and two shipped families.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->root = sys_get_temp_dir() . '/thematiq-fonts-' . bin2hex(random_bytes(6));
		mkdir($this->root . '/css/fonts', 0777, true);
		foreach (self::FILES as $file) {
			file_put_contents($this->root . '/' . $file, 'font');
		}

		file_put_contents(
			$this->root . '/css/fonts.css',
			"/* @font-face { font-family: 'Commented'; src: url(fonts/beta.woff2); } */\n"
			. "@font-face { src: url(fonts/nameless.woff2); }\n"
			. "@font-face { font-family: 'Acme'; src: url(fonts/acme-a.woff2), url('fonts/acme-b.woff2'); }\n"
			. "@font-face { font-family: \"Beta\"; src: url(fonts/beta.woff2); }\n"
		);
	}//end setUp()

	/**
	 * Remove the scratch root.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach (self::FILES as $file) {
			@unlink($this->root . '/' . $file);
		}

		@unlink($this->root . '/css/fonts.css');
		@rmdir($this->root . '/css/fonts');
		@rmdir($this->root . '/css');
		@rmdir($this->root);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Files that name different licences, or a file that names none of its own, give the family no licence;
	 * and a shipped family is not judged by what its set's manifest says about uploading it.
	 *
	 * @return void
	 */
	public function testAShippedFamilyWithoutOneStatedLicenceHasNoVerdict(): void {
		$evidence = new CatalogueEvidence(
			appPath: $this->root,
			manifest: ['acme-set' => ['font' => ['family' => 'acme', 'licence' => 'Proprietary', 'licenceHolder' => 'Acme BV']]],
			annotations: [
				['paths' => ['css/fonts/**'], 'licence' => 'AGPL-3.0-or-later', 'override' => false],
				['paths' => ['css/fonts/acme-a.woff2'], 'licence' => 'OFL-1.1', 'override' => true],
				['paths' => ['css/fonts/acme-b.woff2'], 'licence' => 'Apache-2.0', 'override' => true],
			]
		);

		$fonts = (new ShellCatalogueFonts())->fontsOf(evidence: $evidence, families: ['Beta' => ['beta-set'], 'Acme' => ['acme-set'], 'Nameless' => ['n']]);

		$basis = 'The repository neither ships this family under a stated licence nor says it may not be passed on.';
		$this->assertSame(
			expected: [
				[
					'family' => 'Acme',
					'sets' => ['acme-set'],
					'shipped' => true,
					'files' => ['css/fonts/acme-a.woff2', 'css/fonts/acme-b.woff2'],
					'licence' => null,
					'licence_files' => [],
					'redistributable' => null,
					'basis' => $basis,
				],
				[
					'family' => 'Beta',
					'sets' => ['beta-set'],
					'shipped' => true,
					'files' => ['css/fonts/beta.woff2'],
					'licence' => null,
					'licence_files' => [],
					'redistributable' => null,
					'basis' => $basis,
				],
				[
					'family' => 'Nameless',
					'sets' => ['n'],
					'shipped' => false,
					'files' => [],
					'licence' => null,
					'licence_files' => [],
					'redistributable' => null,
					'basis' => $basis,
				],
			],
			actual: $fonts
		);
	}//end testAShippedFamilyWithoutOneStatedLicenceHasNoVerdict()
}//end class
