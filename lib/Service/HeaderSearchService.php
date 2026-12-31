<?php

/**
 * What the top bar search panel offers to the signed-in person.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\App\IAppManager;
use OCP\AppFramework\Services\IInitialState;
use DateTimeImmutable;
use OCP\IConfig;
use OCP\IUserSession;
use OCP\L10N\IFactory;
use OCP\Util;
use OCP\TaskProcessing\IManager;
use Psr\Log\LoggerInterface;
use InvalidArgumentException;
use Throwable;

/**
 * Whether the search panel is on, whether Ask AI can answer for this person,
 * and the suggested questions. Both switches are off until an administrator
 * turns them on, and Ask fails closed: an error while asking Nextcloud which
 * task types the person may use leaves Ask off and search available.
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */
class HeaderSearchService {

	/**
	 * App config key: the search panel switch (`yes` or `no`).
	 *
	 * @var string
	 */
	public const KEY_ENABLED = 'header_search';

	/**
	 * App config key: the Ask AI switch (`yes` or `no`).
	 *
	 * @var string
	 */
	public const KEY_ASK = 'header_search_ask';

	/**
	 * App config key: the administrator's suggested questions as JSON, one list per language.
	 *
	 * @var string
	 */
	public const KEY_SUGGESTIONS = 'header_search_suggestions';

	/**
	 * App config key holding the Helpful and Not helpful counts per month, counts only.
	 *
	 * @var string
	 */
	public const KEY_FEEDBACK = 'search_ask_feedback';

	/**
	 * Initial state key the panel script reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'thematiq-header-search';

	/**
	 * The script and stylesheet name of the panel (`js/header-search.js`, `css/header-search.css`).
	 *
	 * @var string
	 */
	public const ASSET = 'header-search';

	/**
	 * The task type Context Chat answers questions through.
	 *
	 * @var string
	 */
	public const ASK_TASK_TYPE = 'context_chat:context_chat';

	/**
	 * The task type the Assistant continues a conversation through.
	 *
	 * @var string
	 */
	public const CHAT_TASK_TYPE = 'core:text2text:chat';

	/**
	 * The most suggested questions the panel shows.
	 *
	 * @var int
	 */
	public const MAX_SUGGESTIONS = 5;

	/**
	 * The questions shown when the administrator wrote none for a language.
	 *
	 * @var array<string, list<string>>
	 */
	public const DEFAULT_SUGGESTIONS = [
		'en' => [
			'Which of my documents mention the budget?',
			'Summarise the latest meeting notes',
			'What did we decide about working from home?',
		],
		'nl' => [
			'Welke van mijn documenten noemen de begroting?',
			'Vat de laatste notulen samen',
			'Wat hebben we besloten over thuiswerken?',
		],
	];

	/**
	 * Constructor.
	 *
	 * @param IConfig $config The app config.
	 * @param IManager $taskProcessing Lists the task types the person may use.
	 * @param IAppManager $appManager Tells whether the Assistant app is enabled.
	 * @param IInitialState $initialState The initial state channel.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 * @param IUserSession $userSession The signed-in person of the page being rendered.
	 * @param IFactory $l10nFactory Names the person's language.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly IManager $taskProcessing,
		private readonly IAppManager $appManager,
		private readonly IInitialState $initialState,
		private readonly LoggerInterface $logger,
		private readonly IUserSession $userSession,
		private readonly IFactory $l10nFactory,
	) {
	}//end __construct()

	/**
	 * Whether the administrator turned the search panel on.
	 *
	 * @return boolean True when the panel replaces Nextcloud's search field.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function enabled(): bool {
		return $this->switchIsOn(key: self::KEY_ENABLED);
	}//end enabled()

	/**
	 * Whether Ask AI is offered to this person: the panel and the Ask switch
	 * are on and Context Chat is a task type the person may use.
	 *
	 * @param string|null $userId The signed-in person, null for a guest.
	 *
	 * @return boolean True only when every part holds; false on any error.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function askAvailable(?string $userId): bool {
		if ($this->enabled() === false || $this->switchIsOn(key: self::KEY_ASK) === false) {
			return false;
		}

		return $this->taskTypeAvailable(taskType: self::ASK_TASK_TYPE, userId: $userId);
	}//end askAvailable()

	/**
	 * Whether the Assistant app is enabled, so an answer can continue there.
	 *
	 * @return boolean True when the Assistant app is enabled.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function assistantEnabled(): bool {
		try {
			return $this->appManager->isEnabledForAnyone('assistant');
		} catch (Throwable $error) {
			$this->logger->warning('Could not read whether the Assistant is enabled', ['exception' => $error]);
			return false;
		}
	}//end assistantEnabled()

	/**
	 * Whether a chat provider exists, so a conversation can be started in the Assistant.
	 *
	 * @param string|null $userId The signed-in person, null for a guest.
	 *
	 * @return boolean True when the chat task type is available to the person.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function chatAvailable(?string $userId): bool {
		return $this->taskTypeAvailable(taskType: self::CHAT_TASK_TYPE, userId: $userId);
	}//end chatAvailable()

	/**
	 * The suggested questions for a language: the administrator's lines, else the defaults.
	 *
	 * @param string $language The person's language code, for example `nl` or `nl_NL`.
	 *
	 * @return list<string> At most five questions.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function suggestions(string $language): array {
		$code = 'en';
		if (str_starts_with(strtolower($language), 'nl') === true) {
			$code = 'nl';
		}

		$written = $this->writtenSuggestions(code: $code);
		if ($written === []) {
			$written = self::DEFAULT_SUGGESTIONS[$code];
		}

		return array_slice($written, 0, self::MAX_SUGGESTIONS);
	}//end suggestions()

	/**
	 * Everything the panel script needs, as the value of the initial state.
	 *
	 * @param string|null $userId The signed-in person, null for a guest.
	 * @param string $language The person's language code.
	 *
	 * @return array{enabled: bool, askAvailable: bool, assistantEnabled: bool, chatAvailable: bool, suggestions: list<string>} The state.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function state(?string $userId, string $language): array {
		$ask = $this->askAvailable(userId: $userId);

		return [
			'enabled' => $this->enabled(),
			'askAvailable' => $ask,
			'assistantEnabled' => ($ask === true && $this->assistantEnabled() === true),
			'chatAvailable' => ($ask === true && $this->chatAvailable(userId: $userId) === true),
			'suggestions' => $this->suggestions(language: $language),
		];
	}//end state()

	/**
	 * Hand the state to the page, only for a signed-in person while the panel is on.
	 *
	 * @param string|null $userId The signed-in person, null for a guest.
	 * @param string $language The person's language code.
	 *
	 * @return boolean True when the state was provided.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function provide(?string $userId, string $language): bool {
		if ($userId === null || $this->enabled() === false) {
			return false;
		}

		$this->initialState->provideInitialState(self::STATE_KEY, $this->state(userId: $userId, language: $language));
		return true;
	}//end provide()

	/**
	 * Provide the state and load the panel's script and stylesheet for the page
	 * being rendered, only while the panel is on and a person is signed in.
	 * Fails open: an error leaves Nextcloud's own search field.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function inject(): void {
		try {
			$user = $this->userSession->getUser();
			$userId = null;
			if ($user !== null) {
				$userId = $user->getUID();
			}

			if ($this->provide(userId: $userId, language: $this->l10nFactory->findLanguage()) === true) {
				$this->emitAssets();
			}
		} catch (Throwable $error) {
			$this->logger->warning(
				'thematiq: the search panel failed for this render; the field stays Nextcloud\'s own.',
				['app' => AppIdentity::APP_ID, 'exception' => $error]
			);
		}
	}//end inject()

	/**
	 * Load the panel's script and stylesheet.
	 *
	 * @return void
	 */
	protected function emitAssets(): void {
		Util::addScript(application: AppIdentity::APP_ID, file: self::ASSET);
		Util::addStyle(application: AppIdentity::APP_ID, file: self::ASSET);
	}//end emitAssets()

	/**
	 * Error code: turning Ask AI on without Context Chat and a provider.
	 *
	 * @var int
	 */
	public const ERROR_ASK_UNAVAILABLE = 1;

	/**
	 * The longest suggested question an administrator may write.
	 *
	 * @var int
	 */
	public const MAX_QUESTION_LENGTH = 200;

	/**
	 * Count one Helpful or Not helpful choice in the current month.
	 *
	 * Only the two counts per month are kept: no question, answer, source or user id.
	 *
	 * @param bool $helpful Whether the answer was helpful.
	 * @param DateTimeImmutable|null $now The moment of the choice, now by default.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - the choice from the panel.
	 */
	public function recordFeedback(bool $helpful, ?DateTimeImmutable $now=null): void {
		$month = ($now ?? new DateTimeImmutable())->format('Y-m');
		$counts = $this->feedbackCounts();
		$entry = ($counts[$month] ?? ['helpful' => 0, 'notHelpful' => 0]);
		$field = 'notHelpful';
		if ($helpful === true) {
			$field = 'helpful';
		}

		$entry[$field]++;
		$counts[$month] = $entry;

		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY_FEEDBACK, json_encode($counts));
	}//end recordFeedback()

	/**
	 * The feedback counts per month, newest month first.
	 *
	 * @return array<string, array{helpful: int, notHelpful: int}> The counts by `YYYY-MM`.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function feedbackCounts(): array {
		$decoded = json_decode($this->config->getAppValue(AppIdentity::APP_ID, self::KEY_FEEDBACK, ''), true);
		if (is_array($decoded) === false) {
			return [];
		}

		$counts = [];
		foreach ($decoded as $month => $entry) {
			if (is_array($entry) === true) {
				$counts[(string) $month] = [
					'helpful' => max(0, (int) ($entry['helpful'] ?? 0)),
					'notHelpful' => max(0, (int) ($entry['notHelpful'] ?? 0)),
				];
			}
		}

		krsort($counts);
		return $counts;
	}//end feedbackCounts()

	/**
	 * The settings as the administrator edits them in the "Search and Ask AI" block.
	 *
	 * @param string|null $adminId The administrator, whose task types decide whether Ask can be offered.
	 *
	 * @return array<string, mixed> The settings: enabled, ask, askPossible, suggestions, provider and feedback.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 */
	public function settings(?string $adminId): array {
		return [
			'enabled' => $this->enabled(),
			'ask' => $this->switchIsOn(key: self::KEY_ASK),
			'askPossible' => $this->taskTypeAvailable(taskType: self::ASK_TASK_TYPE, userId: $adminId),
			'suggestions' => [
				'en' => $this->writtenSuggestions(code: 'en'),
				'nl' => $this->writtenSuggestions(code: 'nl'),
			],
			'provider' => $this->providerName(taskType: 'core:text2text'),
			'feedback' => $this->feedbackCounts(),
		];
	}//end settings()

	/**
	 * Save the switches and the suggested questions.
	 *
	 * @param bool $enabled Whether the search panel is on.
	 * @param bool $ask Whether Ask AI is offered.
	 * @param array<string, mixed> $suggestions The questions per language code (`en`, `nl`); other keys are dropped.
	 * @param string|null $adminId The administrator, whose task types decide whether Ask can be offered.
	 *
	 * @return array<string, mixed> The saved settings, as settings() returns them.
	 *
	 * @throws InvalidArgumentException With ERROR_ASK_UNAVAILABLE when Ask is turned on without Context Chat; nothing is saved.
	 *
	 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - the toggle values from the form.
	 */
	public function save(bool $enabled, bool $ask, array $suggestions, ?string $adminId): array {
		if ($ask === true && $this->taskTypeAvailable(taskType: self::ASK_TASK_TYPE, userId: $adminId) === false) {
			throw new InvalidArgumentException('Ask AI needs Context Chat and an AI provider', self::ERROR_ASK_UNAVAILABLE);
		}

		$clean = [];
		foreach (['en', 'nl'] as $code) {
			$clean[$code] = $this->cleanLines(lines: ($suggestions[$code] ?? []));
		}

		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY_ENABLED, $this->yesNo(on: $enabled));
		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY_ASK, $this->yesNo(on: $ask));
		$this->config->setAppValue(AppIdentity::APP_ID, self::KEY_SUGGESTIONS, json_encode($clean, (JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)));

		return $this->settings(adminId: $adminId);
	}//end save()

	/**
	 * The name of the provider that answers a task type, null when none or on error.
	 *
	 * @param string $taskType The task type id.
	 *
	 * @return string|null The provider's name.
	 */
	private function providerName(string $taskType): ?string {
		try {
			return $this->taskProcessing->getPreferredProvider($taskType)->getName();
		} catch (Throwable) {
			return null;
		}
	}//end providerName()

	/**
	 * The strings of a list, trimmed, without blanks, cut to the length and count limits.
	 *
	 * @param mixed $lines The submitted value.
	 *
	 * @return list<string> The clean lines.
	 */
	private function cleanLines(mixed $lines): array {
		if (is_array($lines) === false) {
			return [];
		}

		$clean = [];
		foreach ($lines as $line) {
			if (is_string($line) === true && trim($line) !== '') {
				$clean[] = mb_substr(trim($line), 0, self::MAX_QUESTION_LENGTH);
			}
		}

		return array_slice($clean, 0, self::MAX_SUGGESTIONS);
	}//end cleanLines()

	/**
	 * The stored word of a switch.
	 *
	 * @param bool $on Whether the switch is on.
	 *
	 * @return string `yes` or `no`.
	 *
	 * @SuppressWarnings(PHPMD.BooleanArgumentFlag) - maps a switch to its stored word.
	 */
	private function yesNo(bool $on): string {
		if ($on === true) {
			return 'yes';
		}

		return 'no';
	}//end yesNo()

	/**
	 * Whether an app config switch is on; off until the value is exactly `yes`.
	 *
	 * @param string $key The app config key.
	 *
	 * @return boolean True when on.
	 */
	private function switchIsOn(string $key): bool {
		return $this->config->getAppValue(AppIdentity::APP_ID, $key, 'no') === 'yes';
	}//end switchIsOn()

	/**
	 * Whether a task type is among those the person may schedule; false on any error.
	 *
	 * @param string $taskType The task type id.
	 * @param string|null $userId The signed-in person, null for a guest.
	 *
	 * @return boolean True when available.
	 */
	private function taskTypeAvailable(string $taskType, ?string $userId): bool {
		try {
			$ids = $this->taskProcessing->getAvailableTaskTypeIds(false, $userId);
		} catch (Throwable $error) {
			$this->logger->warning('Could not list the task types for the search panel', ['exception' => $error]);
			return false;
		}

		return in_array($taskType, $ids, true);
	}//end taskTypeAvailable()

	/**
	 * The administrator's non-empty question lines for a language.
	 *
	 * @param string $code `en` or `nl`.
	 *
	 * @return list<string> The lines, trimmed; empty when none were written or the value is malformed.
	 */
	private function writtenSuggestions(string $code): array {
		$raw = $this->config->getAppValue(AppIdentity::APP_ID, self::KEY_SUGGESTIONS, '');
		$decoded = json_decode($raw, true);
		if (is_array($decoded) === false || isset($decoded[$code]) === false || is_array($decoded[$code]) === false) {
			return [];
		}

		$lines = [];
		foreach ($decoded[$code] as $line) {
			if (is_string($line) === true && trim($line) !== '') {
				$lines[] = trim($line);
			}
		}

		return $lines;
	}//end writtenSuggestions()
}//end class
