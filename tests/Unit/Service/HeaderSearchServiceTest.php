<?php

/**
 * Unit tests for the top bar search panel's availability.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use DateTimeImmutable;
use OCA\Thematiq\Service\HeaderSearchService;
use OCP\App\IAppManager;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IUser;
use OCP\IUserSession;
use OCP\L10N\IFactory;
use OCP\TaskProcessing\IManager;
use OCP\TaskProcessing\IProvider;
use PHPUnit\Framework\MockObject\Stub;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use InvalidArgumentException;
use RuntimeException;

/**
 * Both switches are off by default, Ask needs Context Chat for the person, and an error leaves Ask off.
 */
class HeaderSearchServiceTest extends TestCase {

	/**
	 * The app config values by key.
	 *
	 * @var array<string, string>
	 */
	private array $values = [];

	/**
	 * The task types the person may use.
	 *
	 * @var list<string>
	 */
	private array $taskTypes = [];

	/**
	 * Task processing double.
	 *
	 * @var IManager&Stub
	 */
	private IManager $taskProcessing;

	/**
	 * Initial state double.
	 *
	 * @var IInitialState&Stub
	 */
	private IInitialState $initialState;

	/**
	 * The session double.
	 *
	 * @var IUserSession&Stub
	 */
	private IUserSession $userSession;

	/**
	 * The language factory double.
	 *
	 * @var IFactory&Stub
	 */
	private IFactory $l10nFactory;

	/**
	 * Build the doubles.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->values = [];
		$this->taskTypes = [];
		$this->taskProcessing = $this->createStub(IManager::class);
		$this->initialState = $this->createStub(IInitialState::class);
		$this->userSession = $this->createStub(IUserSession::class);
		$this->l10nFactory = $this->createStub(IFactory::class);
	}//end setUp()

	/**
	 * Build the service over the doubles.
	 *
	 * @param boolean $assistant Whether the Assistant app is enabled.
	 *
	 * @return HeaderSearchService The service.
	 */
	private function service(bool $assistant = false): HeaderSearchService {
		$config = $this->createStub(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->values[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->values[$key] = $value;
			}
		);
		$appManager = $this->createStub(IAppManager::class);
		$appManager->method('isEnabledForAnyone')->willReturn($assistant);
		$this->taskProcessing->method('getAvailableTaskTypeIds')->willReturnCallback(
			fn (): array => $this->taskTypes
		);

		return new HeaderSearchService(
			config: $config,
			taskProcessing: $this->taskProcessing,
			appManager: $appManager,
			initialState: $this->initialState,
			logger: $this->createStub(LoggerInterface::class),
			userSession: $this->userSession,
			l10nFactory: $this->l10nFactory,
		);
	}//end service()

	/**
	 * A fresh install shows Nextcloud's own search: the panel and Ask are off.
	 *
	 * @return void
	 */
	public function testBothSwitchesAreOffByDefault(): void {
		$this->taskTypes = ['context_chat:context_chat'];
		$service = $this->service();

		$this->assertFalse($service->enabled());
		$this->assertFalse($service->askAvailable(userId: 'anna'));
	}//end testBothSwitchesAreOffByDefault()

	/**
	 * Ask is offered when both switches are on and Context Chat answers for the person.
	 *
	 * @return void
	 */
	public function testAskIsOfferedWhenContextChatIsAvailable(): void {
		$this->values = ['header_search' => 'yes', 'header_search_ask' => 'yes'];
		$this->taskTypes = ['core:text2text', 'context_chat:context_chat'];

		$this->assertTrue($this->service()->askAvailable(userId: 'anna'));
	}//end testAskIsOfferedWhenContextChatIsAvailable()

	/**
	 * Without a provider for Context Chat the Ask switch has nothing to offer.
	 *
	 * @return void
	 */
	public function testAskIsOffWithoutAProviderForContextChat(): void {
		$this->values = ['header_search' => 'yes', 'header_search_ask' => 'yes'];
		$this->taskTypes = ['core:text2text'];

		$this->assertFalse($this->service()->askAvailable(userId: 'anna'));
	}//end testAskIsOffWithoutAProviderForContextChat()

	/**
	 * Ask stays off when the Ask switch is off even though Context Chat is available.
	 *
	 * @return void
	 */
	public function testAskIsOffWhenTheAskSwitchIsOff(): void {
		$this->values = ['header_search' => 'yes'];
		$this->taskTypes = ['context_chat:context_chat'];

		$this->assertFalse($this->service()->askAvailable(userId: 'anna'));
	}//end testAskIsOffWhenTheAskSwitchIsOff()

	/**
	 * An error while listing the task types leaves Ask off and search available.
	 *
	 * @return void
	 */
	public function testAnErrorLeavesAskOffAndSearchOn(): void {
		$this->values = ['header_search' => 'yes', 'header_search_ask' => 'yes'];
		$this->taskProcessing->method('getAvailableTaskTypeIds')->willThrowException(new RuntimeException('down'));
		$config = $this->createStub(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->values[$key] ?? $default)
		);
		$service = new HeaderSearchService(
			config: $config,
			taskProcessing: $this->taskProcessing,
			appManager: $this->createStub(IAppManager::class),
			initialState: $this->initialState,
			logger: $this->createStub(LoggerInterface::class),
			userSession: $this->userSession,
			l10nFactory: $this->l10nFactory,
		);

		$this->assertFalse($service->askAvailable(userId: 'anna'));
		$this->assertTrue($service->enabled());
		$this->assertFalse($service->state(userId: 'anna', language: 'en')['askAvailable']);
	}//end testAnErrorLeavesAskOffAndSearchOn()

	/**
	 * Without administrator lines the defaults of the person's language are used.
	 *
	 * @return void
	 */
	public function testSuggestionsFallBackToTheDefaultsPerLanguage(): void {
		$service = $this->service();

		$this->assertSame('Summarise the latest meeting notes', $service->suggestions(language: 'en_GB')[1]);
		$this->assertSame('Vat de laatste notulen samen', $service->suggestions(language: 'nl_NL')[1]);
		$this->assertCount(3, $service->suggestions(language: 'de'));
	}//end testSuggestionsFallBackToTheDefaultsPerLanguage()

	/**
	 * The administrator's lines win, blanks are dropped and five is the most.
	 *
	 * @return void
	 */
	public function testAdministratorLinesWinAndAreCappedAtFive(): void {
		$lines = ['one', ' ', 'two', 'three', 'four', 'five', 'six', 'seven'];
		$this->values = ['header_search_suggestions' => json_encode(['en' => $lines])];
		$service = $this->service();

		$this->assertSame(['one', 'two', 'three', 'four', 'five'], $service->suggestions(language: 'en'));
		$this->assertSame(
			'Vat de laatste notulen samen',
			$service->suggestions(language: 'nl')[1],
			'a language the administrator wrote nothing for keeps its defaults'
		);
	}//end testAdministratorLinesWinAndAreCappedAtFive()

	/**
	 * A malformed stored value reads as no lines written.
	 *
	 * @return void
	 */
	public function testMalformedSuggestionsFallBackToTheDefaults(): void {
		$this->values = ['header_search_suggestions' => '{not json'];

		$this->assertCount(3, $this->service()->suggestions(language: 'en'));
	}//end testMalformedSuggestionsFallBackToTheDefaults()

	/**
	 * The state names the Assistant and chat only while Ask is available.
	 *
	 * @return void
	 */
	public function testTheStateCarriesTheAssistantOnlyWithAsk(): void {
		$this->values = ['header_search' => 'yes', 'header_search_ask' => 'yes'];
		$this->taskTypes = ['context_chat:context_chat', 'core:text2text:chat'];
		$state = $this->service(assistant: true)->state(userId: 'anna', language: 'en');

		$this->assertTrue($state['enabled']);
		$this->assertTrue($state['askAvailable']);
		$this->assertTrue($state['assistantEnabled']);
		$this->assertTrue($state['chatAvailable']);

		$this->taskTypes = ['core:text2text:chat'];
		$state = $this->service(assistant: true)->state(userId: 'anna', language: 'en');
		$this->assertFalse($state['askAvailable']);
		$this->assertFalse($state['assistantEnabled']);
		$this->assertFalse($state['chatAvailable']);
	}//end testTheStateCarriesTheAssistantOnlyWithAsk()

	/**
	 * The state is handed to the page only for a signed-in person while the panel is on.
	 *
	 * @return void
	 */
	public function testStateIsProvidedOnlyForASignedInPersonWhilePanelIsOn(): void {
		$this->initialState = $this->createMock(IInitialState::class);
		$this->initialState->expects($this->once())
			->method('provideInitialState')
			->with('thematiq-header-search', $this->callback(fn (array $state): bool => $state['enabled'] === true));
		$this->values = ['header_search' => 'yes'];
		$service = $this->service();

		$this->assertFalse($service->provide(userId: null, language: 'en'), 'a guest gets nothing');
		$this->assertTrue($service->provide(userId: 'anna', language: 'en'));

		$this->values = [];
		$this->assertFalse($service->provide(userId: 'anna', language: 'en'), 'off gets nothing');
	}//end testStateIsProvidedOnlyForASignedInPersonWhilePanelIsOn()

	/**
	 * Injecting loads the script and stylesheet once for a signed-in person while the panel is on.
	 *
	 * @return void
	 */
	public function testInjectLoadsTheAssetsOnlyWhileOnForASignedInPerson(): void {
		$user = $this->createStub(IUser::class);
		$user->method('getUID')->willReturn('anna');
		$this->userSession = $this->createStub(IUserSession::class);
		$this->userSession->method('getUser')->willReturn($user);
		$this->l10nFactory = $this->createStub(IFactory::class);
		$this->l10nFactory->method('findLanguage')->willReturn('nl');

		$this->values = ['header_search' => 'yes'];
		$on = $this->recordingService();
		$on->inject();
		$this->assertSame(1, $on->emitted);

		$this->values = [];
		$off = $this->recordingService();
		$off->inject();
		$this->assertSame(0, $off->emitted, 'off loads nothing');
	}//end testInjectLoadsTheAssetsOnlyWhileOnForASignedInPerson()

	/**
	 * A guest, and a failure while rendering, load nothing and do not throw.
	 *
	 * @return void
	 */
	public function testInjectLoadsNothingForAGuestAndFailsOpen(): void {
		$this->values = ['header_search' => 'yes'];
		$this->userSession = $this->createStub(IUserSession::class);
		$this->userSession->method('getUser')->willReturn(null);
		$guest = $this->recordingService();
		$guest->inject();
		$this->assertSame(0, $guest->emitted);

		$this->userSession = $this->createStub(IUserSession::class);
		$this->userSession->method('getUser')->willThrowException(new RuntimeException('no session'));
		$broken = $this->recordingService();
		$broken->inject();
		$this->assertSame(0, $broken->emitted);
	}//end testInjectLoadsNothingForAGuestAndFailsOpen()

	/**
	 * A service that counts the asset loads instead of calling Nextcloud's page.
	 *
	 * @return object&HeaderSearchService The service with a public `emitted` counter.
	 */
	private function recordingService(): object {
		$config = $this->createStub(IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->values[$key] ?? $default)
		);

		return new class (
			$config,
			$this->taskProcessing,
			$this->createStub(IAppManager::class),
			$this->initialState,
			$this->createStub(LoggerInterface::class),
			$this->userSession,
			$this->l10nFactory,
		) extends HeaderSearchService {

			/**
			 * How many times the assets were loaded.
			 *
			 * @var int
			 */
			public int $emitted = 0;

			/**
			 * Count instead of loading.
			 *
			 * @return void
			 */
			protected function emitAssets(): void {
				$this->emitted++;
			}//end emitAssets()
		};
	}//end recordingService()

	/**
	 * Saving stores the switches as yes and no and the questions per language, trimmed and capped.
	 *
	 * @return void
	 */
	public function testSaveStoresTheSwitchesAndTheCleanQuestions(): void {
		$this->taskTypes = ['context_chat:context_chat'];
		$service = $this->service();

		$saved = $service->save(
			enabled: true,
			ask: true,
			suggestions: ['en' => [' Where is the budget? ', '', 7, str_repeat('a', 300)], 'fr' => ['ignored']],
			adminId: 'admin',
		);

		$this->assertSame('yes', $this->values['header_search']);
		$this->assertSame('yes', $this->values['header_search_ask']);
		$this->assertTrue($saved['enabled']);
		$this->assertTrue($saved['ask']);
		$this->assertTrue($saved['askPossible']);
		$this->assertSame('Where is the budget?', $saved['suggestions']['en'][0]);
		$this->assertCount(2, $saved['suggestions']['en']);
		$this->assertSame(200, mb_strlen($saved['suggestions']['en'][1]));
		$this->assertSame([], $saved['suggestions']['nl']);
		$this->assertStringNotContainsString('ignored', $this->values['header_search_suggestions']);
	}//end testSaveStoresTheSwitchesAndTheCleanQuestions()

	/**
	 * Ask cannot be turned on without Context Chat: the save is refused and nothing is stored.
	 *
	 * @return void
	 */
	public function testSaveRefusesAskWithoutContextChat(): void {
		$this->taskTypes = ['core:text2text'];
		$service = $this->service();

		try {
			$service->save(enabled: true, ask: true, suggestions: [], adminId: 'admin');
			$this->fail('turning Ask on without Context Chat must be refused');
		} catch (InvalidArgumentException $error) {
			$this->assertSame(HeaderSearchService::ERROR_ASK_UNAVAILABLE, $error->getCode());
		}

		$this->assertSame([], $this->values);
	}//end testSaveRefusesAskWithoutContextChat()

	/**
	 * Turning only the panel on needs no AI provider, and the settings say Ask is not possible.
	 *
	 * @return void
	 */
	public function testThePanelCanBeOnWithoutAnyProvider(): void {
		$service = $this->service();
		$saved = $service->save(enabled: true, ask: false, suggestions: [], adminId: 'admin');

		$this->assertSame('yes', $this->values['header_search']);
		$this->assertSame('no', $this->values['header_search_ask']);
		$this->assertFalse($saved['askPossible']);
		$this->assertNull($saved['provider']);
	}//end testThePanelCanBeOnWithoutAnyProvider()

	/**
	 * The settings name the provider that answers text tasks.
	 *
	 * @return void
	 */
	public function testTheSettingsNameTheTextProvider(): void {
		$provider = $this->createStub(IProvider::class);
		$provider->method('getName')->willReturn('OpenAI and LocalAI integration');
		$this->taskProcessing->method('getPreferredProvider')->willReturn($provider);

		$this->assertSame('OpenAI and LocalAI integration', $this->service()->settings(adminId: 'admin')['provider']);
	}//end testTheSettingsNameTheTextProvider()

	/**
	 * Each choice raises its own count in its own month and stores nothing else.
	 *
	 * @return void
	 */
	public function testFeedbackIsCountedPerMonthAndNothingElseIsStored(): void {
		$service = $this->service();

		$service->recordFeedback(helpful: true, now: new DateTimeImmutable('2026-12-30'));
		$service->recordFeedback(helpful: false, now: new DateTimeImmutable('2026-12-31'));
		$service->recordFeedback(helpful: false, now: new DateTimeImmutable('2026-12-31'));
		$service->recordFeedback(helpful: true, now: new DateTimeImmutable('2027-01-02'));

		$this->assertSame(
			['2027-01' => ['helpful' => 1, 'notHelpful' => 0], '2026-12' => ['helpful' => 1, 'notHelpful' => 2]],
			$service->feedbackCounts()
		);
		$this->assertSame(
			'{"2026-12":{"helpful":1,"notHelpful":2},"2027-01":{"helpful":1,"notHelpful":0}}',
			$this->values[HeaderSearchService::KEY_FEEDBACK]
		);
	}//end testFeedbackIsCountedPerMonthAndNothingElseIsStored()

	/**
	 * A stored value that is not a list of counts reads as no feedback.
	 *
	 * @return void
	 */
	public function testStoredFeedbackThatIsNotCountsReadsAsNone(): void {
		$this->values[HeaderSearchService::KEY_FEEDBACK] = 'garbage';
		$service = $this->service();

		$this->assertSame([], $service->feedbackCounts());
		$service->recordFeedback(helpful: true, now: new DateTimeImmutable('2026-12-31'));
		$this->assertSame(['2026-12' => ['helpful' => 1, 'notHelpful' => 0]], $service->feedbackCounts());
	}//end testStoredFeedbackThatIsNotCountsReadsAsNone()

	/**
	 * The settings carry the counts so the administrator sees them.
	 *
	 * @return void
	 */
	public function testTheSettingsCarryTheFeedbackCounts(): void {
		$service = $this->service();
		$service->recordFeedback(helpful: true, now: new DateTimeImmutable('2026-12-31'));

		$this->assertSame(['2026-12' => ['helpful' => 1, 'notHelpful' => 0]], $service->settings(adminId: 'admin')['feedback']);
	}//end testTheSettingsCarryTheFeedbackCounts()
}//end class
