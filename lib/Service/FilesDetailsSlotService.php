<?php

/**
 * Thematiq Files Details Slot Service.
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
 * @spec openspec/specs/files-details-slot/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * One generic slot in the details sidebar of Nextcloud Files, filled from the active token set.
 *
 * Nextcloud Files offers no hook to add a line to its details sidebar, and a
 * house style may still want one: a note under a tab (a data residency note
 * under Sharing) or a chip next to the file name that names the product a
 * file opens in. A token set states these as data, in a `files_details`
 * block with a `components` list; js/files-details-slot.js draws them. Two
 * component types exist:
 *
 * - `note`: a `title`, a `text`, optionally a `link_label` and `link_url`, and
 *   `tab`, the id of the sidebar tab it is drawn at the end of.
 * - `chip`: a `label`, the file `extensions` it applies to, and a `tone`
 *   (`neutral`, `primary`, `ok` or `warn`). It is drawn next to the file name.
 *
 * Every text follows {@see CopyValues}. A component with no usable text, an
 * unknown type, a link that is not an address or a chip with no extension is
 * dropped. A set without the block, or with an empty list, loads nothing:
 * the slot is a no-op for every other theme.
 *
 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues holds the pure value rules every piece of set copy follows.
 *
 * @spec openspec/specs/files-details-slot/spec.md
 */
class FilesDetailsSlotService {

	/**
	 * The initial state key js/files-details-slot.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'files-details-slot';

	/**
	 * The script under `js/` and the stylesheet under `css/`, without the extension.
	 *
	 * @var string
	 */
	public const ASSET = 'files-details-slot';

	/**
	 * The token set key holding the block.
	 *
	 * @var string
	 */
	public const BLOCK_KEY = 'files_details';

	/**
	 * The most components drawn.
	 *
	 * @var int
	 */
	public const MAX_COMPONENTS = 8;

	/**
	 * The tones a chip may take.
	 *
	 * @var array<int, string>
	 */
	public const TONES = ['neutral', 'primary', 'ok', 'warn'];

	/**
	 * Constructor.
	 *
	 * @param PageCopySources $sources The design systems, the initial state and the language factory.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 * @param GroupThemingService $groupTheming Resolves the page's token set.
	 */
	public function __construct(
		private readonly PageCopySources $sources,
		private readonly LoggerInterface $logger,
		private readonly GroupThemingService $groupTheming,
	) {
	}//end __construct()

	/**
	 * The components a page rendered with this token set shows, in this language.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param string $language The request's language code, e.g. `nl` or `en_GB`.
	 *
	 * @return array<int, array<string, mixed>> The components, in the set's order, keyed in camel case.
	 *
	 * @spec openspec/specs/files-details-slot/spec.md
	 */
	public function resolveComponents(string $tokenSet, string $language): array {
		$meta = $this->sources->designSystemService->getTokenSetMeta(tokenSetId: $tokenSet);
		$rows = ($meta[self::BLOCK_KEY]['components'] ?? null);
		if (is_array($rows) === false) {
			return [];
		}

		$components = [];
		foreach ($rows as $row) {
			$component = self::component(row: $row, language: $language);
			if ($component !== null) {
				$components[] = $component;
			}
		}

		return array_slice($components, 0, self::MAX_COMPONENTS);
	}//end resolveComponents()

	/**
	 * One component as written, resolved by its type; null for an unknown type or a malformed row.
	 *
	 * @param mixed $row The component as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, mixed>|null The component.
	 */
	private static function component($row, string $language): ?array {
		if (is_array($row) === false) {
			return null;
		}

		return match ($row['type'] ?? null) {
			'note' => self::note(row: $row, language: $language),
			'chip' => self::chip(row: $row, language: $language),
			'footer' => self::footer(row: $row, language: $language),
			default => null,
		};
	}//end component()

	/**
	 * A note, or null when it has no title or text or names no tab.
	 *
	 * @param array<mixed> $row The component as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, string>|null The note.
	 */
	private static function note(array $row, string $language): array|null {
		$copy = CopyValues::picked(
			values: CopyValues::only(source: $row, keys: ['title', 'text', 'link_label', 'link_url']),
			language: $language
		);
		$tab = self::tabId(value: ($row['tab'] ?? null));
		if (isset($copy['title'], $copy['text']) === false || $tab === null) {
			return null;
		}

		if (self::hasLink(copy: $copy) === false) {
			unset($copy['linkLabel'], $copy['linkUrl']);
		}

		return ['type' => 'note', 'tab' => $tab] + $copy;
	}//end note()

	/**
	 * Whether a note's copy has a link label and a valid link address.
	 *
	 * @param array<string, string> $copy The picked copy.
	 *
	 * @return bool True when the link is complete.
	 */
	private static function hasLink(array $copy): bool {
		return (isset($copy['linkLabel'], $copy['linkUrl']) === true && CopyValues::isAddress(value: $copy['linkUrl']) === true);
	}//end hasLink()

	/**
	 * A chip, or null when it has no label or no extension.
	 *
	 * @param array<mixed> $row The component as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, mixed>|null The chip.
	 */
	private static function chip(array $row, string $language): ?array {
		$label = CopyValues::pick(value: ($row['label'] ?? null), language: $language);
		$extensions = self::extensions(value: ($row['extensions'] ?? null));
		if ($label === null || $extensions === []) {
			return null;
		}

		$tone = ($row['tone'] ?? 'neutral');
		if (in_array($tone, self::TONES, true) === false) {
			$tone = 'neutral';
		}

		return ['type' => 'chip', 'label' => $label, 'extensions' => $extensions, 'tone' => $tone];
	}//end chip()

	/**
	 * A footer line under the file list, or null when it has no text.
	 *
	 * @param array<mixed> $row The component as written.
	 * @param string $language The request's language code.
	 *
	 * @return array<string, string>|null The footer line.
	 *
	 * @spec openspec/specs/files-details-slot/spec.md#requirement-a-set-may-put-one-line-under-the-file-list
	 */
	private static function footer(array $row, string $language): ?array {
		$text = CopyValues::pick(value: ($row['text'] ?? null), language: $language);
		if ($text === null) {
			return null;
		}

		return ['type' => 'footer', 'text' => $text];
	}//end footer()

	/**
	 * A sidebar tab id: lower-case letters, digits, `-` and `_`; null otherwise.
	 *
	 * @param mixed $value The id as written.
	 *
	 * @return string|null The id.
	 */
	private static function tabId(mixed $value): ?string {
		if (is_string($value) === true && preg_match('/^[a-z0-9_-]{1,40}$/', $value) === 1) {
			return $value;
		}

		return null;
	}//end tabId()

	/**
	 * The file extensions as written, lower-cased, without a leading dot; invalid ones dropped.
	 *
	 * @param mixed $value The list as written.
	 *
	 * @return array<int, string> The extensions.
	 */
	private static function extensions(mixed $value): array {
		if (is_array($value) === false) {
			return [];
		}

		$extensions = [];
		foreach ($value as $extension) {
			$extensions[] = self::extension(value: $extension);
		}

		return array_values(array_unique(array_filter($extensions, static fn (?string $extension): bool => $extension !== null)));
	}//end extensions()

	/**
	 * One file extension, lower case and without its dot, or null when it is not one.
	 *
	 * @param mixed $value The submitted extension.
	 *
	 * @return string|null The cleaned extension.
	 */
	private static function extension(mixed $value): ?string {
		if (is_string($value) === false) {
			return null;
		}

		$extension = strtolower(ltrim(trim($value), '.'));
		if (preg_match('/^[a-z0-9]{1,10}$/', $extension) === 1) {
			return $extension;
		}

		return null;
	}//end extension()

	/**
	 * Provide the components and load the script on a Files page whose set lists any. Fails open.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/files-details-slot/spec.md
	 */
	public function inject(): void {
		try {
			$this->provide();
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the Files details slot failed for this render; the sidebar keeps Nextcloud\'s own content.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
		}
	}//end inject()

	/**
	 * Provide this request's slot components and their assets; nothing when the set has none.
	 *
	 * @return void
	 */
	private function provide(): void {
		$tokenSet = $this->groupTheming->resolveTokenSetForRequest(appBrandSet: null);
		$language = $this->sources->l10nFactory->get(AppIdentity::APP_ID)->getLanguageCode();
		$components = $this->resolveComponents(tokenSet: $tokenSet, language: $language);
		if ($components === []) {
			return;
		}

		$this->sources->initialState->provideInitialState(self::STATE_KEY, $components);
		$this->emitAssets();
	}//end provide()

	/**
	 * Load js/files-details-slot.js and its stylesheet. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for page assets.
	 *
	 * @spec openspec/specs/files-details-slot/spec.md
	 */
	protected function emitAssets(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::ASSET);
		\OCP\Util::addStyle(application: AppIdentity::APP_ID, file: self::ASSET);
	}//end emitAssets()
}//end class
