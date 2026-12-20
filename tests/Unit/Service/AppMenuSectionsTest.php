<?php

/**
 * Unit tests for the app menu sections reader.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuSections;
use PHPUnit\Framework\TestCase;

/**
 * Turns stored section rows into groups of apps, dropping anything unsafe or incomplete.
 */
class AppMenuSectionsTest extends TestCase {

	/**
	 * A complete group keeps its title, apps and link in the asked language.
	 *
	 * @return void
	 */
	public function testACompleteGroup(): void {
		$rows = [[
			'title' => ['nl' => 'Werk', 'en' => 'Work'],
			'apps' => [
				'files',
				['id' => 'mail', 'title' => 'Post', 'description' => ['nl' => 'Berichten'], 'href' => '/apps/mail'],
			],
			'link' => ['label' => 'Alles', 'url' => '/apps'],
		]];
		self::assertSame([[
			'title' => 'Werk',
			'apps' => [
				['id' => 'files'],
				['id' => 'mail', 'title' => 'Post', 'description' => 'Berichten', 'href' => '/apps/mail'],
			],
			'link' => ['label' => 'Alles', 'url' => '/apps'],
		]], AppMenuSections::groups($rows, 'nl'));
	}//end testACompleteGroup()

	/**
	 * Rows without apps, a title or any valid app are dropped.
	 *
	 * @return void
	 */
	public function testIncompleteGroupsAreDropped(): void {
		$rows = [
			'text',
			['title' => 'No apps'],
			['title' => 'Bad apps', 'apps' => 'files'],
			['apps' => ['files']],
			['title' => 'Only invalid', 'apps' => ['Not Valid!', ['id' => 7]]],
			['title' => 'Ok', 'apps' => ['files'], 'link' => ['label' => 'Bad', 'url' => '//evil.test']],
		];
		self::assertSame([['title' => 'Ok', 'apps' => [['id' => 'files']]]], AppMenuSections::groups($rows, 'nl'));
	}//end testIncompleteGroupsAreDropped()

	/**
	 * An app link must be a safe local path.
	 *
	 * @return void
	 */
	public function testOnlySafeLocalHrefsSurvive(): void {
		$apps = [];
		foreach (['/ok/path', '//x', '/a/../b', 'https://x.test', '/a b'] as $i => $href) {
			$apps[] = ['id' => 'app' . $i, 'href' => $href];
		}
		$groups = AppMenuSections::groups([['title' => 'T', 'apps' => $apps]], 'nl');
		self::assertSame(
			[['id' => 'app0', 'href' => '/ok/path'], ['id' => 'app1'], ['id' => 'app2'], ['id' => 'app3'], ['id' => 'app4']],
			$groups[0]['apps']
		);
	}//end testOnlySafeLocalHrefsSurvive()

	/**
	 * The number of groups and of apps per group is capped.
	 *
	 * @return void
	 */
	public function testCaps(): void {
		$apps = [];
		for ($i = 0; $i < AppMenuSections::MAX_APPS + 5; $i++) {
			$apps[] = 'app' . $i;
		}
		$rows = [];
		for ($i = 0; $i < AppMenuSections::MAX_GROUPS + 2; $i++) {
			$rows[] = ['title' => 'G' . $i, 'apps' => $apps];
		}
		$groups = AppMenuSections::groups($rows, 'nl');
		self::assertSame(4, AppMenuSections::MAX_GROUPS);
		self::assertSame(24, AppMenuSections::MAX_APPS);
		self::assertCount(4, $groups);
		self::assertCount(24, $groups[0]['apps']);
	}//end testCaps()
}//end class
