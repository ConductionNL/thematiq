<?php

/**
 * Importing a file that carries a token the editor once excluded.
 *
 * @category Test
 * @package  OCA\Thematiq\Tests\Unit\Controller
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
 * @spec openspec/specs/token-import-export/spec.md#scenario-file-contains-a-formerly-excluded-token
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\OverridesController;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\OverridesThemingSync;
use OCA\Thematiq\Service\OverridesWrites;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;

/**
 * A Nextcloud variable in an uploaded file is written to the overrides and counted as imported.
 *
 * The parser is the real one: the file's text is what decides which tokens the import writes.
 */
class OverridesImportExcludedTokenTest extends TestCase {

	/**
	 * The temporary upload of the current test.
	 *
	 * @var string
	 */
	private string $upload = '';

	/**
	 * Remove the temporary upload.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		if ($this->upload !== '' && is_file($this->upload) === true) {
			unlink($this->upload);
		}

		parent::tearDown();
	}//end tearDown()

	/**
	 * Upload a stylesheet and import it; returns the tokens written, the audit counts and the answer.
	 *
	 * @param string $css The uploaded stylesheet.
	 *
	 * @return array{written: array<string, string>, status: int, data: mixed}
	 */
	private function import(string $css): array {
		$this->upload = (string)tempnam(sys_get_temp_dir(), 'overrides');
		file_put_contents($this->upload, $css);

		$request = $this->createMock(type: IRequest::class);
		$request->method('getUploadedFile')->willReturn(
			['tmp_name' => $this->upload, 'name' => 'overrides.css', 'size' => strlen($css)]
		);
		$request->method('getParam')->willReturnCallback(
			static fn (string $key, $default = null) => $default
		);

		$written = [];
		$overrides = $this->createMock(type: CustomOverridesService::class);
		$overrides->method('write')->willReturnCallback(
			static function (array $tokens, ?string $tokenSet = null) use (&$written): void {
				$written = $tokens;
			}
		);

		$controller = new OverridesController(
			appName: 'thematiq',
			request: $request,
			writes: new OverridesWrites(
				overridesService: $overrides,
				cssParser: new CssParserService(),
				auditService: $this->createMock(type: ThemingAuditService::class)
			),
			themingSync: new OverridesThemingSync(
				config: $this->createMock(type: IConfig::class),
				themingService: $this->createMock(type: ThemingService::class)
			)
		);
		$response = $controller->importOverrides();

		return ['written' => $written, 'status' => $response->getStatus(), 'data' => $response->getData()];
	}//end import()

	/**
	 * A Nextcloud core variable in the file is written and counted in the imported total.
	 *
	 * @return void
	 */
	public function testAFormerlyExcludedTokenIsWrittenAndCounted(): void {
		$result = $this->import(css: ":root {\n  --color-main-background: #fdfcf8;\n}\n");

		$this->assertSame(expected: 200, actual: $result['status']);
		$this->assertSame(expected: ['--color-main-background' => '#fdfcf8'], actual: $result['written']);
		$this->assertSame(expected: 1, actual: $result['data']['imported']);
		$this->assertSame(expected: 0, actual: $result['data']['skipped']);
	}//end testAFormerlyExcludedTokenIsWrittenAndCounted()

	/**
	 * An excluded icon token is rejected and counted as skipped, a known colour beside it is written.
	 *
	 * @spec openspec/specs/token-import-export/spec.md#scenario-file-contains-excluded-tokens
	 *
	 * @return void
	 */
	public function testAnExcludedIconTokenIsSkippedAndCounted(): void {
		$result = $this->import(css: ":root {\n  --icon-download-dark: url(x.svg);\n  --color-primary: #aa0000;\n}\n");

		$this->assertSame(expected: 200, actual: $result['status']);
		$this->assertSame(expected: ['--color-primary' => '#aa0000'], actual: $result['written']);
		$this->assertSame(expected: 1, actual: $result['data']['imported']);
		$this->assertSame(expected: 1, actual: $result['data']['skipped']);
	}//end testAnExcludedIconTokenIsSkippedAndCounted()
}//end class
