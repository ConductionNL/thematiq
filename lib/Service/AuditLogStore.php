<?php

/**
 * Theming audit log storage.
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
 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\Files\AppData\IAppDataFactory;
use OCP\Files\SimpleFS\ISimpleFolder;

/**
 * The JSONL file pair in appdata `audit/`, with capped rotation. Split from
 * ThemingAuditService. Every method may throw on an appdata failure; the
 * caller catches it.
 *
 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
 */
final class AuditLogStore {

	/**
	 * The appdata folder name holding the audit trail.
	 *
	 * @var string
	 */
	private const FOLDER_NAME = 'audit';

	/**
	 * The current audit log file name.
	 *
	 * @var string
	 */
	private const FILE_NAME = 'audit.jsonl';

	/**
	 * The single rotated generation file name.
	 *
	 * @var string
	 */
	private const ROTATED_NAME = 'audit.jsonl.1';

	/**
	 * Rotation threshold in bytes (1 MB).
	 *
	 * @var int
	 */
	private const MAX_BYTES = 1048576;

	/**
	 * Constructor.
	 *
	 * @param IAppDataFactory $appDataFactory The appdata factory (folder `audit`).
	 */
	public function __construct(
		private readonly IAppDataFactory $appDataFactory,
	) {
	}//end __construct()

	/**
	 * The raw content of the rotated generation and of the current file, in that order.
	 *
	 * @return array{0: string, 1: string} The rotated and the current content (empty when absent).
	 *
	 * @throws \Throwable Any appdata failure.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-jsonl-appdata-storage-with-capped-rotation
	 */
	public function read(): array {
		$folder = $this->getAuditFolder();

		return [$this->readRaw(folder: $folder, name: self::ROTATED_NAME), $this->readRaw(folder: $folder, name: self::FILE_NAME)];
	}//end read()

	/**
	 * Append one JSON line to `audit.jsonl`, rotating when the result exceeds
	 * the size cap.
	 *
	 * @param string $line The JSON-encoded entry (without trailing newline).
	 *
	 * @return void
	 *
	 * @throws \Throwable Any appdata failure.
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-an-audit-entry-cannot-be-edited-or-deleted
	 */
	public function append(string $line): void {
		$folder = $this->getAuditFolder();
		$updated = $this->readRaw(folder: $folder, name: self::FILE_NAME) . $line . "\n";

		if (strlen($updated) > self::MAX_BYTES) {
			// The full (overflowing) content becomes the single rotated
			// generation; the current file starts fresh and empty.
			$this->writeRaw(folder: $folder, file: ['name' => self::ROTATED_NAME, 'content' => $updated]);
			$this->writeRaw(folder: $folder, file: ['name' => self::FILE_NAME, 'content' => '']);
			return;
		}

		$this->writeRaw(folder: $folder, file: ['name' => self::FILE_NAME, 'content' => $updated]);
	}//end append()

	/**
	 * Get (creating if needed) the `audit` appdata folder.
	 *
	 * @return ISimpleFolder The audit folder.
	 *
	 * @throws \Throwable Any appdata failure.
	 */
	private function getAuditFolder(): ISimpleFolder {
		return (new AppDataFolder())->open(appData: $this->appDataFactory->get(AppIdentity::APP_ID), name: self::FOLDER_NAME);
	}//end getAuditFolder()

	/**
	 * Read a file's content, or an empty string when it does not exist.
	 *
	 * @param ISimpleFolder $folder The audit folder.
	 * @param string $name The file name.
	 *
	 * @return string The file content (empty when absent).
	 */
	private function readRaw(ISimpleFolder $folder, string $name): string {
		if ($folder->fileExists($name) === false) {
			return '';
		}

		return $folder->getFile($name)->getContent();
	}//end readRaw()

	/**
	 * Write (creating or overwriting) a file's full content.
	 *
	 * @param ISimpleFolder $folder The audit folder.
	 * @param array{name: string, content: string} $file The file name and the full content to persist.
	 *
	 * @return void
	 */
	private function writeRaw(ISimpleFolder $folder, array $file): void {
		if ($folder->fileExists($file['name']) === true) {
			$folder->getFile($file['name'])->putContent($file['content']);
			return;
		}

		$folder->newFile($file['name'], $file['content']);
	}//end writeRaw()
}//end class
