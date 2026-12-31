<?php

/**
 * Importing a file with unknown tokens, with only unknown tokens, or with no CSS in it.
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
 * @spec openspec/specs/token-import-export/spec.md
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
/**
 * The importer keeps editable tokens, counts the rest as skipped, and refuses a file with no CSS.
 *
 * The parser is the real one: the file's text is what decides which tokens the import writes.
 */
class OverridesImportUnknownTokensTest extends TestCase {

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
	 * @return array{written: array<string, string>|null, status: int, data: mixed}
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

		$written = null;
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
	 * A known token is written, an unknown one is rejected, and the answer counts both.
	 *
	 * @spec openspec/specs/token-import-export/spec.md#scenario-file-contains-unknown-tokens
	 *
	 * @return void
	 */
	public function testAnUnknownTokenIsRejectedAndTheKnownOneWritten(): void {
		$result = $this->import(css: ":root {\n  --color-primary: #aa0000;\n  --my-custom-var: red;\n}\n");

		$this->assertSame(expected: 200, actual: $result['status']);
		$this->assertSame(expected: ['--color-primary' => '#aa0000'], actual: $result['written']);
		$this->assertSame(expected: 1, actual: $result['data']['imported']);
		$this->assertSame(expected: 1, actual: $result['data']['skipped']);
	}//end testAnUnknownTokenIsRejectedAndTheKnownOneWritten()

	/**
	 * A file of only unknown tokens writes an empty overrides file and is not an error.
	 *
	 * @spec openspec/specs/token-import-export/spec.md#scenario-file-contains-only-unknown-tokens
	 *
	 * @return void
	 */
	public function testAFileOfOnlyUnknownTokensWritesNothingAndIsNotAnError(): void {
		$result = $this->import(css: ":root {\n  --my-custom-var: red;\n  --another-custom-var: blue;\n}\n");

		$this->assertSame(expected: 200, actual: $result['status']);
		$this->assertSame(expected: [], actual: $result['written']);
		$this->assertSame(expected: 0, actual: $result['data']['imported']);
		$this->assertSame(expected: 2, actual: $result['data']['skipped']);
	}//end testAFileOfOnlyUnknownTokensWritesNothingAndIsNotAnError()

	/**
	 * A file that is not a stylesheet, or a stylesheet with no custom property, is refused and nothing is written.
	 *
	 * The upload check answers 415 for content that does not look like CSS; the importer answers 400
	 * for a stylesheet that declares no custom property.
	 *
	 * @spec openspec/specs/token-import-export/spec.md#scenario-file-is-not-valid-css
	 *
	 * @return void
	 */
	public function testAFileThatIsNotCssIsRefusedAndNothingIsWritten(): void {
		$cases = [
			'a JSON file' => ['{"tokens": {"--color-primary": "#aa0000"}}', 415],
			'a stylesheet without custom properties' => ["body {\n  color: red;\n}\n", 400],
		];
		foreach ($cases as $label => [$content, $status]) {
			$result = $this->import(css: $content);

			$this->assertSame(expected: $status, actual: $result['status'], message: $label);
			$this->assertNull(actual: $result['written'], message: $label);
			$this->assertArrayHasKey(key: 'error', array: $result['data'], message: $label);
		}
	}//end testAFileThatIsNotCssIsRefusedAndNothingIsWritten()
}//end class
