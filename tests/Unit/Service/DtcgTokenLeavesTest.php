<?php

/**
 * Unit tests for the token leaves of a DTCG token tree.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/figma-token-files/spec.md#requirement-a-file-from-figma-becomes-a-custom-token-set
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DtcgTokenLeaves;
use PHPUnit\Framework\TestCase;

/**
 * Every node with a `$value` is a leaf, keyed by its dotted path; `$` keys and scalars are not groups.
 */
class DtcgTokenLeavesTest extends TestCase {

	/**
	 * A chain of groups `g1.g2...gN` whose last node is a token.
	 *
	 * @param int $depth The number of keys on the path.
	 *
	 * @return array<string, mixed>
	 */
	private function chain(int $depth): array {
		$node = ['$value' => '#000'];
		for ($i = $depth; $i >= 1; $i--) {
			$node = ['g' . $i => $node];
		}

		return $node;
	}//end chain()

	/**
	 * Leaves come with their dotted key, their path and the whole token node.
	 *
	 * @return void
	 */
	public function testLeavesAreKeyedByTheirPath(): void {
		$tree = [
			'$schema' => 'https://example.org/dtcg.json',
			'color'   => [
				'$type'   => 'color',
				'primary' => ['$value' => '#154273', '$type' => 'color'],
				'text'    => ['default' => ['$value' => '{color.primary}']],
			],
			'note'    => 'not a group',
		];

		$this->assertSame(
			expected: [
				'color.primary'      => ['path' => ['color', 'primary'], 'token' => ['$value' => '#154273', '$type' => 'color']],
				'color.text.default' => ['path' => ['color', 'text', 'default'], 'token' => ['$value' => '{color.primary}']],
			],
			actual: (new DtcgTokenLeaves())->leavesOf(tree: $tree)
		);
	}//end testLeavesAreKeyedByTheirPath()

	/**
	 * A token is a leaf: groups inside it are not read, and a null value still counts.
	 *
	 * @return void
	 */
	public function testATokenIsNotReadAsAGroup(): void {
		$tree = ['size' => ['$value' => null, 'inner' => ['$value' => '4px']]];

		$this->assertSame(
			expected: ['size'],
			actual: array_keys((new DtcgTokenLeaves())->leavesOf(tree: $tree))
		);
	}//end testATokenIsNotReadAsAGroup()

	/**
	 * Leaves are read down to 17 keys deep; a deeper one is left out.
	 *
	 * @return void
	 */
	public function testDepthIsBounded(): void {
		$leaves = new DtcgTokenLeaves();

		$this->assertCount(expectedCount: 1, haystack: $leaves->leavesOf(tree: $this->chain(depth: 17)));
		$this->assertSame(expected: [], actual: $leaves->leavesOf(tree: $this->chain(depth: 18)));
		$this->assertSame(expected: [], actual: $leaves->leavesOf(tree: []));
	}//end testDepthIsBounded()
}//end class
