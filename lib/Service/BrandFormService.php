<?php

/**
 * Thematiq Brand Form Service.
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
 * @spec openspec/specs/simple-brand-form/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use InvalidArgumentException;

/**
 * Derives a complete token set from a primary and a background colour, by the rules in
 * `scripts/mapping/brand-form.json`. `js/lib/brandForm.js` applies the same rules to the same
 * defaults, so the preview shows exactly what is stored.
 *
 * @spec openspec/specs/simple-brand-form/spec.md#requirement-the-derived-set-is-complete
 */
class BrandFormService {

	/**
	 * The rules file, relative to the app root.
	 *
	 * @var string
	 */
	public const RULES = 'scripts/mapping/brand-form.json';

	/**
	 * The defaults layer, relative to the app root.
	 *
	 * @var string
	 */
	public const DEFAULTS = 'css/systems/nldesign/defaults.css';

	/**
	 * Text contrast threshold (WCAG 1.4.3).
	 *
	 * @var float
	 */
	public const TEXT_MIN = 4.5;

	/**
	 * UI component contrast threshold (WCAG 1.4.11).
	 *
	 * @var float
	 */
	public const UI_MIN = 3.0;

	/**
	 * The one input the form may leave out: the main button's own colour.
	 *
	 * @var string
	 */
	private const OPTIONAL_INPUT = 'action';

	/**
	 * Constructor.
	 *
	 * @param ContrastService $contrast The contrast arithmetic.
	 * @param CssParserService $parser Reads the defaults layer.
	 */
	public function __construct(
		private ContrastService $contrast,
		private CssParserService $parser,
	) {
	}//end __construct()

	/**
	 * The rules and the defaults, as the browser preview needs them.
	 *
	 * @param string $appPath The app root.
	 *
	 * @return array{rules: array<string, array<int, mixed>>, defaults: array<string, string>} The inputs of derive().
	 *
	 * @spec openspec/specs/simple-brand-form/spec.md#requirement-the-derived-set-is-complete
	 */
	public function inputs(string $appPath): array {
		$rules = json_decode((string)file_get_contents($appPath . '/' . self::RULES), true);
		$defaults = $this->parser->parseRootBlock(css: (string)file_get_contents($appPath . '/' . self::DEFAULTS));

		return ['rules' => (array)($rules['tokens'] ?? []), 'defaults' => $defaults];
	}//end inputs()

	/**
	 * Derive the set.
	 *
	 * Returns the declarations in rule order, the text colour on primary, and the two ratios
	 * (two decimals).
	 *
	 * @param string $appPath The app root.
	 * @param BrandPalette $palette The primary and background colours, and the main button's own colour or none.
	 *
	 * The declarations, the text on primary and its two ratios, and the text on the action colour with its ratio (null without one).
	 *
	 * @return array{
	 *     declarations: array<string, string>,
	 *     textOnPrimary: string,
	 *     textRatio: float,
	 *     uiRatio: float,
	 *     textOnAction: string|null,
	 *     actionTextRatio: float|null
	 * }
	 *
	 * @throws InvalidArgumentException When a colour is not a hex colour, or a rule resolves to nothing.
	 *
	 * @spec openspec/specs/simple-brand-form/spec.md#requirement-the-derived-set-is-complete
	 * @spec openspec/specs/simple-brand-form/spec.md#requirement-text-on-primary-is-chosen-for-contrast
	 * @spec openspec/specs/simple-brand-form/spec.md#requirement-the-form-may-give-the-main-button-its-own-colour
	 */
	public function derive(string $appPath, BrandPalette $palette): array {
		$inputs = $this->inputs(appPath: $appPath);
		$base = $this->baseColours(palette: $palette);

		return ['declarations' => $this->declarationsFor(inputs: $inputs, base: $base)] + $this->contrastOf(base: $base);
	}//end derive()

	/**
	 * The form's colours, validated: primary, background and, when one was given, the action colour.
	 *
	 * @param BrandPalette $palette The colours as entered.
	 *
	 * @return array<string, string> Input name => lower-case six-digit hex colour.
	 *
	 * @throws InvalidArgumentException When a colour is not a hex colour.
	 */
	private function baseColours(BrandPalette $palette): array {
		$base = ['primary' => $this->hex(value: $palette->base->primary), 'background' => $this->hex(value: $palette->base->background)];
		if ($palette->action !== null && $palette->action !== '') {
			$base[self::OPTIONAL_INPUT] = $this->hex(value: $palette->action);
		}

		return $base;
	}//end baseColours()

	/**
	 * Apply every rule in order; a rule that reads the action colour is left out when the form gave none.
	 *
	 * @param array{rules: array<string, mixed>, defaults: array<string, string>} $inputs The rules and the defaults layer.
	 * @param array<string, string> $base The validated colours.
	 *
	 * @return array<string, string> The declarations, in rule order.
	 *
	 * @throws InvalidArgumentException When a rule resolves to nothing.
	 */
	private function declarationsFor(array $inputs, array $base): array {
		$declarations = [];
		foreach ($inputs['rules'] as $token => $rule) {
			if (($rule[1] ?? null) === self::OPTIONAL_INPUT && isset($base[self::OPTIONAL_INPUT]) === false) {
				continue;
			}

			$value = $this->apply(rule: (array)$rule, known: array_merge($base, $declarations), defaults: $inputs['defaults'], token: $token);
			if ($value === '') {
				throw new InvalidArgumentException('No value for ' . $token);
			}

			$declarations[$token] = $value;
		}

		return $declarations;
	}//end declarationsFor()

	/**
	 * The text on primary and its two ratios, and the text on the action colour with its ratio (null without one).
	 *
	 * @param array<string, string> $base The validated colours.
	 *
	 * @return array{textOnPrimary: string, textRatio: float, uiRatio: float, textOnAction: string|null, actionTextRatio: float|null}
	 */
	private function contrastOf(array $base): array {
		$onPrimary = $this->onColor(background: $base['primary']);

		return [
			'textOnPrimary' => $onPrimary,
			'textRatio' => $this->ratio(first: $base['primary'], second: $onPrimary),
			'uiRatio' => $this->ratio(first: $base['primary'], second: $base['background']),
		] + $this->actionContrast(base: $base);
	}//end contrastOf()

	/**
	 * The text on the action colour and its ratio, both null without an action colour.
	 *
	 * @param array<string, string> $base The validated colours.
	 *
	 * @return array{textOnAction: string|null, actionTextRatio: float|null}
	 */
	private function actionContrast(array $base): array {
		if (isset($base[self::OPTIONAL_INPUT]) === false) {
			return ['textOnAction' => null, 'actionTextRatio' => null];
		}

		$onAction = $this->onColor(background: $base[self::OPTIONAL_INPUT]);

		return ['textOnAction' => $onAction, 'actionTextRatio' => $this->ratio(first: $base[self::OPTIONAL_INPUT], second: $onAction)];
	}//end actionContrast()

	/**
	 * Apply one rule.
	 *
	 * @param array<int, mixed> $rule `[op, ...operands]`.
	 * @param array<string, string> $known `primary`, `background` and the tokens derived so far.
	 * @param array<string, string> $defaults The defaults layer.
	 * @param string $token The token being derived.
	 *
	 * @return string The value, or '' when the rule resolves to nothing.
	 */
	private function apply(array $rule, array $known, array $defaults, string $token): string {
		$first = (string)($known[(string)($rule[1] ?? '')] ?? '');

		return match ((string)($rule[0] ?? '')) {
			'from' => $first,
			'onColor' => $this->onColor(background: $first),
			'darken' => (new ColourBlend(contrast: $this->contrast))->darken(value: $first, fraction: (float)($rule[2] ?? 0)),
			'mix' => (new ColourBlend(contrast: $this->contrast))->mix(
				value: $first,
				with: ['colour' => (string)($known[(string)($rule[2] ?? '')] ?? ''), 'weight' => (float)($rule[3] ?? 1)],
			),
			'legible' => $this->legible(value: $first, background: $known['background'], fallback: (string)($defaults[$token] ?? '')),
			default => (string)($defaults[$token] ?? ''),
		};
	}//end apply()

	/**
	 * A validated, lower-case six-digit hex colour.
	 *
	 * @param string $value The input.
	 *
	 * @return string The colour.
	 *
	 * @throws InvalidArgumentException When it is not `#rgb` or `#rrggbb`.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - ColourBlend holds the pure colour maths.
	 */
	private function hex(string $value): string {
		$value = strtolower(trim($value));
		if (preg_match('/^#([0-9a-f]{3}|[0-9a-f]{6})$/', $value) !== 1) {
			throw new InvalidArgumentException('Not a hex colour: ' . $value);
		}

		$rgb = (array)$this->contrast->parseColor(value: $value);

		return ColourBlend::toHex(rgb: [(int)$rgb[0], (int)$rgb[1], (int)$rgb[2]]);
	}//end hex()

	/**
	 * Black or white, whichever contrasts better with the background; white on a tie.
	 * Mirrors `onColor()` in `js/lib/tokenConverter.js`.
	 *
	 * @param string $background The background.
	 *
	 * @return string `#ffffff` or `#000000`.
	 */
	private function onColor(string $background): string {
		if ($this->ratio(first: $background, second: '#ffffff') >= $this->ratio(first: $background, second: '#000000')) {
			return '#ffffff';
		}

		return '#000000';
	}//end onColor()

	/**
	 * The value when it reaches 4.5:1 on the background, else the fallback.
	 *
	 * @param string $value The candidate.
	 * @param string $background The background.
	 * @param string $fallback The defaults value.
	 *
	 * @return string The legible value.
	 */
	private function legible(string $value, string $background, string $fallback): string {
		if ($this->ratio(first: $value, second: $background) >= self::TEXT_MIN) {
			return $value;
		}

		return $fallback;
	}//end legible()

	/**
	 * The contrast ratio of two colours, rounded to two decimals.
	 *
	 * @param string $first One colour.
	 * @param string $second The other.
	 *
	 * @return float The ratio, 1.0 when either is not a colour.
	 */
	private function ratio(string $first, string $second): float {
		$one = $this->contrast->parseColor(value: $first);
		$two = $this->contrast->parseColor(value: $second);
		if ($one === null || $two === null) {
			return 1.0;
		}

		return round($this->contrast->ratio(first: $one, second: $two), 2);
	}//end ratio()
}//end class
