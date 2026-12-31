<?php

/**
 * Unit tests for what an install runs: every class info.xml names for the install must exist.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/platform-properties/spec.md#scenario-an-administrator-installs-thematiq
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\AppInfo;

use PHPUnit\Framework\TestCase;
use SimpleXMLElement;

/**
 * Enabling the app from the store runs its install steps and registers its jobs and admin
 * panel. A class named in info.xml with no file behind it aborts that install.
 */
class InstallDeclarationsResolveTest extends TestCase {

	/**
	 * The class names info.xml declares for the install, grouped by where they are declared.
	 *
	 * @return array<string, array<int, string>>
	 */
	private function declared(): array {
		$infoFile = dirname(path: __DIR__, levels: 3) . '/appinfo/info.xml';
		$info = new SimpleXMLElement(data: (string)file_get_contents(filename: $infoFile));
		$strings = static fn (SimpleXMLElement $nodes): array => array_map(
			callback: 'strval',
			array: iterator_to_array(iterator: $nodes, preserve_keys: false)
		);

		return [
			'install steps'       => $strings($info->{'repair-steps'}->install->step),
			'post-migration steps' => $strings($info->{'repair-steps'}->{'post-migration'}->step),
			'background jobs'     => $strings($info->{'background-jobs'}->job),
			'commands'            => $strings($info->commands->command),
			'admin panels'        => $strings($info->settings->admin),
		];
	}

	/**
	 * Every declared class has its file under lib/.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#scenario-an-administrator-installs-thematiq
	 *
	 * @return void
	 */
	public function testEveryClassTheInstallDeclaresHasAFile(): void {
		foreach ($this->declared() as $where => $classes) {
			$this->assertNotSame(expected: [], actual: $classes, message: 'info.xml declares no ' . $where);
			foreach ($classes as $class) {
				$relative = substr(string: $class, offset: strlen(string: 'OCA\Thematiq\\'));
				$this->assertStringStartsWith(prefix: 'OCA\Thematiq\\', string: $class, message: $where . ' names a class outside the app');
				$this->assertFileExists(
					filename: dirname(path: __DIR__, levels: 3) . '/lib/' . str_replace(search: '\\', replace: '/', subject: $relative) . '.php',
					message: $where . ': ' . $class . ' has no file'
				);
			}
		}
	}//end testEveryClassTheInstallDeclaresHasAFile()

	/**
	 * A step the install runs is also run by an upgrade, so none is declared under install only.
	 *
	 * @spec openspec/specs/platform-properties/spec.md#scenario-an-administrator-installs-thematiq
	 *
	 * @return void
	 */
	public function testEveryInstallStepAlsoRunsOnUpgrade(): void {
		$declared = $this->declared();

		$this->assertSame(
			expected: [],
			actual: array_values(array_diff($declared['install steps'], $declared['post-migration steps'])),
			message: 'an install step missing from post-migration never runs on an upgrade'
		);
	}//end testEveryInstallStepAlsoRunsOnUpgrade()
}//end class
