<?php

/**
 * Unit tests for AppMenuListState's external apps section.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V. <info@conduction.nl>
 *
 * @spec openspec/specs/apps-menu-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\AppMenuExternalApp;
use OCA\Thematiq\Service\AppMenuListState;
use OCA\Thematiq\Service\AppMenuOrder;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\WalkthroughPreferences;
use OCP\IL10N;
use OCP\IURLGenerator;
use OCP\IUserSession;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\TestCase;

/**
 * Pins which configured external apps the menu lists, and how an uploaded icon is addressed.
 */
#[CoversClass(\OCA\Thematiq\Service\AppMenuListState::class)]
#[UsesClass(\OCA\Thematiq\Service\AppMenuExternalApp::class)]
final class AppMenuListStateTest extends TestCase {

	/**
	 * The state for settings that hold the given external apps.
	 *
	 * @param array<int, array<string, mixed>> $apps The external apps.
	 * @param IURLGenerator|null $urls The URL generator, if any.
	 * @param string $language The request's language.
	 *
	 * @return array<string, mixed>
	 */
	private function state(array $apps, ?IURLGenerator $urls, string $language='en'): array {
		$settings = $this->createMock(type: AppMenuSettings::class);
		$settings->method('effective')->willReturn(['order' => [], 'pinned' => [], 'externalApps' => $apps, 'style' => 'classic']);
		$session = $this->createMock(type: IUserSession::class);
		$session->method('getUser')->willReturn(null);
		$l = $this->createMock(type: IL10N::class);
		$l->method('t')->willReturnArgument(0);
		$l->method('getLanguageCode')->willReturn($language);

		$listState = new AppMenuListState(
			order: $this->createMock(type: AppMenuOrder::class),
			userSession: $session,
			settings: $settings,
			urls: $urls
		);

		return $listState->state(l: $l);
	}//end state()

	/**
	 * A hidden app is left out, and an app with an uploaded icon links to the icon route.
	 *
	 * @return void
	 */
	public function testHiddenAppsAreLeftOutAndUploadedIconsAreLinked(): void {
		$urls = $this->createMock(type: IURLGenerator::class);
		$urls->expects($this->once())->method('linkToRoute')
			->with('thematiq.appMenuSettings.icon', ['id' => 'icon-7'])
			->willReturn('/apps/thematiq/icon/icon-7');

		$state = $this->state(
			apps: [
				['id' => 'hidden', 'visible' => false, 'title' => 'Hidden', 'payoff' => '', 'url' => 'https://hidden.example', 'icon' => ['upload' => 'nope']],
				['id' => 'own', 'visible' => true, 'title' => 'Own', 'payoff' => 'Line', 'url' => 'https://own.example', 'icon' => ['upload' => 'icon-7']],
			],
			urls: $urls
		);

		$this->assertSame(
			expected: [
				[
					'key' => 'external-own', 'label' => 'Own', 'line' => 'Line', 'url' => 'https://own.example',
					'icon' => '', 'iconUrl' => '/apps/thematiq/icon/icon-7',
				],
			],
			actual: $state['external']['apps']
		);
	}//end testHiddenAppsAreLeftOutAndUploadedIconsAreLinked()

	/**
	 * Without a URL generator an uploaded icon has no address, and only hidden apps leave no section.
	 *
	 * @return void
	 */
	public function testWithoutAUrlGeneratorAnUploadedIconHasNoAddress(): void {
		$state = $this->state(
			apps: [['id' => 'own', 'visible' => true, 'title' => 'Own', 'payoff' => '', 'url' => 'https://own.example', 'icon' => ['upload' => 'icon-7']]],
			urls: null
		);
		$this->assertArrayNotHasKey(key: 'iconUrl', array: $state['external']['apps'][0]);

		$hidden = $this->state(
			apps: [['id' => 'h', 'visible' => false, 'title' => 'H', 'payoff' => '', 'url' => 'https://h.example', 'icon' => []]],
			urls: null
		);
		$this->assertArrayNotHasKey(key: 'external', array: $hidden);
	}//end testWithoutAUrlGeneratorAnUploadedIconHasNoAddress()

	/**
	 * Keycloak with the line shield: the tile carries the shield outline and is drawn as a line;
	 * the filled shield stays filled.
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-keycloak-with-the-line-shield
	 */
	public function testALineShieldTileCarriesTheOutlineDrawnAsALine(): void {
		$state = $this->state(
			apps: [
				[
					'id' => 'keycloak', 'visible' => true, 'title' => 'Keycloak', 'payoff' => 'Sign-in', 'url' => 'https://sso.example',
					'icon' => ['library' => 'shield-line'],
				],
				['id' => 'vault', 'visible' => true, 'title' => 'Vault', 'payoff' => '', 'url' => 'https://vault.example', 'icon' => ['library' => 'shield']],
			],
			urls: null
		);

		[$keycloak, $vault] = $state['external']['apps'];
		$this->assertSame(expected: 'external-keycloak', actual: $keycloak['key']);
		$this->assertSame(expected: AppMenuExternalApp::LINE_ICONS['shield-line'], actual: $keycloak['icon']);
		$this->assertTrue(condition: $keycloak['stroke']);
		$this->assertSame(expected: AppMenuExternalApp::icons()['shield'], actual: $vault['icon']);
		$this->assertNotSame(expected: $keycloak['icon'], actual: $vault['icon']);
		$this->assertFalse(condition: $vault['stroke']);
	}//end testALineShieldTileCarriesTheOutlineDrawnAsALine()

	/**
	 * A title and payoff written per language are listed in the request's language.
	 *
	 * @return void
	 */
	public function testWordsPerLanguageAreListedInTheRequestsLanguage(): void {
		$app = [
			'id' => 'archive', 'visible' => true, 'url' => 'https://archive.example', 'icon' => ['upload' => 'x'],
			'title' => ['nl' => 'Documentair systeem', 'en' => 'Records system'],
			'payoff' => ['nl' => 'archief van het ministerie', 'en' => "the ministry's archive"],
		];

		$english = $this->state(apps: [$app], urls: null, language: 'en')['external']['apps'][0];
		$dutch = $this->state(apps: [$app], urls: null, language: 'nl')['external']['apps'][0];

		$this->assertSame(expected: ['Records system', "the ministry's archive"], actual: [$english['label'], $english['line']]);
		$this->assertSame(expected: ['Documentair systeem', 'archief van het ministerie'], actual: [$dutch['label'], $dutch['line']]);
	}//end testWordsPerLanguageAreListedInTheRequestsLanguage()

	/**
	 * The tour's stored state travels with the labels of its replay button, but only for a menu that
	 * is not the classic one.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-walkthrough/spec.md#requirement-the-tour-starts-on-the-first-open-of-the-apps-menu-req-tqwt-002
	 */
	public function testTheTourStateCarriesTheReplayLabelsExceptInTheClassicMenu(): void {
		$tour = $this->createMock(type: WalkthroughPreferences::class);
		$tour->method('state')->willReturn(['seen' => '1.0', 'progress' => '', 'appVersion' => '2.0']);
		$session = $this->createMock(type: IUserSession::class);
		$session->method('getUser')->willReturn(null);
		$l = $this->createMock(type: IL10N::class);
		$l->method('t')->willReturnArgument(0);
		$l->method('getLanguageCode')->willReturn('en');

		$states = [];
		foreach (['workplace', 'classic'] as $style) {
			$settings = $this->createMock(type: AppMenuSettings::class);
			$settings->method('effective')->willReturn(['order' => [], 'pinned' => [], 'externalApps' => [], 'style' => $style]);
			$states[$style] = (new AppMenuListState(
				order: $this->createMock(type: AppMenuOrder::class),
				userSession: $session,
				settings: $settings,
				walkthrough: $tour
			))->state(l: $l);
		}

		$this->assertSame(
			expected: [
				'seen' => '1.0',
				'progress' => '',
				'appVersion' => '2.0',
				'replayLabel' => 'Replay walkthrough',
				'replayDiscard' => 'Drop your unsaved changes and start the walkthrough?',
			],
			actual: $states['workplace']['walkthrough']
		);
		$this->assertArrayNotHasKey(key: 'walkthrough', array: $states['classic']);
	}//end testTheTourStateCarriesTheReplayLabelsExceptInTheClassicMenu()
}//end class
