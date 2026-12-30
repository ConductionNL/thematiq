<?php

/**
 * Thematiq Login Grid Validator.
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
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

/**
 * Checks a login grid an administrator saves, before it is stored, and names
 * every field it refuses (`widgets[2].props.links[0].url: address`). The
 * resolver ({@see LoginGrid}) would drop the same things silently on the
 * page; the editor needs to say which field to fix.
 *
 * Refused: a grid that is not `{formSide?, widgets}`, more than
 * {@see LoginGrid::MAX_WIDGETS} widgets, an unknown widget type, a place off
 * the grid, a value that is not a string or a language map of strings, a text
 * too long, an address that may not be linked, an image source that is not a
 * web address or a path here, and a widget with nothing to show.
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */
final class LoginGridValidator {

	/**
	 * The props that hold an address to link, by name.
	 *
	 * @var list<string>
	 */
	private const LINK_KEYS = ['url', 'link'];

	/**
	 * The refused fields of a grid; empty when it may be stored.
	 *
	 * @param mixed $grid The grid as sent.
	 *
	 * @return list<array{path: string, reason: string}> The refusals.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGrid holds the grid's pure rules.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function errors(mixed $grid): array {
		if (is_array($grid) === false) {
			return [['path' => 'grid', 'reason' => 'shape']];
		}

		return array_merge(self::sideErrors(grid: $grid), self::listErrors(widgets: ($grid['widgets'] ?? null)));
	}//end errors()

	/**
	 * The error for a form side that is not one of the known sides.
	 *
	 * @param array<array-key, mixed> $grid The grid.
	 *
	 * @return array<int, array{path: string, reason: string}> The errors.
	 */
	private static function sideErrors(array $grid): array {
		if (in_array(($grid['formSide'] ?? 'start'), LoginGrid::FORM_SIDES, true) === false) {
			return [['path' => 'formSide', 'reason' => 'value']];
		}

		return [];
	}//end sideErrors()

	/**
	 * The errors of the widgets list: the list as a whole, or each widget.
	 *
	 * @param mixed $widgets The `widgets` value.
	 *
	 * @return array<int, array{path: string, reason: string}> The errors.
	 */
	private static function listErrors(mixed $widgets): array {
		$listReason = self::listReason(widgets: $widgets);
		if ($listReason !== null) {
			return [['path' => 'widgets', 'reason' => $listReason]];
		}

		$errors = [];
		foreach ($widgets as $index => $widget) {
			$errors = array_merge($errors, self::widgetErrors(widget: $widget, path: 'widgets[' . $index . ']'));
		}

		return $errors;
	}//end listErrors()

	/**
	 * Why the widgets list as a whole is refused, or null.
	 *
	 * @param mixed $widgets The `widgets` value.
	 *
	 * @return string|null `shape`, `too_many` or null.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGrid holds the grid's pure rules.
	 */
	private static function listReason(mixed $widgets): ?string {
		if (is_array($widgets) === false || array_is_list($widgets) === false) {
			return 'shape';
		}

		if (count($widgets) > LoginGrid::MAX_WIDGETS) {
			return 'too_many';
		}

		return null;
	}//end listReason()

	/**
	 * The refused fields of one widget.
	 *
	 * @param mixed $widget The widget.
	 * @param string $path Its path.
	 *
	 * @return list<array{path: string, reason: string}> The refusals.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGrid holds the grid's pure rules.
	 */
	private static function widgetErrors(mixed $widget, string $path): array {
		$refused = self::headerErrors(widget: $widget, path: $path);
		if ($refused !== null) {
			return $refused;
		}

		$errors = [];
		if (LoginGrid::isPlaced(widget: $widget) === false) {
			$errors[] = ['path' => $path, 'reason' => 'place'];
		}

		$errors = array_merge($errors, self::valueErrors(values: ($widget['props'] ?? []), path: $path . '.props', key: ''));
		if ($errors === [] && self::shows(key: $widget['widgetKey'], props: ($widget['props'] ?? [])) === false) {
			$errors[] = ['path' => $path . '.props', 'reason' => 'empty'];
		}

		return $errors;
	}//end widgetErrors()

	/**
	 * The refusal of a widget that is not an object, names no known widget type or has props that are not an object.
	 *
	 * @param mixed $widget The widget.
	 * @param string $path Its path.
	 *
	 * @return list<array{path: string, reason: string}>|null The refusal, or null when the widget has its basic shape.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGrid holds the grid's pure rules.
	 */
	private static function headerErrors(mixed $widget, string $path): ?array {
		if (is_array($widget) === false) {
			return [['path' => $path, 'reason' => 'shape']];
		}

		if (in_array(($widget['widgetKey'] ?? null), LoginGrid::TYPES, true) === false) {
			return [['path' => $path . '.widgetKey', 'reason' => 'unknown']];
		}

		if (is_array(($widget['props'] ?? [])) === false) {
			return [['path' => $path . '.props', 'reason' => 'shape']];
		}

		return null;
	}//end headerErrors()

	/**
	 * Whether a widget shows something in at least one of its languages.
	 *
	 * @param string $key The widget type.
	 * @param array<array-key, mixed> $props The props.
	 *
	 * @return bool True when it does.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGrid holds the grid's pure rules.
	 */
	private static function shows(string $key, array $props): bool {
		foreach (self::languages(values: $props) as $language) {
			$grid = LoginGrid::fromSource(
				source: ['grid' => ['widgets' => [['widgetKey' => $key, 'props' => self::withoutWindow(props: $props)]]]],
				language: $language
			);
			if ($grid !== null) {
				return true;
			}
		}

		return false;
	}//end shows()

	/**
	 * The props without their expiry and window: a notice planned for next week is not empty.
	 *
	 * @param array<array-key, mixed> $props The props.
	 *
	 * @return array<array-key, mixed> The props.
	 */
	private static function withoutWindow(array $props): array {
		unset($props['expires'], $props['from'], $props['until']);
		return $props;
	}//end withoutWindow()

	/**
	 * The language codes a value tree names, and `en` for plain strings.
	 *
	 * @param array<array-key, mixed> $values The values.
	 *
	 * @return list<string> The languages.
	 */
	private static function languages(array $values): array {
		$languages = ['en' => true];
		self::collectLanguages(values: $values, languages: $languages);

		return array_map('strval', array_keys($languages));
	}//end languages()

	/**
	 * Add every language-code key of a leaf value in the tree to $languages.
	 *
	 * Keys whose value is itself an array are walked into, not counted, as
	 * array_walk_recursive did before.
	 *
	 * @param array<array-key, mixed> $values The values.
	 * @param array<string, true> $languages The languages found so far.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	private static function collectLanguages(array $values, array &$languages): void {
		foreach ($values as $key => $value) {
			if (is_array($value) === true) {
				self::collectLanguages(values: $value, languages: $languages);
				continue;
			}

			if (is_string($key) === true && preg_match('/^[a-z]{2}([_-][A-Za-z]{2,4})?$/', $key) === 1) {
				$languages[$key] = true;
			}
		}
	}//end collectLanguages()

	/**
	 * The refused values of a tree of props: every leaf a string or a language map.
	 *
	 * @param array<array-key, mixed> $values The values.
	 * @param string $path Their path.
	 * @param string $key The key they hang under (for an address rule).
	 *
	 * @return list<array{path: string, reason: string}> The refusals.
	 */
	private static function valueErrors(array $values, string $path, string $key): array {
		$errors = [];
		foreach ($values as $name => $value) {
			$here = self::childPath(path: $path, name: $name);
			$rule = self::ruleFor(name: $name, key: $key);
			if (is_array($value) === true) {
				$errors = array_merge($errors, self::valueErrors(values: $value, path: $here, key: $rule));
				continue;
			}

			$errors = array_merge($errors, self::leafErrors(value: $value, path: $here, rule: $rule));
		}

		return $errors;
	}//end valueErrors()

	/**
	 * The refusal of one leaf value, as a list of zero or one entry.
	 *
	 * @param mixed  $value The leaf value.
	 * @param string $path  Where it sits.
	 * @param string $rule  The rule it is read under.
	 *
	 * @return list<array{path: string, reason: string}> The refusals.
	 */
	private static function leafErrors(mixed $value, string $path, string $rule): array {
		$reason = self::leafError(value: $value, rule: $rule);

		return array_map(
			static fn (string $refusal): array => ['path' => $path, 'reason' => $refusal],
			array_values(array_filter([$reason], static fn ($refusal): bool => $refusal !== null))
		);
	}//end leafErrors()

	/**
	 * The path of a child: `path[0]` for a list entry, `path.name` for a key.
	 *
	 * @param string $path The parent's path.
	 * @param int|string $name The child's key.
	 *
	 * @return string The path.
	 */
	private static function childPath(string $path, int|string $name): string {
		if (is_int($name) === true) {
			return $path . '[' . $name . ']';
		}

		return $path . '.' . $name;
	}//end childPath()

	/**
	 * The prop a value is checked as: its own key, or its parent's for a list entry or a language.
	 *
	 * @param int|string $name The key.
	 * @param string $key The key the tree hangs under.
	 *
	 * @return string The rule.
	 */
	private static function ruleFor(int|string $name, string $key): string {
		if (is_int($name) === true || self::isLanguage(name: $name) === true) {
			return $key;
		}

		return $name;
	}//end ruleFor()

	/**
	 * Why one value is refused, or null.
	 *
	 * @param mixed $value The value.
	 * @param string $rule The prop it belongs to.
	 *
	 * @return string|null The reason.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues and LoginWidgetProps hold the value rules.
	 */
	private static function leafError(mixed $value, string $rule): string|null {
		if (is_string($value) === false) {
			return 'type';
		}

		$value = trim($value);
		if (mb_strlen($value) > self::limitFor(rule: $rule)) {
			return 'too_long';
		}

		if ($value !== '' && self::addressRefused(value: $value, rule: $rule) === true) {
			return 'address';
		}

		return null;
	}//end leafError()

	/**
	 * The most characters a value of this prop may have.
	 *
	 * @param string $rule The prop it belongs to.
	 *
	 * @return int The limit.
	 */
	private static function limitFor(string $rule): int {
		if ($rule === 'markdown') {
			return LoginWidgetProps::MAX_MARKDOWN;
		}

		return CopyValues::MAX_LENGTH;
	}//end limitFor()

	/**
	 * Whether a non-empty value is refused as an address for the prop it belongs to.
	 *
	 * @param string $value The trimmed value.
	 * @param string $rule The prop it belongs to.
	 *
	 * @return bool True when the prop takes an address and the value is not one.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - CopyValues and LoginWidgetProps hold the value rules.
	 */
	private static function addressRefused(string $value, string $rule): bool {
		if (in_array($rule, self::LINK_KEYS, true) === true) {
			return LoginWidgetProps::isLink(value: $value) === false;
		}

		return $rule === 'src' && CopyValues::isAddress(value: $value) === false;
	}//end addressRefused()

	/**
	 * Whether a key names a language (`nl`, `en_GB`).
	 *
	 * @param string $name The key.
	 *
	 * @return bool True when it does.
	 */
	private static function isLanguage(string $name): bool {
		return preg_match('/^[a-z]{2}([_-][A-Za-z]{2,4})?$/', $name) === 1;
	}//end isLanguage()
}//end class
