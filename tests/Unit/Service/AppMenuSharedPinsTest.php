<?php

/**
 * Tests for the pins shared with the person's bar in OpenProject.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq\Tests
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuKeys;
use OCA\Thematiq\Service\AppMenuPins;
use OCA\Thematiq\Service\AppMenuSharedPins;
use OCP\App\IAppManager;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use OCP\IUserManager;
use PHPUnit\Framework\TestCase;
use Psr\Container\ContainerInterface;

/**
 * Over an in-memory user config and an OpenProject that keeps one bar.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
 */
final class AppMenuSharedPinsTest extends TestCase {

	/**
	 * The user values of Anna.
	 *
	 * @var array<string, string>
	 */
	private array $values = ['user_name' => 'Anna'];

	/**
	 * The bar in OpenProject, null before Anna changed it.
	 *
	 * @var array<int, string>|null
	 */
	private ?array $bar = null;

	/**
	 * The version of that bar.
	 *
	 * @var int
	 */
	private int $version = 0;

	/**
	 * The name in that bar.
	 *
	 * @var string|null
	 */
	private ?string $name = null;

	/**
	 * Whether that OpenProject knows a name.
	 *
	 * @var bool
	 */
	private bool $named = false;

	/**
	 * Whether OpenProject answers.
	 *
	 * @var bool
	 */
	private bool $up = true;

	/**
	 * The requests, by method.
	 *
	 * @var array<int, string>
	 */
	private array $asked = [];

	/**
	 * The clock.
	 *
	 * @var int
	 */
	private int $now = 1000;

	/**
	 * The service of the integration.
	 *
	 * @param string $method The method.
	 * @param array<string, mixed> $params The body.
	 *
	 * @return array<string, mixed>
	 */
	public function answer(string $method, array $params): array {
		$this->asked[] = $method;
		if ($this->up === false) {
			return ['error' => 'down', 'statusCode' => 404];
		}

		if ($method === 'POST') {
			$body = json_decode($params['body'], true);
			$this->name = ($body['name'] ?? $this->name);
			if (isset($body['apps']) === true) {
				$this->change(bar: $body['apps']);
			}
		}

		return [
			'apps' => $this->bar,
			'known' => ['files', 'mail', 'calendar', 'deck', 'talk', 'notes', 'photos'],
			'changedAt' => ($this->bar === null ? null : 'v'.$this->version),
		] + ($this->named === true ? ['name' => $this->name] : []);
	}//end answer()

	/**
	 * Anna changes her bar in OpenProject.
	 *
	 * @param array<int, string> $bar The apps.
	 *
	 * @return void
	 */
	private function change(array $bar): void {
		$this->version += ($bar === $this->bar ? 0 : 1);
		$this->bar = $bar;
	}//end change()

	/**
	 * The pins and the service.
	 *
	 * @param bool $enabled Whether the integration is enabled.
	 *
	 * @return array{AppMenuPins, AppMenuSharedPins}
	 */
	private function services(bool $enabled = true): array {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getUserValue')->willReturnCallback(fn (string $user, string $app, string $key, $default = '') => ($this->values[$key] ?? $default));
		$config->method('setUserValue')->willReturnCallback(function (string $user, string $app, string $key, $value): void {
			$this->values[$key] = (string)$value;
		});
		$config->method('deleteUserValue')->willReturnCallback(function (string $user, string $app, string $key): void {
			unset($this->values[$key]);
		});
		$apps = $this->createMock(type: IAppManager::class);
		$apps->method('isEnabledForUser')->willReturn($enabled);
		$container = $this->createMock(type: ContainerInterface::class);
		$container->method('get')->willReturn(
			new class($this) {
				public function __construct(private readonly AppMenuSharedPinsTest $test) {
				}

				public function request(string $userId, string $endPoint, array $params = [], string $method = 'GET'): array {
					return $this->test->answer(method: $method, params: $params);
				}
			}
		);
		$keys = $this->createMock(type: AppMenuKeys::class);
		$keys->method('known')->willReturn(['files', 'mail', 'calendar', 'deck', 'talk', 'notes', 'dashboard']);
		$time = $this->createMock(type: ITimeFactory::class);
		$time->method('getTime')->willReturnCallback(fn (): int => $this->now);
		$pins = new AppMenuPins(config: $config);
		$users = $this->createMock(type: IUserManager::class);
		$users->method('getDisplayName')->willReturn('Anna de Vries');

		return [$pins, new AppMenuSharedPins(config: $config, apps: $apps, container: $container, pins: $pins, keys: $keys, time: $time, users: $users)];
	}//end services()

	/**
	 * The keys this test may store.
	 *
	 * @var array<int, string>
	 */
	private const KNOWN = ['files', 'mail', 'calendar', 'deck', 'talk', 'notes', 'dashboard'];

	/**
	 * The first time both lists are joined, the pins here first and at most six.
	 *
	 * @return void
	 */
	public function testTheFirstTimeBothListsAreJoined(): void {
		[$pins, $shared] = $this->services();
		$pins->save(userId: 'anna', keys: ['files', 'dashboard', 'calendar'], known: self::KNOWN);
		$this->change(bar: ['mail', 'files', 'deck', 'talk', 'notes']);

		$this->assertSame(expected: ['files', 'dashboard', 'calendar', 'mail', 'deck', 'talk'], actual: $shared->sync(userId: 'anna'));
		$this->assertSame(expected: ['files', 'calendar', 'mail', 'deck', 'talk'], actual: $this->bar);
		$this->assertNull(actual: $shared->sync(userId: 'anna'));
		$this->assertSame(expected: ['GET', 'POST', 'GET'], actual: $this->asked);
	}//end testTheFirstTimeBothListsAreJoined()

	/**
	 * Without own pins the bar of OpenProject comes in, and without either nothing is stored.
	 *
	 * @return void
	 */
	public function testAPersonWithoutPinsGetsTheBar(): void {
		[$pins, $shared] = $this->services();
		$this->assertNull(actual: $shared->sync(userId: 'anna'));
		$this->assertArrayNotHasKey(key: AppMenuSharedPins::KEY, array: $this->values);

		$this->change(bar: ['mail', 'photos']);
		$this->assertSame(expected: ['mail'], actual: $shared->sync(userId: 'anna'));
		$this->assertSame(expected: ['mail', 'photos'], actual: $this->bar, message: 'an app Anna does not have here stays there');
		$this->assertNull(actual: $shared->sync(userId: 'anna'));
	}//end testAPersonWithoutPinsGetsTheBar()

	/**
	 * Scenario: a bar changed in OpenProject.
	 *
	 * @return void
	 */
	public function testABarChangedInOpenProjectComesBackAndKeepsThePinsItCannotHold(): void {
		[$pins, $shared] = $this->services();
		$pins->save(userId: 'anna', keys: ['files', 'dashboard'], known: self::KNOWN);
		$shared->sync(userId: 'anna');
		$this->asked = [];

		$this->change(bar: ['mail', 'files']);
		$this->assertSame(expected: ['mail', 'dashboard', 'files'], actual: $shared->sync(userId: 'anna'));
		$this->assertSame(expected: ['GET'], actual: $this->asked);

		$this->change(bar: []);
		$this->assertSame(expected: ['dashboard'], actual: $shared->sync(userId: 'anna'));
	}//end testABarChangedInOpenProjectComesBackAndKeepsThePinsItCannotHold()

	/**
	 * A change here goes out, also when it empties the bar.
	 *
	 * @return void
	 */
	public function testAChangeHereGoesOut(): void {
		[$pins, $shared] = $this->services();
		$pins->save(userId: 'anna', keys: ['files'], known: self::KNOWN);
		$shared->sync(userId: 'anna');
		$pins->save(userId: 'anna', keys: ['mail', 'files'], known: self::KNOWN);
		$this->assertNull(actual: $shared->sync(userId: 'anna', changed: true));
		$this->assertSame(expected: ['mail', 'files'], actual: $this->bar);

		$pins->save(userId: 'anna', keys: [], known: self::KNOWN);
		$shared->sync(userId: 'anna', changed: true);
		$this->assertSame(expected: [], actual: $this->bar);
		$this->assertNull(actual: $shared->sync(userId: 'anna'));
	}//end testAChangeHereGoesOut()

	/**
	 * Scenario: OpenProject does not answer.
	 *
	 * @return void
	 */
	public function testWithoutAnAnswerThePinsStayAndTheChangeIsSentLater(): void {
		[$pins, $shared] = $this->services();
		$pins->save(userId: 'anna', keys: ['files'], known: self::KNOWN);
		$shared->sync(userId: 'anna');

		$this->up = false;
		$pins->save(userId: 'anna', keys: ['files', 'mail'], known: self::KNOWN);
		$this->assertNull(actual: $shared->sync(userId: 'anna', changed: true));
		$this->assertSame(expected: ['files', 'mail'], actual: $pins->get(userId: 'anna'));

		$this->up = true;
		$this->asked = [];
		$shared->sync(userId: 'anna');
		$this->assertSame(expected: [], actual: $this->asked, message: 'a page leaves it alone for a while');
		$this->now += (AppMenuSharedPins::PAUSE + 1);
		$shared->sync(userId: 'anna');
		$this->assertSame(expected: ['files', 'mail'], actual: $this->bar);
	}//end testWithoutAnAnswerThePinsStayAndTheChangeIsSentLater()

	/**
	 * Scenario: the name of a person.
	 *
	 * @return void
	 */
	public function testTheNameGoesAlongOnceAndOnlyToABarThatKnowsIt(): void {
		$shared = $this->services()[1];
		$shared->sync(userId: 'anna');
		$this->assertSame(expected: ['GET'], actual: $this->asked);

		$this->named = true;
		$this->assertNull(actual: $shared->sync(userId: 'anna'));
		$this->assertSame(expected: 'Anna de Vries', actual: $this->name);
		$shared->sync(userId: 'anna');
		$this->assertSame(expected: ['GET', 'GET', 'POST', 'GET'], actual: $this->asked);
	}//end testTheNameGoesAlongOnceAndOnlyToABarThatKnowsIt()

	/**
	 * Without the integration, or without a connected account, nobody is asked.
	 *
	 * @return void
	 */
	public function testNobodyIsAskedWithoutAConnectedAccount(): void {
		$this->values['menu.pinned'] = '["files"]';
		$this->assertNull(actual: $this->services(enabled: false)[1]->sync(userId: 'anna', changed: true));
		unset($this->values['user_name']);
		$this->assertNull(actual: $this->services()[1]->sync(userId: 'anna', changed: true));
		$this->assertSame(expected: [], actual: $this->asked);
	}//end testNobodyIsAskedWithoutAConnectedAccount()
}//end class
