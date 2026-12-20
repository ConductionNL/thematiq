<?php

/**
 * Unit tests for the CustomTokenSetController's refusals, multi-brand errors, list and export.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\CustomTokenSetController;
use OCA\Thematiq\Service\BrandDocument;
use OCA\Thematiq\Service\BrandSelection;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomSetRecords;
use OCA\Thematiq\Service\CustomSetSources;
use OCA\Thematiq\Service\CustomSetUploadPipeline;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\MultiBrandImportService;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCP\AppFramework\Http\DataDownloadResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * The controller's early refusals and its thin list/export endpoints, against mocked services.
 *
 * @spec openspec/specs/custom-token-sets/spec.md
 */
#[CoversClass(CustomTokenSetController::class)]
#[UsesClass(CustomSetUploadPipeline::class)]
#[UsesClass(CustomSetRecords::class)]
#[UsesClass(CustomSetSources::class)]
#[UsesClass(BrandDocument::class)]
#[UsesClass(BrandSelection::class)]
class CustomTokenSetControllerEdgesTest extends TestCase {

	/**
	 * The request mock.
	 *
	 * @var IRequest&MockObject
	 */
	private $request;

	/**
	 * The custom set service mock.
	 *
	 * @var CustomTokenSetService&MockObject
	 */
	private $service;

	/**
	 * The multi-brand import mock.
	 *
	 * @var MultiBrandImportService&MockObject
	 */
	private $multiBrand;

	/**
	 * Build the mocks.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->request = $this->createMock(originalClassName: IRequest::class);
		$this->service = $this->createMock(originalClassName: CustomTokenSetService::class);
		$this->multiBrand = $this->createMock(originalClassName: MultiBrandImportService::class);
	}//end setUp()

	/**
	 * The controller with the mocks wired in.
	 *
	 * @return CustomTokenSetController The controller.
	 */
	private function controller(): CustomTokenSetController {
		$l = $this->createMock(originalClassName: IL10N::class);
		$l->method('t')->willReturnArgument(0);

		return new CustomTokenSetController(
			appName: 'thematiq',
			request: $this->request,
			pipeline: new CustomSetUploadPipeline(
				service: $this->service,
				validator: new CustomTokenSetValidator(),
				cssParser: new CssParserService(),
				converter: $this->createMock(originalClassName: TokenSetConverterService::class)
			),
			records: new CustomSetRecords(
				l: $l,
				auditService: $this->createMock(originalClassName: ThemingAuditService::class),
				config: $this->createMock(originalClassName: IConfig::class),
				themingService: $this->createMock(originalClassName: ThemingService::class)
			),
			sources: new CustomSetSources(
				designSystems: $this->createMock(originalClassName: DesignSystemService::class),
				multiBrand: $this->multiBrand
			)
		);
	}//end controller()

	/**
	 * Answer request params from a map.
	 *
	 * @param array<string, mixed> $params The params.
	 *
	 * @return void
	 */
	private function params(array $params): void {
		$this->request->method('getParam')->willReturnCallback(
			fn (string $key, $default = null) => (array_key_exists($key, $params) === true ? $params[$key] : $default)
		);
	}//end params()

	/**
	 * A blank name is refused with 400 before anything is read.
	 *
	 * @return void
	 */
	public function testUploadWithoutANameIsRefused(): void {
		$this->params(params: ['name' => '   ']);
		$this->service->expects($this->never())->method('slugify');

		$response = $this->controller()->upload();

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'A token set name is required.'], actual: $response->getData());
	}//end testUploadWithoutANameIsRefused()

	/**
	 * A name that slugifies to nothing is refused with 422.
	 *
	 * @return void
	 */
	public function testUploadWithANameWithoutLettersIsRefused(): void {
		$this->params(params: ['name' => '!!!']);
		$this->service->expects($this->once())->method('slugify')->with('!!!')->willReturn('');
		$this->request->expects($this->never())->method('getUploadedFile');

		$response = $this->controller()->upload();

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'A token set name must contain at least one letter or digit.'], actual: $response->getData());
	}//end testUploadWithANameWithoutLettersIsRefused()

	/**
	 * The import's 404 and 409 pass through as the status; anything else is a 422.
	 *
	 * @return array<string, array{int, int}> Exception code and expected status.
	 */
	public static function brandErrorProvider(): array {
		return [
			'not found' => [404, 404],
			'conflict' => [409, 409],
			'other' => [500, 422],
		];
	}//end brandErrorProvider()

	/**
	 * A failed multi-brand import answers with the exception's message and a mapped status.
	 *
	 * @param int $code The exception code.
	 * @param int $status The expected HTTP status.
	 *
	 * @return void
	 */
	#[DataProvider('brandErrorProvider')]
	public function testAFailedBrandImportMapsItsCode(int $code, int $status): void {
		$this->params(params: ['name' => 'Acme', 'content' => '{"brands":{}}', 'brands' => ['a']]);
		$this->service->method('slugify')->willReturn('acme');
		$this->multiBrand->method('brands')->willReturn([['key' => 'a']]);
		$this->multiBrand->expects($this->once())->method('import')
			->with('Acme', $this->isInstanceOf(BrandSelection::class))
			->willThrowException(new RuntimeException('Brand problem', $code));

		$response = $this->controller()->upload();

		$this->assertSame(expected: $status, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'Brand problem'], actual: $response->getData());
	}//end testAFailedBrandImportMapsItsCode()

	/**
	 * An uploaded file that cannot be read is refused with 400.
	 *
	 * @return void
	 */
	public function testAnUnreadableUploadIsRefused(): void {
		$this->params(params: ['name' => 'Acme']);
		$this->service->method('slugify')->willReturn('acme');
		$this->request->method('getUploadedFile')->willReturn(
			['tmp_name' => sys_get_temp_dir() . '/thematiq-missing-' . uniqid(), 'name' => 'x.css', 'size' => 10]
		);

		set_error_handler(static fn (): bool => true);
		try {
			$response = $this->controller()->upload();
		} finally {
			restore_error_handler();
		}

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'Could not read the uploaded file.'], actual: $response->getData());
	}//end testAnUnreadableUploadIsRefused()

	/**
	 * The upload reader refuses a missing file envelope itself, not only through its caller.
	 *
	 * @return void
	 */
	public function testTheUploadReaderRefusesAMissingFile(): void {
		$method = new \ReflectionMethod(CustomTokenSetController::class, 'readUpload');
		$response = $method->invoke($this->controller(), null);

		$this->assertInstanceOf(expected: JSONResponse::class, actual: $response);
		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'No file uploaded.'], actual: $response->getData());
	}//end testTheUploadReaderRefusesAMissingFile()

	/**
	 * The list endpoint answers with the service's sets.
	 *
	 * @return void
	 */
	public function testListAnswersWithTheStoredSets(): void {
		$this->service->expects($this->once())->method('list')->willReturn([['id' => 'custom-acme']]);

		$response = $this->controller()->list();

		$this->assertSame(expected: ['sets' => [['id' => 'custom-acme']]], actual: $response->getData());
	}//end testListAnswersWithTheStoredSets()

	/**
	 * Exporting an unknown set is a 404.
	 *
	 * @return void
	 */
	public function testExportingAnUnknownSetIs404(): void {
		$this->service->expects($this->once())->method('getRawContent')->with('custom-none')->willReturn(null);

		$response = $this->controller()->export(id: 'custom-none');

		$this->assertInstanceOf(expected: JSONResponse::class, actual: $response);
		$this->assertSame(expected: 404, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'Token set not found.'], actual: $response->getData());
	}//end testExportingAnUnknownSetIs404()

	/**
	 * Exporting a set downloads its CSS as `<id>.css`.
	 *
	 * @return void
	 */
	public function testExportingASetDownloadsItsCss(): void {
		$this->service->method('getRawContent')->with('custom-acme')->willReturn(':root { --x: 1; }');

		$response = $this->controller()->export(id: 'custom-acme');

		$this->assertInstanceOf(expected: DataDownloadResponse::class, actual: $response);
		$this->assertSame(expected: ':root { --x: 1; }', actual: $response->render());
		// getHeaders() reaches for the server container; the headers the response was built with are read directly.
		$headers = (new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers'))->getValue($response);
		$this->assertSame(expected: 'text/css', actual: $headers['Content-Type']);
		$this->assertStringContainsString(needle: 'custom-acme.css', haystack: $headers['Content-Disposition']);
	}//end testExportingASetDownloadsItsCss()

	/**
	 * Scenario: Upload endpoint is admin-only and CSRF-protected. The upload
	 * route carries only AuthorizedAdminSetting: no NoAdminRequired, so the
	 * SecurityMiddleware refuses a non-admin, and no NoCSRFRequired, so a
	 * request without the token is refused.
	 *
	 * @spec openspec/specs/custom-token-sets/spec.md
	 *
	 * @return void
	 */
	public function testTheUploadEndpointIsAdminOnlyAndKeepsCsrf(): void {
		$method = new \ReflectionMethod(CustomTokenSetController::class, 'upload');
		$attributes = array_map(static fn ($attribute) => $attribute->getName(), $method->getAttributes());
		$this->assertSame(expected: [\OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting::class], actual: $attributes);
		$doc = (string)$method->getDocComment();
		$this->assertStringNotContainsString(needle: '@NoAdminRequired', haystack: $doc);
		$this->assertStringNotContainsString(needle: '@NoCSRFRequired', haystack: $doc);
		$this->assertStringNotContainsString(needle: '@PublicPage', haystack: $doc);
	}//end testTheUploadEndpointIsAdminOnlyAndKeepsCsrf()
}//end class
