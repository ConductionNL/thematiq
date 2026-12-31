<?php

/**
 * Unit tests for SettingsController's email theming endpoints.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/email-theming/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\SettingsController;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\AppThemingService;
use OCA\Thematiq\Service\ComplianceReportService;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\EmailThemingSettings;
use OCA\Thematiq\Service\Exception\ConfigReadOnlyException;
use OCA\Thematiq\Service\Exception\RestrictedSetNotConfirmedException;
use OCA\Thematiq\Service\GroupThemingService;
use OCA\Thematiq\Service\SettingsConfigServices;
use OCA\Thematiq\Service\SettingsReportServices;
use OCA\Thematiq\Service\SettingsTokenSetServices;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetPreviewService;
use OCA\Thematiq\Service\TokenSetSelectionPolicy;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\UpstreamFreshnessService;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;

/**
 * Unit tests for SettingsController's email theming endpoints.
 */
class SettingsControllerTest extends TestCase {

	/**
	 * Build a controller with a stubbed EmailThemingService and inert mocks
	 * for the other constructor dependencies (unused by these tests).
	 *
	 * @param EmailThemingService $emailThemingService The stubbed service.
	 * @param ActiveTokenSetService|null $active The active set service, or an inert mock.
	 * @param TokenSetService|null $tokenSetService The token set service, or an inert mock.
	 * @param IConfig|null $config The config, or an inert mock.
	 *
	 * @return SettingsController The controller under test.
	 */
	private function makeController(
		EmailThemingService $emailThemingService,
		?ActiveTokenSetService $active = null,
		?TokenSetService $tokenSetService = null,
		?IConfig $config = null
	): SettingsController {
		return new SettingsController(
			appName: 'nldesign',
			request: $this->createMock(type: IRequest::class),
			settings: new SettingsConfigServices(
				config: $config ?? $this->createMock(type: IConfig::class),
				auditService: $this->createMock(type: ThemingAuditService::class),
				appThemingService: $this->createMock(type: AppThemingService::class),
				groupThemingService: $this->createMock(type: GroupThemingService::class)
			),
			tokenSets: new SettingsTokenSetServices(
				tokenSetService: $tokenSetService ?? $this->createMock(type: TokenSetService::class),
				previewService: $this->createMock(type: TokenSetPreviewService::class),
				activeTokenSet: $active ?? $this->createMock(type: ActiveTokenSetService::class),
				themingService: $this->createMock(type: ThemingService::class)
			),
			reports: new SettingsReportServices(
				complianceService: $this->createMock(type: ComplianceReportService::class),
				emailTheming: new EmailThemingSettings(emailThemingService: $emailThemingService),
				freshnessService: $this->createMock(type: UpstreamFreshnessService::class)
			)
		);
	}//end makeController()

	/**
	 * setEmailTheming returns HTTP 409 with the occ command strings when the
	 * service reports config.php is read-only.
	 *
	 * @return void
	 */
	public function testSetEmailThemingReturns409WithOccCommandsOnReadOnly(): void {
		$emailThemingService = $this->createMock(type: EmailThemingService::class);
		$emailThemingService->expects($this->once())->method('setFooterConfig')
			->with('Org', '', '')
			->willReturn(['orgName' => 'Org', 'accessibilityUrl' => '', 'privacyUrl' => '']);
		$emailThemingService->method('enable')
			->willThrowException(new ConfigReadOnlyException(occEnableCommand: 'occ enable-cmd', occDisableCommand: 'occ disable-cmd'));
		$emailThemingService->method('getFooterConfig')
			->willReturn(['orgName' => 'Org', 'accessibilityUrl' => '', 'privacyUrl' => '']);

		$controller = $this->makeController(emailThemingService: $emailThemingService);
		$response = $controller->setEmailTheming(true, 'Org', '', '');

		$this->assertSame(expected: 409, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'config_read_only', actual: $data['error']);
		$this->assertSame(expected: 'occ enable-cmd', actual: $data['occEnable']);
		$this->assertSame(expected: 'occ disable-cmd', actual: $data['occDisable']);
	}//end testSetEmailThemingReturns409WithOccCommandsOnReadOnly()

	/**
	 * The footer config save still succeeds (and is reported back) even
	 * when the toggle write fails because config.php is read-only —
	 * footer is applied first, independently of the toggle outcome.
	 *
	 * @return void
	 */
	public function testFooterSaveSucceedsWhenToggleFailsReadOnly(): void {
		$emailThemingService = $this->createMock(type: EmailThemingService::class);
		$emailThemingService->expects($this->once())->method('setFooterConfig')
			->with('Gemeente Voorbeeld', 'https://voorbeeld.nl/a11y', 'https://voorbeeld.nl/privacy')
			->willReturn(
				[
					'orgName' => 'Gemeente Voorbeeld',
					'accessibilityUrl' => 'https://voorbeeld.nl/a11y',
					'privacyUrl' => 'https://voorbeeld.nl/privacy',
				]
			);
		$emailThemingService->method('enable')
			->willThrowException(new ConfigReadOnlyException(occEnableCommand: 'occ enable-cmd', occDisableCommand: 'occ disable-cmd'));
		$emailThemingService->method('getFooterConfig')->willReturn(
			[
				'orgName' => 'Gemeente Voorbeeld',
				'accessibilityUrl' => 'https://voorbeeld.nl/a11y',
				'privacyUrl' => 'https://voorbeeld.nl/privacy',
			]
		);

		$controller = $this->makeController(emailThemingService: $emailThemingService);
		$response = $controller->setEmailTheming(
			true,
			'Gemeente Voorbeeld',
			'https://voorbeeld.nl/a11y',
			'https://voorbeeld.nl/privacy'
		);

		$this->assertSame(expected: 409, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'Gemeente Voorbeeld', actual: $data['footer']['orgName']);
		$this->assertSame(expected: 'https://voorbeeld.nl/a11y', actual: $data['footer']['accessibilityUrl']);
		$this->assertSame(expected: 'https://voorbeeld.nl/privacy', actual: $data['footer']['privacyUrl']);
	}//end testFooterSaveSucceedsWhenToggleFailsReadOnly()

	/**
	 * A successful enable (writable config.php, nothing foreign configured)
	 * returns status ok with the updated state.
	 *
	 * @return void
	 */
	public function testSetEmailThemingSucceeds(): void {
		$emailThemingService = $this->createMock(type: EmailThemingService::class);
		$emailThemingService->expects($this->once())->method('setFooterConfig')
			->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);
		$emailThemingService->expects($this->once())->method('enable');
		$emailThemingService->method('getState')
			->willReturn(['state' => 'enabled', 'configReadOnly' => false, 'foreignClass' => null]);
		$emailThemingService->method('getFooterConfig')
			->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);

		$controller = $this->makeController(emailThemingService: $emailThemingService);
		$response = $controller->setEmailTheming(true, '', '', '');

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'ok', actual: $data['status']);
		$this->assertSame(expected: 'enabled', actual: $data['state']['state']);
	}//end testSetEmailThemingSucceeds()

	/**
	 * The switch stores through the active set service and answers what it applied; a non-boolean is refused.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-settings-page-switches-nextclouds-theme-in-line-with-the-set-req-tqfs-013
	 */
	public function testCoreThemingFollowsStoresAndApplies(): void {
		$active = $this->createMock(type: ActiveTokenSetService::class);
		$active->expects($this->once())->method('setNextcloudFollows')->with(true)->willReturn(['primary_color']);
		$controller = $this->makeController(emailThemingService: $this->createMock(type: EmailThemingService::class), active: $active);

		$response = $controller->setCoreThemingFollows(follows: true);
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'follows' => true, 'applied' => ['primary_color']], actual: $response->getData());

		$this->assertSame(expected: 400, actual: $controller->setCoreThemingFollows(follows: 'yes')->getStatus());
	}//end testCoreThemingFollowsStoresAndApplies()

	/**
	 * The route is for administrators only: its one attribute is the admin setting, never NoAdminRequired.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-settings-page-switches-nextclouds-theme-in-line-with-the-set-req-tqfs-013
	 */
	public function testCoreThemingFollowsIsAdminOnly(): void {
		$attributes = array_map(
			static fn ($attribute) => $attribute->getName(),
			(new \ReflectionMethod(SettingsController::class, 'setCoreThemingFollows'))->getAttributes()
		);

		$this->assertSame(expected: [\OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting::class], actual: $attributes);
	}//end testCoreThemingFollowsIsAdminOnly()

	/**
	 * Both email theming endpoints carry the admin setting attribute alone, so a non-admin is refused like on the other settings routes.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/email-theming/spec.md#scenario-non-admin-access-denied
	 */
	public function testEmailThemingEndpointsAreAdminOnly(): void {
		foreach (['getEmailTheming', 'setEmailTheming'] as $method) {
			$attributes = array_map(
				static fn ($attribute) => $attribute->getName(),
				(new \ReflectionMethod(SettingsController::class, $method))->getAttributes()
			);

			$this->assertSame(expected: [\OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting::class], actual: $attributes, message: $method);
		}
	}//end testEmailThemingEndpointsAreAdminOnly()

	/**
	 * Under a configuration source the lock middleware refuses the POST, as for every other setting.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/first-time-setup/spec.md#requirement-the-settings-page-switches-nextclouds-theme-in-line-with-the-set-req-tqfs-013
	 * @spec openspec/specs/first-time-setup/spec.md#scenario-theme-as-code-disables-the-switch
	 */
	public function testCoreThemingFollowsIsLockedUnderASource(): void {
		$this->assertNotContains(
			needle: 'SettingsController::setCoreThemingFollows',
			haystack: \OCA\Thematiq\Middleware\ConfigSourceLockMiddleware::SESSION_ONLY
		);
	}//end testCoreThemingFollowsIsLockedUnderASource()

	/**
	 * "Update the Nextcloud theme now" applies the set once and never stores following (#2517).
	 *
	 * @return void
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 * @spec openspec/specs/admin-settings/spec.md#scenario-updating-the-nextcloud-theme-once
	 */
	public function testApplyCoreThemingAppliesOnceWithoutFollowing(): void {
		$active = $this->createMock(type: ActiveTokenSetService::class);
		$active->expects($this->once())->method('applyToNextcloud')->willReturn(['primary_color', 'logo']);
		$active->expects($this->never())->method('setNextcloudFollows');
		$active->method('nextcloudFollows')->willReturn(false);
		$controller = $this->makeController(emailThemingService: $this->createMock(type: EmailThemingService::class), active: $active);

		$response = $controller->applyCoreTheming();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'follows' => false, 'applied' => ['primary_color', 'logo']], actual: $response->getData());
	}//end testApplyCoreThemingAppliesOnceWithoutFollowing()

	/**
	 * The apply-once route is for administrators only, routed as a POST and locked under a configuration source.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/admin-settings/spec.md#requirement-the-name-colour-and-logo-tab-is-drawn-as-tqadminnamecolourlogo-req-aset-107
	 */
	public function testApplyCoreThemingIsAdminOnlyAndRouted(): void {
		$attributes = array_map(
			static fn ($attribute) => $attribute->getName(),
			(new \ReflectionMethod(SettingsController::class, 'applyCoreTheming'))->getAttributes()
		);
		$this->assertSame(expected: [\OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting::class], actual: $attributes);

		$routes = (string)file_get_contents(dirname(__DIR__, 3) . '/appinfo/routes.php');
		$this->assertStringContainsString(
			needle: "['name' => 'settings#applyCoreTheming', 'url' => '/settings/core-theming-apply', 'verb' => 'POST']",
			haystack: $routes
		);
		$this->assertNotContains(
			needle: 'SettingsController::applyCoreTheming',
			haystack: \OCA\Thematiq\Middleware\ConfigSourceLockMiddleware::SESSION_ONLY
		);
	}//end testApplyCoreThemingIsAdminOnlyAndRouted()
	/**
	 * A restricted set nobody confirmed answers 403 with the set id; an unknown set 400; a good one its follow state.
	 *
	 * @return void
	 */
	public function testSetTokenSetAnswers(): void {
		$active = $this->createMock(type: ActiveTokenSetService::class);
		$active->method('switchTo')->willReturnCallback(
			function (string $tokenSet): string {
				if ($tokenSet === 'restricted') {
					throw new RestrictedSetNotConfirmedException(tokenSetId: 'restricted');
				}

				if ($tokenSet === 'missing') {
					throw new \InvalidArgumentException('unknown');
				}

				return 'rijkshuisstijl';
			}
		);
		$active->method('nextcloudFollows')->willReturn(true);
		$controller = $this->makeController(emailThemingService: $this->createMock(type: EmailThemingService::class), active: $active);

		$refused = $controller->setTokenSet(tokenSet: 'restricted');
		$this->assertSame(expected: 403, actual: $refused->getStatus());
		$this->assertSame(expected: ['error' => RestrictedSetNotConfirmedException::ERROR, 'tokenSet' => 'restricted'], actual: $refused->getData());

		$unknown = $controller->setTokenSet(tokenSet: 'missing');
		$this->assertSame(expected: 400, actual: $unknown->getStatus());
		$this->assertSame(expected: ['error' => 'Invalid token set'], actual: $unknown->getData());

		$ok = $controller->setTokenSet(tokenSet: 'amsterdam');
		$this->assertSame(expected: 200, actual: $ok->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'tokenSet' => 'amsterdam', 'nextcloudFollowed' => true], actual: $ok->getData());
	}//end testSetTokenSetAnswers()

	/**
	 * The dropdown lists only the selectable sets: named ones, the active one and custom imports.
	 *
	 * @return void
	 */
	public function testGetAvailableTokenSetsIsTheSelectableList(): void {
		$appPath = sys_get_temp_dir() . '/thematiq-settings-sets-' . bin2hex(random_bytes(4));
		mkdir($appPath);
		file_put_contents($appPath . '/token-sets.json', json_encode([['id' => 'amsterdam'], ['id' => 'broken']]));
		try {
			$tokenSets = $this->createMock(type: TokenSetService::class);
			$tokenSets->method('getAppPath')->willReturn($appPath);
			$tokenSets->method('getAvailableTokenSets')->willReturn(
				[
					['id' => 'amsterdam'],
					['id' => 'broken', 'warnings' => [['kind' => TokenSetSelectionPolicy::INCOMPLETE_WARNING_KIND]]],
					['id' => 'conduction'],
					['id' => 'running'],
					['id' => 'custom-school'],
				]
			);
			$config = $this->createMock(type: IConfig::class);
			$config->method('getAppValue')->willReturnCallback(
				fn (string $app, string $key, $default = '') => ($key === 'token_set' ? 'running' : $default)
			);
			$controller = $this->makeController(
				emailThemingService: $this->createMock(type: EmailThemingService::class),
				tokenSetService: $tokenSets,
				config: $config
			);

			$response = $controller->getAvailableTokenSets();
		} finally {
			exec('rm -rf ' . escapeshellarg($appPath));
		}

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(
			expected: ['tokenSets' => [['id' => 'amsterdam'], ['id' => 'running'], ['id' => 'custom-school']]],
			actual: $response->getData()
		);
	}//end testGetAvailableTokenSetsIsTheSelectableList()
}//end class
