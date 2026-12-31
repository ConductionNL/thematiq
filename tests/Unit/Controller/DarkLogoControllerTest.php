<?php

/**
 * GET of the own dark logo: public, and with a volume ceiling for anonymous callers.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit\Controller
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/admin-settings/spec.md#requirement-the-dark-version-of-the-logo-is-a-choice-req-aset-109
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\DarkLogoController;
use OCA\Thematiq\Service\DarkLogoService;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\NoCSRFRequired;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;
use RuntimeException;

/**
 * The route posture of the public dark logo, and its three endpoints.
 */
#[CoversClass(DarkLogoController::class)]
class DarkLogoControllerTest extends TestCase {

	/**
	 * The dark logo service.
	 *
	 * @var DarkLogoService&MockObject
	 */
	private DarkLogoService $darkLogo;

	/**
	 * The request.
	 *
	 * @var IRequest&MockObject
	 */
	private IRequest $request;

	/**
	 * The controller under test.
	 *
	 * @var DarkLogoController
	 */
	private DarkLogoController $controller;

	/**
	 * A controller over a mocked service; translations pass through.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->darkLogo = $this->createMock(type: DarkLogoService::class);
		$this->request  = $this->createMock(type: IRequest::class);
		$l10n           = $this->createMock(type: IL10N::class);
		$l10n->method('t')->willReturnArgument(0);
		$this->controller = new DarkLogoController(appName: 'thematiq', request: $this->request, darkLogo: $this->darkLogo, l10n: $l10n);
	}//end setUp()

	/**
	 * Without an own file the asset is a 404.
	 *
	 * @return void
	 */
	public function testAssetIsNotFoundWithoutAFile(): void {
		$this->darkLogo->method('read')->willReturn(null);

		$this->assertSame(expected: 404, actual: $this->controller->asset()->getStatus());
	}//end testAssetIsNotFoundWithoutAFile()

	/**
	 * The own file is served with its type and the hardening headers.
	 *
	 * @return void
	 */
	public function testAssetServesTheFileWithHardeningHeaders(): void {
		$this->darkLogo->method('read')->willReturn(['bytes' => '<svg/>', 'mime' => 'image/svg+xml']);

		$response = $this->controller->asset();

		$this->assertInstanceOf(expected: DataDisplayResponse::class, actual: $response);
		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: '<svg/>', actual: $response->getData());
		$headers = (new \ReflectionProperty(\OCP\AppFramework\Http\Response::class, 'headers'))->getValue($response);
		$this->assertSame(expected: 'image/svg+xml', actual: $headers['Content-Type']);
		$this->assertSame(expected: 'nosniff', actual: $headers['X-Content-Type-Options']);
		$this->assertSame(expected: "default-src 'none'; style-src 'unsafe-inline'; img-src data:", actual: $headers['Content-Security-Policy']);
		$this->assertSame(expected: 'public, max-age=86400', actual: $headers['Cache-Control']);
	}//end testAssetServesTheFileWithHardeningHeaders()

	/**
	 * A valid choice is saved and the state comes back.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-same-logo-in-dark-mode
	 */
	public function testSaveStoresTheModeAndReturnsTheState(): void {
		$this->darkLogo->expects($this->once())->method('setMode')->with('custom');
		$this->darkLogo->method('getMode')->willReturn('custom');
		$this->darkLogo->method('getAsset')->willReturn(['name' => 'dark.svg']);

		$response = $this->controller->save(mode: 'custom');

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'mode' => 'custom', 'asset' => ['name' => 'dark.svg']], actual: $response->getData());
	}//end testSaveStoresTheModeAndReturnsTheState()

	/**
	 * An unknown mode is a 422.
	 *
	 * @return void
	 */
	public function testSaveRejectsAnUnknownMode(): void {
		$this->darkLogo->method('setMode')->willThrowException(new RuntimeException('bad', 422));

		$response = $this->controller->save(mode: 'nope');

		$this->assertSame(expected: 422, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'Choose one of the three logos.'], actual: $response->getData());
	}//end testSaveRejectsAnUnknownMode()

	/**
	 * Choosing the own file before uploading one is a 409.
	 *
	 * @return void
	 */
	public function testSaveRejectsCustomWithoutAFile(): void {
		$this->darkLogo->method('setMode')->willThrowException(new RuntimeException('no file', 409));

		$response = $this->controller->save(mode: 'custom');

		$this->assertSame(expected: 409, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'Choose a file first.'], actual: $response->getData());
	}//end testSaveRejectsCustomWithoutAFile()

	/**
	 * A missing or failed upload is a 400 and nothing is stored.
	 *
	 * @return void
	 */
	public function testUploadRejectsAMissingOrFailedFile(): void {
		$this->request->method('getUploadedFile')->willReturnOnConsecutiveCalls(
			null,
			['name' => 'x.svg'],
			['tmp_name' => '/nonexistent', 'error' => 1]
		);
		$this->darkLogo->expects($this->never())->method('store');

		for ($i = 0; $i < 3; $i++) {
			$response = $this->controller->upload();
			$this->assertSame(expected: 400, actual: $response->getStatus());
			$this->assertSame(expected: ['error' => 'No file uploaded.'], actual: $response->getData());
		}
	}//end testUploadRejectsAMissingOrFailedFile()

	/**
	 * An upload stores the bytes under its name and returns the state.
	 *
	 * @return void
	 * @spec openspec/specs/admin-settings/spec.md#scenario-own-file
	 */
	public function testUploadStoresTheFile(): void {
		$tmp = tempnam(sys_get_temp_dir(), 'dlc');
		file_put_contents($tmp, '<svg>dark</svg>');
		$this->request->method('getUploadedFile')->with('file')->willReturn(['tmp_name' => $tmp, 'name' => 'dark.svg', 'error' => 0]);
		$this->darkLogo->expects($this->once())->method('store')->with('<svg>dark</svg>', 'dark.svg')->willReturn([]);
		$this->darkLogo->method('getMode')->willReturn('set');
		$this->darkLogo->method('getAsset')->willReturn(null);

		$response = $this->controller->upload();
		unlink($tmp);

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'mode' => 'set', 'asset' => null], actual: $response->getData());
	}//end testUploadStoresTheFile()

	/**
	 * Too large is a 413; any other refusal is a 422.
	 *
	 * @return void
	 */
	public function testUploadMapsTheRefusals(): void {
		$tmp = tempnam(sys_get_temp_dir(), 'dlc');
		file_put_contents($tmp, 'x');
		$this->request->method('getUploadedFile')->willReturn(['tmp_name' => $tmp]);
		$this->darkLogo->method('store')->willReturnOnConsecutiveCalls(
			$this->throwException(new RuntimeException('big', 413)),
			$this->throwException(new RuntimeException('script', 422))
		);

		$large = $this->controller->upload();
		$bad   = $this->controller->upload();
		unlink($tmp);

		$this->assertSame(expected: 413, actual: $large->getStatus());
		$this->assertSame(expected: ['error' => 'The file is larger than 2 MB.'], actual: $large->getData());
		$this->assertSame(expected: 422, actual: $bad->getStatus());
		$this->assertSame(expected: ['error' => 'Upload an SVG or PNG; an SVG may not contain script.'], actual: $bad->getData());
	}//end testUploadMapsTheRefusals()

	/**
	 * The asset route is public and carries the ceiling of the other public assets.
	 *
	 * @return void
	 */
	public function testTheAssetRouteIsPublicAndRateLimited(): void {
		$method = new ReflectionMethod(objectOrMethod: DarkLogoController::class, method: 'asset');

		$this->assertCount(expectedCount: 1, haystack: $method->getAttributes(PublicPage::class), message: 'the login page shows it before sign-in');
		$this->assertCount(expectedCount: 1, haystack: $method->getAttributes(NoCSRFRequired::class), message: 'an image request sends no CSRF token');

		$limits = $method->getAttributes(AnonRateLimit::class);
		$this->assertCount(expectedCount: 1, haystack: $limits, message: 'a public route carries a ceiling');
		$this->assertSame(expected: ['limit' => 480, 'period' => 60], actual: $limits[0]->getArguments());
	}//end testTheAssetRouteIsPublicAndRateLimited()
}//end class
