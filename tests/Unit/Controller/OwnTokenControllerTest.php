<?php

/**
 * OwnTokenController and TokenDeprecationController: admin-only, one audit entry per
 * successful change and none for a refused one, the file rewritten, generic error texts.
 * CatalogController::deprecations(): the public shape for consuming apps.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\CatalogController;
use OCA\Thematiq\Controller\OwnTokenController;
use OCA\Thematiq\Controller\TokenDeprecationController;
use OCA\Thematiq\Service\AuditAndTranslation;
use OCA\Thematiq\Service\ContrastService;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\DarkPaletteService;
use OCA\Thematiq\Service\DeprecationRecords;
use OCA\Thematiq\Service\DeprecationSources;
use OCA\Thematiq\Service\OverridesSetContext;
use OCA\Thematiq\Service\OverridesStorage;
use OCA\Thematiq\Service\OwnTokenService;
use OCA\Thematiq\Service\OwnTokenSources;
use OCA\Thematiq\Service\RuntimeFile\DirectoryRuntimeFileStore;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\TokenDeprecationService;
use OCA\Thematiq\Service\TokenSetService;
use OCA\Thematiq\Service\TokenValueValidator;
use OCA\Thematiq\Settings\Admin;
use OCP\App\IAppManager;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\Attribute\NoAdminRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use ReflectionMethod;

/**
 * Real services over a temp app dir; the request, the audit trail and l10n are doubles.
 *
 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
 */
final class OwnTokenControllerTest extends TestCase {

	/**
	 * The temp app dir.
	 *
	 * @var string
	 */
	private string $appDir;

	/**
	 * The stored app values.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The own tokens.
	 *
	 * @var OwnTokenService
	 */
	private OwnTokenService $ownTokens;

	/**
	 * The deprecations.
	 *
	 * @var TokenDeprecationService
	 */
	private TokenDeprecationService $deprecations;

	/**
	 * The overrides.
	 *
	 * @var CustomOverridesService
	 */
	private CustomOverridesService $overrides;

	/**
	 * The audit double.
	 *
	 * @var ThemingAuditService&MockObject
	 */
	private ThemingAuditService $audit;

	/**
	 * Set up.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->appDir = sys_get_temp_dir() . '/thematiq-own-ctl-' . bin2hex(random_bytes(4));
		mkdir($this->appDir . '/css/systems/nldesign', 0777, true);
		copy(\dirname(__DIR__, 3) . '/css/systems/nldesign/defaults.css', $this->appDir . '/css/systems/nldesign/defaults.css');
		$this->stored = [];
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->stored[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $app, string $key, $value): void {
			$this->stored[$key] = (string)$value;
		});
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn($this->appDir);
		$parser = new CssParserService();
		$records = new DeprecationRecords(config: $config);
		$this->ownTokens = new OwnTokenService(config: $config, values: new TokenValueValidator(), records: $records);
		$this->deprecations = new TokenDeprecationService(
			records: $records,
			ownTokens: $this->ownTokens,
			appManager: $appManager,
			cssParser: $parser
		);
		$dark = new DarkPaletteService(
			contrast: new ContrastService(),
			parser: $parser,
			appManager: $appManager,
			logger: $this->createMock(originalClassName: LoggerInterface::class)
		);
		$this->overrides = new CustomOverridesService(
			storage: new OverridesStorage(
				store: new DirectoryRuntimeFileStore(root: $this->appDir),
				cssParser: $parser,
				darkPalette: $dark
			),
			setContext: new OverridesSetContext(ownTokens: $this->ownTokens)
		);
		$this->audit = $this->createMock(originalClassName: ThemingAuditService::class);
	}//end setUp()

	/**
	 * Remove the temp dir.
	 *
	 * @return void
	 */
	protected function tearDown(): void {
		exec('rm -rf ' . escapeshellarg($this->appDir));
	}//end tearDown()

	/**
	 * A request double answering these params.
	 *
	 * @param array<string, mixed> $params The params.
	 *
	 * @return IRequest
	 */
	private function request(array $params): IRequest {
		$request = $this->createMock(originalClassName: IRequest::class);
		$request->method('getParam')->willReturnCallback(fn (string $key, $default = null) => ($params[$key] ?? $default));
		return $request;
	}//end request()

	/**
	 * An l10n double that returns the text.
	 *
	 * @return IL10N
	 */
	private function l10n(): IL10N {
		$l = $this->createMock(originalClassName: IL10N::class);
		$l->method('t')->willReturnArgument(0);
		return $l;
	}//end l10n()

	/**
	 * The own token controller.
	 *
	 * @param array<string, mixed> $params The request params.
	 *
	 * @return OwnTokenController
	 */
	private function own(array $params = []): OwnTokenController {
		return new OwnTokenController(
			appName: 'thematiq',
			request: $this->request(params: $params),
			tokens: new OwnTokenSources(
				ownTokens: $this->ownTokens,
				deprecations: $this->deprecations,
				overrides: $this->overrides
			),
			answers: new AuditAndTranslation(
				audit: $this->audit,
				l: $this->l10n()
			)
		);
	}//end own()

	/**
	 * The deprecation controller.
	 *
	 * @param array<string, mixed> $params The request params.
	 *
	 * @return TokenDeprecationController
	 */
	private function deprecationController(array $params = []): TokenDeprecationController {
		return new TokenDeprecationController(
			appName: 'thematiq',
			request: $this->request(params: $params),
			sources: new DeprecationSources(
				deprecations: $this->deprecations,
				overrides: $this->overrides
			),
			answers: new AuditAndTranslation(
				audit: $this->audit,
				l: $this->l10n()
			)
		);
	}//end deprecationController()

	/**
	 * Every mutating and listing method is admin-only.
	 *
	 * @return void
	 */
	public function testEndpointsAreAdminOnly(): void {
		$methods = [
			OwnTokenController::class => ['list', 'create', 'update', 'delete'],
			TokenDeprecationController::class => ['list', 'save', 'delete', 'adopt'],
		];
		foreach ($methods as $class => $names) {
			foreach ($names as $method) {
				$attributes = (new ReflectionMethod($class, $method))->getAttributes(AuthorizedAdminSetting::class);
				$this->assertCount(expectedCount: 1, haystack: $attributes, message: $class . '::' . $method);
				$this->assertSame(expected: Admin::class, actual: ($attributes[0]->getArguments()['settings'] ?? null));
				$this->assertSame(expected: [], actual: (new ReflectionMethod($class, $method))->getAttributes(NoAdminRequired::class));
			}
		}
	}//end testEndpointsAreAdminOnly()

	/**
	 * Scenario: adding a brand accent stores it, writes it to the file and audits once.
	 *
	 * @return void
	 */
	public function testCreateWritesFileAndAuditsOnce(): void {
		$this->audit->expects($this->once())->method('log')->with(
			'own_token_changed',
			$this->callback(
				callback: fn (array $c): bool => $c['token'] === '--nldesign-org-brand-accent'
					&& $c['old'] === null
					&& $c['new']['value'] === '#e17000'
			)
		);

		$response = $this->own(params: ['slug' => 'brand-accent', 'label' => 'Brand accent', 'type' => 'color', 'value' => '#e17000'])->create();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: '#e17000', actual: $response->getData()['token']['value']);
		$this->assertStringContainsString(needle: '--nldesign-org-brand-accent: #e17000;', haystack: $this->overrides->getRawContent());
	}//end testCreateWritesFileAndAuditsOnce()

	/**
	 * Scenario: a name outside the rule gets 400 naming the rule, nothing stored, nothing audited.
	 *
	 * @return void
	 */
	public function testRefusedCreateIs400WithoutAudit(): void {
		$this->audit->expects($this->never())->method('log');

		$response = $this->own(params: ['slug' => 'Brand_Accent', 'label' => 'x', 'type' => 'color', 'value' => '#000000'])->create();

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: 'name', actual: $response->getData()['field']);
		$this->assertStringContainsString(needle: 'lowercase letters', haystack: $response->getData()['error']);
		$this->assertSame(expected: [], actual: $this->ownTokens->list());
	}//end testRefusedCreateIs400WithoutAudit()

	/**
	 * Scenario: removing a deprecated token after its date drops it from the file and keeps the record as removed.
	 *
	 * @return void
	 */
	public function testRemoveKeepsDeprecationAsRemoved(): void {
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->deprecations->deprecate(
			token: '--nldesign-org-old-accent',
			input: ['severity' => 'warning', 'removalDate' => '2026-10-02'],
			today: '2026-10-02'
		);
		$this->overrides->rewriteAll();
		$this->overrides->ensureExists();

		$response = $this->own()->delete(name: '--nldesign-org-old-accent');

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertStringNotContainsString(needle: '--nldesign-org-old-accent', haystack: $this->overrides->getRawContent());
		$this->assertSame(expected: 'removed', actual: $this->deprecations->list()['--nldesign-org-old-accent']['state']);
		$this->assertSame(expected: 404, actual: $this->own()->delete(name: '--nldesign-org-old-accent')->getStatus());
	}//end testRemoveKeepsDeprecationAsRemoved()

	/**
	 * A deprecation is audited once; a refused one writes nothing.
	 *
	 * @return void
	 */
	public function testDeprecationAuditedAndRefusalNot(): void {
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->audit->expects($this->once())->method('log')->with('token_deprecation_changed');

		$refused = $this->deprecationController(
			params: ['token' => '--nldesign-org-old-accent', 'severity' => 'warning', 'replacement' => '--nldesign-org-missing']
		)->save();
		$this->assertSame(expected: 400, actual: $refused->getStatus());
		$this->assertSame(expected: 'replacement', actual: $refused->getData()['field']);

		$saved = $this->deprecationController(params: ['token' => '--nldesign-org-old-accent', 'severity' => 'warning'])->save();
		$this->assertSame(expected: 200, actual: $saved->getStatus());
		$this->assertSame(expected: 'warning', actual: $saved->getData()['deprecation']['severity']);
		$this->assertStringContainsString(needle: '/* deprecated (warning) */', haystack: $this->overrides->getRawContent());
	}//end testDeprecationAuditedAndRefusalNot()

	/**
	 * Scenario: deprecating an own token with a replacement, a date and a message
	 * keeps the token rendering its old value, marked deprecated with the severity.
	 *
	 * @spec openspec/specs/token-deprecations/spec.md#requirement-an-administrator-deprecates-a-token
	 *
	 * @return void
	 */
	public function testADeprecatedTokenStillRendersItsOldValue(): void {
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->ownTokens->create(input: ['slug' => 'brand-accent', 'label' => 'Brand', 'type' => 'color', 'value' => '#e17000']);

		$saved = $this->deprecationController(
			params: [
				'token' => '--nldesign-org-old-accent',
				'severity' => 'warning',
				'replacement' => '--nldesign-org-brand-accent',
				'removalDate' => '2027-03-01',
				'message' => 'Use the new brand accent',
			]
		)->save();

		$this->assertSame(expected: 200, actual: $saved->getStatus());
		$record = $this->deprecations->list()['--nldesign-org-old-accent'];
		$this->assertSame(expected: 'warning', actual: $record['severity']);
		$this->assertSame(expected: '--nldesign-org-brand-accent', actual: $record['replacement']);
		$this->assertSame(expected: '2027-03-01', actual: $record['removalDate']);
		$this->assertMatchesRegularExpression(
			pattern: '/--nldesign-org-old-accent:\s*#aa0000;/',
			string: $this->overrides->getRawContent()
		);
		$this->assertStringContainsString(
			needle: '/* deprecated (warning): use --nldesign-org-brand-accent, removal 2027-03-01 */',
			haystack: $this->overrides->getRawContent()
		);
	}//end testADeprecatedTokenStillRendersItsOldValue()

	/**
	 * Scenario: an administrator keeps the notices from an upload; only on that request.
	 *
	 * @return void
	 */
	public function testAdoptRecordsNotices(): void {
		$notice = ['path' => 'color.primary', 'message' => 'Use color.brand.primary instead', 'token' => '--nldesign-color-primary'];
		$response = $this->deprecationController(params: ['notices' => [$notice]])->adopt();

		$this->assertSame(expected: ['--nldesign-color-primary'], actual: $response->getData()['recorded']);
		$this->assertSame(expected: 'import', actual: $this->deprecations->list()['--nldesign-color-primary']['source']);
		$this->assertSame(expected: 'warning', actual: $this->deprecations->list()['--nldesign-color-primary']['severity']);
		$this->assertSame(expected: 'Use color.brand.primary instead', actual: $this->deprecations->list()['--nldesign-color-primary']['message']);
		$this->assertTrue(
			condition: $this->deprecationController()->list()->getData()['deprecations'][0]['own'] === false,
			message: 'a shipped name is notice only'
		);
	}//end testAdoptRecordsNotices()

	/**
	 * Scenario: a portal developer reads the deprecations; signed-in users only, no PublicPage.
	 *
	 * @return void
	 */
	public function testDeprecationsShape(): void {
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->ownTokens->create(input: ['slug' => 'brand-accent', 'label' => 'Brand', 'type' => 'color', 'value' => '#e17000']);
		$this->deprecations->deprecate(
			token: '--nldesign-org-old-accent',
			input: ['severity' => 'warning', 'replacement' => '--nldesign-org-brand-accent', 'removalDate' => '2027-03-01'],
			today: '2026-10-02'
		);

		$catalog = new CatalogController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			tokenSetService: $this->createMock(originalClassName: TokenSetService::class),
			deprecations: $this->deprecations
		);
		$rows = $catalog->deprecations()->getData()['deprecations'];

		$this->assertSame(
			expected: ['token', 'severity', 'replacement', 'removalDate', 'message', 'deprecatedAt', 'due', 'state'],
			actual: array_keys($rows[0])
		);
		$this->assertSame(expected: '--nldesign-org-brand-accent', actual: $rows[0]['replacement']);
		$method = new ReflectionMethod(CatalogController::class, 'deprecations');
		$this->assertCount(expectedCount: 1, haystack: $method->getAttributes(NoAdminRequired::class));
		$this->assertSame(expected: [], actual: $method->getAttributes(PublicPage::class));
	}//end testDeprecationsShape()
	/**
	 * Withdrawing a deprecation records the withdrawn record as the old value.
	 *
	 * @return void
	 */
	public function testWithdrawAuditsTheWithdrawnRecord(): void {
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->deprecationController(params: ['token' => '--nldesign-org-old-accent', 'severity' => 'warning'])->save();
		$logged = [];
		$this->audit->method('log')->willReturnCallback(
			static function (string $action, array $context) use (&$logged): void {
				$logged[] = $context;
			}
		);

		$this->deprecationController()->delete(token: '--nldesign-org-old-accent');

		$this->assertSame(expected: 'warning', actual: ($logged[0]['old']['severity'] ?? null));
		$this->assertNull(actual: $logged[0]['new']);
	}//end testWithdrawAuditsTheWithdrawnRecord()

	/**
	 * The list carries every own token by name, the prefix, and a deprecation only where one exists.
	 *
	 * @return void
	 */
	public function testListCarriesTheTokensWithTheirDeprecation(): void {
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->ownTokens->create(input: ['slug' => 'brand-accent', 'label' => 'Brand', 'type' => 'color', 'value' => '#e17000']);
		$this->deprecations->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'warning'], today: '2026-10-02');

		$data = $this->own()->list()->getData();

		$this->assertSame(expected: OwnTokenService::PREFIX, actual: $data['prefix']);
		$byName = array_column($data['tokens'], null, 'name');
		$names = array_keys($byName);
		sort($names);
		$this->assertSame(expected: ['--nldesign-org-brand-accent', '--nldesign-org-old-accent'], actual: $names);
		$this->assertSame(expected: '#e17000', actual: $byName['--nldesign-org-brand-accent']['value']);
		$this->assertArrayNotHasKey(key: 'deprecation', array: $byName['--nldesign-org-brand-accent']);
		$this->assertSame(expected: 'warning', actual: $byName['--nldesign-org-old-accent']['deprecation']['severity']);
	}//end testListCarriesTheTokensWithTheirDeprecation()

	/**
	 * An update keeps the name, rewrites the stylesheet and audits the old and the new token.
	 *
	 * @return void
	 */
	public function testUpdateRewritesAndAuditsOldAndNew(): void {
		$this->ownTokens->create(input: ['slug' => 'brand-accent', 'label' => 'Brand', 'type' => 'color', 'value' => '#e17000']);
		$this->audit->expects($this->once())->method('log')->with(
			'own_token_changed',
			$this->callback(
				callback: fn (array $c): bool => $c['token'] === '--nldesign-org-brand-accent'
					&& $c['old']['value'] === '#e17000'
					&& $c['new']['value'] === '#00689e'
			)
		);

		$response = $this->own(params: ['label' => 'Brand', 'type' => 'color', 'value' => '#00689e'])->update(name: '--nldesign-org-brand-accent');

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: 'ok', actual: $response->getData()['status']);
		$this->assertSame(expected: '#00689e', actual: $response->getData()['token']['value']);
		$this->assertStringContainsString(needle: '--nldesign-org-brand-accent: #00689e;', haystack: $this->overrides->getRawContent());
	}//end testUpdateRewritesAndAuditsOldAndNew()

	/**
	 * An update of a token that does not exist is refused, naming it, and audits nothing.
	 *
	 * @return void
	 */
	public function testUpdateOfAnUnknownTokenIsRefused(): void {
		$this->audit->expects($this->never())->method('log');

		$response = $this->own(params: ['label' => 'Brand', 'type' => 'color', 'value' => '#00689e'])->update(name: '--nldesign-org-nothing');

		$this->assertSame(expected: 'unknown', actual: $response->getData()['field']);
		$this->assertSame(expected: 'There is no own token with this name.', actual: $response->getData()['error']);
		$this->assertSame(expected: 404, actual: $response->getStatus());
	}//end testUpdateOfAnUnknownTokenIsRefused()

	/**
	 * A saved token whose stylesheet cannot be written is a 500 that says so, and is not audited.
	 *
	 * @return void
	 */
	public function testAStylesheetThatCannotBeWrittenIsA500(): void {
		$overrides = $this->createMock(originalClassName: CustomOverridesService::class);
		$overrides->method('rewriteAll')->willThrowException(new \RuntimeException('read-only'));
		$this->audit->expects($this->never())->method('log');
		$controller = new OwnTokenController(
			appName: 'thematiq',
			request: $this->request(params: ['slug' => 'brand-accent', 'label' => 'Brand', 'type' => 'color', 'value' => '#e17000']),
			tokens: new OwnTokenSources(ownTokens: $this->ownTokens, deprecations: $this->deprecations, overrides: $overrides),
			answers: new AuditAndTranslation(audit: $this->audit, l: $this->l10n())
		);

		$response = $controller->create();

		$this->assertSame(expected: 500, actual: $response->getStatus());
		$this->assertStringStartsWith(prefix: 'The token was saved, but the stylesheet could not be written.', string: $response->getData()['error']);
		$this->assertArrayHasKey(key: '--nldesign-org-brand-accent', array: $this->ownTokens->list());
	}//end testAStylesheetThatCannotBeWrittenIsA500()
}//end class
