<?php

/**
 * An avatar per Nextcloud Talk bot.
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
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\Exception\AppBrandException;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\IConfig;
use OCP\IURLGenerator;

/**
 * Talk draws every bot with the same `>_` icon and keeps no image for one. This keeps an avatar
 * per bot, by the bot's `url_hash` (its actor id is `bot-<url_hash>`), so the avatar follows the
 * bot when it is reinstalled with the same URL. The image lives in app data
 * `talk-bot-avatars/<url_hash>.<ext>`: PNG, JPEG, WebP or an SVG without script, at most 1 MB,
 * the type read from the first bytes. Its type, size, uploaded file name and upload time are kept
 * in the app config key `talk_bot_avatars`, so a page render reads no file.
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */
class TalkBotAvatarService {

	/**
	 * App config key.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'talk_bot_avatars';

	/**
	 * The app data folder.
	 *
	 * @var string
	 */
	public const FOLDER = 'talk-bot-avatars';

	/**
	 * The largest avatar.
	 *
	 * @var int
	 */
	public const MAX_BYTES = (1024 * 1024);

	/**
	 * The refusal for a bot that is not installed.
	 *
	 * @var string
	 */
	public const UNKNOWN_BOT = 'unknown_bot';

	/**
	 * A bot's `url_hash`: a SHA-1 in hexadecimal.
	 *
	 * @var string
	 */
	public const URL_HASH_PATTERN = '/^[a-f0-9]{40}$/';

	/**
	 * Accepted types and their extension.
	 *
	 * @var array<string, string>
	 */
	private const TYPES = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp', 'image/svg+xml' => 'svg'];

	/**
	 * Constructor.
	 *
	 * @param TalkBotDirectory $directory The installed bots.
	 * @param IAppData $appData The app's data store.
	 * @param ImageSniffer $sniffer The image checks.
	 * @param IConfig $config Keeps the avatars' metadata.
	 * @param IURLGenerator $urls Builds the avatars' addresses.
	 */
	public function __construct(
		private readonly TalkBotDirectory $directory,
		private readonly IAppData $appData,
		private readonly ImageSniffer $sniffer,
		private readonly IConfig $config,
		private readonly IURLGenerator $urls,
	) {
	}//end __construct()

	/**
	 * Whether a value is a bot's `url_hash`: a SHA-1 in hexadecimal.
	 *
	 * @param string $value The value.
	 *
	 * @return bool True when it is.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public static function isUrlHash(string $value): bool {
		return preg_match(self::URL_HASH_PATTERN, $value) === 1;
	}//end isUrlHash()

	/**
	 * Whether Talk is installed and enabled.
	 *
	 * @return bool True when it is.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public function isTalkEnabled(): bool {
		return $this->directory->isTalkEnabled();
	}//end isTalkEnabled()

	/**
	 * The installed bots, each with its avatar's address and uploaded file name, null without one.
	 *
	 * @return array<int, array<string, mixed>> The bots.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public function bots(): array {
		$records = $this->records();
		$bots = [];
		foreach ($this->directory->bots() as $bot) {
			$record = ($records[$bot['urlHash']] ?? null);
			$bot['avatar'] = null;
			$bot['fileName'] = null;
			if ($record !== null) {
				$bot['avatar'] = $this->avatarUrl(urlHash: $bot['urlHash'], record: $record);
			}

			if ($record !== null && $record['name'] !== '') {
				$bot['fileName'] = $record['name'];
			}

			$bots[] = $bot;
		}

		return $bots;
	}//end bots()

	/**
	 * Validate and store an installed bot's avatar, replacing the previous one.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 * @param string $bytes The image.
	 * @param string $name The uploaded file's name, kept to show beside the image.
	 *
	 * @return array{mime: string, size: int, name: string, uploadedAt: int} What was stored.
	 *
	 * @throws AppBrandException 404 for a bot that is not installed, 413 when too large, 422 when not an accepted image.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public function store(string $urlHash, string $bytes, string $name = ''): array {
		if ($this->isInstalled(urlHash: $urlHash) === false) {
			throw new AppBrandException(reason: self::UNKNOWN_BOT, status: 404);
		}

		$mime = $this->acceptedMime(bytes: $bytes);
		$this->removeFiles(urlHash: $urlHash);
		$this->folder()->newFile($urlHash . '.' . self::TYPES[$mime], $bytes);

		$record = ['mime' => $mime, 'size' => strlen($bytes), 'name' => self::cleanName(name: $name), 'uploadedAt' => time()];
		$records = $this->records();
		$records[$urlHash] = $record;
		$this->save(records: $records);

		return $record;
	}//end store()

	/**
	 * Remove a bot's avatar, so Talk's own icon is drawn again. Also for a bot that is no longer installed.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return void
	 *
	 * @throws AppBrandException 404 for a value that is not a `url_hash`.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public function remove(string $urlHash): void {
		if (self::isUrlHash(value: $urlHash) === false) {
			throw new AppBrandException(reason: self::UNKNOWN_BOT, status: 404);
		}

		$this->removeFiles(urlHash: $urlHash);
		$records = $this->records();
		unset($records[$urlHash]);
		$this->save(records: $records);
	}//end remove()

	/**
	 * Read a bot's avatar.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return array{bytes: string, mime: string}|null The image, or null when none is stored.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-the-avatars-load-only-where-they-are-used
	 */
	public function read(string $urlHash): ?array {
		$record = ($this->records()[$urlHash] ?? null);
		if ($record === null) {
			return null;
		}

		try {
			$bytes = $this->folder()->getFile($urlHash . '.' . self::TYPES[$record['mime']])->getContent();
		} catch (NotFoundException $e) {
			return null;
		}

		return ['bytes' => $bytes, 'mime' => $record['mime']];
	}//end read()

	/**
	 * What a Talk page needs: the name and avatar address of each installed bot that has an
	 * avatar. A name two installed bots share is left out, because the page knows a bot only by
	 * its name.
	 *
	 * @return array<int, array{name: string, url: string}> The avatars.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-talk-conversations-show-the-avatar-of-a-bot
	 */
	public function pageAvatars(): array {
		$records = $this->records();
		if ($records === []) {
			return [];
		}

		$bots = $this->directory->bots();
		$names = array_count_values(array_map(static fn (array $bot): string => $bot['name'], $bots));
		$avatars = [];
		foreach ($bots as $bot) {
			$record = ($records[$bot['urlHash']] ?? null);
			if ($record === null || $bot['name'] === '' || $names[$bot['name']] > 1) {
				continue;
			}

			$avatars[] = ['name' => $bot['name'], 'url' => $this->avatarUrl(urlHash: $bot['urlHash'], record: $record)];
		}

		return $avatars;
	}//end pageAvatars()

	/**
	 * Whether a bot with this `url_hash` is installed.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return bool True when it is.
	 */
	private function isInstalled(string $urlHash): bool {
		foreach ($this->directory->bots() as $bot) {
			if ($bot['urlHash'] === $urlHash) {
				return true;
			}
		}

		return false;
	}//end isInstalled()

	/**
	 * The type of an accepted avatar.
	 *
	 * @param string $bytes The image.
	 *
	 * @return string The MIME type.
	 *
	 * @throws AppBrandException 413 when too large, 422 when not an accepted image.
	 */
	private function acceptedMime(string $bytes): string {
		if (strlen($bytes) > self::MAX_BYTES) {
			throw new AppBrandException(reason: AppBrandException::TOO_LARGE, status: 413);
		}

		$mime = $this->sniffer->type(bytes: $bytes);
		if ($mime === null || isset(self::TYPES[$mime]) === false
			|| ($mime === 'image/svg+xml' && $this->sniffer->isSafeSvg(svg: $bytes) === false)
		) {
			throw new AppBrandException(reason: AppBrandException::BAD_IMAGE);
		}

		return $mime;
	}//end acceptedMime()

	/**
	 * Delete a bot's avatar file whatever its type.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 *
	 * @return void
	 */
	private function removeFiles(string $urlHash): void {
		$folder = $this->folder();
		foreach (self::TYPES as $extension) {
			if ($folder->fileExists($urlHash . '.' . $extension) === true) {
				$folder->getFile($urlHash . '.' . $extension)->delete();
			}
		}
	}//end removeFiles()

	/**
	 * An avatar's address, versioned by its upload time so a new image is not served from cache.
	 *
	 * @param string $urlHash The bot's `url_hash`.
	 * @param array{mime: string, size: int, name: string, uploadedAt: int} $record The avatar's metadata.
	 *
	 * @return string The address.
	 */
	private function avatarUrl(string $urlHash, array $record): string {
		return $this->urls->linkToRoute('thematiq.talkBotAvatar.show', ['urlHash' => $urlHash, 'v' => $record['uploadedAt']]);
	}//end avatarUrl()

	/**
	 * The stored metadata by `url_hash`; entries that are not usable are left out.
	 *
	 * @return array<string, array{mime: string, size: int, name: string, uploadedAt: int}> The metadata.
	 */
	private function records(): array {
		$raw = json_decode((string)$this->config->getAppValue(Application::APP_ID, self::CONFIG_KEY, '{}'), true);
		if (is_array($raw) === false) {
			return [];
		}

		$records = [];
		foreach ($raw as $urlHash => $record) {
			$clean = self::cleanRecord(record: $record);
			if (self::isUrlHash(value: (string)$urlHash) === true && $clean !== null) {
				$records[(string)$urlHash] = $clean;
			}
		}

		return $records;
	}//end records()

	/**
	 * One stored record, cleaned; null when it names no accepted type.
	 *
	 * @param mixed $record The stored record.
	 *
	 * @return array{mime: string, size: int, name: string, uploadedAt: int}|null The record.
	 */
	private static function cleanRecord(mixed $record): ?array {
		if (is_array($record) === false || is_string($record['mime'] ?? null) === false || isset(self::TYPES[$record['mime']]) === false) {
			return null;
		}

		return [
			'mime' => $record['mime'],
			'size' => (int)($record['size'] ?? 0),
			'name' => (string)($record['name'] ?? ''),
			'uploadedAt' => (int)($record['uploadedAt'] ?? 0),
		];
	}//end cleanRecord()

	/**
	 * Persist the metadata.
	 *
	 * @param array<string, array{mime: string, size: int, name: string, uploadedAt: int}> $records The metadata by `url_hash`.
	 *
	 * @return void
	 */
	private function save(array $records): void {
		$this->config->setAppValue(Application::APP_ID, self::CONFIG_KEY, (string)json_encode((object)$records));
	}//end save()

	/**
	 * An uploaded file name reduced to a safe base name of at most 120 characters.
	 *
	 * @param string $name The name as the browser sent it.
	 *
	 * @return string The name, or '' when nothing printable is left.
	 */
	private static function cleanName(string $name): string {
		$name = basename(str_replace('\\', '/', $name));
		$name = (string)preg_replace('/[\x00-\x1F\x7F]/u', '', $name);

		return trim(mb_substr($name, 0, 120));
	}//end cleanName()

	/**
	 * The app data folder, created on first use.
	 *
	 * @return ISimpleFolder The folder.
	 */
	private function folder(): ISimpleFolder {
		return (new AppDataFolder())->open(appData: $this->appData, name: self::FOLDER);
	}//end folder()
}//end class
