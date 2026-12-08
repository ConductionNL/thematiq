<?php

/**
 * The catalogue's verdict on a set's logo: the dark logo and the unlicensed file.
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
 * @spec openspec/specs/shell-catalogue/spec.md#requirement-every-shipped-set-is-in-the-catalogue
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CatalogueEvidence;
use OCA\Thematiq\Service\CatalogueLogo;
use OCA\Thematiq\Service\ReuseLicences;
use OCA\Thematiq\Service\ShellCatalogueLogos;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Logo verdicts over a throw-away app tree.
 */
#[CoversClass(ShellCatalogueLogos::class)]
#[UsesClass(CatalogueEvidence::class)]
#[UsesClass(CatalogueLogo::class)]
#[UsesClass(ReuseLicences::class)]
class ShellCatalogueLogosTest extends TestCase {

	/**
	 * The throw-away app root.
	 *
	 * @var string
	 */
	private string $appPath;

	/**
	 * A fresh app root with an empty logo folder.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->appPath = sys_get_temp_dir() . '/scl-' . bin2hex(random_bytes(6));
		mkdir($this->appPath . '/img/logos', 0777, true);
	}//end setUp()

	/**
	 * Remove the app root.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ((array)glob($this->appPath . '/img/logos/*') as $file) {
			unlink((string)$file);
		}

		rmdir($this->appPath . '/img/logos');
		rmdir($this->appPath . '/img');
		rmdir($this->appPath);
		parent::tearDown();
	}//end tearDown()

	/**
	 * Evidence over the app root, with every logo under one licence or none.
	 *
	 * @param string|null $licence The licence REUSE.toml gives the logos.
	 *
	 * @return CatalogueEvidence The evidence.
	 */
	private function evidence(?string $licence): CatalogueEvidence {
		$annotations = [];
		if ($licence !== null) {
			$annotations[] = ['paths' => ['img/logos/**'], 'licence' => $licence, 'override' => false];
		}

		return new CatalogueEvidence(appPath: $this->appPath, manifest: [], annotations: $annotations);
	}//end evidence()

	/**
	 * A light logo that says it is ours does not cover a dark logo that says nothing.
	 *
	 * @return void
	 */
	public function testAnUnclaimedDarkLogoUndoesAFileScopedVerdict(): void {
		file_put_contents($this->appPath . '/img/logos/acme.svg', '<svg><!-- Fictional example logo --></svg>');
		file_put_contents($this->appPath . '/img/logos/acme-dark.svg', '<svg/>');

		$block = (new ShellCatalogueLogos(licences: new ReuseLicences()))->logoOf(evidence: $this->evidence(licence: 'EUPL-1.2'), id: 'acme');

		$this->assertSame(expected: 'img/logos/acme.svg', actual: $block['file']);
		$this->assertSame(expected: 'img/logos/acme-dark.svg', actual: $block['inverse_file']);
		$this->assertSame(expected: 'EUPL-1.2', actual: $block['licence']);
		$this->assertNull($block['redistributable']);
		$this->assertSame(expected: 'The light logo says it is ours; the dark logo says nothing about itself.', actual: $block['basis']);
	}//end testAnUnclaimedDarkLogoUndoesAFileScopedVerdict()

	/**
	 * A dark logo that says it was derived from the light one keeps the light logo's verdict.
	 *
	 * @return void
	 */
	public function testADerivedDarkLogoKeepsTheVerdict(): void {
		file_put_contents($this->appPath . '/img/logos/acme.svg', '<svg><!-- logo placeholder --></svg>');
		file_put_contents($this->appPath . '/img/logos/acme-dark.svg', '<svg><!-- Dark-surface variant of acme.svg, derived mechanically --></svg>');

		$block = (new ShellCatalogueLogos(licences: new ReuseLicences()))->logoOf(evidence: $this->evidence(licence: 'EUPL-1.2'), id: 'acme');

		$this->assertTrue($block['redistributable']);
		$this->assertSame(expected: 'EUPL-1.2', actual: $block['licence']);
	}//end testADerivedDarkLogoKeepsTheVerdict()

	/**
	 * A logo no REUSE annotation covers has no licence and an open verdict.
	 *
	 * @return void
	 */
	public function testALogoWithoutALicenceIsUnclaimed(): void {
		file_put_contents($this->appPath . '/img/logos/acme.svg', '<svg><!-- Fictional example logo --></svg>');

		$block = (new ShellCatalogueLogos(licences: new ReuseLicences()))->logoOf(evidence: $this->evidence(licence: null), id: 'acme');

		$this->assertNull($block['licence']);
		$this->assertNull($block['redistributable']);
		$this->assertSame(expected: 'Nothing in the repository says whose artwork this is or that it may be passed on.', actual: $block['basis']);
	}//end testALogoWithoutALicenceIsUnclaimed()
	/**
	 * A dark logo that itself says it is our own drawing keeps the light logo's verdict.
	 *
	 * @return void
	 */
	public function testADarkLogoThatSaysItIsOursKeepsTheVerdict(): void {
		file_put_contents($this->appPath . '/img/logos/acme.svg', '<svg><!-- Fictional example logo --></svg>');
		file_put_contents($this->appPath . '/img/logos/acme-dark.svg', '<svg><!-- logo placeholder --></svg>');

		$block = (new ShellCatalogueLogos(licences: new ReuseLicences()))->logoOf(evidence: $this->evidence(licence: 'EUPL-1.2'), id: 'acme');

		$this->assertTrue($block['redistributable']);
		$this->assertStringStartsWith(prefix: 'The file says it is our own drawing', string: $block['basis']);
	}//end testADarkLogoThatSaysItIsOursKeepsTheVerdict()
}//end class
