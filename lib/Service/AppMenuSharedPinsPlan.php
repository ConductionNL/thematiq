<?php

/**
 * Decides what the pins should be when they and the bar in OpenProject are brought together.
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

/**
 * Pure rules, without storage or network: the caller hands in the pins here, the bar read from OpenProject
 * and what both sides last agreed on.
 *
 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
 */
class AppMenuSharedPinsPlan {

	/**
	 * Whether the person changed the pins here since both sides agreed.
	 *
	 * @param array<string, mixed> $ctx The sync context.
	 *
	 * @return bool
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function changedHere(array $ctx): bool {
		if (array_key_exists('pins', $ctx['agreed']) === false) {
			return $ctx['pins'] !== [];
		}

		return $ctx['pins'] !== $ctx['agreed']['pins'];
	}//end changedHere()

	/**
	 * The new pins, or null when they did not change.
	 *
	 * @param array<int, string> $stored The pins now.
	 * @param array<int, string> $pins The pins before.
	 *
	 * @return array<int, string>|null
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function changedOrNull(array $stored, array $pins): ?array {
		if ($stored === $pins) {
			return null;
		}

		return $stored;
	}//end changedOrNull()

	/**
	 * The pins as they should be, or null when both sides are as they were agreed.
	 *
	 * @param array<string, mixed> $ctx The sync context.
	 *
	 * @return array<int, string>|null
	 *
	 * @spec openspec/specs/apps-menu-pins/spec.md#requirement-the-pins-and-the-bar-in-openproject-are-the-same
	 */
	public function wanted(array $ctx): ?array {
		if (array_key_exists('pins', $ctx['agreed']) === false) {
			return $this->firstJoin(ctx: $ctx);
		}

		if ($ctx['pins'] !== $ctx['agreed']['pins']) {
			return $ctx['pins'];
		}

		if ($this->barUnchanged(ctx: $ctx) === true) {
			return null;
		}

		return $this->barWithPins(ctx: $ctx);
	}//end wanted()

	/**
	 * The first time: nobody loses an app, and the pins here come first.
	 *
	 * @param array<string, mixed> $ctx The sync context.
	 *
	 * @return array<int, string>|null
	 */
	private function firstJoin(array $ctx): ?array {
		$both = array_values(array_unique(array_merge($ctx['pins'], ($ctx['bar']['apps'] ?? []))));
		if ($both === []) {
			return null;
		}

		return array_slice($both, 0, AppMenuPins::MAX);
	}//end firstJoin()

	/**
	 * Whether the bar in OpenProject is as it was when both sides agreed, or cannot be read.
	 *
	 * @param array<string, mixed> $ctx The sync context.
	 *
	 * @return bool
	 */
	private function barUnchanged(array $ctx): bool {
		return $ctx['bar']['apps'] === null || $ctx['bar']['version'] === ($ctx['agreed']['version'] ?? '');
	}//end barUnchanged()

	/**
	 * OpenProject's bar, with the pins it cannot hold in the places they had.
	 *
	 * @param array<string, mixed> $ctx The sync context.
	 *
	 * @return array<int, string>
	 */
	private function barWithPins(array $ctx): array {
		$wanted = $ctx['bar']['apps'];
		$room = max(0, (AppMenuPins::MAX - count($wanted)));
		foreach ($ctx['pins'] as $place => $key) {
			if ($room > 0 && in_array($key, $ctx['bar']['known'], true) === false) {
				array_splice($wanted, min($place, count($wanted)), 0, [$key]);
				$room--;
			}
		}

		return $wanted;
	}//end barWithPins()
}//end class
