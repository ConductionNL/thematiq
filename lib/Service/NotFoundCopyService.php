<?php

/**
 * Thematiq Not Found Copy Service.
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
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * The words and the ways on from Nextcloud's "page not found" page, per token set.
 *
 * Nextcloud's 404 page shows an icon, "Page not found", one sentence and a
 * button back to the start page. The NotFound board shows an error code
 * above the title, a longer explanation, "Of ga verder naar" with a short
 * list of links, and a closing line. A token set carries that copy in a
 * `not_found` block in token-sets.json; an administrator may override any
 * key in the app config key `not_found_copy` (the same shape, key by key).
 * js/not-found.js writes it into the page.
 *
 * Every text follows {@see CopyValues}: one string, or a map per language;
 * a language the map does not name keeps Nextcloud's own words. `links` is a
 * list of `{label, url}`; a link without a label or with an address that is
 * not http(s) or a path on this server is dropped.
 *
 * Presentation, never a dependency: only the light workplace loads it, and a
 * failure is logged and leaves Nextcloud's own page.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules this service shares with the login page.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
class NotFoundCopyService {

	/**
	 * The initial state key js/not-found.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'not-found-copy';

	/**
	 * The script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const SCRIPT = 'not-found';

	/**
	 * The app config key an administrator overrides the set's copy in.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'not_found_copy';

	/**
	 * The text keys a `not_found` block may carry; `links` is read apart.
	 *
	 * @var array<int, string>
	 */
	public const KEYS = ['eyebrow', 'title', 'text', 'links_heading', 'hint'];

	/**
	 * The most links shown.
	 *
	 * @var int
	 */
	public const MAX_LINKS = 6;

	/**
	 * Constructor.
	 *
	 * @param PageCopySources $sources The config, the design systems, the initial state and the language factory.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 * @param GroupThemingService $groupTheming Resolves the page's token set.
	 * @param LayoutOptionsService $layoutOptions Resolves the page's layout.
	 */
	public function __construct(
		private readonly PageCopySources $sources,
		private readonly LoggerInterface $logger,
		private readonly GroupThemingService $groupTheming,
		private readonly LayoutOptionsService $layoutOptions,
	) {
	}//end __construct()

	/**
	 * The copy for a page rendered with this token set, in this language:
	 * the set's `not_found` block, then the administrator's override, key by key.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param string $language The request's language code, e.g. `nl` or `en_GB`.
	 *
	 * @return array<string, string|array<int, array{label: string, url: string}>> The copy, keyed in camel case.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-not-found-copy
	 */
	public function resolveCopy(string $tokenSet, string $language): array {
		$meta = $this->sources->designSystemService->getTokenSetMeta(tokenSetId: $tokenSet);
		$fromSet = ($meta['not_found'] ?? null);
		$fromAdmin = json_decode($this->sources->config->getAppValue(AppIdentity::APP_ID, self::CONFIG_KEY, ''), true);

		$copy = [];
		foreach ([$fromSet, $fromAdmin] as $source) {
			if (is_array($source) === false) {
				continue;
			}

			$copy = array_merge($copy, self::copyFrom(source: $source, language: $language));
		}

		return $copy;
	}//end resolveCopy()

	/**
	 * The copy one source (the token set or the admin) supplies: its picked texts and its links.
	 *
	 * @param array<string, mixed> $source   The source's not-found block.
	 * @param string               $language The reader's language.
	 *
	 * @return array<string, mixed> The texts and, when the source has links, the links.
	 */
	private static function copyFrom(array $source, string $language): array {
		$copy = CopyValues::picked(values: CopyValues::only(source: $source, keys: self::KEYS), language: $language);
		if (is_array($source['links'] ?? null) === true) {
			$copy['links'] = self::links(rows: $source['links'], language: $language);
		}

		return $copy;
	}//end copyFrom()

	/**
	 * The links that may be shown, at most {@see self::MAX_LINKS}.
	 *
	 * @param array<mixed> $rows The `links` list as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<int, array{label: string, url: string}> The links.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-a-token-set-may-carry-the-not-found-copy
	 */
	private static function links(array $rows, string $language): array {
		$links = [];
		foreach ($rows as $row) {
			if (is_array($row) === false) {
				continue;
			}

			$link = self::link(row: $row, language: $language);
			if ($link !== null) {
				$links[] = $link;
			}
		}

		return array_slice($links, 0, self::MAX_LINKS);
	}//end links()

	/**
	 * One link in a language, or null when it has no label, no address or an address that is not allowed.
	 *
	 * @param array<mixed> $row The link as written.
	 * @param string $language The request's language code.
	 *
	 * @return array{label: string, url: string}|null The link.
	 */
	private static function link(array $row, string $language): array|null {
		return CopyValues::link(row: $row, language: $language);
	}//end link()

	/**
	 * Provide the copy and load the script on a not-found page drawn by the
	 * light workplace. Fails open.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-not-found-page-of-the-board
	 */
	public function inject(): void {
		try {
			$this->provide();
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the not-found copy failed for this render; the page keeps Nextcloud\'s words.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
		}
	}//end inject()

	/**
	 * Provide the not-found copy and its script, only under the light workplace layout.
	 *
	 * @return void
	 */
	private function provide(): void {
		$tokenSet = $this->groupTheming->resolveTokenSetForRequest(appBrandSet: null);
		if ($this->layoutOptions->workplaceLayout(tokenSet: $tokenSet) !== LayoutOptionsService::LAYOUT_LIGHT) {
			return;
		}

		$language = $this->sources->l10nFactory->get(AppIdentity::APP_ID)->getLanguageCode();
		$this->sources->initialState->provideInitialState(self::STATE_KEY, $this->resolveCopy(tokenSet: $tokenSet, language: $language));
		$this->emitScript();
	}//end provide()

	/**
	 * Load js/not-found.js. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-workplace-draws-the-not-found-page-of-the-board
	 */
	protected function emitScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::SCRIPT);
	}//end emitScript()
}//end class
