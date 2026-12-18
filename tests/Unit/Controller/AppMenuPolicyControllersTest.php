<?php

/**
 * Tests for the personal policy in the settings, pins and order endpoints.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\AppMenuOrderController;
use OCA\Thematiq\Controller\AppMenuPinsController;
use OCA\Thematiq\Controller\AppMenuSettingsController;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Service\AppMenuIcons;
use OCA\Thematiq\Service\AppMenuKeys;
use OCA\Thematiq\Service\AppMenuOrder;
use OCA\Thematiq\Service\AppMenuPins;
use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuSettings;
use OCP\IConfig;
use OCP\IGroupManager;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IURLGenerator;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;

/**
 * Over an in-memory config.
 *
 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md
 */
final class AppMenuPolicyControllersTest extends TestCase {

	/**
	 * The app values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $app = [];

	/**
	 * The user values, by user and key.
	 *
	 * @var array<string, array<string, string>>
	 */
	private array $user = [];

	/**
	 * The audit lines logged, each `[action, context]`.
	 *
	 * @var array<int, array{0: string, 1: array<string, mixed>}>
	 */
	private array $audited = [];

	/**
	 * A config over the two stores.
	 *
	 * @return IConfig
	 */
	private function config(): IConfig {
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->app[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $app, string $key, $value): void {
			$this->app[$key] = (string)$value;
		});
		$config->method('deleteAppValue')->willReturnCallback(function (string $app, string $key): void {
			unset($this->app[$key]);
		});
		$config->method('getUserValue')->willReturnCallback(
			fn (string $user, string $app, string $key, $default = '') => ($this->user[$user][$key] ?? $default)
		);
		$config->method('setUserValue')->willReturnCallback(function (string $user, string $app, string $key, $value): void {
			$this->user[$user][$key] = (string)$value;
		});
		$config->method('deleteUserValue')->willReturnCallback(function (string $user, string $app, string $key): void {
			unset($this->user[$user][$key]);
		});

		return $config;
	}//end config()

	/**
	 * A session for a person.
	 *
	 * @param string $uid The person.
	 *
	 * @return IUserSession
	 */
	private function session(string $uid): IUserSession {
		$user = $this->createMock(originalClassName: IUser::class);
		$user->method('getUID')->willReturn($uid);
		$session = $this->createMock(originalClassName: IUserSession::class);
		$session->method('getUser')->willReturn($user);

		return $session;
	}//end session()

	/**
	 * The entries everyone can see.
	 *
	 * @return AppMenuKeys
	 */
	private function keys(): AppMenuKeys {
		$keys = $this->createMock(originalClassName: AppMenuKeys::class);
		$keys->method('known')->willReturn(['intranet', 'mail', 'files', 'deck']);

		return $keys;
	}//end keys()

	/**
	 * The settings controller for a person or an administrator.
	 *
	 * @param string $uid The person.
	 * @param bool $admin Whether they are an administrator.
	 *
	 * @return AppMenuSettingsController
	 */
	private function settingsController(string $uid, bool $admin = false): AppMenuSettingsController {
		$groups = $this->createMock(originalClassName: IGroupManager::class);
		$groups->method('isAdmin')->willReturn($admin);
		$urls = $this->createMock(originalClassName: IURLGenerator::class);
		$urls->method('linkToRoute')->willReturn('/settings/apps');
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('t')->willReturnArgument(0);
		$audit = $this->createMock(originalClassName: ThemingAuditServiceInterface::class);
		$audit->method('log')->willReturnCallback(function (string $action, array $context = []): void {
			$this->audited[] = [$action, $context];
		});

		return new AppMenuSettingsController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			settings: new AppMenuSettings(config: $this->config()),
			keys: $this->keys(),
			icons: $this->createMock(originalClassName: AppMenuIcons::class),
			userSession: $this->session(uid: $uid),
			groupManager: $groups,
			urls: $urls,
			l: $l10n,
			audit: $audit
		);
	}//end settingsController()

	/**
	 * Scenario: additive on a switch, or an unknown key, is refused with 400 naming `personalPolicy`.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-administrator-sets-a-personal-policy-per-personal-key-req-tqpp-001
	 */
	public function testAdditiveOnASwitchIsRefused(): void {
		foreach ([['showCreateRow' => 'additive'], ['columns' => 'fixed']] as $policy) {
			$response = $this->settingsController(uid: 'admin', admin: true)->saveDefaults(settings: ['columns' => 3, 'personalPolicy' => $policy]);
			$this->assertSame(expected: 400, actual: $response->getStatus());
			$this->assertSame(expected: ['error' => 'invalid', 'field' => 'personalPolicy'], actual: $response->getData());
		}

		$this->assertSame(expected: [], actual: $this->app);
		$this->assertSame(expected: [], actual: $this->audited);
	}//end testAdditiveOnASwitchIsRefused()

	/**
	 * Scenario: a changed policy is audited, an unchanged one is not; the reset is audited too.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-the-personal-policy-is-audited-and-can-be-seeded-req-tqpp-005
	 */
	public function testAChangedPolicyIsAudited(): void {
		$response = $this->settingsController(uid: 'admin', admin: true)->saveDefaults(settings: ['personalPolicy' => ['pinned' => 'additive']]);
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'additive', actual: $response->getData()['policy']['pinned']);
		$this->assertSame(
			expected: [['toggle_changed', ['key' => 'menu.personalPolicy', 'old' => '{}', 'new' => '{"pinned":"additive"}']]],
			actual: $this->audited
		);

		$this->settingsController(uid: 'admin', admin: true)->saveDefaults(settings: ['columns' => 3]);
		$this->assertCount(expectedCount: 1, haystack: $this->audited);

		$this->settingsController(uid: 'admin', admin: true)->resetDefaults();
		$this->assertSame(
			expected: ['toggle_changed', ['key' => 'menu.personalPolicy', 'old' => '{"pinned":"additive"}', 'new' => '{}']],
			actual: $this->audited[1]
		);
		$this->assertArrayNotHasKey(key: AppMenuPolicy::KEY, array: $this->app);
	}//end testAChangedPolicyIsAudited()

	/**
	 * Scenario: a person reads the policy and the administrator's values; a fixed switch is refused.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-menu-settings-show-what-a-person-may-not-change-req-tqpp-004
	 */
	public function testAPersonCannotChangeAFixedSwitch(): void {
		$this->settingsController(uid: 'admin', admin: true)->saveDefaults(
			settings: ['pinned' => ['mail'], 'personalPolicy' => ['showCreateRow' => 'fixed']]
		);

		$shown = $this->settingsController(uid: 'anna')->show()->getData();
		$this->assertSame(expected: 'fixed', actual: $shown['policy']['showCreateRow']);
		$this->assertSame(expected: 'free', actual: $shown['policy']['pinned']);
		$this->assertSame(expected: ['mail'], actual: $shown['adminValues']['pinned']);
		$this->assertArrayNotHasKey(key: 'defaults', array: $shown);

		$response = $this->settingsController(uid: 'anna')->save(settings: ['showCreateRow' => false]);
		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'invalid', 'field' => 'showCreateRow'], actual: $response->getData());
		$this->assertSame(expected: [], actual: $this->user);
	}//end testAPersonCannotChangeAFixedSwitch()

	/**
	 * The pins controller under a policy.
	 *
	 * @return AppMenuPinsController
	 */
	private function pinsController(): AppMenuPinsController {
		$config = $this->config();

		return new AppMenuPinsController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			pins: new AppMenuPins(config: $config),
			keys: $this->keys(),
			userSession: $this->session(uid: 'anna'),
			settings: new AppMenuSettings(config: $config)
		);
	}//end pinsController()

	/**
	 * Scenario: drag to pin is refused when pins are fixed, and keeps the administrator's when additive.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-an-additive-list-keeps-the-administrators-entries-req-tqpp-003
	 */
	public function testPinsFollowThePolicy(): void {
		$this->app = ['menu.pinned' => '["intranet","mail"]'];
		$response = $this->pinsController()->save(pins: ['deck']);
		$this->assertSame(expected: ['pins' => ['deck']], actual: $response->getData());

		$this->app[AppMenuPolicy::KEY] = '{"pinned":"fixed"}';
		$response = $this->pinsController()->save(pins: ['files']);
		$this->assertSame(expected: 403, actual: $response->getStatus());
		$this->assertSame(expected: ['pins' => ['intranet', 'mail'], 'error' => 'fixed'], actual: $response->getData());
		$this->assertSame(expected: '["deck"]', actual: $this->user['anna']['menu.pinned']);

		$this->app[AppMenuPolicy::KEY] = '{"pinned":"additive"}';
		$response = $this->pinsController()->save(pins: ['files', 'intranet']);
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['pins' => ['intranet', 'mail', 'files']], actual: $response->getData());
		$this->assertSame(expected: '["files"]', actual: $this->user['anna']['menu.pinned']);
	}//end testPinsFollowThePolicy()

	/**
	 * Scenario: saving the order is refused when the order is fixed.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/apps-menu-personal-policy/specs/apps-menu-settings/spec.md#requirement-a-fixed-key-applies-the-administrators-value-to-everyone-req-tqpp-002
	 */
	public function testAFixedOrderIsNotSaved(): void {
		$config = $this->config();
		$controller = new AppMenuOrderController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			order: new AppMenuOrder(config: $config),
			userSession: $this->session(uid: 'anna'),
			policy: new AppMenuPolicy(config: $config)
		);
		$this->assertSame(expected: 200, actual: $controller->save(order: ['mail', 'files'])->getStatus());
		$this->app[AppMenuPolicy::KEY] = '{"order":"fixed"}';
		$response = $controller->save(order: ['files', 'mail']);
		$this->assertSame(expected: 403, actual: $response->getStatus());
		$this->assertSame(expected: '["mail","files"]', actual: $this->user['anna']['menu.order']);
	}//end testAFixedOrderIsNotSaved()
}//end class
