<?php

/**
 * Thematiq Search Placeholder Service.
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
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\AppFramework\Services\IInitialState;
use OCP\IAppConfig;
use OCP\L10N\IFactory;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * The words in the top bar's search field, per app.
 *
 * Nextcloud's unified search reads "Search apps, files, tags, messages …"
 * on every page. A workplace app draws its own words there (the DqHeader board:
 * "Zoek zaken, documenten of contacten"). The text for the app being
 * rendered is, in this order:
 *
 * 1. the theme's entry for that app in `search_placeholders`, a JSON map of
 *    app id to text that an administrator or a config bundle sets;
 * 2. the app's own `search_placeholder` app config value, which an app
 *    declares in its own namespace (a config lexicon default needs no write);
 * 3. the theme's `*` entry.
 *
 * A key that starts with `/` is a page address instead of an app: on a page
 * whose address starts with it, its words win (longest key first).
 *
 * The text is an English source string translated through the app's own
 * catalogue (thematiq's for the `*` entry), so the field speaks the
 * person's language. A theme entry may instead be a map of language code to
 * words (`{"nl": "Zoek op het intranet", "en": "Search the intranet"}`): the
 * person's language is read from it as written. With no text, nothing is injected and Nextcloud's own
 * words stay. Presentation, never a dependency: a failure is logged and the
 * page keeps Nextcloud's words.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
class SearchPlaceholderService {

	/**
	 * The theme's map of app id to text, in thematiq's app config.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'search_placeholders';

	/**
	 * The key an app declares its own text under, in its own app config.
	 *
	 * @var string
	 */
	public const APP_KEY = 'search_placeholder';

	/**
	 * The initial state key js/search-placeholder.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'search-placeholder';

	/**
	 * The initial state key for the words per page address.
	 *
	 * @var string
	 */
	public const PAGES_STATE_KEY = 'search-placeholder-pages';

	/**
	 * The script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const SCRIPT = 'search-placeholder';

	/**
	 * Constructor.
	 *
	 * @param IAppConfig $appConfig Reads the theme's map and the app's own text.
	 * @param IFactory $l10nFactory Translates through the app's catalogue.
	 * @param IInitialState $initialState The initial state channel.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 */
	public function __construct(
		private readonly IAppConfig $appConfig,
		private readonly IFactory $l10nFactory,
		private readonly IInitialState $initialState,
		private readonly LoggerInterface $logger,
	) {
	}//end __construct()

	/**
	 * The translated words for the search field on a page of this app, or
	 * null when neither the theme nor the app names any.
	 *
	 * @param string|null $appId The app being rendered; null on a page of no app.
	 *
	 * @return string|null The words.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	public function placeholderFor(?string $appId): ?string {
		$map = $this->themeMap();
		$app = ($appId ?? '');

		$words = $this->appWords(app: $app, map: $map);
		if ($words !== null) {
			return $words;
		}

		if (isset($map['*']) === true) {
			return $this->words(appId: AppIdentity::APP_ID, entry: $map['*']);
		}

		return null;
	}//end placeholderFor()

	/**
	 * The words for one app: the theme's entry for it, else the app's own text, through the app's catalogue.
	 *
	 * @param string $app The app id, empty on a page of no app.
	 * @param array<string, string|array<string, string>> $map The theme's map.
	 *
	 * @return string|null The words, or null when neither names any.
	 */
	private function appWords(string $app, array $map): ?string {
		if ($app === '') {
			return null;
		}

		if (isset($map[$app]) === true) {
			return $this->words(appId: $app, entry: $map[$app]);
		}

		$own = trim($this->appConfig->getValueString($app, self::APP_KEY, ''));
		if ($own !== '') {
			return $this->translate(appId: $app, text: $own);
		}

		return null;
	}//end appWords()

	/**
	 * Provide the words and load the script for a page of this app. Fails open.
	 *
	 * @param string|null $appId The app being rendered.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	public function inject(?string $appId): void {
		try {
			$this->provideWords(appId: $appId);
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the search field words failed for this render; the field keeps Nextcloud\'s words.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
		}
	}//end inject()

	/**
	 * Provide the words and the pages' words as initial state, and emit the script, when there are any.
	 *
	 * @param string|null $appId The app being rendered.
	 *
	 * @return void
	 */
	private function provideWords(string|null $appId): void {
		$text = $this->placeholderFor(appId: $appId);
		$pages = $this->pagePlaceholders();
		if ($text === null && $pages === []) {
			return;
		}

		$this->initialState->provideInitialState(self::STATE_KEY, ($text ?? ''));
		if ($pages !== []) {
			$this->initialState->provideInitialState(self::PAGES_STATE_KEY, $pages);
		}

		$this->emitScript();
	}//end provideWords()

	/**
	 * The theme's entries for page addresses: a key that starts with `/` names
	 * the start of a page's address (`/apps/launchpad/dashboards/`), and the
	 * page whose address starts with the longest such key shows its words over
	 * the app's. The browser picks the entry, so a single-page app that moves
	 * between addresses without a reload follows. Translated through thematiq's
	 * catalogue, as the `*` entry.
	 *
	 * @return array<string, string> Address prefix to words; empty without any.
	 *
	 * @spec openspec/changes/named-page-chrome/specs/workplace-layout/spec.md
	 */
	public function pagePlaceholders(): array {
		$pages = [];
		foreach ($this->themeMap() as $key => $entry) {
			if (str_starts_with($key, '/') === true && strlen($key) > 1) {
				$pages[$key] = $this->words(appId: AppIdentity::APP_ID, entry: $entry);
			}
		}

		return $pages;
	}//end pagePlaceholders()

	/**
	 * The theme's map, without empty entries. An entry is a source string or
	 * a map of language code to the words in that language.
	 *
	 * @return array<string, string|array<string, string>> App id (or `*`) to text.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	private function themeMap(): array {
		$map = [];
		foreach ($this->storedMap() as $key => $text) {
			if (is_string($key) === false) {
				continue;
			}

			$entry = $this->entryFor(text: $text);
			if ($entry !== []) {
				$map[$key] = $entry;
			}
		}

		return $map;
	}//end themeMap()

	/**
	 * One stored entry: its text when it is a filled string, else its filled language map.
	 *
	 * @param mixed $text The stored entry.
	 *
	 * @return string|array<string, string> The text or the map; an empty array for none.
	 */
	private function entryFor(mixed $text): string|array {
		if (is_string($text) === true && trim($text) !== '') {
			return trim($text);
		}

		return $this->languageMap(value: $text);
	}//end entryFor()

	/**
	 * A language map's filled entries, keyed by language code.
	 *
	 * @param mixed $value The stored entry.
	 *
	 * @return array<string, string> Language code to words.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	private function languageMap(mixed $value): array {
		if (is_array($value) === false) {
			return [];
		}

		$languages = [];
		foreach ($value as $language => $words) {
			if ($this->isFilled(language: $language, words: $words) === true) {
				$languages[$language] = trim($words);
			}
		}

		return $languages;
	}//end languageMap()

	/**
	 * Whether a language map entry has a language code and words.
	 *
	 * @param mixed $language The key.
	 * @param mixed $words    The value.
	 *
	 * @return bool True for a filled entry.
	 */
	private function isFilled(mixed $language, mixed $words): bool {
		return is_string($language) === true && is_string($words) === true && trim($words) !== '';
	}//end isFilled()

	/**
	 * The words of one entry: a source string through the app's catalogue, or
	 * from a language map the person's language, else its base language
	 * (`en` for `en_GB`), else the map's first entry.
	 *
	 * @param string $appId The app whose catalogue holds a source string.
	 * @param string|array<string, string> $entry The entry.
	 *
	 * @return string The words.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	private function words(string $appId, string|array $entry): string {
		if (is_string($entry) === true) {
			return $this->translate(appId: $appId, text: $entry);
		}

		return $this->wordsOfLanguage(entry: $entry, language: $this->l10nFactory->findLanguage());
	}//end words()

	/**
	 * The words of a language map: the language, else its base language, else the first entry.
	 *
	 * @param array<string, string> $entry The language map.
	 * @param string $language The person's language.
	 *
	 * @return string The words, empty for an empty map.
	 */
	private function wordsOfLanguage(array $entry, string $language): string {
		$base = strtolower(explode('_', str_replace('-', '_', $language))[0]);
		foreach ([$language, $base] as $code) {
			if (isset($entry[$code]) === true) {
				return $entry[$code];
			}
		}

		foreach ($entry as $words) {
			return $words;
		}

		return '';
	}//end wordsOfLanguage()

	/**
	 * The theme's map as stored, decoded.
	 *
	 * @return array<array-key, mixed> The decoded map, or empty when unset or not a JSON object or list.
	 */
	private function storedMap(): array {
		$raw = $this->appConfig->getValueString(AppIdentity::APP_ID, self::CONFIG_KEY, '');
		if ($raw === '') {
			return [];
		}

		$decoded = json_decode($raw, true);
		if (is_array($decoded) === false) {
			return [];
		}

		return $decoded;
	}//end storedMap()

	/**
	 * Translate a source string through an app's catalogue.
	 *
	 * @param string $appId The app whose catalogue holds the text.
	 * @param string $text The English source string.
	 *
	 * @return string The words in the person's language, or the text itself.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	private function translate(string $appId, string $text): string {
		$translated = $this->l10nFactory->get($appId)->t($text);
		if (strlen($translated) === 0) {
			return $text;
		}

		return $translated;
	}//end translate()

	/**
	 * Load js/search-placeholder.js. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-an-app-or-the-theme-words-the-search-field
	 */
	protected function emitScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::SCRIPT);
	}//end emitScript()
}//end class
