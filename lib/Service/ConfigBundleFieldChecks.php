<?php

/**
 * Shape checks on the plain fields of a configuration bundle.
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
 * @spec openspec/specs/config-portability/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Shape checks on the plain fields of a configuration bundle. It holds no
 * state and touches no storage.
 *
 * @spec openspec/specs/config-portability/spec.md
 */
final class ConfigBundleFieldChecks {
	/**
	 * The values of some `config` toggles, false where absent.
	 *
	 * @param array<string, mixed> $config The decoded `config` object.
	 * @param array<int, string> $flags The toggle names, in validation order.
	 *
	 * @return array<string, mixed> Toggle name to its raw value.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function flagValues(array $config, array $flags): array {
		$values = [];
		foreach ($flags as $flag) {
			$values[$flag] = ($config[$flag] ?? false);
		}

		return $values;
	}//end flagValues()

	/**
	 * Validate `config` toggles: each must be a boolean.
	 *
	 * @param array<string, mixed> $values Toggle name to its raw value.
	 * @param array<int, array<string, mixed>> $errors Accumulator, appended to on failure.
	 *
	 * @return array<string, bool> Toggle name to its value; a toggle that is not a boolean is off.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function validateConfigFlags(array $values, array &$errors): array {
		$resolved = [];
		foreach ($values as $flag => $value) {
			if (is_bool($value) === false) {
				$errors[] = ['section' => 'config', 'message' => '"config.' . $flag . '" must be a boolean.'];
			}

			$resolved[$flag] = ($value === true);
		}

		return $resolved;
	}//end validateConfigFlags()

	/**
	 * Validate the `config.disabledApps` shape: a list of strings.
	 *
	 * @param array<string, mixed> $config The decoded `config` object.
	 * @param array<int, array<string, mixed>> $errors Accumulator, appended to on failure.
	 *
	 * @return string[] The validated exclusion list (empty on failure).
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function validateDisabledApps(array $config, array &$errors): array {
		$disabledApps = ($config['disabledApps'] ?? []);
		if (is_array($disabledApps) === false) {
			$errors[] = ['section' => 'config', 'message' => '"config.disabledApps" must be a list of strings.'];

			return [];
		}

		foreach ($disabledApps as $appId) {
			if (is_string($appId) === false) {
				$errors[] = ['section' => 'config', 'message' => '"config.disabledApps" must be a list of strings.'];

				return [];
			}
		}

		return array_values($disabledApps);
	}//end validateDisabledApps()

	/**
	 * Split parsed override declarations into editable tokens and skipped names.
	 *
	 * @param array<string, string> $parsed The parsed declarations.
	 *
	 * @return array{0: array<string, string>, 1: string[]} The editable tokens, then the skipped names.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - TokenRegistry uses static methods by design
	 */
	public function splitEditable(array $parsed): array {
		$tokens = [];
		$skipped = [];
		foreach ($parsed as $name => $value) {
			if (TokenRegistry::isEditable(tokenName: $name) === false) {
				$skipped[] = $name;
				continue;
			}

			$tokens[$name] = $value;
		}

		return [$tokens, $skipped];
	}//end splitEditable()

	/**
	 * The bundle's footer fields as strings, empty when absent.
	 *
	 * @param array<string, mixed> $footer The `emailFooter` section.
	 *
	 * @return array{orgName: string, accessibilityUrl: string, privacyUrl: string} The footer config.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 */
	public function footerValues(array $footer): array {
		return [
			'orgName' => (string)($footer['orgName'] ?? ''),
			'accessibilityUrl' => (string)($footer['accessibilityUrl'] ?? ''),
			'privacyUrl' => (string)($footer['privacyUrl'] ?? ''),
		];
	}//end footerValues()
}//end class
