<?php

/**
 * Unit tests for token values that refer to another token.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\TokenReference;
use PHPUnit\Framework\TestCase;

/**
 * A reference is `var(--nldesign-...)`; a chain of references that returns to its start is a cycle.
 */
class TokenReferenceTest extends TestCase {

	/**
	 * A reference names its target in lower case, whatever its spacing or case.
	 *
	 * @return void
	 */
	public function testTargetOfReadsAReference(): void {
		$this->assertSame(expected: '--nldesign-color-a', actual: TokenReference::targetOf(value: 'var(--nldesign-color-a)'));
		$this->assertSame(expected: '--nldesign-color-a', actual: TokenReference::targetOf(value: '  VAR( --NLDESIGN-Color-A )  '));
	}//end testTargetOfReadsAReference()

	/**
	 * Plain values, other prefixes, fallbacks and non-strings are no reference.
	 *
	 * @return void
	 */
	public function testTargetOfRefusesWhatIsNoReference(): void {
		$this->assertNull(actual: TokenReference::targetOf(value: '#ff0000'));
		$this->assertNull(actual: TokenReference::targetOf(value: 'var(--color-primary)'));
		$this->assertNull(actual: TokenReference::targetOf(value: 'var(--nldesign-a, red)'));
		$this->assertNull(actual: TokenReference::targetOf(value: 'calc(var(--nldesign-a) * 2)'));
		$this->assertNull(actual: TokenReference::targetOf(value: null));
		$this->assertNull(actual: TokenReference::targetOf(value: 12));
	}//end testTargetOfRefusesWhatIsNoReference()

	/**
	 * The value written for a token refers to it, and reads back as that token.
	 *
	 * @return void
	 */
	public function testValueForRoundTrips(): void {
		$value = TokenReference::valueFor(tokenName: '--nldesign-space-m');

		$this->assertSame(expected: 'var(--nldesign-space-m)', actual: $value);
		$this->assertSame(expected: '--nldesign-space-m', actual: TokenReference::targetOf(value: $value));
	}//end testValueForRoundTrips()

	/**
	 * Every token of a two-token loop reports the loop from itself; a self-reference is a cycle too.
	 *
	 * @return void
	 */
	public function testCyclesReportsEachTokenOnALoop(): void {
		$tokens = [
			'--nldesign-a' => 'var(--nldesign-b)',
			'--nldesign-b' => 'var(--nldesign-a)',
			'--nldesign-c' => 'var(--nldesign-c)',
		];

		$this->assertSame(
			expected: [
				'--nldesign-a' => ['--nldesign-a', '--nldesign-b', '--nldesign-a'],
				'--nldesign-b' => ['--nldesign-b', '--nldesign-a', '--nldesign-b'],
				'--nldesign-c' => ['--nldesign-c', '--nldesign-c'],
			],
			actual: TokenReference::cycles(tokens: $tokens)
		);
	}//end testCyclesReportsEachTokenOnALoop()

	/**
	 * A chain that ends in a value, or leads into a loop it is not part of, is no cycle of its own.
	 *
	 * @return void
	 */
	public function testCyclesLeavesOutChainsThatDoNotReturn(): void {
		$tokens = [
			'--nldesign-start' => 'var(--nldesign-a)',
			'--nldesign-a'     => 'var(--nldesign-b)',
			'--nldesign-b'     => 'var(--nldesign-a)',
			'--nldesign-plain' => 'var(--nldesign-end)',
			'--nldesign-end'   => '#000',
			'--nldesign-gone'  => 'var(--nldesign-missing)',
		];

		$this->assertSame(
			expected: ['--nldesign-a', '--nldesign-b'],
			actual: array_keys(TokenReference::cycles(tokens: $tokens))
		);
	}//end testCyclesLeavesOutChainsThatDoNotReturn()
}//end class
