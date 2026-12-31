<?php

/**
 * Unit tests for ManifestTokenSetChain, which resolves `extends` straight from token-sets.json.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/changes/token-set-inheritance/tasks.md#task-3.1
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ManifestTokenSetChain;
use OCA\Thematiq\Service\TokenSetChain;
use PHPUnit\Framework\TestCase;

/**
 * Tests for ManifestTokenSetChain.
 */
class ManifestTokenSetChainTest extends TestCase {
	/**
	 * The temporary app root.
	 *
	 * @var string
	 */
	private string $appPath;

	/**
	 * Create an empty app root.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->appPath = sys_get_temp_dir() . '/thematiq-chain-' . bin2hex(random_bytes(6));
		mkdir(directory: $this->appPath);
	}//end setUp()

	/**
	 * Remove the app root.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		@unlink($this->appPath . '/token-sets.json');
		@rmdir($this->appPath);
	}//end tearDown()

	/**
	 * Write the manifest.
	 *
	 * @param array<int, mixed> $entries The manifest entries.
	 *
	 * @return void
	 */
	private function writeManifest(array $entries): void {
		file_put_contents($this->appPath . '/token-sets.json', json_encode($entries));
	}//end writeManifest()

	/**
	 * The chain runs root first and ends with the set itself.
	 *
	 * @return void
	 */
	public function testTheChainRunsRootFirst(): void {
		$this->writeManifest(entries:
			[
				['id' => 'base'],
				['id' => 'mid', 'extends' => 'base'],
				['id' => 'leaf', 'extends' => 'mid'],
			]
		);

		$this->assertSame(
			expected: ['base', 'mid', 'leaf'],
			actual: (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: 'leaf')
		);
	}//end testTheChainRunsRootFirst()

	/**
	 * A set that extends nothing is its own chain.
	 *
	 * @return void
	 */
	public function testASetWithoutExtendsIsItsOwnChain(): void {
		$this->writeManifest(entries: [['id' => 'base', 'extends' => null], ['id' => 'other']]);

		$this->assertSame(
			expected: ['base'],
			actual: (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: 'base')
		);
	}//end testASetWithoutExtendsIsItsOwnChain()

	/**
	 * A parent the manifest does not list is ignored.
	 *
	 * @return void
	 */
	public function testAnUnknownParentIsIgnored(): void {
		$this->writeManifest(entries: [['id' => 'leaf', 'extends' => 'ghost']]);

		$this->assertSame(
			expected: ['leaf'],
			actual: (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: 'leaf')
		);
	}//end testAnUnknownParentIsIgnored()

	/**
	 * A cycle stops before a set repeats.
	 *
	 * @return void
	 */
	public function testACycleDoesNotRepeatASet(): void {
		$this->writeManifest(entries: [['id' => 'a', 'extends' => 'b'], ['id' => 'b', 'extends' => 'a']]);

		$this->assertSame(
			expected: ['b', 'a'],
			actual: (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: 'a')
		);
	}//end testACycleDoesNotRepeatASet()

	/**
	 * At most MAX_DEPTH ancestors are followed.
	 *
	 * @return void
	 */
	public function testAtMostMaxDepthAncestorsAreFollowed(): void {
		$entries = [['id' => 's0']];
		for ($i = 1; $i <= (TokenSetChain::MAX_DEPTH + 2); $i++) {
			$entries[] = ['id' => 's' . $i, 'extends' => 's' . ($i - 1)];
		}

		$this->writeManifest(entries: $entries);
		$top   = 's' . (TokenSetChain::MAX_DEPTH + 2);
		$chain = (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: $top);

		$this->assertCount(expectedCount: (TokenSetChain::MAX_DEPTH + 1), haystack: $chain);
		$this->assertSame(expected: $top, actual: end($chain));
	}//end testAtMostMaxDepthAncestorsAreFollowed()

	/**
	 * A missing manifest leaves just the set.
	 *
	 * @return void
	 */
	public function testAMissingManifestLeavesJustTheSet(): void {
		$this->assertSame(
			expected: ['leaf'],
			actual: (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: 'leaf')
		);
	}//end testAMissingManifestLeavesJustTheSet()

	/**
	 * Malformed entries are skipped, the well-formed ones still count.
	 *
	 * @return void
	 */
	public function testMalformedEntriesAreSkipped(): void {
		$this->writeManifest(entries: ['text', ['name' => 'no id'], ['id' => 7], ['id' => 'base'], ['id' => 'leaf', 'extends' => 'base']]);

		$this->assertSame(
			expected: ['base', 'leaf'],
			actual: (new ManifestTokenSetChain())->members(appPath: $this->appPath, setId: 'leaf')
		);
	}//end testMalformedEntriesAreSkipped()
}//end class
