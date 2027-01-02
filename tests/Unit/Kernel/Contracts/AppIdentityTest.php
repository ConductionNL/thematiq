<?php

/**
 * Unit tests for AppIdentity, the app id that code outside AppInfo reads.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec exclude Structural contract, no functional requirement.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Kernel\Contracts;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use PHPUnit\Framework\TestCase;

/**
 * The app id has one value under both names, and it is the id info.xml registers.
 */
class AppIdentityTest extends TestCase {

	/**
	 * The contract holds the app id.
	 *
	 * @return void
	 */
	public function testTheAppIdIsThematiq(): void {
		$this->assertSame(expected: 'thematiq', actual: AppIdentity::APP_ID);
	}

	/**
	 * Application::APP_ID gives the same value, so code that still names it keeps working.
	 *
	 * @return void
	 */
	public function testApplicationNamesTheSameAppId(): void {
		$this->assertSame(expected: AppIdentity::APP_ID, actual: Application::APP_ID);
	}

	/**
	 * The id matches the one appinfo/info.xml registers the app under.
	 *
	 * @return void
	 */
	public function testTheAppIdIsTheOneInInfoXml(): void {
		// Read the file first: Nextcloud's bootstrap disables libxml's external entity
		// loader, so simplexml_load_file() returns false under the server (CI).
		$contents = (string)file_get_contents(filename: dirname(path: __DIR__, levels: 4) . '/appinfo/info.xml');
		$info     = simplexml_load_string(data: $contents);
		$this->assertNotFalse(condition: $info);
		$this->assertSame(expected: AppIdentity::APP_ID, actual: (string)$info->id);
	}
}//end class
