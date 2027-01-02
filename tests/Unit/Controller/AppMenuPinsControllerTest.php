<?php

/**
 * Tests for AppMenuPinsController.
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
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\AppMenuPinsController;
use OCA\Thematiq\Service\AppMenuKeys;
use OCA\Thematiq\Service\AppMenuPins;
use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuSettings;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;
use InvalidArgumentException;
use ReflectionMethod;

/**
 * Over an in-memory user config.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-pins-are-stored-for-the-person-on-the-server
 */
final class AppMenuPinsControllerTest extends TestCase {

	/**
	 * The stored values, by user.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The controller with a signed-in user, or none.
	 *
	 * @param string|null $uid The signed-in user's id.
	 *
	 * @return AppMenuPinsController
	 */
	private function controller(?string $uid): AppMenuPinsController {
		$config = $this->createMock(type: IConfig::class);
		$config->method('setUserValue')->willReturnCallback(function (string $user, string $app, string $key, $value): void {
			$this->stored[$user] = (string)$value;
		});
		$session = $this->createMock(type: IUserSession::class);
		$user = null;
		if ($uid !== null) {
			$user = $this->createMock(type: IUser::class);
			$user->method('getUID')->willReturn($uid);
		}

		$session->method('getUser')->willReturn($user);
		$keys = $this->createMock(type: AppMenuKeys::class);
		$keys->method('known')->willReturn(['files', 'deck']);

		return new AppMenuPinsController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			pins: new AppMenuPins(config: $config),
			keys: $keys,
			userSession: $session
		);
	}//end controller()

	/**
	 * Only the signed-in user's own value is written, and only entries they can see.
	 *
	 * @return void
	 */
	public function testItWritesOnlyTheSignedInUsersKnownApps(): void {
		$response = $this->controller(uid: 'anna')->save(pins: ['deck', 'settings', 'files']);
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['pins' => ['deck', 'files']], actual: $response->getData());
		$this->assertSame(expected: ['anna' => '["deck","files"]'], actual: $this->stored);

		$params = array_map(
			static fn ($param): string => $param->getName(),
			(new ReflectionMethod(AppMenuPinsController::class, 'save'))->getParameters()
		);
		$this->assertSame(expected: ['pins'], actual: $params);
	}//end testItWritesOnlyTheSignedInUsersKnownApps()

	/**
	 * Without a session nothing is written.
	 *
	 * @return void
	 */
	public function testWithoutASessionNothingIsWritten(): void {
		$this->assertSame(expected: 401, actual: $this->controller(uid: null)->save(pins: ['files'])->getStatus());
		$this->assertSame(expected: 401, actual: $this->controller(uid: null)->sync()->getStatus());
		$this->assertSame(expected: ['pins' => null], actual: $this->controller(uid: 'anna')->sync()->getData());
		$this->assertSame(expected: [], actual: $this->stored);
	}//end testWithoutASessionNothingIsWritten()

	/**
	 * Any signed-in user may call it, never an anonymous one, and the CSRF check stays on.
	 *
	 * @return void
	 */
	public function testSignedInUsersOnlyWithTheCsrfCheck(): void {
		$method = new ReflectionMethod(AppMenuPinsController::class, 'save');
		$this->assertCount(expectedCount: 1, haystack: $method->getAttributes(NoAdminRequired::class));
		$this->assertCount(expectedCount: 0, haystack: $method->getAttributes(PublicPage::class));
		$this->assertCount(expectedCount: 0, haystack: $method->getAttributes(NoCSRFRequired::class));
	}//end testSignedInUsersOnlyWithTheCsrfCheck()
	/**
	 * Under an additive policy a list the settings refuse is answered with 400, nothing kept.
	 *
	 * @return void
	 */
	public function testAnAdditiveListTheSettingsRefuseIsABadRequest(): void {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturn('{"pinned":"additive"}');
		$settings = $this->createMock(type: AppMenuSettings::class);
		$settings->method('policy')->willReturn(new AppMenuPolicy(config: $config));
		$settings->expects($this->once())->method('saveOverrides')
			->with('anna', ['pinned' => ['nope']], ['files', 'deck'])
			->willThrowException(new InvalidArgumentException('pinned'));
		$settings->expects($this->never())->method('effective');

		$session = $this->createMock(type: IUserSession::class);
		$user = $this->createMock(type: IUser::class);
		$user->method('getUID')->willReturn('anna');
		$session->method('getUser')->willReturn($user);
		$keys = $this->createMock(type: AppMenuKeys::class);
		$keys->method('known')->willReturn(['files', 'deck']);
		$controller = new AppMenuPinsController(
			appName: 'thematiq',
			request: $this->createMock(type: IRequest::class),
			pins: new AppMenuPins(config: $config),
			keys: $keys,
			userSession: $session,
			settings: $settings
		);

		$response = $controller->save(pins: ['nope']);
		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['pins' => [], 'error' => 'invalid'], actual: $response->getData());
	}//end testAnAdditiveListTheSettingsRefuseIsABadRequest()
}//end class
