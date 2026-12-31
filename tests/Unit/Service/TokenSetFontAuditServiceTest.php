<?php

/**
 * Unit tests for TokenSetFontAuditService.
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
 * @spec openspec/specs/token-sets/spec.md#requirement-a-set-says-when-its-typeface-cannot-be-served
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenSetFontAuditService;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * Each shipped set is self-hosted, system, declared or undeclared, and only undeclared fails.
 */
#[CoversClass(TokenSetFontAuditService::class)]
class TokenSetFontAuditServiceTest extends TestCase {

	private string $app;

	/**
	 * Build an app directory with one design system that links the `fonts` stylesheet.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->app = sys_get_temp_dir() . '/thematiq-font-audit-' . bin2hex(random_bytes(6));
		mkdir($this->app . '/css/tokens', 0777, true);
		mkdir($this->app . '/css/token-overrides', 0777, true);
		file_put_contents($this->app . '/design-systems.json', json_encode([['id' => 'nldesign', 'stylesheets' => ['fonts']]]));
		file_put_contents(
			$this->app . '/css/fonts.css',
			"/* font-family: 'Commented'; */\n@font-face { font-family: 'Avenir'; src: url(a.woff2); }\n"
		);
	}//end setUp()

	/**
	 * Remove the temporary app directory.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		foreach ((array)glob($this->app . '/css/*/*') as $file) {
			unlink($file);
		}

		foreach ((array)glob($this->app . '/css/*') as $file) {
			is_dir($file) === true ? rmdir($file) : unlink($file);
		}

		foreach ((array)glob($this->app . '/*') as $file) {
			is_dir($file) === true ? rmdir($file) : unlink($file);
		}

		rmdir($this->app);
	}//end tearDown()

	/**
	 * Write a token-set stylesheet naming a font stack.
	 *
	 * @param string $id    The set id.
	 * @param string $stack The font-family value.
	 *
	 * @return void
	 */
	private function writeSet(string $id, string $stack): void {
		file_put_contents($this->app . '/css/tokens/' . $id . '.css', ':root { --nldesign-font-family: ' . $stack . '; }');
	}//end writeSet()

	/**
	 * A face declared in a linked stylesheet counts, a commented-out one does not.
	 *
	 * @return void
	 */
	public function testSelfHostedFamiliesReadsLinkedFontFacesOnly(): void {
		$service = new TokenSetFontAuditService();

		$this->assertSame(['Avenir'], $service->selfHostedFamilies($this->app, 'nldesign'));
		$this->assertSame([], $service->selfHostedFamilies($this->app, 'unknown-system'));
	}//end testSelfHostedFamiliesReadsLinkedFontFacesOnly()

	/**
	 * A first family with a linked face is self-hosted and passes.
	 *
	 * @return void
	 */
	public function testAuditSetSelfHosted(): void {
		$this->writeSet('rijks', "'Avenir', sans-serif");
		$result = (new TokenSetFontAuditService())->auditSet($this->app, 'rijks', []);

		$this->assertSame('self-hosted', $result['kind']);
		$this->assertSame('Avenir', $result['family']);
		$this->assertTrue($result['ok']);
	}//end testAuditSetSelfHosted()

	/**
	 * A generic or operating-system family is system, not a defect.
	 *
	 * @return void
	 */
	public function testAuditSetSystemFamily(): void {
		$this->writeSet('plain', 'Arial, sans-serif');
		$result = (new TokenSetFontAuditService())->auditSet($this->app, 'plain', []);

		$this->assertSame('system', $result['kind']);
		$this->assertTrue($result['ok']);
	}//end testAuditSetSystemFamily()

	/**
	 * A set that names no family leaves the choice to its design system.
	 *
	 * @return void
	 */
	public function testAuditSetWithoutFamilyIsSystem(): void {
		file_put_contents($this->app . '/css/tokens/empty.css', ':root { --x: 1; }');
		$result = (new TokenSetFontAuditService())->auditSet($this->app, 'empty', []);

		$this->assertSame('system', $result['kind']);
		$this->assertNull($result['family']);
	}//end testAuditSetWithoutFamilyIsSystem()

	/**
	 * A family nobody serves and nobody declared fails the audit.
	 *
	 * @return void
	 */
	public function testAuditSetUndeclaredFails(): void {
		$this->writeSet('ghost', "'Rijksoverheid Sans', sans-serif");
		$result = (new TokenSetFontAuditService())->auditSet($this->app, 'ghost', []);

		$this->assertSame('undeclared', $result['kind']);
		$this->assertFalse($result['ok']);
	}//end testAuditSetUndeclaredFails()

	/**
	 * A set's own override stylesheet counts as serving its face.
	 *
	 * @return void
	 */
	public function testSetOverrideStylesheetServesItsFace(): void {
		$this->writeSet('own', "'Custom Face', sans-serif");
		file_put_contents($this->app . '/css/token-overrides/own.css', "@font-face { font-family: 'Custom Face'; }");
		$result = (new TokenSetFontAuditService())->auditSet($this->app, 'own', []);

		$this->assertSame('self-hosted', $result['kind']);
	}//end testSetOverrideStylesheetServesItsFace()

	/**
	 * A full font block (licence, action, note) turns undeclared into declared.
	 *
	 * @return void
	 */
	public function testCompleteFontBlockIsDeclared(): void {
		$this->writeSet('licensed', "'Proprietary', sans-serif");
		$complete = ['font' => ['licence' => 'commercial', 'action' => 'buy it', 'note' => 'not redistributable']];
		$partial = ['font' => ['licence' => 'commercial']];
		$service = new TokenSetFontAuditService();

		$this->assertSame('declared', $service->auditSet($this->app, 'licensed', $complete)['kind']);
		$this->assertTrue($service->auditSet($this->app, 'licensed', $complete)['ok']);
		$this->assertSame('undeclared', $service->auditSet($this->app, 'licensed', $partial)['kind']);
	}//end testCompleteFontBlockIsDeclared()

	/**
	 * Only declared and undeclared sets raise a warning, carrying the declared guidance.
	 *
	 * @return void
	 */
	public function testWarningsForOnlyUnservedFamilies(): void {
		$this->writeSet('rijks', "'Avenir', sans-serif");
		$this->writeSet('licensed', "'Proprietary', sans-serif");
		$meta = ['font' => ['licence' => 'commercial', 'action' => 'buy it', 'note' => 'n', 'licenceHolder' => 'Acme']];
		$service = new TokenSetFontAuditService();

		$this->assertSame([], $service->warningsFor($this->app, 'rijks', []));
		$warnings = $service->warningsFor($this->app, 'licensed', $meta);
		$this->assertCount(1, $warnings);
		$this->assertSame('font', $warnings[0]['kind']);
		$this->assertSame('Proprietary', $warnings[0]['family']);
		$this->assertSame('Acme', $warnings[0]['licenceHolder']);
		$this->assertSame('buy it', $warnings[0]['action']);
	}//end testWarningsForOnlyUnservedFamilies()

	/**
	 * Audit-all lists every token stylesheet sorted by id, using the manifest's font blocks.
	 *
	 * @return void
	 */
	public function testAuditAllSortsAndUsesManifest(): void {
		$this->writeSet('zeta', 'Arial');
		$this->writeSet('alpha', "'Proprietary', sans-serif");
		file_put_contents($this->app . '/token-sets.json', json_encode([
			['id' => 'alpha', 'font' => ['licence' => 'l', 'action' => 'a', 'note' => 'n']],
			'not-an-entry',
		]));
		$results = (new TokenSetFontAuditService())->auditAll($this->app);

		$this->assertSame(['alpha', 'zeta'], array_column($results, 'id'));
		$this->assertSame('declared', $results[0]['kind']);
		$this->assertSame('system', $results[1]['kind']);
	}//end testAuditAllSortsAndUsesManifest()
}//end class
