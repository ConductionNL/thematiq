<?php

/**
 * Unit tests for DesignTokensAliasResolver: a design token alias such as
 * `{colour.primary}` followed to the leaf it points at.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DesignTokensAliasResolver;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * An alias resolves to its leaf; a cycle, a missing target or a long chain fails with a reason.
 */
class DesignTokensAliasResolverTest extends TestCase {

	/**
	 * A leaf as the resolver reads it.
	 *
	 * @param mixed  $value The value.
	 * @param string $type  The token type.
	 *
	 * @return array{value: mixed, type: string}
	 */
	private static function leaf(mixed $value, string $type = 'color'): array {
		return ['value' => $value, 'type' => $type];
	}//end leaf()

	/**
	 * Whether a value is an alias.
	 *
	 * @param string $value    The value.
	 * @param bool   $expected Whether it is an alias.
	 *
	 * @return void
	 */
	#[DataProvider('aliases')]
	public function testIsAliasNeedsTheWholeValueInBraces(string $value, bool $expected): void {
		$this->assertSame($expected, (new DesignTokensAliasResolver())->isAlias(value: $value));
	}//end testIsAliasNeedsTheWholeValueInBraces()

	/**
	 * Values and whether they are aliases.
	 *
	 * @return array<string, array{0: string, 1: bool}>
	 */
	public static function aliases(): array {
		return [
			'a plain alias'        => ['{a}', true],
			'a dotted path'        => [' {a.b} ', true],
			'a literal'            => ['a', false],
			'empty braces'         => ['{}', false],
			'text after the brace' => ['{a}x', false],
		];
	}//end aliases()

	/**
	 * A leaf that is not an alias resolves to itself.
	 *
	 * @return void
	 */
	public function testALeafResolvesToItself(): void {
		$result = (new DesignTokensAliasResolver())->resolve(startPath: 'a', leaves: ['a' => self::leaf('#fff')]);

		$this->assertSame(['ok' => true, 'value' => '#fff', 'type' => 'color'], $result);
	}//end testALeafResolvesToItself()

	/**
	 * An alias, with spaces round the path, is followed and the target's type is returned.
	 *
	 * @return void
	 */
	public function testAnAliasChainResolvesToTheFinalLeafAndItsType(): void {
		$leaves = [
			'a' => self::leaf(' { b } '),
			'b' => self::leaf('{c}', 'dimension'),
			'c' => self::leaf('4px', 'dimension'),
		];

		$result = (new DesignTokensAliasResolver())->resolve(startPath: 'a', leaves: $leaves);

		$this->assertSame(['ok' => true, 'value' => '4px', 'type' => 'dimension'], $result);
	}//end testAnAliasChainResolvesToTheFinalLeafAndItsType()

	/**
	 * A value that is not a string, such as a shadow object, is returned as it is.
	 *
	 * @return void
	 */
	public function testAStructuredValueIsNotTreatedAsAnAlias(): void {
		$result = (new DesignTokensAliasResolver())->resolve(startPath: 'a', leaves: ['a' => self::leaf(['x' => 1], 'shadow')]);

		$this->assertSame(['ok' => true, 'value' => ['x' => 1], 'type' => 'shadow'], $result);
	}//end testAStructuredValueIsNotTreatedAsAnAlias()

	/**
	 * Two aliases that point at each other fail with the cycle named.
	 *
	 * @return void
	 */
	public function testACycleFailsWithTheChain(): void {
		$resolver = new DesignTokensAliasResolver();

		$this->assertSame(
			['ok' => false, 'reason' => 'alias-cycle', 'detail' => 'a -> b -> a'],
			$resolver->resolve(startPath: 'a', leaves: ['a' => self::leaf('{b}'), 'b' => self::leaf('{a}')])
		);
		$this->assertSame(
			['ok' => false, 'reason' => 'alias-cycle', 'detail' => 'a -> a'],
			$resolver->resolve(startPath: 'a', leaves: ['a' => self::leaf('{a}')])
		);
	}//end testACycleFailsWithTheChain()

	/**
	 * An alias to a path that does not exist fails and names the path.
	 *
	 * @return void
	 */
	public function testAMissingTargetFailsWithItsPath(): void {
		$result = (new DesignTokensAliasResolver())->resolve(startPath: 'a', leaves: ['a' => self::leaf('{zz}')]);

		$this->assertSame(['ok' => false, 'reason' => 'alias-target-missing', 'detail' => 'zz'], $result);
	}//end testAMissingTargetFailsWithItsPath()

	/**
	 * Ten hops resolve; an eleventh fails as too deep.
	 *
	 * @return void
	 */
	public function testTenHopsResolveAndAnEleventhIsTooDeep(): void {
		$resolver = new DesignTokensAliasResolver();

		$this->assertSame(
			['ok' => true, 'value' => 'end', 'type' => 'color'],
			$resolver->resolve(startPath: 't0', leaves: self::chain(hops: 10))
		);

		$tooDeep = $resolver->resolve(startPath: 't0', leaves: self::chain(hops: 11));

		$this->assertFalse($tooDeep['ok']);
		$this->assertSame('alias-depth-exceeded', $tooDeep['reason']);
		$this->assertSame('t0 -> t1 -> t2 -> t3 -> t4 -> t5 -> t6 -> t7 -> t8 -> t9 -> t10', $tooDeep['detail']);
	}//end testTenHopsResolveAndAnEleventhIsTooDeep()

	/**
	 * A chain of aliases, t0 to t<hops>, ending in the value `end`.
	 *
	 * @param int $hops The number of aliases to follow.
	 *
	 * @return array<string, array{value: mixed, type: string}>
	 */
	private static function chain(int $hops): array {
		$leaves = [];
		for ($i = 0; $i < $hops; $i++) {
			$leaves['t' . $i] = self::leaf('{t' . ($i + 1) . '}');
		}

		$leaves['t' . $hops] = self::leaf('end');

		return $leaves;
	}//end chain()
}//end class
