<?php

/**
 * Unit test for a missing or malformed component-token table.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenRegistry;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use ReflectionClass;

/**
 * A table that is absent or not JSON leaves the brand tokens editable and the component layer empty.
 *
 * The table path is a constant, so the read is driven through the registry's
 * own reader on a missing and on a malformed file, and what that read yields
 * is what the registry is then left holding.
 *
 * @spec openspec/specs/component-tokens/spec.md
 */
class TokenRegistryMissingTableTest extends TestCase {

	/**
	 * Files this test wrote.
	 *
	 * @var array<int, string>
	 */
	private array $files = [];

	/**
	 * Forget the cached table and remove the temp files, so other tests read the real one.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->setCachedTable(value: null);
		foreach ($this->files as $file) {
			if (is_file($file) === true) {
				unlink($file);
			}
		}

		parent::tearDown();
	}//end tearDown()

	/**
	 * The table paths: one that does not exist and one that is not JSON.
	 *
	 * @return array<string, array{0: bool}>
	 */
	public static function brokenTableProvider(): array {
		return [
			'absent' => [false],
			'malformed' => [true],
		];
	}//end brokenTableProvider()

	/**
	 * The broken table reads as nothing, and the registry built on it still edits every brand token.
	 *
	 * @param bool $exists Whether a malformed file exists at the path.
	 *
	 *
	 * @return void
	 */
	#[DataProvider('brokenTableProvider')]
	public function testABrokenTableLeavesBrandTokensEditableAndTheComponentLayerEmpty(bool $exists): void {
		$path = sys_get_temp_dir() . '/thematiq-component-tokens-' . bin2hex(random_bytes(4)) . '.json';
		if ($exists === true) {
			file_put_contents($path, '{"components": {"button": ');
			$this->files[] = $path;
		}

		$reader = (new ReflectionClass(objectOrClass: TokenRegistry::class))->getMethod(name: 'readJsonFile');
		$decoded = $reader->invoke(null, $path);
		$this->assertSame(expected: [], actual: $decoded);

		// What getComponentTokens() keeps when the table yields no components.
		$this->setCachedTable(value: []);

		$this->assertSame(expected: [], actual: TokenRegistry::getComponentTokens());
		$brand = TokenRegistry::getBrandTokens();
		$this->assertNotSame(expected: [], actual: $brand);
		$this->assertSame(expected: array_keys($brand), actual: array_keys(TokenRegistry::getTokens()));
		$this->assertTrue(condition: TokenRegistry::isEditable(tokenName: '--color-primary'));
		foreach (array_keys($brand) as $name) {
			$this->assertTrue(condition: TokenRegistry::isEditable(tokenName: $name), message: $name . ' is not editable');
		}
	}//end testABrokenTableLeavesBrandTokensEditableAndTheComponentLayerEmpty()

	/**
	 * Set the registry's cached component table.
	 *
	 * @param array<string, mixed>|null $value The table, or null to read it again.
	 *
	 * @return void
	 */
	private function setCachedTable(?array $value): void {
		(new ReflectionClass(objectOrClass: TokenRegistry::class))->getProperty(name: 'componentTokens')->setValue(null, $value);
	}//end setCachedTable()
}//end class
