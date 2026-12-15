<?php

/**
 * Thematiq Header User Role.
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

use OCA\Thematiq\AppInfo\Application;
use OCP\Accounts\IAccountManager;
use OCP\IConfig;
use OCP\IUser;
use OCP\L10N\IFactory;

/**
 * The role the workplace header shows under a person's name.
 *
 * Split from HeaderUserService to keep each class small.
 *
 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
 */
class HeaderUserRole {

	/**
	 * Constructor.
	 *
	 * @param IAccountManager $accountManager Reads the profile's role.
	 * @param IConfig         $config         Reads the role per language.
	 * @param IFactory        $l10nFactory    The page's language.
	 */
	public function __construct(
		private readonly IAccountManager $accountManager,
		private readonly IConfig $config,
		private readonly IFactory $l10nFactory,
	) {
	}//end __construct()

	/**
	 * The person's role: the one for the page's language when their role translations name one,
	 * else the profile's role; empty when the profile names none.
	 *
	 * @param IUser $user The person.
	 *
	 * @return string The role.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 */
	public function forUser(IUser $user): string {
		$account = $this->accountManager->getAccount($user);
		$property = $account->getProperty(IAccountManager::PROPERTY_ROLE);

		return ($this->translated(userId: $user->getUID()) ?? trim($property->getValue()));
	}//end forUser()

	/**
	 * The role in the page's language from the person's role translations, or null when they name none for it.
	 *
	 * @param string $userId The person.
	 *
	 * @return string|null The role.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues::pick() is a pure, stateless helper
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 */
	private function translated(string $userId): ?string {
		$map = json_decode((string)$this->config->getUserValue($userId, Application::APP_ID, HeaderUserService::ROLE_TRANSLATIONS_KEY, ''), true);
		if (is_array($map) === false) {
			return null;
		}

		return CopyValues::pick(value: $map, language: $this->l10nFactory->findLanguage());
	}//end translated()
}//end class
