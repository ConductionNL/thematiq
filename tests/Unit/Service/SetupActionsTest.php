<?php

/**
 * Tests for the first-time setup's apply and skip actions.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/first-time-setup/spec.md#requirement-nothing-changes-until-apply-req-tqfs-003
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use InvalidArgumentException;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Kernel\Contracts\TokenSetLicenceServiceInterface;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\AppMenuSettings;
use OCA\Thematiq\Service\Exception\RestrictedSetNotConfirmedException;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCA\Thematiq\Service\RestrictedSetGate;
use OCA\Thematiq\Service\ScheduledCoreThemingSync;
use OCA\Thematiq\Service\SetupActions;
use OCA\Thematiq\Service\SetupRecords;
use OCA\Thematiq\Service\SetupRequest;
use OCA\Thematiq\Service\SetupWriters;
use OCA\Thematiq\Service\TokenSetService;
use OCP\AppFramework\Utility\ITimeFactory;
use OCP\IConfig;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * Apply checks the whole request first, writes each part, and completes only when every part was applied.
 */
class SetupActionsTest extends TestCase {

	/**
	 * The app values of thematiq.
	 *
	 * @var array<string, string>
	 */
	private array $store = [];

	/**
	 * The audit entries written, as [action, context].
	 *
	 * @var array<int, array{0: string, 1: array<string, mixed>}>
	 */
	private array $audit = [];

	/**
	 * The sets switched to.
	 *
	 * @var array<int, string>
	 */
	private array $switched = [];

	/**
	 * The licence confirmations stored.
	 *
	 * @var array<int, string>
	 */
	private array $confirmed = [];

	/**
	 * The core theming sync double.
	 *
	 * @var ScheduledCoreThemingSync&MockObject
	 */
	private ScheduledCoreThemingSync&MockObject $coreSync;

	/**
	 * The layout double.
	 *
	 * @var LayoutOptionsService&MockObject
	 */
	private LayoutOptionsService&MockObject $layout;

	/**
	 * What the layout double resolves each option to; 'default' when absent.
	 *
	 * @var array<string, string>
	 */
	private array $resolved = [];

	/**
	 * Build the actions over in-memory doubles.
	 *
	 * @param array<int, string> $restricted The restricted sets.
	 * @param array<int, string> $unconfirmed The restricted sets without a confirmation.
	 *
	 * @return SetupActions The actions.
	 */
	private function make(array $restricted = [], array $unconfirmed = []): SetupActions {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, $default = '') => ($this->store[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, $value): void {
				$this->store[$key] = (string)$value;
			}
		);
		$config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->store[$key]);
			}
		);

		$gate = $this->createMock(type: RestrictedSetGate::class);
		$gate->method('isRestricted')->willReturnCallback(fn (string $tokenSetId) => in_array($tokenSetId, $restricted, true));
		$gate->method('assertMayApply')->willReturnCallback(
			function (string $tokenSetId) use ($unconfirmed): void {
				if (in_array($tokenSetId, $unconfirmed, true) === true) {
					throw new RestrictedSetNotConfirmedException(tokenSetId: $tokenSetId);
				}
			}
		);
		$tokenSets = $this->createMock(type: TokenSetService::class);
		$tokenSets->method('isValidTokenSet')->willReturnCallback(
			fn (string $tokenSetId) => in_array($tokenSetId, ['nextcloud', 'amsterdam', 'zuiddrecht'], true)
		);
		$tokenSets->method('licenceGate')->willReturn($gate);

		$active = $this->createMock(type: ActiveTokenSetService::class);
		$active->method('getActive')->willReturn('nextcloud');
		$active->method('switchTo')->willReturnCallback(
			function (string $tokenSet): string {
				$this->switched[] = $tokenSet;
				$this->store['token_set'] = $tokenSet;
				return 'nextcloud';
			}
		);

		$licences = $this->createMock(type: TokenSetLicenceServiceInterface::class);
		$licences->method('confirm')->willReturnCallback(
			function (string $tokenSetId, string $uid): array {
				$this->confirmed[] = $tokenSetId . ':' . $uid;
				return [];
			}
		);

		$this->coreSync = $this->createMock(type: ScheduledCoreThemingSync::class);
		$this->layout = $this->createMock(type: LayoutOptionsService::class);
		$this->layout->method('resolve')->willReturnCallback(
			fn (string $key, string $tokenSet): string => ($this->resolved[$key] ?? 'default')
		);
		$this->layout->method('setOption')->willReturnCallback(
			function (string $key, string $value): string {
				$this->store[$key] = $value;
				return '';
			}
		);

		$audit = $this->createMock(type: ThemingAuditServiceInterface::class);
		$audit->method('log')->willReturnCallback(
			function (string $action, array $context = []): void {
				$this->audit[] = [$action, $context];
			}
		);
		$time = $this->createMock(type: ITimeFactory::class);
		$time->method('getTime')->willReturn(1795786320);

		return new SetupActions(
			records: new SetupRecords(config: $config, audit: $audit, time: $time),
			request: new SetupRequest(tokenSets: $tokenSets, active: $active),
			writers: new SetupWriters(active: $active, licences: $licences, coreSync: $this->coreSync, layout: $this->layout),
			menu: new AppMenuSettings(config: $config),
		);
	}//end make()

	/**
	 * A full apply writes every part through its own path, then completes.
	 *
	 * The set becomes the active one, the slogan flag and the menu defaults are stored, and a set
	 * that draws no workplace top bar gets one when the menu is on. What a visitor or a user who is
	 * not an administrator then sees is the rendering the hide-slogan and apps-menu specs prove.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-an-open-set-is-applied
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-the-slogan-is-hidden-on-the-login-page
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-the-menu-defaults-reach-everyone
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-turning-the-menu-on-brings-the-workplace-top-bar
	 *
	 * @return void
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-the-sets-logo-colours-and-favicon-reach-nextcloud
	 */
	public function testApplyWritesEveryPartThenCompletes(): void {
		$actions = $this->make();
		$this->coreSync->expects($this->once())->method('sync')->with('amsterdam')->willReturn(['primary_color', 'logo']);

		$result = $actions->apply(
			request: [
				'tokenSet' => 'amsterdam',
				'nextcloudThemeFollows' => true,
				'loginStyle' => 'house-style',
				'hideSlogan' => true,
				'menu' => ['enabled' => true, 'columns' => 3, 'payoff' => false],
			],
			uid: 'admin'
		);

		$this->assertSame(expected: ['house-style', 'nextcloud-theme', 'login-page', 'apps-menu'], actual: $result['applied']);
		$this->assertSame(expected: [], actual: $result['failed']);
		$this->assertTrue(condition: $result['completed']);
		$this->assertSame(expected: ['amsterdam'], actual: $this->switched);
		$this->assertSame(expected: '1', actual: $this->store['core_theming_follows_set']);
		$this->assertSame(expected: '1', actual: $this->store['hide_slogan']);
		$this->assertSame(expected: '"workplace"', actual: $this->store['menu.style']);
		$this->assertSame(expected: '3', actual: $this->store['menu.columns']);
		$this->assertSame(expected: 'false', actual: $this->store['menu.payoff']);
		$this->assertSame(expected: 'workplace', actual: $this->store['header_style']);
		$this->assertSame(expected: 'light', actual: $this->store['workplace_layout']);
		$this->assertSame(
			expected: ['by' => 'admin', 'at' => gmdate('Y-m-d\TH:i:s\Z', 1795786320)],
			actual: json_decode($this->store['setup.completed'], true)
		);
		$this->assertContains(needle: 'setup_completed', haystack: array_column($this->audit, 0));
		$this->assertContains(needle: 'theming_sync_applied', haystack: array_column($this->audit, 0));
	}//end testApplyWritesEveryPartThenCompletes()

	/**
	 * The apps menu step sends Show titles before Show payoff; Apply stores it as the administrator's
	 * value (apps-menu-show-titles REQ-TQMT-004).
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-menu-settings-and-the-setup-wizard-offer-show-titles-req-tqmt-004
	 *
	 * @return void
	 * @spec openspec/specs/apps-menu-settings/spec.md#scenario-the-setup-wizard-stores-titles
	 */
	public function testTheWizardStoresShowTitles(): void {
		$keys = \OCA\Thematiq\Service\SetupRequest::MENU_KEYS;
		$this->assertLessThan(maximum: array_search('payoff', $keys, true), actual: array_search('titles', $keys, true));

		$actions = $this->make();
		$actions->apply(
			request: ['tokenSet' => 'amsterdam', 'menu' => ['enabled' => true, 'titles' => false, 'payoff' => true]],
			uid: 'admin'
		);

		$this->assertSame(expected: 'false', actual: $this->store['menu.titles']);
		$this->assertSame(expected: 'true', actual: $this->store['menu.payoff']);
	}//end testTheWizardStoresShowTitles()

	/**
	 * The apps menu step sends the two create switches; a wizard built before them still sends the
	 * former key, which sets both and is never stored.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/apps-menu-settings/spec.md#requirement-the-former-create-switch-moves-into-the-two-new-switches-req-tqqt-002
	 */
	public function testTheMenuStepSendsTheCreateSwitches(): void {
		$actions = $this->make();
		$this->coreSync->method('sync')->willReturn([]);
		$actions->apply(
			request: ['tokenSet' => 'amsterdam', 'menu' => ['enabled' => true, 'showCreateButton' => false, 'showCreateRow' => true]],
			uid: 'admin'
		);
		$this->assertSame(expected: 'false', actual: $this->store['menu.showCreateButton']);
		$this->assertSame(expected: 'true', actual: $this->store['menu.showCreateRow']);

		$this->make()->apply(request: ['tokenSet' => 'amsterdam', 'menu' => ['enabled' => true, 'showCreateActions' => false]], uid: 'admin');
		$this->assertSame(expected: 'false', actual: $this->store['menu.showCreateRow']);
		$this->assertArrayNotHasKey(key: 'menu.showCreateActions', array: $this->store);
	}//end testTheMenuStepSendsTheCreateSwitches()

	/**
	 * The apps menu step's Contacts button switch (TqSetupAppMenu) is stored as the administrator's
	 * `menu.showContactsMenu`.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
	 *
	 * @return void
	 */
	public function testTheMenuStepSendsTheContactsSwitch(): void {
		$actions = $this->make();
		$this->coreSync->method('sync')->willReturn([]);
		$actions->apply(request: ['tokenSet' => 'amsterdam', 'menu' => ['enabled' => true, 'showContactsMenu' => false]], uid: 'admin');

		$this->assertSame(expected: 'false', actual: $this->store['menu.showContactsMenu']);
	}//end testTheMenuStepSendsTheContactsSwitch()

	/**
	 * A wrong value refuses the whole request and stores nothing.
	 *
	 * @return void
	 */
	public function testAWrongValueStoresNothing(): void {
		$actions = $this->make();

		try {
			$actions->apply(request: ['tokenSet' => 'zuiddrecht', 'menu' => ['columns' => 9]], uid: 'admin');
			$this->fail(message: 'A wrong value was accepted');
		} catch (InvalidArgumentException $e) {
			$this->assertSame(expected: 'menu.columns', actual: $e->getMessage());
		}

		$this->assertSame(expected: [], actual: $this->store);
		$this->assertSame(expected: [], actual: $this->switched);
	}//end testAWrongValueStoresNothing()

	/**
	 * Unknown keys, unknown sets and wrong types are named.
	 *
	 * @return void
	 */
	public function testUnknownKeysAndWrongTypesAreNamed(): void {
		$actions = $this->make();
		$cases = [
			'seed' => ['tokenSet' => 'amsterdam', 'seed' => true],
			'tokenSet' => ['tokenSet' => 'nope'],
			'hideSlogan' => ['tokenSet' => 'amsterdam', 'hideSlogan' => 'yes'],
			'loginStyle' => ['tokenSet' => 'amsterdam', 'loginStyle' => 'dark'],
			'menu.style' => ['tokenSet' => 'amsterdam', 'menu' => ['style' => 'classic']],
			'menu' => ['tokenSet' => 'amsterdam', 'menu' => 'on'],
			'confirmRestricted' => ['tokenSet' => 'amsterdam', 'confirmRestricted' => true],
		];
		foreach ($cases as $key => $request) {
			try {
				$actions->check(request: $request);
				$this->fail(message: 'Accepted ' . $key);
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: $key, actual: $e->getMessage());
			}
		}
	}//end testUnknownKeysAndWrongTypesAreNamed()

	/**
	 * An unconfirmed restricted set is refused without the confirmation, and confirmed then applied with it.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-a-restricted-set-needs-the-statement
	 *
	 * @return void
	 */
	public function testTheLicenceGate(): void {
		$actions = $this->make(restricted: ['zuiddrecht'], unconfirmed: ['zuiddrecht']);

		try {
			$actions->apply(request: ['tokenSet' => 'zuiddrecht'], uid: 'admin');
			$this->fail(message: 'An unconfirmed restricted set was applied');
		} catch (RestrictedSetNotConfirmedException $e) {
			$this->assertSame(expected: [], actual: $this->switched);
		}

		$result = $actions->apply(request: ['tokenSet' => 'zuiddrecht', 'confirmRestricted' => true], uid: 'admin');
		$this->assertSame(expected: ['zuiddrecht:admin'], actual: $this->confirmed);
		$this->assertSame(expected: 'licence', actual: $result['applied'][0]);
		$this->assertSame(expected: ['zuiddrecht'], actual: $this->switched);
	}//end testTheLicenceGate()

	/**
	 * A failed part is reported, the others still apply, and completion waits.
	 *
	 * @return void
	 */
	public function testAFailedPartIsReportedAndCompletionWaits(): void {
		$actions = $this->make();
		$this->coreSync->method('sync')->willThrowException(new RuntimeException('disk full'));

		$result = $actions->apply(
			request: ['tokenSet' => 'amsterdam', 'nextcloudThemeFollows' => true, 'menu' => ['enabled' => false]],
			uid: 'admin'
		);

		$this->assertSame(expected: ['nextcloud-theme'], actual: $result['failed']);
		$this->assertSame(expected: ['house-style', 'login-page', 'apps-menu'], actual: $result['applied']);
		$this->assertFalse(condition: $result['completed']);
		$this->assertArrayNotHasKey(key: 'setup.completed', array: $this->store);
	}//end testAFailedPartIsReportedAndCompletionWaits()

	/**
	 * With the switch off Nextcloud's theme is left alone, and Apply says so.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
	 *
	 * @return void
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-off-leaves-nextclouds-theme-alone
	 */
	public function testTheSwitchOffSaysNextcloudKeepsItsTheme(): void {
		$actions = $this->make();
		$this->coreSync->expects($this->never())->method('sync');

		$result = $actions->apply(
			request: ['tokenSet' => 'amsterdam', 'nextcloudThemeFollows' => false, 'menu' => ['enabled' => false]],
			uid: 'admin'
		);

		$this->assertContains(needle: 'nextcloud-theme', haystack: $result['applied']);
		$this->assertSame(expected: ['follows' => false, 'applied' => [], 'missing' => []], actual: $result['nextcloudTheme']);
		$this->assertSame(expected: '0', actual: $this->store['core_theming_follows_set']);
	}//end testTheSwitchOffSaysNextcloudKeepsItsTheme()

	/**
	 * A slot core refused (an SVG favicon without Imagick SVG support) is named as not applied.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-done-step-sums-up-and-offers-the-apps-menu-walkthrough-req-tqfs-011
	 *
	 * @return void
	 */
	public function testASlotCoreRefusedIsNamed(): void {
		$actions = $this->make();
		$this->coreSync->method('themingParams')->willReturn(
			['primary_color' => '#e30613', 'background_color' => '#ffffff', 'logo' => 'img/logos/zuiddrecht.svg', 'favicon' => 'img/logos/zuiddrecht.svg']
		);
		$this->coreSync->method('sync')->willReturn(['primary_color', 'background_color', 'logo', 'background']);

		$result = $actions->apply(
			request: ['tokenSet' => 'zuiddrecht', 'nextcloudThemeFollows' => true, 'menu' => ['enabled' => false]],
			uid: 'admin'
		);

		$this->assertTrue(condition: $result['completed']);
		$this->assertSame(
			expected: ['follows' => true, 'applied' => ['primary_color', 'background_color', 'logo'], 'missing' => ['favicon']],
			actual: $result['nextcloudTheme']
		);
	}//end testASlotCoreRefusedIsNamed()

	/**
	 * The Nextcloud login removes the login context; following the house style keeps an empty list.
	 *
	 * @return void
	 */
	public function testTheNextcloudLoginRemovesTheLoginContext(): void {
		$actions = $this->make();
		$actions->apply(request: ['tokenSet' => 'amsterdam', 'loginStyle' => 'nextcloud'], uid: 'admin');
		$this->assertSame(expected: ['user', 'guest', 'public', 'error'], actual: json_decode($this->store['themed_contexts'], true));

		$actions->apply(request: ['tokenSet' => 'amsterdam', 'loginStyle' => 'house-style'], uid: 'admin');
		$this->assertSame(expected: ['user', 'guest', 'public', 'error', 'login'], actual: json_decode($this->store['themed_contexts'], true));
	}//end testTheNextcloudLoginRemovesTheLoginContext()

	/**
	 * Stored contexts that are not a JSON list count as none, so the Nextcloud login stores every context but login.
	 *
	 * @return void
	 */
	public function testUnreadableStoredContextsCountAsNone(): void {
		$this->store['themed_contexts'] = 'not json';
		$this->make()->apply(request: ['tokenSet' => 'amsterdam', 'loginStyle' => 'nextcloud'], uid: 'admin');
		$this->assertSame(expected: ['user', 'guest', 'public', 'error'], actual: json_decode($this->store['themed_contexts'], true));
	}//end testUnreadableStoredContextsCountAsNone()

	/**
	 * Theming values the sync refused entirely fail the Nextcloud theme step, unaudited.
	 *
	 * @return void
	 */
	public function testThemingValuesThatDidNotValidateFailTheStep(): void {
		$actions = $this->make();
		$this->coreSync->method('themingParams')->willReturn(['primary_color' => 'nonsense']);
		$this->coreSync->method('sync')->willReturn([]);

		$result = $actions->apply(
			request: ['tokenSet' => 'amsterdam', 'nextcloudThemeFollows' => true, 'menu' => ['enabled' => false]],
			uid: 'admin'
		);

		$this->assertSame(expected: ['nextcloud-theme'], actual: $result['failed']);
		$this->assertFalse(condition: $result['completed']);
		$this->assertNotContains(needle: 'theming_sync_applied', haystack: array_column($this->audit, 0));
	}//end testThemingValuesThatDidNotValidateFailTheStep()

	/**
	 * The menu off stores classic alone and leaves the top bar.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-the-menu-off-keeps-nextclouds-own-menu
	 *
	 * @return void
	 */
	public function testTheMenuOffStoresClassicAlone(): void {
		$actions = $this->make();
		$this->layout->expects($this->never())->method('setOption');

		$actions->apply(request: ['tokenSet' => 'nextcloud', 'menu' => ['enabled' => false]], uid: 'admin');

		$this->assertSame(expected: '"classic"', actual: $this->store['menu.style']);
		$this->assertArrayNotHasKey(key: 'menu.columns', array: $this->store);
		$this->assertArrayNotHasKey(key: 'header_style', array: $this->store);
	}//end testTheMenuOffStoresClassicAlone()

	/**
	 * A set that already draws the workplace top bar (light layout, workplace header) gets neither
	 * option written when the menu is on.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-apps-menu-step-is-one-switch-req-tqfs-010
	 *
	 * @return void
	 */
	public function testTheMenuOnLeavesATopBarTheSetDrawsAlone(): void {
		$this->resolved = ['workplace_layout' => 'light', 'header_style' => 'workplace'];
		$actions = $this->make();
		$this->layout->expects($this->never())->method('setOption');

		$actions->apply(request: ['tokenSet' => 'zuiddrecht', 'menu' => ['enabled' => true]], uid: 'admin');

		$this->assertSame(expected: '"workplace"', actual: $this->store['menu.style']);
		$this->assertArrayNotHasKey(key: 'header_style', array: $this->store);
		$this->assertArrayNotHasKey(key: 'workplace_layout', array: $this->store);
	}//end testTheMenuOnLeavesATopBarTheSetDrawsAlone()

	/**
	 * Skip stores who and when, and nothing else.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-skip-keeps-nextcloud-as-it-is
	 *
	 * @return void
	 */
	public function testSkipChangesNothingElse(): void {
		$actions = $this->make();
		$actions->skip(uid: 'noor');

		$this->assertSame(expected: ['setup.skipped'], actual: array_keys($this->store));
		$this->assertSame(expected: 'noor', actual: json_decode($this->store['setup.skipped'], true)['by']);
		$this->assertSame(expected: [['setup_skipped', []]], actual: $this->audit);
	}//end testSkipChangesNothingElse()

	/**
	 * Skip on a later step keeps a set the administrator uploaded on the house
	 * style step: it stays among the own sets and does not become active.
	 *
	 * @spec openspec/specs/first-time-setup/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-skip-on-a-later-step-keeps-an-uploaded-set
	 */
	public function testSkipKeepsAnUploadedSetWithoutActivatingIt(): void {
		$manifest = json_encode(['custom-gemeente-voorbeeld' => ['name' => 'Gemeente Voorbeeld', 'design_system' => 'nldesign']]);
		$this->store['custom_token_sets'] = (string)$manifest;
		$this->store['token_set'] = 'nextcloud';

		$this->make()->skip(uid: 'noor');

		$this->assertSame(expected: $manifest, actual: $this->store['custom_token_sets']);
		$this->assertSame(expected: 'nextcloud', actual: $this->store['token_set']);
		$this->assertSame(expected: ['custom_token_sets', 'token_set', 'setup.skipped'], actual: array_keys($this->store));
	}//end testSkipKeepsAnUploadedSetWithoutActivatingIt()
}//end class
