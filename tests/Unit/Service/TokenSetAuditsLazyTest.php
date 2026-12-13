<?php

/**
 * Unit tests for the token set audits resolved on first use.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use LogicException;
use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\AuditWarningsStore;
use OCA\Thematiq\Service\ShippedTokenSetAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetFontAuditService;
use OCA\Thematiq\Service\TokenSetVocabularyAuditService;
use OCP\AppFramework\Bootstrap\IRegistrationContext;
use PHPUnit\Framework\TestCase;
use Psr\Container\ContainerInterface;

/**
 * TokenSetService is built on many requests that never audit a set; the audit
 * services behind it must only be built when a caller asks for one.
 */
class TokenSetAuditsLazyTest extends TestCase {

	/**
	 * A container that answers the four audit classes and records what it was asked.
	 *
	 * @param array<int, string> $asked Filled with the requested class names.
	 *
	 * @return ContainerInterface
	 */
	private function container(array &$asked): ContainerInterface {
		$services = [
			ShippedTokenSetAuditService::class => $this->createMock(originalClassName: ShippedTokenSetAuditService::class),
			TokenSetVocabularyAuditService::class => $this->createMock(originalClassName: TokenSetVocabularyAuditService::class),
			TokenSetFontAuditService::class => new TokenSetFontAuditService(),
			AuditWarningsStore::class => $this->createMock(originalClassName: AuditWarningsStore::class),
		];

		$container = $this->createMock(originalClassName: ContainerInterface::class);
		$container->method('get')->willReturnCallback(
			static function (string $id) use (&$asked, $services): object {
				$asked[] = $id;
				return $services[$id];
			}
		);

		return $container;
	}//end container()

	/**
	 * Building the audits asks the container for nothing; each service is resolved once, on first use.
	 *
	 * @return void
	 */
	public function testEachServiceIsResolvedOnFirstUseOnly(): void {
		$asked = [];
		$audits = new TokenSetAudits(container: $this->container(asked: $asked));
		$this->assertSame(expected: [], actual: $asked, message: 'nothing may be built with the audits');

		$audit = $audits->audit();
		$this->assertSame(expected: $audit, actual: $audits->audit());
		$this->assertSame(expected: [ShippedTokenSetAuditService::class], actual: $asked);

		$audits->vocabularyAudit();
		$audits->fontAudit();
		$store = $audits->stored();
		$this->assertNotNull(actual: $store);
		$this->assertSame(expected: $store, actual: $audits->stored());
		$this->assertSame(
			expected: [ShippedTokenSetAuditService::class, TokenSetVocabularyAuditService::class, TokenSetFontAuditService::class, AuditWarningsStore::class],
			actual: $asked
		);
	}//end testEachServiceIsResolvedOnFirstUseOnly()

	/**
	 * Services handed in win; without a container the store stays absent and the font audit is a plain one.
	 *
	 * @return void
	 */
	public function testHandedInServicesNeedNoContainer(): void {
		$audit = $this->createMock(originalClassName: ShippedTokenSetAuditService::class);
		$vocabulary = $this->createMock(originalClassName: TokenSetVocabularyAuditService::class);
		$audits = new TokenSetAudits(audit: $audit, vocabularyAudit: $vocabulary);

		$this->assertSame(expected: $audit, actual: $audits->audit());
		$this->assertSame(expected: $vocabulary, actual: $audits->vocabularyAudit());
		$this->assertInstanceOf(expected: TokenSetFontAuditService::class, actual: $audits->fontAudit());
		$this->assertNull(actual: $audits->stored());
	}//end testHandedInServicesNeedNoContainer()

	/**
	 * A handed-in store is used even with a container.
	 *
	 * @return void
	 */
	public function testAHandedInStoreIsKept(): void {
		$asked = [];
		$store = $this->createMock(originalClassName: AuditWarningsStore::class);
		$audits = new TokenSetAudits(stored: $store, container: $this->container(asked: $asked));

		$this->assertSame(expected: $store, actual: $audits->stored());
		$this->assertSame(expected: [], actual: $asked);
	}//end testAHandedInStoreIsKept()

	/**
	 * A service neither handed in nor resolvable is a programming error, not a silent null.
	 *
	 * @return void
	 */
	public function testAMissingServiceWithoutContainerThrows(): void {
		$this->expectException(exception: LogicException::class);
		(new TokenSetAudits())->audit();
	}//end testAMissingServiceWithoutContainerThrows()

	/**
	 * register() binds TokenSetAudits to a factory that hands it only the container.
	 *
	 * @return void
	 */
	public function testRegisterBindsTheLazyFactory(): void {
		$factories = [];
		$context = $this->createMock(originalClassName: IRegistrationContext::class);
		$context->method('registerService')->willReturnCallback(
			static function (string $name, callable $factory) use (&$factories): void {
				$factories[$name] = $factory;
			}
		);

		$application = new class(sys_get_temp_dir() . '/thematiq-no-lib-' . uniqid() . '/lib') extends Application {
			/**
			 * Constructor.
			 *
			 * @param string $libDir A lib directory that does not exist.
			 */
			public function __construct(
				private string $libDir,
			) {
			}//end __construct()

			/**
			 * The lib directory.
			 *
			 * @return string
			 */
			protected function libDirectory(): string {
				return $this->libDir;
			}//end libDirectory()
		};
		$application->register($context);

		$this->assertArrayHasKey(key: TokenSetAudits::class, array: $factories);
		$asked = [];
		$audits = $factories[TokenSetAudits::class]($this->container(asked: $asked));
		$this->assertInstanceOf(expected: TokenSetAudits::class, actual: $audits);
		$this->assertSame(expected: [], actual: $asked);
		$audits->audit();
		$this->assertSame(expected: [ShippedTokenSetAuditService::class], actual: $asked);
	}//end testRegisterBindsTheLazyFactory()
}//end class
