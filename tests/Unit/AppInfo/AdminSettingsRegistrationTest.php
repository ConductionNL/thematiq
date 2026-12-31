<?php

/**
 * Unit tests for how the admin settings panel is registered: only through appinfo/info.xml.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/admin-settings/spec.md#scenario-settings-panel-is-absent-when-app-is-disabled
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use PHPUnit\Framework\TestCase;
use SimpleXMLElement;

/**
 * Nextcloud lists a settings class only while its app is enabled, so a panel declared in
 * info.xml is absent when thematiq is disabled, provided nothing registers it another way.
 */
class AdminSettingsRegistrationTest extends TestCase {

	/**
	 * The repository root.
	 *
	 * @return string
	 */
	private function root(): string {
		return dirname(path: __DIR__, levels: 3);
	}

	/**
	 * Every admin settings class named in info.xml.
	 *
	 * @return array<int, string>
	 */
	private function adminClasses(): array {
		$info = new SimpleXMLElement(data: (string)file_get_contents(filename: $this->root() . '/appinfo/info.xml'));

		return array_map(callback: 'strval', array: iterator_to_array(iterator: $info->settings->admin, preserve_keys: false));
	}

	/**
	 * Every admin panel is declared in info.xml, under the Theming section, and its class file implements a settings interface.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#scenario-settings-panel-is-absent-when-app-is-disabled
	 *
	 * @return void
	 */
	public function testEveryAdminPanelIsDeclaredInInfoXmlAndImplementsASettingsInterface(): void {
		$info = new SimpleXMLElement(data: (string)file_get_contents(filename: $this->root() . '/appinfo/info.xml'));
		$classes = $this->adminClasses();

		$this->assertSame(expected: 'theming', actual: (string)$info->settings->{'admin-section'});
		$this->assertContains(needle: 'OCA\Thematiq\Settings\Admin', haystack: $classes);

		foreach ($classes as $class) {
			$relative = substr(string: $class, offset: strlen(string: 'OCA\Thematiq\\'));
			$file = $this->root() . '/lib/' . str_replace(search: '\\', replace: '/', subject: $relative) . '.php';
			$this->assertFileExists(filename: $file, message: $class . ' is declared but has no file');
			$this->assertMatchesRegularExpression(
				pattern: '/class\s+\w+\s+implements\s+[^{]*\b(ISettings|IDelegatedSettings)\b/',
				string: (string)file_get_contents(filename: $file),
				message: $class . ' is not a settings class'
			);
		}
	}//end testEveryAdminPanelIsDeclaredInInfoXmlAndImplementsASettingsInterface()

	/**
	 * Nothing outside the app's own bootstrap registers a settings panel, so disabling the app removes it.
	 *
	 * @spec openspec/specs/admin-settings/spec.md#scenario-settings-panel-is-absent-when-app-is-disabled
	 *
	 * @return void
	 */
	public function testNoCodePathRegistersAPanelOutsideInfoXml(): void {
		$this->assertFileDoesNotExist(filename: $this->root() . '/appinfo/app.php', message: 'a legacy app.php would run its own registrations');

		$offenders = [];
		foreach ((array)glob(pattern: $this->root() . '/lib/{,*/,*/*/}*.php', flags: GLOB_BRACE) as $file) {
			$source = (string)file_get_contents(filename: (string)$file);
			if (preg_match(pattern: '/->\s*(registerSetting|registerSection)\s*\(|ISettingsManager/', subject: $source) === 1) {
				$offenders[] = basename(path: (string)$file);
			}
		}

		$this->assertSame(expected: [], actual: $offenders, message: 'settings are registered in code, not only in info.xml');
	}//end testNoCodePathRegistersAPanelOutsideInfoXml()
}//end class
