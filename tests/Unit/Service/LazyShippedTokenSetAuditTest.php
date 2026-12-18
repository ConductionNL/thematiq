<?php

/**
 * Unit tests for the shipped set audit resolved on first use.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theming-capability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\LazyShippedTokenSetAudit;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use PHPUnit\Framework\TestCase;
use Psr\Container\ContainerInterface;

/**
 * The capability holds the audit contract on every page; the audit itself is built only when it audits.
 */
class LazyShippedTokenSetAuditTest extends TestCase {

	/**
	 * Building the proxy resolves nothing; the first audit resolves the service once and forwards every argument.
	 *
	 * @return void
	 */
	public function testTheAuditIsResolvedOnTheFirstAuditOnly(): void {
		$result = ['id' => 'x', 'textRatio' => 5.0, 'uiRatio' => 3.5, 'textThreshold' => 4.5, 'uiThreshold' => 3.0, 'verdict' => 'pass'];
		$audit = $this->createMock(originalClassName: ShippedTokenSetAuditService::class);
		$audit->expects($this->exactly(count: 2))->method('auditSet')
			->with('/app', 'x', ['primary' => '#123456'], 'AAA')
			->willReturn($result);

		$asked = 0;
		$container = $this->createMock(originalClassName: ContainerInterface::class);
		$container->method('get')->willReturnCallback(
			static function (string $id) use (&$asked, $audit): object {
				$asked++;
				return $audit;
			}
		);

		$proxy = new LazyShippedTokenSetAudit(container: $container);
		$this->assertSame(expected: 0, actual: $asked, message: 'nothing may be built with the proxy');

		$this->assertSame(expected: $result, actual: $proxy->auditSet(appPath: '/app', id: 'x', theming: ['primary' => '#123456'], level: 'AAA'));
		$proxy->auditSet(appPath: '/app', id: 'x', theming: ['primary' => '#123456'], level: 'AAA');
		$this->assertSame(expected: 1, actual: $asked);
	}//end testTheAuditIsResolvedOnTheFirstAuditOnly()
}//end class
