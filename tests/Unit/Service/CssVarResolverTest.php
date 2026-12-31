<?php

/**
 * Unit tests for CssVarResolver, which follows var(--token) chains in a declaration map.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-contrast-audit/spec.md#requirement-automated-contrast-audit-over-all-shipped-token-sets
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\CssVarResolver;
use PHPUnit\Framework\TestCase;

/**
 * Tests for CssVarResolver.
 */
class CssVarResolverTest extends TestCase {
	/**
	 * A literal comes back trimmed and resolved.
	 *
	 * @return void
	 */
	public function testALiteralIsReturnedTrimmed(): void {
		$resolver = new CssVarResolver(declarations: []);

		$this->assertSame(
			expected: ['value' => '#ff0000', 'unresolved' => null],
			actual: $resolver->chain(value: '  #ff0000 ')
		);
	}//end testALiteralIsReturnedTrimmed()

	/**
	 * A reference to a declared token resolves to its literal.
	 *
	 * @return void
	 */
	public function testAReferenceResolvesThroughTheMap(): void {
		$resolver = new CssVarResolver(declarations: ['--a' => 'var(--b)', '--b' => '#00ff00']);

		$this->assertSame(
			expected: ['value' => '#00ff00', 'unresolved' => null],
			actual: $resolver->chain(value: 'var(--a)')
		);
	}//end testAReferenceResolvesThroughTheMap()

	/**
	 * An absent token with a fallback takes the fallback, and the fallback may itself be a reference.
	 *
	 * @return void
	 */
	public function testAnAbsentTokenTakesItsFallback(): void {
		$resolver = new CssVarResolver(declarations: ['--b' => '#123456']);

		$this->assertSame(
			expected: ['value' => 'blue', 'unresolved' => null],
			actual: $resolver->chain(value: 'var(--missing, blue)')
		);
		$this->assertSame(
			expected: ['value' => '#123456', 'unresolved' => null],
			actual: $resolver->chain(value: 'var(--missing, var(--b))')
		);
	}//end testAnAbsentTokenTakesItsFallback()

	/**
	 * A declared token wins over the fallback.
	 *
	 * @return void
	 */
	public function testADeclaredTokenWinsOverTheFallback(): void {
		$resolver = new CssVarResolver(declarations: ['--a' => 'red']);

		$this->assertSame(
			expected: ['value' => 'red', 'unresolved' => null],
			actual: $resolver->chain(value: 'var(--a, blue)')
		);
	}//end testADeclaredTokenWinsOverTheFallback()

	/**
	 * An absent token without a fallback is reported unresolved by name.
	 *
	 * @return void
	 */
	public function testAnAbsentTokenWithoutFallbackIsUnresolved(): void {
		$resolver = new CssVarResolver(declarations: []);

		$this->assertSame(
			expected: ['value' => null, 'unresolved' => '--missing'],
			actual: $resolver->chain(value: 'var(--missing)')
		);
	}//end testAnAbsentTokenWithoutFallbackIsUnresolved()

	/**
	 * A cyclic set stops at the depth cap and names the token it stopped on.
	 *
	 * @return void
	 */
	public function testACycleStopsAtTheDepthCap(): void {
		$resolver = new CssVarResolver(declarations: ['--a' => 'var(--b)', '--b' => 'var(--a)']);

		$result = $resolver->chain(value: 'var(--a)');

		$this->assertNull(actual: $result['value']);
		$this->assertSame(expected: '--a', actual: $result['unresolved']);
	}//end testACycleStopsAtTheDepthCap()

	/**
	 * A chain of exactly the maximum depth still resolves; one more hop does not.
	 *
	 * @return void
	 */
	public function testTheDepthCapIsExact(): void {
		$resolver = new CssVarResolver(
			declarations: [
				'--a' => 'var(--b)',
				'--b' => 'var(--c)',
				'--c' => 'var(--d)',
				'--d' => 'var(--e)',
				'--e' => 'ok',
			]
		);

		// Four hops reach the literal when the chain starts at --d.
		$this->assertSame(
			expected: ['value' => 'ok', 'unresolved' => null],
			actual: $resolver->chain(value: 'var(--b)')
		);
		// Starting at --a needs five hops, one past MAX_DEPTH.
		$this->assertSame(
			expected: ['value' => null, 'unresolved' => '--e'],
			actual: $resolver->chain(value: 'var(--a)')
		);
	}//end testTheDepthCapIsExact()

	/**
	 * all() resolves every value and keeps the raw value of a chain that does not resolve.
	 *
	 * @return void
	 */
	public function testAllResolvesEveryValueAndKeepsUnresolvedRaw(): void {
		$resolver = new CssVarResolver(
			declarations: [
				'--primary' => 'var(--base)',
				'--base' => '#0055aa',
				'--broken' => 'var(--nowhere)',
				'--plain' => 'white',
			]
		);

		$this->assertSame(
			expected: [
				'--primary' => '#0055aa',
				'--base' => '#0055aa',
				'--broken' => 'var(--nowhere)',
				'--plain' => 'white',
			],
			actual: $resolver->all()
		);
	}//end testAllResolvesEveryValueAndKeepsUnresolvedRaw()
}//end class
