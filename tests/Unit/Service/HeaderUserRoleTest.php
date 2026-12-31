<?php

/**
 * Unit tests for the role shown under the user's name in the header.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\HeaderUserRole;
use OCA\Thematiq\Service\HeaderUserService;
use OCP\Accounts\IAccount;
use OCP\Accounts\IAccountManager;
use OCP\Accounts\IAccountProperty;
use OCP\IConfig;
use OCP\IUser;
use OCP\L10N\IFactory;
use PHPUnit\Framework\TestCase;

/**
 * A translated role in the user's language wins; otherwise the profile's role, trimmed.
 */
class HeaderUserRoleTest extends TestCase {

	/**
	 * The role for user `anna` with this profile role, stored translations and language.
	 *
	 * @param string $profileRole  The role on the account.
	 * @param string $translations The stored JSON map of translations, or ''.
	 * @param string $language     The user's language.
	 *
	 * @return string
	 */
	private function roleFor(string $profileRole, string $translations, string $language): string {
		$property = $this->createStub(type: IAccountProperty::class);
		$property->method('getValue')->willReturn($profileRole);
		$account = $this->createStub(type: IAccount::class);
		$account->method('getProperty')->willReturnMap([[IAccountManager::PROPERTY_ROLE, $property]]);
		$accounts = $this->createStub(type: IAccountManager::class);
		$accounts->method('getAccount')->willReturn($account);

		$config = $this->createStub(type: IConfig::class);
		$config->method('getUserValue')->willReturnMap(
			[['anna', Application::APP_ID, HeaderUserService::ROLE_TRANSLATIONS_KEY, '', $translations]]
		);
		$l10n = $this->createStub(type: IFactory::class);
		$l10n->method('findLanguage')->willReturn($language);

		$user = $this->createStub(type: IUser::class);
		$user->method('getUID')->willReturn('anna');

		return (new HeaderUserRole(accountManager: $accounts, config: $config, l10nFactory: $l10n))->forUser(user: $user);
	}//end roleFor()

	/**
	 * The translation for the user's language wins over the profile role.
	 *
	 * @return void
	 */
	public function testTranslationInTheUsersLanguageWins(): void {
		$this->assertSame(
			expected: 'Beleidsadviseur',
			actual: $this->roleFor(profileRole: 'Policy adviser', translations: '{"nl":" Beleidsadviseur ","en":"Adviser"}', language: 'nl')
		);
	}//end testTranslationInTheUsersLanguageWins()

	/**
	 * A regional language falls back to the translation of its main language.
	 *
	 * @return void
	 */
	public function testRegionalLanguageUsesItsMainLanguage(): void {
		$this->assertSame(
			expected: 'Beleidsadviseur',
			actual: $this->roleFor(profileRole: 'Policy adviser', translations: '{"nl":"Beleidsadviseur"}', language: 'nl_NL')
		);
	}//end testRegionalLanguageUsesItsMainLanguage()

	/**
	 * Without translations, or without one for the language, the profile role shows, trimmed.
	 *
	 * @return void
	 */
	public function testProfileRoleShowsWithoutAMatchingTranslation(): void {
		$this->assertSame(
			expected: 'Policy adviser',
			actual: $this->roleFor(profileRole: '  Policy adviser ', translations: '', language: 'nl')
		);
		$this->assertSame(
			expected: 'Policy adviser',
			actual: $this->roleFor(profileRole: 'Policy adviser', translations: '{"de":"Referentin"}', language: 'nl')
		);
		$this->assertSame(
			expected: 'Policy adviser',
			actual: $this->roleFor(profileRole: 'Policy adviser', translations: '{"nl":"   "}', language: 'nl')
		);
	}//end testProfileRoleShowsWithoutAMatchingTranslation()
}//end class
