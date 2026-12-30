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

use OCA\Thematiq\Service\HeaderSearchService;
use OCP\App\IAppManager;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\TaskProcessing\IManager;
use PHPUnit\Framework\MockObject\Stub;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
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
	 * Build the doubles.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->values = [];
		$this->taskTypes = [];
		$this->taskProcessing = $this->createStub(IManager::class);
		$this->initialState = $this->createStub(IInitialState::class);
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
}//end class
