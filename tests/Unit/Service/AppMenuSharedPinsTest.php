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
use OCA\Thematiq\Service\AppMenuPolicy;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\AppMenuSharedPins;
use OCP\App\IAppManager;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use OCP\IUser;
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
	 * Whether this OpenProject has a place for the fleet apps (an older plugin has none).
	 *
	 * @var bool
	 */
	private bool $takesOffered = false;

	/**
	 * The name the bar in OpenProject shows, null when it shows none.
	 *
	 * @var string|null
	 */
	private ?string $barName = null;

	/**
	 * Whether this OpenProject plugin knows names, so its answer has a `name` key.
	 *
	 * @var bool
	 */
	private bool $knowsNames = false;

	/**
	 * The fleet apps Anna can open here.
	 *
	 * @var array<int, array{app: string, name: string, path: string}>
	 */
	private array $offeredHere = [];

	/**
	 * The offered lists OpenProject received.
	 *
	 * @var array<int, array<int, array<string, string>>>
	 */
	private array $received = [];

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

		$body = [];
		if ($method === 'POST') {
			$body = json_decode($params['body'], true);
		}

		if (array_key_exists('offered', $body) === true) {
			$this->received[] = $body['offered'];
		}

		if (array_key_exists('apps', $body) === true) {
			$this->change(bar: $body['apps']);
		}

		if (array_key_exists('name', $body) === true && $this->knowsNames === true) {
			$this->barName = $body['name'];
		}

		$changedAt = null;
		if ($this->bar !== null) {
			$changedAt = 'v'.$this->version;
		}

		$answer = [
			'apps' => $this->bar,
			'known' => ['files', 'mail', 'calendar', 'deck', 'talk', 'notes', 'photos'],
			'changedAt' => $changedAt,
		];
		if ($this->takesOffered === true) {
			$answer['offered'] = null;
		}

		if ($this->knowsNames === true) {
			$answer['name'] = $this->barName;
		}

		return $answer;
	}//end answer()

	/**
	 * Anna changes her bar in OpenProject.
	 *
	 * @param array<int, string> $bar The apps.
	 *
	 * @return void
	 */
	private function change(array $bar): void {
		if ($bar !== $this->bar) {
			$this->version++;
		}

		$this->bar = $bar;
	}//end change()

	/**
	 * The pins and the service.
	 *
	 * @param bool $enabled Whether the integration is enabled.
	 * @param bool $fixedPins Whether the administrator fixes the pins.
	 * @param string|null $display The display name Nextcloud knows for Anna, null for no user manager.
	 *
	 * @return array{AppMenuPins, AppMenuSharedPins}
	 */
	private function services(bool $enabled = true, bool $fixedPins = false, ?string $display = null): array {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getUserValue')->willReturnCallback(
			fn (string $user, string $app, string $key, $default = '') => ($this->values[$key] ?? $default)
		);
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
				/**
				 * @param AppMenuSharedPinsTest $test The test that answers.
				 */
				public function __construct(private readonly AppMenuSharedPinsTest $test) {
				}

				/**
				 * The integration's request.
				 *
				 * @param string $userId The person.
				 * @param string $endPoint The end point.
				 * @param array<string, mixed> $params The parameters.
				 * @param string $method The HTTP method.
				 *
				 * @return array<string, mixed> The answer.
				 */
				public function request(string $userId, string $endPoint, array $params = [], string $method = 'GET'): array {
					return $this->test->answer(method: $method, params: $params);
				}
			}
		);
		$keys = $this->createMock(type: AppMenuKeys::class);
		$keys->method('known')->willReturn(['files', 'mail', 'calendar', 'deck', 'talk', 'notes', 'dashboard']);
		$keys->method('offered')->willReturnCallback(fn (): array => $this->offeredHere);
		$time = $this->createMock(type: ITimeFactory::class);
		$time->method('getTime')->willReturnCallback(fn (): int => $this->now);
		$pins = new AppMenuPins(config: $config);

		$settings = null;
		if ($fixedPins === true) {
			$policyConfig = $this->createMock(type: IConfig::class);
			$policyConfig->method('getAppValue')->willReturn('{"pinned":"fixed"}');
			$settings = $this->createMock(type: AppMenuSettings::class);
			$settings->method('policy')->willReturn(new AppMenuPolicy(config: $policyConfig));
		}

		$users = null;
		if ($display !== null) {
			$user = $this->createMock(type: IUser::class);
			$user->method('getDisplayName')->willReturn($display);
			$users = $this->createMock(type: IUserManager::class);
			$users->method('get')->willReturn($user);
		}

		$shared = new AppMenuSharedPins(
			config: $config,
			apps: $apps,
			container: $container,
			pins: $pins,
			keys: $keys,
			time: $time,
			settings: $settings,
			users: $users,
		);

		return [$pins, $shared];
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
		$this->assertNull(actual: $shared->syncNow(userId: 'anna'));
		$this->assertSame(expected: ['mail', 'files'], actual: $this->bar);

		$pins->save(userId: 'anna', keys: [], known: self::KNOWN);
		$shared->syncNow(userId: 'anna');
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
		$this->assertNull(actual: $shared->syncNow(userId: 'anna'));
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
	 * Without the integration, or without a connected account, nobody is asked.
	 *
	 * @return void
	 */
	public function testNobodyIsAskedWithoutAConnectedAccount(): void {
		$this->values['menu.pinned'] = '["files"]';
		$this->assertNull(actual: $this->services(enabled: false)[1]->syncNow(userId: 'anna'));
		unset($this->values['user_name']);
		$this->assertNull(actual: $this->services()[1]->syncNow(userId: 'anna'));
		$this->assertSame(expected: [], actual: $this->asked);
	}//end testNobodyIsAskedWithoutAConnectedAccount()

	/**
	 * Scenario: Pipelinq for a person who has it. The list goes out with the apps and their names.
	 *
	 * @return void
	 */
	public function testTheFleetAppsAPersonCanOpenAreSent(): void {
		[, $shared] = $this->services();
		$this->takesOffered = true;
		$this->offeredHere = [
			['app' => 'pipelinq', 'name' => 'Pipelinq', 'path' => '/apps/pipelinq/'],
			['app' => 'dossiq', 'name' => 'Dossiq', 'path' => '/apps/dossiq/'],
		];

		$shared->sync(userId: 'anna');

		$this->assertSame(expected: [$this->offeredHere], actual: $this->received);
		$this->assertSame(expected: ['GET', 'POST'], actual: $this->asked);
	}//end testTheFleetAppsAPersonCanOpenAreSent()

	/**
	 * Scenario: An app restricted to another group. The list Bob sends holds only what he can open.
	 *
	 * @return void
	 */
	public function testAnAppThePersonCannotOpenIsNotInTheList(): void {
		[, $shared] = $this->services();
		$this->takesOffered = true;
		$this->offeredHere = [['app' => 'dossiq', 'name' => 'Dossiq', 'path' => '/apps/dossiq/']];

		$shared->sync(userId: 'bob');

		$this->assertSame(expected: [['dossiq']], actual: array_map(static fn (array $list): array => array_column($list, 'app'), $this->received));
	}//end testAnAppThePersonCannotOpenIsNotInTheList()

	/**
	 * Scenario: Nothing changed. The same list is not sent again, a changed one is.
	 *
	 * @return void
	 */
	public function testTheSameListIsNotSentTwice(): void {
		[, $shared] = $this->services();
		$this->takesOffered = true;
		$this->offeredHere = [['app' => 'pipelinq', 'name' => 'Pipelinq', 'path' => '/apps/pipelinq/']];

		$shared->sync(userId: 'anna');
		$shared->sync(userId: 'anna');
		$this->assertCount(expectedCount: 1, haystack: $this->received);

		$this->offeredHere = [];
		$shared->sync(userId: 'anna');
		$this->assertSame(expected: [[]], actual: array_slice($this->received, 1));
	}//end testTheSameListIsNotSentTwice()

	/**
	 * An OpenProject whose answer has no `offered` is sent nothing.
	 *
	 * @return void
	 */
	public function testNothingIsSentToAnOpenProjectWithoutAPlaceForIt(): void {
		[, $shared] = $this->services();
		$this->offeredHere = [['app' => 'pipelinq', 'name' => 'Pipelinq', 'path' => '/apps/pipelinq/']];

		$shared->sync(userId: 'anna');

		$this->assertSame(expected: [], actual: $this->received);
		$this->assertSame(expected: ['GET'], actual: $this->asked);
	}//end testNothingIsSentToAnOpenProjectWithoutAPlaceForIt()

	/**
	 * The fleet apps go out also when the administrator fixes the pins, and the pins stay out of it.
	 *
	 * @return void
	 */
	public function testTheFleetAppsAreSentUnderAFixedPinPolicy(): void {
		[, $shared] = $this->services(fixedPins: true);
		$this->takesOffered = true;
		$this->offeredHere = [['app' => 'pipelinq', 'name' => 'Pipelinq', 'path' => '/apps/pipelinq/']];

		$this->assertNull(actual: $shared->sync(userId: 'anna'));

		$this->assertCount(expectedCount: 1, haystack: $this->received);
		$this->assertNull(actual: $this->bar);
	}//end testTheFleetAppsAreSentUnderAFixedPinPolicy()

	/**
	 * A failed send is tried again on the next page, and the pins sent in between keep the list's mark.
	 *
	 * @return void
	 */
	public function testTheListMarkSurvivesAPinSync(): void {
		[$pins, $shared] = $this->services();
		$this->takesOffered = true;
		$this->offeredHere = [['app' => 'pipelinq', 'name' => 'Pipelinq', 'path' => '/apps/pipelinq/']];
		$shared->sync(userId: 'anna');

		$pins->save(userId: 'anna', keys: ['files'], known: self::KNOWN);
		$shared->syncNow(userId: 'anna');
		$shared->sync(userId: 'anna');

		$this->assertCount(expectedCount: 1, haystack: $this->received);
	}//end testTheListMarkSurvivesAPinSync()

	/**
	 * The name goes to a bar that shows another one, once: a later page finds the same name there.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md#requirement-the-bar-in-openproject-shows-the-persons-name-here
	 */
	public function testTheNameOfAPersonIsSentOnce(): void {
		$this->knowsNames = true;
		[, $shared] = $this->services(display: '  Anna de Vries ');
		$this->change(bar: ['files']);
		$this->asked = [];

		$shared->sync(userId: 'anna');
		$shared->sync(userId: 'anna');

		$this->assertSame(expected: 'Anna de Vries', actual: $this->barName);
		$this->assertSame(expected: ['GET', 'POST', 'GET'], actual: $this->asked);
	}//end testTheNameOfAPersonIsSentOnce()

	/**
	 * An OpenProject whose answer has no `name` key, and a person without a display name, get no name.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md#requirement-the-bar-in-openproject-shows-the-persons-name-here
	 */
	public function testNoNameGoesToAnOlderPluginOrWhenEmpty(): void {
		$this->change(bar: ['files']);
		$this->asked = [];
		$this->services(display: 'Anna de Vries')[1]->sync(userId: 'anna');
		$this->assertSame(expected: ['GET'], actual: $this->asked);
		$this->assertNull(actual: $this->barName);

		$this->knowsNames = true;
		$this->asked = [];
		$this->services(display: '   ')[1]->sync(userId: 'anna');
		$this->assertSame(expected: ['GET'], actual: $this->asked);
		$this->assertNull(actual: $this->barName);
	}//end testNoNameGoesToAnOlderPluginOrWhenEmpty()

	/**
	 * The name is cut to 255 characters, and goes also when the administrator fixed the pins.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md#requirement-the-bar-in-openproject-shows-the-persons-name-here
	 */
	public function testTheNameIsCutAndGoesAlsoWithFixedPins(): void {
		$this->knowsNames = true;
		$this->change(bar: ['files']);
		$this->asked = [];
		[, $shared] = $this->services(fixedPins: true, display: str_repeat('a', 300));

		$this->assertNull(actual: $shared->sync(userId: 'anna'));

		$this->assertSame(expected: str_repeat('a', 255), actual: $this->barName);
		$this->assertSame(expected: ['GET', 'POST'], actual: $this->asked);
		$this->assertSame(expected: ['files'], actual: $this->bar);
	}//end testTheNameIsCutAndGoesAlsoWithFixedPins()
}//end class
