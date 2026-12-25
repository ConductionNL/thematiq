<?php

/**
 * Action colour contrast check.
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
 * @spec openspec/specs/action-colour/spec.md#requirement-the-text-on-the-action-colour-is-checked
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * The text on the action colour, checked like the text on the primary.
 * Split from ContrastService.
 *
 * @spec openspec/specs/action-colour/spec.md#requirement-the-text-on-the-action-colour-is-checked
 */
final class ContrastActionCheck {

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The service measuring the ratio.
	 */
	public function __construct(
		private readonly ContrastService $contrast,
	) {
	}//end __construct()

	/**
	 * The text on the action colour, checked like the text on the primary.
	 *
	 * The action colour is optional: a set declares `--nldesign-color-action`
	 * (and `--nldesign-color-action-text`) to give the main button a colour of
	 * its own, and each falls back to its primary counterpart. So the pair is
	 * only measured when a set moved a side of it; the primary pair itself is
	 * already measured by ContrastService::check().
	 *
	 * @param array<string, string> $declarations Map of token name => value.
	 *
	 * @return array<array{pair: string, ratio: float|null, threshold: float, level: string, unevaluated?: bool}> Zero or one warning.
	 *
	 * @spec openspec/specs/action-colour/spec.md#requirement-the-text-on-the-action-colour-is-checked
	 */
	public function warnings(array $declarations): array {
		$colours = $this->actionColours(declarations: $declarations);
		if ($colours === null) {
			return [];
		}

		$warning = $this->warning(colours: $colours, page: ($declarations['--nldesign-color-background'] ?? null));
		if ($warning === null) {
			return [];
		}

		return [$warning];
	}//end warnings()

	/**
	 * The warning for the text on the action colour, when it falls short.
	 *
	 * @param array{action: string, text: string} $colours The action colour and its text.
	 * @param string|null $page The page background under a translucent colour.
	 *
	 * @return array<string, mixed>|null The warning, or null.
	 */
	private function warning(array $colours, string|null $page): array|null {
		$ratio = $this->contrast->measure(foreground: $colours['text'], background: $colours['action'], page: $page);

		return $this->contrast->ratioWarning(
			pair: ['fg' => '--nldesign-color-action-text', 'bg' => '--nldesign-color-action', 'threshold' => ContrastService::ROLE_TEXT_THRESHOLD],
			ratio: $ratio
		);
	}//end warning()

	/**
	 * The action colour and its text, each falling back to the primary's, when
	 * both are set and they are not simply the primary pair again.
	 *
	 * @param array<string, string> $declarations The set's declarations.
	 *
	 * @return array{action: string, text: string}|null The colours, or null when there is nothing of its own to check.
	 */
	private function actionColours(array $declarations): array|null {
		$action = $this->firstOf(declarations: $declarations, names: ['--nldesign-color-action', '--nldesign-color-primary']);
		$actionText = $this->firstOf(declarations: $declarations, names: ['--nldesign-color-action-text', '--nldesign-color-primary-text']);

		if ($action === null || $actionText === null) {
			return null;
		}

		$colours = ['action' => $action, 'text' => $actionText];
		if ($this->isPrimaryPair(declarations: $declarations, colours: $colours) === true) {
			return null;
		}

		return $colours;
	}//end actionColours()

	/**
	 * The value of the first token the set declares.
	 *
	 * @param array<string, string> $declarations The set's declarations.
	 * @param array<int, string> $names The tokens, in order of preference.
	 *
	 * @return string|null The value, or null when it declares none of them.
	 */
	private function firstOf(array $declarations, array $names): string|null {
		foreach ($names as $name) {
			$value = ($declarations[$name] ?? null);
			if ($value !== null) {
				return $value;
			}
		}

		return null;
	}//end firstOf()

	/**
	 * Whether the action pair is the primary pair itself, so it is already measured.
	 *
	 * @param array<string, string> $declarations Map of token name => value.
	 * @param array{action: string, text: string} $colours The action colour and the text on it.
	 *
	 * @return bool True when both sides equal their primary counterparts.
	 */
	private function isPrimaryPair(array $declarations, array $colours): bool {
		return $colours['action'] === ($declarations['--nldesign-color-primary'] ?? null)
			&& $colours['text'] === ($declarations['--nldesign-color-primary-text'] ?? null);
	}//end isPrimaryPair()
}//end class
