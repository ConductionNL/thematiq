<?php

/**
 * Unit tests for TokenSetAudits.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use LogicException;
use OCA\Thematiq\Service\AuditWarningsStore;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFontAuditService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use PHPUnit\Framework\TestCase;
use Psr\Container\ContainerInterface;

/**
 * The audit services are handed in, or resolved from the container the first time they are asked for.
 *
 * @covers \OCA\Thematiq\Service\TokenSetAudits
 */
class TokenSetAuditsTest extends TestCase {

	/**
	 * A container that answers from a map and counts how often it was asked.
	 *
	 * @param array<string, object> $services The services by class name.
	 *
	 * @return object{asked: array<string, int>}&ContainerInterface The container.
	 */
	private function container(array $services): ContainerInterface {
		return new class($services) implements ContainerInterface {
			/**
			 * How often each class was asked for.
			 *
			 * @var array<string, int>
			 */
			public array $asked = [];

			/**
			 * @param array<string, object> $services The services by class name.
			 */
			public function __construct(private array $services) {
			}

			/**
			 * @param string $id The class name.
			 *
			 * @return mixed The service.
			 */
			public function get(string $id): mixed {
				$this->asked[$id] = (($this->asked[$id] ?? 0) + 1);

				return $this->services[$id];
			}

			/**
			 * @param string $id The class name.
			 *
			 * @return bool Whether the container knows it.
			 */
			public function has(string $id): bool {
				return isset($this->services[$id]);
			}
		};
	}//end container()

	/**
	 * Services handed in are returned as they are and the container is never needed.
	 *
	 * @return void
	 */
	public function testServicesHandedInAreReturned(): void {
		$audit = $this->createStub(type: ShippedTokenSetAuditService::class);
		$vocabulary = $this->createStub(type: TokenSetVocabularyAuditService::class);
		$font = $this->createStub(type: TokenSetFontAuditService::class);
		$store = $this->createStub(type: AuditWarningsStore::class);
		$audits = new TokenSetAudits(audit: $audit, vocabularyAudit: $vocabulary, fontAudit: $font, stored: $store);

		$this->assertSame(expected: $audit, actual: $audits->audit());
		$this->assertSame(expected: $vocabulary, actual: $audits->vocabularyAudit());
		$this->assertSame(expected: $font, actual: $audits->fontAudit());
		$this->assertSame(expected: $store, actual: $audits->stored());
	}//end testServicesHandedInAreReturned()

	/**
	 * A service not handed in is resolved from the container once and kept.
	 *
	 * @return void
	 */
	public function testServicesAreResolvedFromTheContainerOnce(): void {
		$audit = $this->createStub(type: ShippedTokenSetAuditService::class);
		$vocabulary = $this->createStub(type: TokenSetVocabularyAuditService::class);
		$font = $this->createStub(type: TokenSetFontAuditService::class);
		$store = $this->createStub(type: AuditWarningsStore::class);
		$container = $this->container(services: [
			ShippedTokenSetAuditService::class => $audit,
			TokenSetVocabularyAuditService::class => $vocabulary,
			TokenSetFontAuditService::class => $font,
			AuditWarningsStore::class => $store,
		]);
		$audits = new TokenSetAudits(container: $container);

		$this->assertSame(expected: $audit, actual: $audits->audit());
		$this->assertSame(expected: $audit, actual: $audits->audit());
		$this->assertSame(expected: $vocabulary, actual: $audits->vocabularyAudit());
		$this->assertSame(expected: $font, actual: $audits->fontAudit());
		$this->assertSame(expected: $font, actual: $audits->fontAudit());
		$this->assertSame(expected: $store, actual: $audits->stored());
		$this->assertSame(expected: $store, actual: $audits->stored());
		$this->assertSame(
			expected: [
				ShippedTokenSetAuditService::class => 1,
				TokenSetVocabularyAuditService::class => 1,
				TokenSetFontAuditService::class => 1,
				AuditWarningsStore::class => 1,
			],
			actual: $container->asked
		);
	}//end testServicesAreResolvedFromTheContainerOnce()

	/**
	 * Without a container the warnings are kept in the local cache only, and the font audit is built directly.
	 *
	 * @return void
	 */
	public function testWithoutAContainerThereIsNoStoreAndTheFontAuditIsBuilt(): void {
		$audits = new TokenSetAudits();

		$this->assertNull(actual: $audits->stored());
		$this->assertInstanceOf(expected: TokenSetFontAuditService::class, actual: $audits->fontAudit());
	}//end testWithoutAContainerThereIsNoStoreAndTheFontAuditIsBuilt()

	/**
	 * Asking for a service that was neither handed in nor can be resolved is a logic error.
	 *
	 * @return void
	 */
	public function testAMissingServiceWithoutAContainerThrows(): void {
		$audits = new TokenSetAudits();

		$this->expectException(exception: LogicException::class);
		$this->expectExceptionMessage(message: 'there is no container');
		$audits->audit();
	}//end testAMissingServiceWithoutAContainerThrows()

	/**
	 * A container that answers with the wrong class is refused.
	 *
	 * @return void
	 */
	public function testAContainerAnswerOfTheWrongClassThrows(): void {
		$container = $this->container(services: [ShippedTokenSetAuditService::class => new \stdClass()]);
		$audits = new TokenSetAudits(container: $container);

		$this->expectException(exception: LogicException::class);
		$this->expectExceptionMessage(message: 'the container did not answer');
		$audits->audit();
	}//end testAContainerAnswerOfTheWrongClassThrows()
}//end class
