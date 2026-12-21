<?php

/**
 * A PSR-4 loader for thematiq's own classes, and for nothing else.
 *
 * @category  AppInfo
 * @package   OCA\Thematiq\AppInfo
 * @author    Conduction B.V. <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 */

declare(strict_types=1);

namespace OCA\Thematiq\AppInfo;

/**
 * Makes `OCA\Thematiq\*` resolvable process-wide from the app's `lib/`.
 *
 * WHY NOT vendor/autoload.php
 * ---------------------------
 * `Application::register()` used to include the app's `vendor/autoload.php`.
 * thematiq has no runtime composer dependency, so `vendor/` holds development
 * tools only, and their composer `files` autoloads declare global functions the
 * moment that autoloader is included. On any install where `composer install`
 * ran, that put `Amp\delay()` (amphp/amp, through vimeo/psalm) in the process,
 * and enabling Mail then fatalled on "Cannot redeclare function Amp\delay()".
 *
 * This loader keeps what the include was for (a thematiq listener can be
 * constructed by another app's dispatcher) and can never load third-party code:
 * it only maps the `OCA\Thematiq\` prefix onto files under `lib/`.
 *
 * @spec openspec/specs/vendor-isolation/spec.md
 */
final class OwnClassAutoloader {

	/**
	 * The PSR-4 prefix this app's `lib/` serves.
	 *
	 * @var string
	 */
	public const PREFIX = 'OCA\\Thematiq\\';

	/**
	 * The library directories already on the SPL chain, keyed by real path.
	 *
	 * Static on purpose: the SPL chain is process-wide.
	 *
	 * @var array<string, true>
	 */
	private static array $registered = [];

	/**
	 * Constructor.
	 *
	 * @param string $libDir The directory holding the `OCA\Thematiq\` classes.
	 */
	public function __construct(
		private readonly string $libDir,
	) {
	}//end __construct()

	/**
	 * Put the loader on the SPL chain once per library directory.
	 *
	 * @return bool True when the loader is registered, false when the
	 *              directory does not exist.
	 *
	 * @spec openspec/specs/vendor-isolation/spec.md
	 */
	public function register(): bool {
		$libDir = rtrim($this->libDir, '/');
		if (is_dir($libDir) === false) {
			return false;
		}

		if (isset(self::$registered[$libDir]) === true) {
			return true;
		}

		spl_autoload_register(self::loader(libDir: $libDir));
		self::$registered[$libDir] = true;

		return true;
	}//end register()

	/**
	 * The autoloader that includes this app's own classes from a library directory.
	 *
	 * @param string $libDir The library directory.
	 *
	 * @return callable(string): void The loader.
	 *
	 * @spec openspec/specs/vendor-isolation/spec.md
	 */
	private static function loader(string $libDir): callable {
		return static function (string $class) use ($libDir): void {
			$file = self::classFile(libDir: $libDir, class: $class);
			if ($file !== null && is_file($file) === true) {
				include_once $file;
			}
		};
	}//end loader()

	/**
	 * The file a class lives in, or null when it is not one of this app's.
	 *
	 * @param string $libDir The library directory.
	 * @param string $class The fully qualified class name.
	 *
	 * @return string|null The path, or null outside the `OCA\Thematiq\` prefix.
	 *
	 * @spec openspec/specs/vendor-isolation/spec.md
	 */
	public static function classFile(string $libDir, string $class): ?string {
		if (str_starts_with($class, self::PREFIX) === false) {
			return null;
		}

		$relative = substr($class, strlen(self::PREFIX));
		if ($relative === '' || str_contains($relative, '..') === true) {
			return null;
		}

		return $libDir . '/' . str_replace('\\', '/', $relative) . '.php';
	}//end classFile()
}//end class
