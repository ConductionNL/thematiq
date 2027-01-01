<?php

/**
 * Unit tests for the admin settings panel: the form's template and parameters, and the template source.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/admin-settings/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Settings;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\EmailThemingService;
use OCA\Thematiq\Service\PlaygroundStateService;
use OCA\Thematiq\Service\ThemePreviewService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Settings\Admin;
use OCA\Thematiq\Settings\AdminFormServices;
use OCA\Thematiq\Settings\AdminPageState;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IRequest;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;

/**
 * The panel is a plain PHP template filled by Admin::getForm(). These tests read what getForm()
 * hands the template on a fresh install, and the template source for the rules the spec sets on it.
 */
class AdminPanelTemplateTest extends TestCase {

	/**
	 * An Admin on a fresh install: nothing stored, one token set in the catalogue.
	 *
	 * @return Admin The system under test.
	 */
	private function freshAdmin(): Admin {
		$config = $this->createMock(type: IConfig::class);
		$config->method('getSystemValueString')->willReturnArgument(1);
		$config->method('getAppValue')->willReturnArgument(2);

		$tokenSets = $this->createMock(type: TokenSetService::class);
		$tokenSets->method('getAvailableTokenSets')->willReturn(
			[['id' => 'nextcloud', 'name' => 'Nextcloud', 'design_system' => 'none']]
		);
		$tokenSets->method('getAppPath')->willReturn(\dirname(__DIR__, 3));

		$email = $this->createMock(type: EmailThemingService::class);
		$email->method('getState')->willReturn(['state' => 'disabled']);
		$email->method('getFooterConfig')->willReturn(['orgName' => '', 'accessibilityUrl' => '', 'privacyUrl' => '']);

		$designSystems = $this->createMock(type: DesignSystemService::class);
		$designSystems->method('resolveActiveIconPacks')->willReturn([]);
		$designSystems->method('getDesignSystems')->willReturn([]);

		$playground = $this->createMock(type: PlaygroundStateService::class);
		$playground->method('getInitialState')->willReturn([]);

		return new Admin(
			config: $config,
			userSession: $this->createMock(type: IUserSession::class),
			services: new AdminFormServices(
				tokenSets: $tokenSets,
				emailTheming: $email,
				previews: $this->createMock(type: ThemePreviewService::class),
				designSystems: $designSystems
			),
			page: new AdminPageState(
				initialState: $this->createMock(type: IInitialState::class),
				request: $this->createMock(type: IRequest::class),
				playground: $playground,
				bootReads: null
			)
		);
	}//end freshAdmin()

	/**
	 * The template source.
	 *
	 * @return string The text of templates/settings/admin.php.
	 */
	private function template(): string {
		return (string)file_get_contents(__DIR__ . '/../../../templates/settings/admin.php');
	}//end template()

	/**
	 * Admin::getForm() answers with the settings/admin template and the form's state.
	 * @spec openspec/specs/admin-settings/spec.md#scenario-settings-panel-loads-template-with-all-parameters
	 *
	 * @return void
	 */
	public function testTheFormIsTheAdminTemplateWithItsParameters(): void {
		$response = $this->freshAdmin()->getForm();

		$this->assertSame(expected: 'settings/admin', actual: $response->getTemplateName());
		$params = $response->getParams();
		foreach (['tokenSets', 'currentTokenSet', 'hideSlogan', 'showMenuLabels'] as $key) {
			$this->assertArrayHasKey(key: $key, array: $params);
		}

		$this->assertSame(expected: 'nextcloud', actual: $params['tokenSets'][0]['id']);
	}//end testTheFormIsTheAdminTemplateWithItsParameters()

	/**
	 * With nothing stored the set is nextcloud and both switches are off.
	 * @spec openspec/specs/admin-settings/spec.md#scenario-default-values-for-fresh-installation
	 *
	 * @return void
	 */
	public function testAFreshInstallStartsOnNextcloudWithBothSwitchesOff(): void {
		$params = $this->freshAdmin()->getForm()->getParams();

		$this->assertSame(expected: 'nextcloud', actual: $params['currentTokenSet']);
		$this->assertFalse(condition: $params['hideSlogan']);
		$this->assertFalse(condition: $params['showMenuLabels']);
	}//end testAFreshInstallStartsOnNextcloudWithBothSwitchesOff()

	/**
	 * The token editor has its mount point, with a localized loading line inside it.
	 * @spec openspec/specs/admin-settings/spec.md#scenario-token-editor-mount-point-rendered
	 *
	 * @return void
	 */
	public function testTheTokenEditorMountPointCarriesALoadingLine(): void {
		$this->assertMatchesRegularExpression(
			pattern: '/<div id="nldesign-token-editor">\s*<p class="settings-hint"><\?php p\(\$l->t\(\'Loading token editor…\'\)\); \?><\/p>/',
			string: $this->template()
		);
	}//end testTheTokenEditorMountPointCarriesALoadingLine()

	/**
	 * The template is plain PHP: it loads the vanilla admin script and style and mounts no Vue app.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-template-is-plain-php
	 */
	public function testTheTemplateIsPlainPhpWithNoVueMountPoint(): void {
		$template = $this->template();

		$this->assertStringContainsString(needle: "script('thematiq', 'admin');", haystack: $template);
		$this->assertStringContainsString(needle: "style('thematiq', 'admin');", haystack: $template);
		$this->assertStringNotContainsString(needle: 'id="app"', haystack: $template);
		$this->assertStringNotContainsString(needle: 'webpack', haystack: $template);
	}//end testTheTemplateIsPlainPhpWithNoVueMountPoint()

	/**
	 * Output goes through p(); the template never prints a value unescaped.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-xss-prevention-via-output-escaping
	 */
	public function testTheTemplatePrintsNothingUnescaped(): void {
		$template = $this->template();

		$this->assertStringNotContainsString(needle: 'print_unescaped', haystack: $template);
		$this->assertDoesNotMatchRegularExpression(pattern: '/<\?=/', string: $template);
		// The only echoes are the two fixed display styles; no value is echoed.
		preg_match_all('/<\?php echo ([^;]+);/', $template, $echoes);
		foreach ($echoes[1] as $echo) {
			$this->assertStringContainsString(needle: "'display:none'", haystack: $echo);
		}
	}//end testTheTemplatePrintsNothingUnescaped()

	/**
	 * Every link that opens a new tab carries noopener noreferrer.
	 *
	 * @return void
	 */
	public function testEveryNewTabLinkIsNoopener(): void {
		preg_match_all('/<a [^>]*target="_blank"[^>]*>/', $this->template(), $links);

		$this->assertNotEmpty(actual: $links[0]);
		foreach ($links[0] as $link) {
			$this->assertStringContainsString(needle: 'rel="noopener noreferrer"', haystack: $link);
		}
	}//end testEveryNewTabLinkIsNoopener()
}//end class
