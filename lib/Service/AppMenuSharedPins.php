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
 * The person's name goes along, one way, so both bars show the same one.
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
	 * @param IUserManager|null $users The person's name.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly IAppManager $apps,
		private readonly ContainerInterface $container,
		private readonly AppMenuPins $pins,
		private readonly AppMenuKeys $keys,
		private readonly ITimeFactory $time,
		private readonly ?AppMenuSettings $settings = null,
		private readonly ?IUserManager $users = null,
	) {
	}//end __construct()

	/**
	 * Whether this person has a bar in OpenProject: the integration is on and they connected their account.
	 *
	 * @param string $userId The person.
	 *
	 * @return bool
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function available(string $userId): bool {
		return $this->apps->isEnabledForUser(self::INTEGRATION) === true
			&& (string)$this->config->getUserValue($userId, self::INTEGRATION, 'user_name', '') !== '';
	}//end available()

	/**
	 * Whether the pins are the person's own to share: the administrator leaves them free.
	 *
	 * @return bool
	 */
	private function free(): bool {
		return ($this->settings?->policy()->policyOf(key: 'pinned') ?? AppMenuPolicy::FREE) === AppMenuPolicy::FREE;
	}//end free()

	/**
	 * Send the name the person has here when their bar in OpenProject shows another one. A version of
	 * openproject-thematiq that does not know the name gives none, and gets none.
	 *
	 * @param string $userId The person.
	 * @param array{name: string|null} $bar The bar in OpenProject.
	 *
	 * @return void
	 */
	private function name(string $userId, array $bar): void {
		$name = trim((string)$this->users?->getDisplayName($userId));
		if ($bar['name'] !== null && $name !== '' && mb_substr($name, 0, 255) !== $bar['name']) {
			$this->ask(userId: $userId, change: ['name' => $name]);
		}
	}//end name()

	/**
	 * Make both sides the same. When OpenProject does not answer, nothing changes and the next call tries again.
	 *
	 * @param string $userId The person.
	 * @param bool $changed Whether the person changed the pins just now, which does not wait for the pause.
	 *
	 * @return array<int, string>|null The pins when they came from OpenProject, or null when they are as they were.
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function sync(string $userId, bool $changed = false): ?array {
		$agreed = $this->agreed(userId: $userId);
		if ($this->available(userId: $userId) === false
			|| ($changed === false && ($agreed['retry'] ?? 0) > $this->time->getTime())
		) {
			return null;
		}

		$bar = $this->ask(userId: $userId);
		if ($bar === null) {
			$this->remember(userId: $userId, agreed: array_merge($agreed, ['retry' => ($this->time->getTime() + self::PAUSE)]));
			return null;
		}

		$this->name(userId: $userId, bar: $bar);
		if ($this->free() === false) {
			return null;
		}

		$pins = $this->pins->get(userId: $userId);
		$wanted = $this->wanted(pins: $pins, bar: $bar, agreed: $agreed);
		if ($wanted === null) {
			return null;
		}

		$stored = $pins;
		if ($wanted !== $pins) {
			$stored = $this->pins->save(userId: $userId, keys: $wanted, known: $this->keys->known(userId: $userId));
		}

		// Only a change made here goes out. A bar that came in is left as it is there, also when it holds an app this person does not have here.
		$first = array_key_exists('pins', $agreed) === false;
		if (($first === true && $pins !== []) || ($first === false && $pins !== $agreed['pins'])) {
			$bar = $this->ask(userId: $userId, change: ['apps' => array_values(array_intersect($stored, $bar['known']))]);
			if ($bar === null) {
				return ($stored === $pins ? null : $stored);
			}
		}

		$this->remember(userId: $userId, agreed: ['pins' => $stored, 'version' => $bar['version']]);

		return ($stored === $pins ? null : $stored);
	}//end sync()

	/**
	 * The pins as they should be, or null when both sides are as they were agreed.
	 *
	 * @param array<int, string> $pins The pins here.
	 * @param array{apps: array<int, string>|null, known: array<int, string>, version: string} $bar The bar in OpenProject.
	 * @param array<string, mixed> $agreed What both sides last agreed on.
	 *
	 * @return array<int, string>|null
	 */
	private function wanted(array $pins, array $bar, array $agreed): ?array {
		if (array_key_exists('pins', $agreed) === false) {
			// The first time: nobody loses an app. The pins here come first.
			$both = array_values(array_unique(array_merge($pins, ($bar['apps'] ?? []))));
			return ($both === [] ? null : array_slice($both, 0, AppMenuPins::MAX));
		}

		if ($pins !== $agreed['pins']) {
			return $pins;
		}

		if ($bar['version'] === ($agreed['version'] ?? '') || $bar['apps'] === null) {
			return null;
		}

		// OpenProject's bar, with the pins it cannot hold in the places they had.
		$wanted = $bar['apps'];
		$room = max(0, (AppMenuPins::MAX - count($wanted)));
		foreach ($pins as $place => $key) {
			if ($room > 0 && in_array($key, $bar['known'], true) === false) {
				array_splice($wanted, min($place, count($wanted)), 0, [$key]);
				$room--;
			}
		}

		return $wanted;
	}//end wanted()

	/**
	 * Read the bar in OpenProject, or change it.
	 *
	 * @param string $userId The person.
	 * @param array{apps?: array<int, string>, name?: string}|null $change What to replace, or null to read.
	 *
	 * @return array{apps: array<int, string>|null, known: array<int, string>, version: string, name: string|null}|null Null without a usable answer.
	 */
	private function ask(string $userId, ?array $change = null): ?array {
		try {
			$api = $this->container->get(self::API);
			$params = ($change === null ? [] : ['body' => (string)json_encode($change)]);
			$answer = $api->request($userId, 'thematiq_bar', $params, ($change === null ? 'GET' : 'POST'));
		} catch (Throwable) {
			return null;
		}

		if (is_array($answer) === false || is_array($answer['known'] ?? null) === false) {
			return null;
		}

		$list = static fn (mixed $value): array => array_values(array_filter((array)$value, 'is_string'));

		return [
			'apps' => (is_array($answer['apps'] ?? null) === true ? $list($answer['apps']) : null),
			'known' => $list($answer['known']),
			'version' => (string)($answer['changedAt'] ?? ''),
			'name' => (array_key_exists('name', $answer) === true ? (string)$answer['name'] : null),
		];
	}//end ask()

	/**
	 * What both sides last agreed on.
	 *
	 * @param string $userId The person.
	 *
	 * @return array<string, mixed>
	 */
	private function agreed(string $userId): array {
		$stored = json_decode((string)$this->config->getUserValue($userId, AppIdentity::APP_ID, self::KEY, ''), true);

		return (is_array($stored) === true ? $stored : []);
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
