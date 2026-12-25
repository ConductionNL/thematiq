<?php

/**
 * Thematiq Login Grid.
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

use DateTimeImmutable;

/**
 * The login page as a fixed form cell and a grid of public widgets.
 *
 * A `login` block may carry `grid`: `{formSide, widgets}`. `formSide` is
 * `start` (default) or `end`; the form is never a widget and is always drawn.
 * `widgets` is a list of `{id, widgetKey, gridX, gridY, gridWidth, gridHeight,
 * props}` on a 12-column grid. Only the public login widget types resolve; an
 * unknown type, a widget without content in the page's language and a widget
 * off the grid are dropped. A block with an `aside` and no `grid` resolves to
 * the grid of that aside: its figures across the panel and its feature under
 * them (change login-aside keeps working).
 *
 * What this returns is text only, already in the page's language:
 * src/loginGrid.js mounts it on nextcloud-vue's CnWidgetGrid in its public
 * host mode.
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */
final class LoginGrid {

	/**
	 * The grid's columns.
	 *
	 * @var int
	 */
	public const COLUMNS = 12;

	/**
	 * The most widgets one grid holds.
	 *
	 * @var int
	 */
	public const MAX_WIDGETS = 24;

	/**
	 * The lowest row a widget may start on, and the most rows it may span.
	 *
	 * @var int
	 */
	public const MAX_ROW = 48;

	/**
	 * The figures widget.
	 *
	 * @var string
	 */
	public const FIGURES = 'login-figures';

	/**
	 * The feature widget.
	 *
	 * @var string
	 */
	public const FEATURE = 'login-feature';

	/**
	 * Every public login widget type.
	 *
	 * @var list<string>
	 */
	public const TYPES = [
		self::FIGURES,
		self::FEATURE,
		'login-text',
		'login-notice',
		'login-links',
		'login-image',
		'login-contact',
	];

	/**
	 * The app config key of the administrator's grid for one set: this, then the set's id.
	 *
	 * @var string
	 */
	public const OVERRIDE_PREFIX = 'login_grid_';

	/**
	 * The sides the form cell may take.
	 *
	 * @var list<string>
	 */
	public const FORM_SIDES = ['start', 'end'];

	/**
	 * Read the grid of one source, in the page's language.
	 *
	 * @param array<array-key, mixed> $source The set's `login` block or the administrator's override.
	 * @param string $language The request's language.
	 * @param DateTimeImmutable|null $now The moment the page is drawn (expiry and notice windows); null is now.
	 *
	 * @return array{formSide: string, widgets: list<array<string, mixed>>}|null The grid, or null when there is none.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function fromSource(array $source, string $language, ?DateTimeImmutable $now = null): ?array {
		$grid = ($source['grid'] ?? null);
		if (is_array($grid) === false) {
			return self::fromAside(source: $source, language: $language);
		}

		$widgets = self::widgets(listed: ($grid['widgets'] ?? null), context: [$language, ($now ?? new DateTimeImmutable())]);
		if ($widgets === []) {
			return null;
		}

		return ['formSide' => self::formSide(side: ($grid['formSide'] ?? null)), 'widgets' => $widgets];
	}//end fromSource()

	/**
	 * The valid widgets of a listed grid, at most {@see self::MAX_WIDGETS}.
	 *
	 * @param mixed                              $listed  The widgets list of the source.
	 * @param array{0: string, 1: DateTimeImmutable} $context The language to pick the copy in and the current time.
	 *
	 * @return array<int, array<string, mixed>>
	 */
	private static function widgets(mixed $listed, array $context): array {
		$valid = [];
		if (is_array($listed) === true && array_is_list($listed) === true) {
			foreach ($listed as $index => $widget) {
				$valid[] = self::widget(entry: ['widget' => $widget, 'index' => $index], context: $context);
			}
		}

		return array_slice(array_values(array_filter($valid)), 0, self::MAX_WIDGETS);
	}//end widgets()

	/**
	 * The grid of an aside: the figures across the panel, the feature under them.
	 *
	 * @param array<array-key, mixed> $source The source.
	 * @param string $language The request's language.
	 *
	 * @return array{formSide: string, widgets: list<array<string, mixed>>}|null The grid, or null without an aside.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginAside holds the aside's pure value rules.
	 */
	private static function fromAside(array $source, string $language): ?array {
		$aside = LoginAside::fromSource(source: $source, language: $language);
		if ($aside === null) {
			return null;
		}

		return ['formSide' => 'start', 'widgets' => self::asideWidgets(aside: $aside)];
	}//end fromAside()

	/**
	 * The widgets of an aside: the figures on the first row, the feature under them.
	 *
	 * @param array<array-key, mixed> $aside The aside, as LoginAside reads it.
	 *
	 * @return list<array<string, mixed>> The widgets.
	 */
	private static function asideWidgets(array $aside): array {
		$widgets = [];
		if ($aside['figures'] !== []) {
			$figures = ['figures' => $aside['figures']];
			$widgets[] = self::placed(id: 'figures', key: self::FIGURES, row: 0, props: $figures);
		}

		if ($aside['feature'] !== null) {
			$widgets[] = self::placed(id: 'feature', key: self::FEATURE, row: count($widgets), props: $aside['feature']);
		}

		return $widgets;
	}//end asideWidgets()

	/**
	 * A full-width widget on one row.
	 *
	 * @param string $id The widget's id.
	 * @param string $key The widget type.
	 * @param int $row The row it starts on.
	 * @param array<string, mixed> $props Its props.
	 *
	 * @return array<string, mixed> The widget.
	 */
	private static function placed(string $id, string $key, int $row, array $props): array {
		return [
			'id' => $id,
			'widgetKey' => $key,
			'gridX' => 0,
			'gridY' => $row,
			'gridWidth' => self::COLUMNS,
			'gridHeight' => 1,
			'props' => $props,
		];
	}//end placed()

	/**
	 * One widget, or null when its type is not a public login widget, it
	 * lies off the grid, or it has nothing to show in the page's language.
	 *
	 * @param array{widget: mixed, index: int|string} $entry One entry of `widgets` and its position, for a default id.
	 * @param array{0: string, 1: DateTimeImmutable} $context The request's language and the moment the page is drawn.
	 *
	 * @return array<string, mixed>|null The widget.
	 */
	private static function widget(array $entry, array $context): array|null {
		$widget = $entry['widget'];
		$index = $entry['index'];
		$parts = self::keyAndProps(widget: $widget);
		if ($parts === null) {
			return null;
		}

		[$key, $given] = $parts;

		$props = self::props(key: $key, props: $given, context: $context);
		$place = self::place(widget: $widget);
		if ($props === null || $place === null) {
			return null;
		}

		$id = self::widgetId(id: ($widget['id'] ?? null), fallback: $key . '-' . $index);

		return ['id' => $id, 'widgetKey' => $key] + $place + ['props' => $props];
	}//end widget()

	/**
	 * The widget key and its props, when the entry has both in the right shape.
	 *
	 * @param mixed $widget One entry of `widgets`.
	 *
	 * @return array{0: string, 1: array<string, mixed>}|null The key and props.
	 */
	private static function keyAndProps(mixed $widget): array|null {
		if (is_array($widget) === false) {
			return null;
		}

		$key = ($widget['widgetKey'] ?? null);
		$given = ($widget['props'] ?? []);
		if (is_string($key) === false || is_array($given) === false) {
			return null;
		}

		return [$key, $given];
	}//end keyAndProps()

	/**
	 * The widget id when it is a valid slug, else the fallback.
	 *
	 * @param mixed  $id       The id of the source.
	 * @param string $fallback The id to use when the given one is not a valid slug.
	 *
	 * @return string
	 */
	private static function widgetId(mixed $id, string $fallback): string {
		if (is_string($id) === true && preg_match('/^[a-z0-9][a-z0-9-]{0,39}$/', $id) === 1) {
			return $id;
		}

		return $fallback;
	}//end widgetId()

	/**
	 * Whether a widget lies on the grid.
	 *
	 * @param array<array-key, mixed> $widget The widget.
	 *
	 * @return bool True when it does.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	public static function isPlaced(array $widget): bool {
		return self::place(widget: $widget) !== null;
	}//end isPlaced()

	/**
	 * A widget's place on the grid, or null when it lies off the grid.
	 *
	 * @param array<array-key, mixed> $widget The widget.
	 *
	 * @return array{gridX: int, gridY: int, gridWidth: int, gridHeight: int}|null The place.
	 */
	private static function place(array $widget): ?array {
		$place = [
			'gridX' => ($widget['gridX'] ?? 0),
			'gridY' => ($widget['gridY'] ?? 0),
			'gridWidth' => ($widget['gridWidth'] ?? self::COLUMNS),
			'gridHeight' => ($widget['gridHeight'] ?? 1),
		];
		if (self::wholeNumbers(place: $place) === false || self::fits(place: $place) === false) {
			return null;
		}

		return $place;
	}//end place()

	/**
	 * Whether every coordinate of a place is a whole number.
	 *
	 * @param array<string, mixed> $place The place.
	 *
	 * @return bool True when they all are.
	 */
	private static function wholeNumbers(array $place): bool {
		return array_filter($place, static fn (mixed $value): bool => is_int($value) === false) === [];
	}//end wholeNumbers()

	/**
	 * Whether a place lies inside the grid's columns and rows.
	 *
	 * @param array{gridX: int, gridY: int, gridWidth: int, gridHeight: int} $place The place.
	 *
	 * @return bool True when it does.
	 */
	private static function fits(array $place): bool {
		$column = $place['gridX'];
		$width = $place['gridWidth'];
		return $column >= 0 && $width >= 1 && $column + $width <= self::COLUMNS
			&& self::inRows(row: $place['gridY'], height: $place['gridHeight']) === true;
	}//end fits()

	/**
	 * Whether a row and a height lie inside the grid's rows.
	 *
	 * @param int $row The first row.
	 * @param int $height The number of rows.
	 *
	 * @return bool True when they do.
	 */
	private static function inRows(int $row, int $height): bool {
		return $row >= 0 && $row <= self::MAX_ROW && $height >= 1 && $height <= self::MAX_ROW;
	}//end inRows()

	/**
	 * A widget's props in the page's language, by type.
	 *
	 * @param string $key The widget type.
	 * @param array<array-key, mixed> $props The configured props.
	 * @param array{0: string, 1: DateTimeImmutable} $context The request's language and the moment the page is drawn.
	 *
	 * @return array<string, mixed>|null The props, or null for an unknown type or nothing to show.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginAside and LoginWidgetProps hold the widgets' pure value rules.
	 */
	private static function props(string $key, array $props, array $context): ?array {
		[$language, $now] = $context;
		if ($key === self::FIGURES) {
			$figures = LoginAside::figures(listed: ($props['figures'] ?? null), language: $language);
			if ($figures === []) {
				return null;
			}

			return ['figures' => $figures];
		}

		if ($key === self::FEATURE) {
			return LoginAside::feature(feature: $props, language: $language);
		}

		return LoginWidgetProps::resolve(key: $key, props: $props, language: $language, now: $now);
	}//end props()

	/**
	 * The form's side: `start` unless `end` is given.
	 *
	 * @param mixed $side The configured side.
	 *
	 * @return string The side.
	 */
	private static function formSide(mixed $side): string {
		if (in_array($side, self::FORM_SIDES, true) === true) {
			return $side;
		}

		return 'start';
	}//end formSide()
}//end class
