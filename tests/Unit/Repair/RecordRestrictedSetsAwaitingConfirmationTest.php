<?php

/**
 * Unit tests for RecordRestrictedSetsAwaitingConfirmation, started from its
 * registration in appinfo/info.xml.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-set-licences/spec.md#requirement-an-upgrade-records-every-restricted-set-that-is-already-applied
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Repair;

use DateTime;
use OCA\Thematiq\Service\TokenSetEntryBuilder;
use OCA\Thematiq\Service\TokenSetShippedWarnings;
use OCA\Thematiq\Service\TokenSetWarningsCache;
use OCA\Thematiq\Repair\RecordRestrictedSetsAwaitingConfirmation;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\CompiledJsonFile;
use OCA\Thematiq\Service\DecodedJsonFile;
use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\RuntimeFile\SetFileReader;
use OCA\Thematiq\Service\ScheduledSwitchStore;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\TokenSetAudits;
use OCA\Thematiq\Service\TokenSetCatalogueLevel;
use OCA\Thematiq\Service\TokenSetFiles;
use OCA\Thematiq\Service\TokenSetFontAuditService;
use OCA\Thematiq\Service\TokenSetLicenceService;
use OCA\Thematiq\Service\TokenSetRuntime;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Tests\Unit\Support\RestrictedSetFixture;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\Migration\IOutput;
use OCP\Migration\IRepairStep;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * An upgrade keeps a restricted set applied and records that it needs a confirmation.
 */
#[CoversClass(RecordRestrictedSetsAwaitingConfirmation::class)]
#[CoversClass(TokenSetLicenceService::class)]
#[UsesClass(RestrictedSetGate::class)]
#[UsesClass(TokenSetService::class)]
#[UsesClass(TokenSetAudits::class)]
#[UsesClass(TokenSetCatalogueLevel::class)]
#[UsesClass(TokenSetFiles::class)]
#[UsesClass(TokenSetRuntime::class)]
#[UsesClass(ActiveTokenSetService::class)]
#[UsesClass(ScheduledSwitchStore::class)]
#[UsesClass(SetFileReader::class)]
#[UsesClass(TokenSetFontAuditService::class)]
#[UsesClass(\OCA\Thematiq\Service\RuntimeFile\AppFilePath::class)]
#[UsesClass(CompiledJsonFile::class)]
#[UsesClass(DecodedJsonFile::class)]
#[UsesClass(TokenSetEntryBuilder::class)]
#[UsesClass(TokenSetShippedWarnings::class)]
#[UsesClass(TokenSetWarningsCache::class)]
class RecordRestrictedSetsAwaitingConfirmationTest extends TestCase {

	use RestrictedSetFixture;

	/**
	 * The clock.
	 *
	 * @var string
	 */
	private string $now = '2026-10-14T09:00:00+00:00';

	/**
	 * Log warnings, as [message, context].
	 *
	 * @var array<int, array{0: string, 1: array<string, mixed>}>
	 */
	private array $warnings = [];

	/**
	 * The licence service the step uses.
	 *
	 * @var TokenSetLicenceService
	 */
	private TokenSetLicenceService $licences;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->makeAppDir();
		$config = $this->memoryConfig();
		$time = $this->createMock(type: ITimeFactory::class);
		$time->method('getDateTime')->willReturnCallback(fn () => new DateTime($this->now));
		$this->licences = new TokenSetLicenceService(
			tokenSets: $this->fixtureTokenSets(config: $config),
			config: $config,
			switches: new ScheduledSwitchStore(config: $config),
			audit: $this->createMock(type: ThemingAuditService::class),
			time: $time,
			logger: $this->createMock(type: LoggerInterface::class)
		);
	}//end setUp()

	/**
	 * Clean up after each test.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		$this->removeAppDir();
		parent::tearDown();
	}//end tearDown()

	/**
	 * The step as an upgrade runs it: the class named in info.xml, last in post-migration.
	 *
	 * @return IRepairStep The step.
	 */
	private function registeredStep(): IRepairStep {
		$xml = simplexml_load_string((string)file_get_contents(dirname(__DIR__, 3) . '/appinfo/info.xml'));
		$this->assertNotFalse(condition: $xml, message: 'appinfo/info.xml does not parse');
		$steps = array_map('strval', (array)$xml->xpath('/info/repair-steps/post-migration/step'));
		$this->assertContains(
			needle: RecordRestrictedSetsAwaitingConfirmation::class,
			haystack: $steps,
			message: 'the step is not registered for an upgrade'
		);
		// After ApplyConfigSource, which may apply a set. Only WarmTokenSetAudits,
		// which changes no configuration, may follow it.
		$this->assertGreaterThan(
			minimum: array_search(\OCA\Thematiq\Repair\ApplyConfigSource::class, $steps, true),
			actual: array_search(RecordRestrictedSetsAwaitingConfirmation::class, $steps, true),
			message: 'it runs after ApplyConfigSource, which may apply a set'
		);
		$this->assertSame(
			expected: [RecordRestrictedSetsAwaitingConfirmation::class, \OCA\Thematiq\Repair\WarmTokenSetAudits::class],
			actual: array_slice($steps, -2),
			message: 'only the audit warm-up follows it'
		);

		$class = RecordRestrictedSetsAwaitingConfirmation::class;
		$logger = $this->createMock(type: LoggerInterface::class);
		$logger->method('warning')->willReturnCallback(
			function (string $message, array $context = []): void {
				$this->warnings[] = [$message, $context];
			}
		);

		return new $class($this->licences, $logger);
	}//end registeredStep()

	/**
	 * An applied restricted set stays and is recorded.
	 *
	 * @return void
	 * @spec openspec/specs/token-set-licences/spec.md#scenario-an-instance-on-epe-keeps-epe-after-the-upgrade
	 */
	public function testAnAppliedRestrictedSetStaysAndIsRecorded(): void {
		$this->appValues['token_set'] = 'owned';
		$this->appValues['group_token_sets'] = '[{"group":"ruimte","tokenSet":"owned-two"}]';
		$output = $this->createMock(type: IOutput::class);
		$output->expects($this->once())->method('warning')->with($this->stringContains(string: 'owned, owned-two'));

		$this->registeredStep()->run($output);

		$this->assertSame(expected: 'owned', actual: $this->appValues['token_set'], message: 'the instance keeps its theme');
		$this->assertSame(expected: '[{"group":"ruimte","tokenSet":"owned-two"}]', actual: $this->appValues['group_token_sets']);
		$this->assertSame(
			expected: ['owned' => $this->now, 'owned-two' => $this->now],
			actual: json_decode($this->appValues[TokenSetLicenceService::AWAITING_KEY], true)
		);
		$this->assertSame(expected: ['owned', 'owned-two'], actual: array_map(fn ($w) => $w[1]['set'], $this->warnings));

		$awaiting = $this->licences->awaitingConfirmation();
		$this->assertSame(expected: [$this->now, $this->now], actual: array_column($awaiting, 'since'), message: 'the admin notice gets the date');
	}//end testAnAppliedRestrictedSetStaysAndIsRecorded()

	/**
	 * A second upgrade keeps the first date and warns no more.
	 *
	 * @return void
	 * @spec openspec/specs/token-set-licences/spec.md#scenario-a-second-upgrade-changes-nothing
	 */
	public function testASecondUpgradeKeepsTheFirstDateAndWarnsNoMore(): void {
		$this->appValues['token_set'] = 'owned';
		$this->registeredStep()->run($this->createMock(type: IOutput::class));
		$this->now = '2026-11-01T09:00:00+00:00';
		$this->warnings = [];

		$this->registeredStep()->run($this->createMock(type: IOutput::class));

		$this->assertSame(
			expected: ['owned' => '2026-10-14T09:00:00+00:00'],
			actual: json_decode($this->appValues[TokenSetLicenceService::AWAITING_KEY], true)
		);
		$this->assertSame(expected: [], actual: $this->warnings);
	}//end testASecondUpgradeKeepsTheFirstDateAndWarnsNoMore()

	/**
	 * A confirmation ends the record.
	 *
	 * @return void
	 */
	public function testAConfirmationEndsTheRecord(): void {
		$this->appValues['token_set'] = 'owned';
		$this->registeredStep()->run($this->createMock(type: IOutput::class));

		$this->licences->confirm('owned', 'ruben');

		$this->assertSame(expected: [], actual: json_decode($this->appValues[TokenSetLicenceService::AWAITING_KEY], true));
		$this->assertSame(expected: [], actual: $this->licences->awaitingConfirmation());
	}//end testAConfirmationEndsTheRecord()

	/**
	 * Nothing applied nothing recorded.
	 *
	 * @return void
	 */
	public function testNothingAppliedNothingRecorded(): void {
		$this->appValues['token_set'] = 'open';
		$output = $this->createMock(type: IOutput::class);
		$output->expects($this->never())->method('warning');
		$output->expects($this->once())->method('info');

		$this->registeredStep()->run($output);

		$this->assertSame(expected: [], actual: json_decode($this->appValues[TokenSetLicenceService::AWAITING_KEY], true));
	}//end testNothingAppliedNothingRecorded()

	/**
	 * A failure never fails the upgrade.
	 *
	 * @return void
	 */
	public function testAFailureNeverFailsTheUpgrade(): void {
		$licences = $this->createMock(type: TokenSetLicenceService::class);
		$licences->method('recordAwaitingConfirmation')->willThrowException(new \RuntimeException('disk'));
		$output = $this->createMock(type: IOutput::class);
		$output->expects($this->once())->method('warning');

		(new RecordRestrictedSetsAwaitingConfirmation(
			licences: $licences,
			logger: $this->createMock(type: LoggerInterface::class)
		))->run($output);

		$this->assertNotSame(
			expected: '',
			actual: (new RecordRestrictedSetsAwaitingConfirmation(
				licences: $licences,
				logger: $this->createMock(type: LoggerInterface::class)
			))->getName()
		);
	}//end testAFailureNeverFailsTheUpgrade()
}//end class
