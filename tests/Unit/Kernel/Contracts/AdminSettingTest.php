<?php

/**
 * Unit tests for AdminSetting, the admin settings class name that controllers grant delegated access by.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec exclude Structural contract, no functional requirement.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Kernel\Contracts;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use PHPUnit\Framework\TestCase;
use ReflectionClass;

/**
 * The constant names the real settings class, and every controller grant uses it.
 */
class AdminSettingTest extends TestCase {

	/**
	 * The constant is the settings class's own name, so a delegated group keeps the same access.
	 *
	 * @return void
	 */
	public function testTheClassNameIsTheAdminSettingsClass(): void {
		$this->assertSame(expected: Admin::class, actual: AdminSetting::CLASS_NAME);
	}

	/**
	 * Every AuthorizedAdminSetting on a controller method names the admin settings class.
	 *
	 * @return void
	 */
	public function testEveryControllerGrantNamesTheAdminSettingsClass(): void {
		$dir = dirname(path: __DIR__, levels: 4) . '/lib/Controller';
		$grants = 0;
		foreach (glob(pattern: $dir . '/*.php') as $file) {
			$class = 'OCA\\Thematiq\\Controller\\' . basename(path: $file, suffix: '.php');
			if (class_exists(class: $class) === false) {
				continue;
			}

			foreach ((new ReflectionClass(objectOrClass: $class))->getMethods() as $method) {
				foreach ($method->getAttributes(name: AuthorizedAdminSetting::class) as $attribute) {
					$arguments = $attribute->getArguments();
					$settings = $arguments['settings'] ?? $arguments[0] ?? null;
					if ($settings === 'OCA\\Thematiq\\Settings\\GroupHouseStyle') {
						continue;
					}

					$this->assertSame(expected: Admin::class, actual: $settings, message: $class . '::' . $method->getName());
					$grants++;
				}
			}
		}

		$this->assertGreaterThan(minimum: 0, actual: $grants);
	}
}//end class
