<?php

/**
 * RestrictedSetsInBundle: every place a bundle names a set, read from a bundle of any shape.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-licences/spec.md#requirement-every-path-that-applies-a-set-asks-the-same-gate
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\RestrictedSetsInBundle;
use OCA\Thematiq\Service\TokenSetService;
use OCP\IConfig;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\TestCase;

/**
 * A bundle whose `config` is not an object still has its app brands checked.
 */
#[CoversClass(RestrictedSetsInBundle::class)]
final class RestrictedSetsInBundleTest extends TestCase {

	/**
	 * A `config` that is not an array names no set; the app brands are still asked about.
	 *
	 * @return void
	 */
	public function testAConfigThatIsNotAnObjectNamesNothingButTheBrandsStillCount(): void {
		$gate = $this->createMock(originalClassName: RestrictedSetGate::class);
		$gate->expects($this->once())->method('refuses')->with('owned', 'rijkshuisstijl')->willReturn(true);
		$tokenSets = $this->createMock(originalClassName: TokenSetService::class);
		$tokenSets->method('licenceGate')->willReturn($gate);
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturn('rijkshuisstijl');

		$errors = (new RestrictedSetsInBundle())->errors(
			bundle: ['config' => 'not an object', 'appBrands' => [['tokenSet' => 'owned']]],
			tokenSets: $tokenSets,
			config: $config
		);

		$this->assertCount(expectedCount: 1, haystack: $errors);
		$this->assertSame(expected: 'config', actual: $errors[0]['section']);
		$this->assertStringContainsString(needle: 'Token set "owned" is restricted', haystack: $errors[0]['message']);
	}//end testAConfigThatIsNotAnObjectNamesNothingButTheBrandsStillCount()
}//end class
