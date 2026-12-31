<?php

/**
 * The bots installed in Nextcloud Talk.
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
use OCP\App\IAppManager;
use OCP\IDBConnection;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * Reads Talk's bot table `talk_bots_server`: only the name, the description, the state and the
 * `url_hash`, the bot's identity in every message (`bot-<url_hash>`). Talk offers no public PHP
 * API for its bots, and its admin endpoint would mean a request to this server. Without Talk,
 * or when the read fails, there are no bots; a failure is logged.
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */
class TalkBotDirectory {

	/**
	 * Talk's app id.
	 *
	 * @var string
	 */
	public const TALK_APP_ID = 'spreed';

	/**
	 * Talk's bot table, without the table prefix.
	 *
	 * @var string
	 */
	private const TABLE = 'talk_bots_server';

	/**
	 * Constructor.
	 *
	 * @param IDBConnection $db Reads Talk's bot table.
	 * @param IAppManager $appManager Whether Talk is installed.
	 * @param LoggerInterface $logger Records a read that failed.
	 */
	public function __construct(
		private readonly IDBConnection $db,
		private readonly IAppManager $appManager,
		private readonly LoggerInterface $logger,
	) {
	}//end __construct()

	/**
	 * Whether Talk is installed and enabled.
	 *
	 * @return bool True when it is.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public function isTalkEnabled(): bool {
		return $this->appManager->isEnabledForAnyone(self::TALK_APP_ID);
	}//end isTalkEnabled()

	/**
	 * The installed bots, by name.
	 *
	 * @return array<int, array{urlHash: string, name: string, description: string, enabled: bool}> The bots.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
	 */
	public function bots(): array {
		if ($this->isTalkEnabled() === false) {
			return [];
		}

		try {
			return $this->read();
		} catch (Throwable $e) {
			$this->logger->warning('thematiq: the Talk bots could not be read.', ['app' => Application::APP_ID, 'exception' => $e]);

			return [];
		}
	}//end bots()

	/**
	 * Read the table, when it is there.
	 *
	 * @return array<int, array{urlHash: string, name: string, description: string, enabled: bool}> The bots.
	 */
	private function read(): array {
		if ($this->db->tableExists(self::TABLE) === false) {
			return [];
		}

		$query = $this->db->getQueryBuilder();
		$query->select('name', 'url_hash', 'description', 'state')
			->from(self::TABLE)
			->orderBy('name');
		$result = $query->executeQuery();
		$rows = $result->fetchAll();
		$result->closeCursor();

		$bots = [];
		foreach ($rows as $row) {
			$bot = self::bot(row: $row);
			if ($bot !== null) {
				$bots[] = $bot;
			}
		}

		return $bots;
	}//end read()

	/**
	 * One row as a bot; null without a valid `url_hash`.
	 *
	 * @param array<string, mixed> $row The row.
	 *
	 * @return array{urlHash: string, name: string, description: string, enabled: bool}|null The bot.
	 */
	private static function bot(array $row): ?array {
		$urlHash = (string)($row['url_hash'] ?? '');
		if (preg_match(TalkBotAvatarService::URL_HASH_PATTERN, $urlHash) !== 1) {
			return null;
		}

		return [
			'urlHash' => $urlHash,
			'name' => (string)($row['name'] ?? ''),
			'description' => (string)($row['description'] ?? ''),
			// Talk's state 0 is disabled; 1 enabled, 2 enabled without setup by moderators.
			'enabled' => ((int)($row['state'] ?? 0) !== 0),
		];
	}//end bot()
}//end class
