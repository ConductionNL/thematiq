<?php

/**
 * Unit tests for which set's overrides OverridesController reads and exports.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\OverridesController;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\OverridesThemingSync;
use OCA\Thematiq\Service\OverridesWrites;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenRegistry;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * The editor asks for the overrides of the set it is showing, which need not
 * be the instance's active one. Reading and exporting follow the `tokenSet`
 * parameter; without one — or with something that is not a set id — the
 * service decides, which means the active set.
 */
class OverridesControllerPerSetReadTest extends TestCase {

	/**
	 * The mocked request.
	 *
	 * @var IRequest&\PHPUnit\Framework\MockObject\MockObject
	 */
	private IRequest $request;

	/**
	 * The mocked overrides service.
	 *
	 * @var CustomOverridesService&\PHPUnit\Framework\MockObject\MockObject
	 */
	private CustomOverridesService $overrides;

	/**
	 * The controller under test.
	 *
	 * @var OverridesController
	 */
	private OverridesController $controller;

	/**
	 * Set up each test.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();

		$this->request = $this->createMock(type: IRequest::class);
		$this->overrides = $this->createMock(type: CustomOverridesService::class);

		$this->controller = new OverridesController(
			appName: 'thematiq',
			request: $this->request,
			writes: new OverridesWrites(
				overridesService: $this->overrides,
				cssParser: new CssParserService(),
				auditService: $this->createMock(type: ThemingAuditService::class)
			),
			themingSync: new OverridesThemingSync(
				config: $this->createMock(type: IConfig::class),
				themingService: $this->createMock(type: ThemingService::class)
			)
		);
	}//end setUp()

	/**
	 * Send `tokenSet` with the request.
	 *
	 * @param mixed $tokenSet The parameter's value.
	 *
	 * @return void
	 */
	private function asking($tokenSet): void {
		$this->request->method('getParam')->willReturnMap([['tokenSet', '', $tokenSet]]);
	}//end asking()

	/**
	 * The named set's overrides come back with the registry the editor
	 * renders them against.
	 *
	 * @spec openspec/specs/custom-css-overrides/spec.md#scenario-read-current-overrides
	 *
	 * @return void
	 * @spec openspec/specs/token-editor-ui/spec.md#scenario-the-count-matches-the-registry
	 */
	public function testReadsTheNamedSetsOverrides(): void {
		$this->asking(tokenSet: 'custom-openwoo');
		$this->overrides->expects($this->once())
			->method('read')
			->with('custom-openwoo')
			->willReturn(['--color-primary' => '#112233']);

		$data = $this->controller->getOverrides()->getData();

		$this->assertSame(expected: ['--color-primary' => '#112233'], actual: $data['overrides']);
		$this->assertNotEmpty(actual: $data['registry']);
		$this->assertNotEmpty(actual: $data['tabs']);
		// The count the editor states (token-editor-ui: the count matches the registry).
		$this->assertSame(expected: TokenRegistry::countEditable(), actual: $data['count']);
		$this->assertGreaterThan(minimum: 0, actual: $data['count']);
	}//end testReadsTheNamedSetsOverrides()

	/**
	 * The payload the admin render hands over is what the route answers for the same set,
	 * and it names the set without a request parameter.
	 *
	 * @return void
	 */
	public function testThePayloadIsWhatTheRouteAnswersForTheSameSet(): void {
		$this->asking(tokenSet: 'custom-openwoo');
		$this->overrides->method('read')->willReturnMap(
			[
				['custom-openwoo', ['--color-primary' => '#112233']],
				['nextcloud', ['--color-primary' => '#445566']],
			]
		);

		$this->assertSame(
			expected: $this->controller->getOverrides()->getData(),
			actual: $this->controller->overridesPayload(tokenSet: 'custom-openwoo')
		);
		$this->assertSame(
			expected: ['--color-primary' => '#445566'],
			actual: $this->controller->overridesPayload(tokenSet: 'nextcloud')['overrides']
		);
	}//end testThePayloadIsWhatTheRouteAnswersForTheSameSet()

	/**
	 * Anything but a non-empty string is no set named at all.
	 *
	 * @param mixed $tokenSet The parameter's value.
	 *
	 * @return void
	 */
	#[DataProvider('noSetProvider')]
	public function testNoSetNamedLeavesTheChoiceToTheService($tokenSet): void {
		$this->asking(tokenSet: $tokenSet);
		$this->overrides->expects($this->once())->method('read')->with(null)->willReturn([]);

		$this->controller->getOverrides();
	}//end testNoSetNamedLeavesTheChoiceToTheService()

	/**
	 * Parameter values that name no set.
	 *
	 * @return array<string, array{0: mixed}>
	 */
	public static function noSetProvider(): array {
		return [
			'empty' => [''],
			'not a string' => [['custom-openwoo']],
		];
	}//end noSetProvider()

	/**
	 * The export is the named set's file, as a CSS download.
	 *
	 * @return void
	 */
	public function testExportsTheNamedSetsFile(): void {
		$this->asking(tokenSet: 'custom-openwoo');
		$this->overrides->expects($this->once())
			->method('getRawContent')
			->with('custom-openwoo')
			->willReturn(":root {\n  --color-primary: #112233;\n}\n");

		$response = $this->controller->exportOverrides();

		// The response's own headers: Response::getHeaders() merges in request headers through
		// Server::get(), which needs a Nextcloud server.
		$headers = (new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers'))->getValue($response);
		$this->assertSame(expected: 'text/css', actual: $headers['Content-Type']);
		$this->assertStringContainsString(needle: 'custom-overrides.css', haystack: $headers['Content-Disposition']);
	}//end testExportsTheNamedSetsFile()

	/**
	 * Scenario: Non-admin user visits settings. Every overrides endpoint the
	 * token editor reads or writes is for administrators only: no
	 * NoAdminRequired, no PublicPage.
	 *
	 * @spec openspec/specs/token-editor-ui/spec.md
	 *
	 * @return void
	 * @spec openspec/specs/token-editor-ui/spec.md#scenario-non-admin-user-visits-settings
	 */
	public function testEveryEditEndpointIsAdminOnly(): void {
		foreach (['getOverrides', 'setOverrides', 'exportOverrides', 'importOverrides'] as $method) {
			$attributes = array_map(
				static fn ($attribute) => $attribute->getName(),
				(new \ReflectionMethod(OverridesController::class, $method))->getAttributes()
			);
			$this->assertSame(expected: [\OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting::class], actual: $attributes, message: $method);
		}
	}//end testEveryEditEndpointIsAdminOnly()
}//end class
