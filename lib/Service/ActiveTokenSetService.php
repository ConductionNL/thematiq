<?php

/**
 * Thematiq Active Token Set Service.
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
 * @spec openspec/specs/scheduled-switch/spec.md
 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-nextcloud-theme-step-keeps-nextclouds-theme-in-line-with-the-set-req-tqfs-008
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use InvalidArgumentException;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\IConfig;

/**
 * The one write path for the instance-wide token set. The settings dropdown
 * and the scheduled switch job both go through switchTo(), so both run the
 * same isValidTokenSet() check and both leave an audit entry.
 *
 * @spec openspec/specs/scheduled-switch/spec.md
 */
class ActiveTokenSetService {

	/**
	 * The app config key holding the active token set.
	 *
	 * @var string
	 */
	public const CONFIG_KEY = 'token_set';

	/**
	 * The set that is active when none was chosen.
	 *
	 * @var string
	 */
	public const DEFAULT_SET = 'nextcloud';

	/**
	 * The app value that makes Nextcloud's own theme follow every change of set (`1`).
	 *
	 * @var string
	 */
	public const FOLLOWS_KEY = CoreThemingFollow::KEY;

	/**
	 * Constructor.
	 *
	 * @param IConfig $config The config service.
	 * @param TokenSetService $tokenSets Validates that a set exists.
	 * @param ThemingAuditService $auditService Records each switch.
	 * @param CoreThemingFollow|null $follow Applies a new set to Nextcloud's theme while it follows the set.
	 */
	public function __construct(
		private readonly IConfig $config,
		private readonly TokenSetService $tokenSets,
		private readonly ThemingAuditService $auditService,
		private readonly ?CoreThemingFollow $follow = null,
	) {
	}//end __construct()

	/**
	 * The active token set id.
	 *
	 * @return string The id.
	 *
	 * @spec openspec/specs/scheduled-switch/spec.md
	 */
	public function getActive(): string {
		return $this->config->getAppValue(AppIdentity::APP_ID, self::CONFIG_KEY, self::DEFAULT_SET);
	}//end getActive()

	/**
	 * Make a token set the active one and audit the switch.
	 *
	 * @param string $tokenSet The set to activate.
	 * @param string $auditAction The audit action to record.
	 * @param array<string, mixed> $auditContext Extra audit context (for example `actor` and `switchId`).
	 *
	 * @return string The set that was active before.
	 *
	 * @throws \InvalidArgumentException When the set does not exist, or (as a
	 *                                   RestrictedSetNotConfirmedException) is restricted and not confirmed;
	 *                                   nothing is written then.
	 *
	 * @spec openspec/specs/scheduled-switch/spec.md
	 * @spec openspec/specs/token-set-licences/spec.md#requirement-every-path-that-applies-a-set-asks-the-same-gate
	 */
	public function switchTo(string $tokenSet, string $auditAction = 'token_set_changed', array $auditContext = []): string {
		if ($this->tokenSets->isValidTokenSet(tokenSetId: $tokenSet) === false) {
			throw new InvalidArgumentException('Invalid token set');
		}

		$previous = $this->getActive();
		$this->tokenSets->licenceGate()->assertMayApply(tokenSetId: $tokenSet, alreadyApplied: $previous);
		$this->config->setAppValue(AppIdentity::APP_ID, self::CONFIG_KEY, $tokenSet);

		$this->auditService->log(
			action: $auditAction,
			context: array_merge(['old' => $previous, 'new' => $tokenSet], $auditContext)
		);
		$this->follow?->afterSwitch(tokenSet: $tokenSet, auditContext: $auditContext);

		return $previous;
	}//end switchTo()

	/**
	 * Whether Nextcloud's theme follows every change of set.
	 *
	 * @return bool True while it follows.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-settings-page-switches-nextclouds-theme-in-line-with-the-set-req-tqfs-013
	 */
	public function nextcloudFollows(): bool {
		return $this->follow?->follows() === true;
	}//end nextcloudFollows()

	/**
	 * Store whether Nextcloud's theme follows; on applies the active set to it now.
	 *
	 * @param bool $follows Whether Nextcloud's theme follows.
	 *
	 * @return array<int, string> The Nextcloud theming values applied now.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-settings-page-switches-nextclouds-theme-in-line-with-the-set-req-tqfs-013
	 */
	public function setNextcloudFollows(bool $follows): array {
		return ($this->follow?->setFollows(follows: $follows, activeSet: $this->getActive()) ?? []);
	}//end setNextcloudFollows()

	/**
	 * Apply the active set to Nextcloud's theme once, leaving whether it follows as it is.
	 *
	 * @return array<int, string> The Nextcloud theming values applied; none for Nextcloud default.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 */
	public function applyToNextcloud(): array {
		$active = $this->getActive();
		if ($this->follow === null || $active === self::DEFAULT_SET) {
			return [];
		}

		return $this->follow->apply(tokenSet: $active, auditContext: []);
	}//end applyToNextcloud()

	/**
	 * Bring Nextcloud's theme in line with the active set when it follows and the set was written without a switch.
	 *
	 * @return array<int, string> The Nextcloud theming values applied; none when nothing was due.
	 *
	 * @spec openspec/changes/core-theming-catch-up/specs/first-time-setup/spec.md#requirement-a-set-written-into-app-config-reaches-nextclouds-theme
	 */
	public function catchUpNextcloud(): array {
		return ($this->follow?->catchUp(activeSet: $this->getActive()) ?? []);
	}//end catchUpNextcloud()
}//end class
