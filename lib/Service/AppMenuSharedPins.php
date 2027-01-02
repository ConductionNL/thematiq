<?php

/**
 * Keeps a person's pinned apps and their bar in OpenProject the same.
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
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\App\IAppManager;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use OCP\IUserManager;
use Psr\Container\ContainerInterface;
use Throwable;

/**
 * An OpenProject with openproject-thematiq has the same bar and offers it at `/api/v3/thematiq_bar`. This
 * service asks for it with the token the person gave the OpenProject integration, so it works only for a
 * person who connected that account, and it reads and writes only that person's bar.
 *
 * What both sides last agreed on is kept as a user value. Whichever side differs from it was changed:
 * pins changed here go to OpenProject, a bar changed there comes back. When both changed, the pins here win.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
 */
class AppMenuSharedPins {

	/**
	 * The user value: `{pins, version, retry}`.
	 *
	 * @var string
	 */
	public const KEY = 'menu.pinned_shared';

	/**
	 * How long a page load leaves an OpenProject alone that did not answer, in seconds.
	 *
	 * @var int
	 */
	public const PAUSE = 900;

	/**
	 * The integration's app id.
	 *
	 * @var string
	 */
	private const INTEGRATION = 'integration_openproject';

	/**
	 * The integration's service. A name and not a `use`, because the app may be absent.
	 *
	 * @var string
	 */
	private const API = 'OCA\OpenProject\Service\OpenProjectAPIService';

	/**
	 * Constructor.
	 *
	 * @param IConfig $config Reads and writes the user values.
	 * @param IAppManager $apps Whether the integration is enabled.
	 * @param ContainerInterface $container Resolves the integration's service.
	 * @param AppMenuPins $pins The person's pins.
	 * @param AppMenuKeys $keys The entries the person can see.
	 * @param ITimeFactory $time The clock.
	 * @param AppMenuSettings|null $settings The personal policy of the pins.
	 * @param AppMenuSharedPinsPlan $plan What the pins should be.
	 * @param IUserManager|null $users Reads the person's display name for the bar in OpenProject.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly IAppManager $apps,
		private readonly ContainerInterface $container,
		private readonly AppMenuPins $pins,
		private readonly AppMenuKeys $keys,
		private readonly ITimeFactory $time,
		private readonly ?AppMenuSettings $settings = null,
		private readonly AppMenuSharedPinsPlan $plan = new AppMenuSharedPinsPlan(),
		private readonly ?IUserManager $users = null,
	) {
	}//end __construct()

	/**
	 * Whether this person has a bar in OpenProject to share: the integration is on, they connected their
	 * account, and the administrator leaves the pins to them.
	 *
	 * @param string $userId The person.
	 *
	 * @return bool
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function available(string $userId): bool {
		return $this->connected(userId: $userId)
			&& ($this->settings?->policy()->policyOf(key: 'pinned') ?? AppMenuPolicy::FREE) === AppMenuPolicy::FREE;
	}//end available()

	/**
	 * Whether the integration is on and this person connected their account, whatever the pin policy says.
	 *
	 * @param string $userId The person.
	 *
	 * @return bool
	 */
	private function connected(string $userId): bool {
		return $this->apps->isEnabledForUser(self::INTEGRATION) === true
			&& (string)$this->config->getUserValue($userId, self::INTEGRATION, 'user_name', '') !== '';
	}//end connected()

	/**
	 * Make both sides the same. When OpenProject does not answer, nothing changes and the next call tries again.
	 *
	 * @param string $userId The person.
	 *
	 * @return array<int, string>|null The pins when they came from OpenProject, or null when they are as they were.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function sync(string $userId): ?array {
		return $this->run(userId: $userId, pauseLimit: $this->time->getTime());
	}//end sync()

	/**
	 * Make both sides the same right after the person changed the pins, which does not wait for the pause.
	 *
	 * @param string $userId The person.
	 *
	 * @return array<int, string>|null The pins when they came from OpenProject, or null when they are as they were.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function syncNow(string $userId): ?array {
		return $this->run(userId: $userId, pauseLimit: PHP_INT_MAX);
	}//end syncNow()

	/**
	 * Run one sync.
	 *
	 * @param string $userId The person.
	 * @param int $pauseLimit A pause that ends after this moment still holds the call back.
	 *
	 * @return array<int, string>|null The new pins, or null when they are as they were.
	 */
	private function run(string $userId, int $pauseLimit): ?array {
		$agreed = $this->agreed(userId: $userId);
		if ($this->connected(userId: $userId) === false || ($agreed['retry'] ?? 0) > $pauseLimit) {
			return null;
		}

		$bar = $this->ask(userId: $userId);
		if ($bar === null) {
			$this->remember(userId: $userId, agreed: array_merge($agreed, ['retry' => ($this->time->getTime() + self::PAUSE)]));
			return null;
		}

		return $this->nameThenSettle(userId: $userId, bar: $bar, agreed: $agreed);
	}//end run()

	/**
	 * Send the name, which goes whatever the pin policy is, then settle the pins when the policy leaves them free.
	 *
	 * @param string $userId The person.
	 * @param array<string, mixed> $bar The bar just read.
	 * @param array<string, mixed> $agreed What both sides last agreed on.
	 *
	 * @return array<int, string>|null The new pins, or null when they are as they were.
	 */
	private function nameThenSettle(string $userId, array $bar, array $agreed): ?array {
		$this->name(userId: $userId, bar: $bar);
		if ($this->available(userId: $userId) === false) {
			return null;
		}

		return $this->settle(ctx: ['user' => $userId, 'pins' => $this->pins->get(userId: $userId), 'bar' => $bar, 'agreed' => $agreed]);
	}//end nameThenSettle()

	/**
	 * Send the person's display name to the bar in OpenProject when the bar shows another one. Only a bar
	 * that has a `name` key gets it, an empty name is not sent, and nothing changes in Nextcloud.
	 *
	 * @param string $userId The person.
	 * @param array{apps: array<int, string>|null, known: array<int, string>, version: string, name: string|null} $bar The bar just read.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/app-menu-pins-shared-bar/specs/apps-menu-pins/spec.md#requirement-the-bar-in-openproject-shows-the-persons-name-here
	 */
	private function name(string $userId, array $bar): void {
		$name = $this->displayName(userId: $userId);
		if ($bar['name'] === null || $name === '' || $name === $bar['name']) {
			return;
		}

		$this->ask(userId: $userId, change: ['name' => $name]);
	}//end name()

	/**
	 * The person's trimmed display name, cut to 255 characters, or '' when there is none.
	 *
	 * @param string $userId The person.
	 *
	 * @return string
	 */
	private function displayName(string $userId): string {
		$user = $this->users?->get($userId);
		if ($user === null) {
			return '';
		}

		return mb_substr(trim($user->getDisplayName()), 0, 255);
	}//end displayName()

	/**
	 * Bring the pins to what both sides want, and send them when the person changed them here.
	 *
	 * @param array<string, mixed> $ctx The person (`user`), the pins here (`pins`), the bar read (`bar`) and what was agreed (`agreed`).
	 *
	 * @return array<int, string>|null The new pins, or null when they are as they were.
	 */
	private function settle(array $ctx): ?array {
		$wanted = $this->plan->wanted(ctx: $ctx);
		if ($wanted === null) {
			return null;
		}

		$ctx['stored'] = $this->store(ctx: $ctx, wanted: $wanted);
		$sent = $this->send(ctx: $ctx);
		if ($sent !== null) {
			$this->remember(userId: $ctx['user'], agreed: ['pins' => $ctx['stored'], 'version' => $sent['version']]);
		}

		return $this->plan->changedOrNull(stored: $ctx['stored'], pins: $ctx['pins']);
	}//end settle()

	/**
	 * Save the wanted pins when they differ from the pins here.
	 *
	 * @param array<string, mixed> $ctx The sync context.
	 * @param array<int, string> $wanted The pins wanted.
	 *
	 * @return array<int, string> The pins now.
	 */
	private function store(array $ctx, array $wanted): array {
		if ($wanted === $ctx['pins']) {
			return $ctx['pins'];
		}

		return $this->pins->save(userId: $ctx['user'], keys: $wanted, known: $this->keys->known(userId: $ctx['user']));
	}//end store()

	/**
	 * Send the pins when the person changed them here. A bar that came in is left as it is there.
	 *
	 * @param array<string, mixed> $ctx The sync context with the pins now (`stored`).
	 *
	 * @return array{apps: array<int, string>|null, known: array<int, string>, version: string, name: string|null}|null The bar to agree on, or null.
	 */
	private function send(array $ctx): ?array {
		if ($this->plan->changedHere(ctx: $ctx) === false) {
			return $ctx['bar'];
		}

		$apps = array_values(array_intersect($ctx['stored'], $ctx['bar']['known']));

		return $this->ask(userId: $ctx['user'], change: ['apps' => $apps]);
	}//end send()

	/**
	 * Read the bar in OpenProject, or change it.
	 *
	 * @param string $userId The person.
	 * @param array<string, mixed>|null $change The body to send (`apps` and/or `name`), or null to read.
	 *
	 * @return array{apps: array<int, string>|null, known: array<int, string>, version: string, name: string|null}|null Null without a usable answer.
	 */
	private function ask(string $userId, ?array $change = null): ?array {
		try {
			$answer = $this->request(userId: $userId, change: $change);
		} catch (Throwable) {
			return null;
		}

		return $this->barOf(answer: $answer);
	}//end ask()

	/**
	 * Call the integration: read the bar, or send it a change.
	 *
	 * @param string $userId The person.
	 * @param array<string, mixed>|null $change The body to send, or null to read.
	 *
	 * @return mixed The integration's answer.
	 */
	private function request(string $userId, ?array $change): mixed {
		$api = $this->container->get(self::API);
		if ($change === null) {
			return $api->request($userId, 'thematiq_bar', [], 'GET');
		}

		return $api->request($userId, 'thematiq_bar', ['body' => (string)json_encode($change)], 'POST');
	}//end request()

	/**
	 * The bar in an answer of the integration.
	 *
	 * @param mixed $answer The answer.
	 *
	 * @return array{apps: array<int, string>|null, known: array<int, string>, version: string, name: string|null}|null Null without a usable answer.
	 */
	private function barOf(mixed $answer): ?array {
		if (is_array($answer) === false || is_array($answer['known'] ?? null) === false) {
			return null;
		}

		return [
			'apps' => $this->listOrNull(value: $answer['apps'] ?? null),
			'known' => $this->strings(value: $answer['known']),
			'version' => (string)($answer['changedAt'] ?? ''),
			'name' => $this->nameOf(answer: $answer),
		];
	}//end barOf()

	/**
	 * The name the bar shows, '' when it shows none, or null when the answer has no `name` key (an older plugin).
	 *
	 * @param array<string, mixed> $answer The answer.
	 *
	 * @return string|null
	 */
	private function nameOf(array $answer): ?string {
		if (array_key_exists('name', $answer) === false) {
			return null;
		}

		return (string)($answer['name'] ?? '');
	}//end nameOf()

	/**
	 * The strings of a list, or null when it is no list.
	 *
	 * @param mixed $value The value.
	 *
	 * @return array<int, string>|null
	 */
	private function listOrNull(mixed $value): ?array {
		if (is_array($value) === false) {
			return null;
		}

		return $this->strings(value: $value);
	}//end listOrNull()

	/**
	 * The strings among the values.
	 *
	 * @param mixed $value The values.
	 *
	 * @return array<int, string>
	 */
	private function strings(mixed $value): array {
		return array_values(array_filter((array)$value, 'is_string'));
	}//end strings()

	/**
	 * What both sides last agreed on.
	 *
	 * @param string $userId The person.
	 *
	 * @return array<string, mixed>
	 */
	private function agreed(string $userId): array {
		$stored = json_decode((string)$this->config->getUserValue($userId, AppIdentity::APP_ID, self::KEY, ''), true);

		if (is_array($stored) === false) {
			return [];
		}

		return $stored;
	}//end agreed()

	/**
	 * Keep what both sides agreed on.
	 *
	 * @param string $userId The person.
	 * @param array<string, mixed> $agreed The value.
	 *
	 * @return void
	 */
	private function remember(string $userId, array $agreed): void {
		$this->config->setUserValue($userId, AppIdentity::APP_ID, self::KEY, (string)json_encode($agreed));
	}//end remember()
}//end class
