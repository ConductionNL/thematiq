<?php

/**
 * Thematiq Login Widget Props Test.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use DateTimeImmutable;
use OCA\Thematiq\Service\LoginGrid;
use OCA\Thematiq\Service\LoginWidgetProps;
use PHPUnit\Framework\TestCase;

/**
 * The public login widgets' props: text only, safe addresses, expiry and windows.
 */
class LoginWidgetPropsTest extends TestCase {

	/**
	 * The moment the tests draw the page.
	 *
	 * @var DateTimeImmutable
	 */
	private DateTimeImmutable $now;

	/**
	 * Fix now at 1 December 2026, noon UTC.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->now = new DateTimeImmutable('2026-12-01T12:00:00Z');
	}//end setUp()

	/**
	 * Resolve one widget's props.
	 *
	 * @param string $key The type.
	 * @param array<string, mixed> $props The props.
	 *
	 * @return array<string, mixed>|null The props.
	 */
	private function resolve(string $key, array $props): ?array {
		return LoginWidgetProps::resolve(key: $key, props: $props, language: 'nl', now: $this->now);
	}//end resolve()

	/**
	 * Text follows the language and disappears after its expiry date.
	 *
	 * @return void
	 */
	public function testTextFollowsTheLanguageAndExpires(): void {
		$this->assertSame(
			expected: ['title' => 'Nieuws', 'markdown' => "**Nieuw**\n- een"],
			actual: $this->resolve(
				key: 'login-text',
				props: ['title' => ['nl' => 'Nieuws', 'en' => 'News'], 'markdown' => ['nl' => "**Nieuw**\r\n- een "], 'expires' => '2026-12-01']
			)
		);
		$this->assertNull(actual: $this->resolve(key: 'login-text', props: ['markdown' => 'Oud', 'expires' => '2026-11-30']));
		$this->assertNull(actual: $this->resolve(key: 'login-text', props: ['markdown' => str_repeat('x', LoginWidgetProps::MAX_MARKDOWN + 1)]));
		$this->assertSame(
			expected: ['markdown' => 'Blijft'],
			actual: $this->resolve(key: 'login-text', props: ['markdown' => 'Blijft', 'expires' => 'morgen'])
		);
	}//end testTextFollowsTheLanguageAndExpires()

	/**
	 * A notice shows inside its window only, with a known level.
	 *
	 * @return void
	 */
	public function testANoticeShowsInsideItsWindowOnly(): void {
		$this->assertSame(
			expected: ['text' => 'Onderhoud vanavond', 'level' => 'info'],
			actual: $this->resolve(
				key: 'login-notice',
				props: ['text' => 'Onderhoud vanavond', 'level' => 'red', 'from' => '2026-12-01', 'until' => '2026-12-01T18:00:00Z']
			)
		);
		$this->assertNull(actual: $this->resolve(key: 'login-notice', props: ['text' => 'Voorbij', 'until' => '2026-12-01T11:00:00Z']));
		$this->assertNull(actual: $this->resolve(key: 'login-notice', props: ['text' => 'Nog niet', 'from' => '2026-12-02']));
		$this->assertSame(
			expected: 'error',
			actual: $this->resolve(key: 'login-notice', props: ['text' => 'Storing', 'level' => 'error'])['level']
		);
	}//end testANoticeShowsInsideItsWindowOnly()

	/**
	 * Links keep only addresses that may be linked; script addresses never reach the page.
	 *
	 * @return void
	 */
	public function testLinksKeepOnlySafeAddresses(): void {
		$links = [
			['label' => 'Website', 'url' => 'https://example.org/'],
			['label' => 'Hulp', 'url' => '/apps/help'],
			['label' => 'Mail', 'url' => 'mailto:helpdesk@example.org'],
			['label' => 'Bel', 'url' => 'tel:+31 30 123 45 67'],
			['label' => 'Script', 'url' => 'javascript:alert(1)'],
			['label' => 'Data', 'url' => 'data:text/html,<script>alert(1)</script>'],
			['label' => 'Elders', 'url' => '//evil.example'],
			['url' => 'https://zonder-label.example'],
		];

		$resolved = $this->resolve(key: 'login-links', props: ['links' => $links]);

		$this->assertSame(expected: ['Website', 'Hulp', 'Mail', 'Bel'], actual: array_column($resolved['links'], 'label'));
		$this->assertNull(actual: $this->resolve(key: 'login-links', props: ['links' => [['label' => 'x', 'url' => 'javascript:void(0)']]]));
	}//end testLinksKeepOnlySafeAddresses()

	/**
	 * An image needs a web or server source; a bad link is dropped, the alt text defaults to empty.
	 *
	 * @return void
	 */
	public function testAnImageNeedsASafeSource(): void {
		$this->assertSame(
			expected: ['src' => '/apps/thematiq/img/kvk.svg', 'alt' => ''],
			actual: $this->resolve(key: 'login-image', props: ['src' => '/apps/thematiq/img/kvk.svg', 'link' => 'javascript:alert(1)'])
		);
		$this->assertNull(actual: $this->resolve(key: 'login-image', props: ['src' => 'javascript:alert(1)', 'alt' => 'x']));
		$this->assertNull(actual: $this->resolve(key: 'login-image', props: ['src' => 'mailto:a@b.nl']));
	}//end testAnImageNeedsASafeSource()

	/**
	 * Contact keeps valid hours, phone and email; a title alone is nothing to show.
	 *
	 * @return void
	 */
	public function testContactKeepsWhatIsValid(): void {
		$resolved = $this->resolve(
			key: 'login-contact',
			props: [
				'title' => 'Servicedesk',
				'hours' => [['days' => 'ma-vr', 'time' => '08:00-17:00'], ['days' => 'za']],
				'phone' => '<b>bel</b>',
				'email' => 'servicedesk@example.org',
			]
		);

		$this->assertSame(
			expected: ['title' => 'Servicedesk', 'email' => 'servicedesk@example.org', 'hours' => [['days' => 'ma-vr', 'time' => '08:00-17:00']]],
			actual: $resolved
		);
		$this->assertNull(actual: $this->resolve(key: 'login-contact', props: ['title' => 'Alleen een titel']));
	}//end testContactKeepsWhatIsValid()

	/**
	 * A notice without text shows nothing; contact drops an invalid email and keeps a valid phone.
	 *
	 * @return void
	 */
	public function testNoticeNeedsTextAndContactDropsABadEmail(): void {
		$this->assertNull(actual: $this->resolve(key: 'login-notice', props: ['title' => 'Alleen een titel', 'level' => 'error']));

		$this->assertSame(
			expected: ['phone' => '+31 (30) 123-45', 'address' => 'Stadsplein 1'],
			actual: $this->resolve(
				key: 'login-contact',
				props: ['phone' => '+31 (30) 123-45', 'email' => 'geen-adres', 'address' => 'Stadsplein 1']
			)
		);
	}//end testNoticeNeedsTextAndContactDropsABadEmail()

	/**
	 * Through the grid: the new types resolve, an unknown type does not.
	 *
	 * @return void
	 */
	public function testTheGridResolvesTheNewTypes(): void {
		$grid = LoginGrid::fromSource(
			source: [
				'grid' => [
					'widgets' => [
						['widgetKey' => 'login-notice', 'props' => ['text' => 'Storing', 'until' => '2026-11-01']],
						['widgetKey' => 'login-text', 'gridWidth' => 6, 'props' => ['markdown' => 'Welkom']],
						['widgetKey' => 'my-tasks', 'props' => ['markdown' => 'Welkom']],
					],
				],
			],
			language: 'nl',
			now: $this->now
		);

		$this->assertSame(expected: ['login-text'], actual: array_column($grid['widgets'], 'widgetKey'));
	}//end testTheGridResolvesTheNewTypes()
}//end class
