<?php

/**
 * Recording test double for the server-private `\OC_Util`.
 *
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 * SPDX-License-Identifier: EUPL-1.2
 *
 * `\OCP\Util::addStyle()` and `\OCP\Util::addHeader()` delegate to `\OC_Util`,
 * which the nextcloud/ocp package does not ship. Tests that exercise the real
 * emit seams require this file only when no server provides the class, and
 * read back what was recorded instead of a rendered page head.
 */

declare(strict_types=1);

// phpcs:ignore Squiz.Classes.ValidClassName.NotCamelCaps -- mirrors the server's class name.
class OC_Util {

	/**
	 * Marks this class as the test double, not the server's own.
	 */
	public const THEMATIQ_TEST_DOUBLE = true;

	/**
	 * Recorded addStyle() calls: [application, file, prepend].
	 *
	 * @var array<int, array{0: string, 1: string|null, 2: bool}>
	 */
	public static array $styles = [];

	/**
	 * Recorded addHeader() calls, in the server's own shape.
	 *
	 * @var array<int, array{tag: string, attributes: array<string, string>, text: string|null}>
	 */
	public static array $headers = [];

	/**
	 * Record a stylesheet.
	 *
	 * @param string $application The app id.
	 * @param string|null $file The file.
	 * @param bool $prepend Whether to prepend.
	 *
	 * @return void
	 */
	public static function addStyle($application, $file = null, $prepend = false): void {
		self::$styles[] = [$application, $file, $prepend];
	}//end addStyle()

	/**
	 * Record a header element.
	 *
	 * @param string $tag The tag.
	 * @param array<string, string> $attributes The attributes.
	 * @param string|null $text The text.
	 *
	 * @return void
	 */
	public static function addHeader($tag, $attributes, $text = null): void {
		self::$headers[] = ['tag' => $tag, 'attributes' => $attributes, 'text' => $text];
	}//end addHeader()
}//end class
