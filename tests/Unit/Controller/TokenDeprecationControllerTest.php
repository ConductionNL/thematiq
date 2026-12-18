<?php

/**
 * TokenDeprecationController's refusals and its tolerance of an unwritable overrides file.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/token-deprecations/spec.md#requirement-consuming-apps-can-read-every-deprecation
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use InvalidArgumentException;
use OCA\Thematiq\Controller\TokenDeprecationController;
use OCA\Thematiq\Service\AuditAndTranslation;
use OCA\Thematiq\Service\CustomOverridesService;
use OCA\Thematiq\Service\DeprecationSources;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\TokenDeprecationService;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\Attributes\CoversClass;
use PHPUnit\Framework\Attributes\UsesClass;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use RuntimeException;

/**
 * The deprecation endpoints against mocked records and overrides.
 *
 * @spec openspec/specs/token-deprecations/spec.md#requirement-consuming-apps-can-read-every-deprecation
 */
#[CoversClass(TokenDeprecationController::class)]
#[UsesClass(DeprecationSources::class)]
#[UsesClass(AuditAndTranslation::class)]
final class TokenDeprecationControllerTest extends TestCase {

	/**
	 * The records double.
	 *
	 * @var TokenDeprecationService&MockObject
	 */
	private $deprecations;

	/**
	 * The overrides double.
	 *
	 * @var CustomOverridesService&MockObject
	 */
	private $overrides;

	/**
	 * The audit double.
	 *
	 * @var ThemingAuditService&MockObject
	 */
	private $audit;

	/**
	 * Build the doubles.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->deprecations = $this->createMock(originalClassName: TokenDeprecationService::class);
		$this->overrides = $this->createMock(originalClassName: CustomOverridesService::class);
		$this->audit = $this->createMock(originalClassName: ThemingAuditService::class);
	}//end setUp()

	/**
	 * The controller over the doubles, with the given request params.
	 *
	 * @param array<string, mixed> $params The request params.
	 *
	 * @return TokenDeprecationController The controller.
	 */
	private function controller(array $params = []): TokenDeprecationController {
		$request = $this->createMock(originalClassName: IRequest::class);
		$request->method('getParam')->willReturnCallback(
			fn (string $key, $default = null) => (array_key_exists($key, $params) === true ? $params[$key] : $default)
		);
		$l = $this->createMock(originalClassName: IL10N::class);
		$l->method('t')->willReturnArgument(0);

		return new TokenDeprecationController(
			appName: 'thematiq',
			request: $request,
			sources: new DeprecationSources(deprecations: $this->deprecations, overrides: $this->overrides),
			answers: new AuditAndTranslation(audit: $this->audit, l: $l)
		);
	}//end controller()

	/**
	 * Withdrawing a token without a deprecation is a 404 naming `unknown`, and nothing is audited.
	 *
	 * @return void
	 */
	public function testWithdrawingAnUnknownDeprecationIs404(): void {
		$this->deprecations->expects($this->once())->method('withdraw')->with('--nldesign-x')
			->willThrowException(new InvalidArgumentException('unknown', 404));
		$this->audit->expects($this->never())->method('log');
		$this->overrides->expects($this->never())->method('rewriteAll');

		$response = $this->controller()->delete(token: '--nldesign-x');

		$this->assertSame(expected: 404, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'This token has no deprecation.', 'field' => 'unknown'], actual: $response->getData());
	}//end testWithdrawingAnUnknownDeprecationIs404()

	/**
	 * A refusal for a field the controller has no text for falls back to a generic 400.
	 *
	 * @return void
	 */
	public function testAnUnnamedRefusalIsAGeneric400(): void {
		$this->deprecations->expects($this->once())->method('withdraw')
			->willThrowException(new InvalidArgumentException('other'));

		$response = $this->controller()->delete(token: '--nldesign-x');

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'The deprecation was not saved.', 'field' => 'other'], actual: $response->getData());
	}//end testAnUnnamedRefusalIsAGeneric400()

	/**
	 * Notices that are not a list are refused with 400 and nothing is adopted.
	 *
	 * @return void
	 */
	public function testNoticesThatAreNotAListAreRefused(): void {
		$this->deprecations->expects($this->never())->method('adoptImportNotices');

		$response = $this->controller(params: ['notices' => 'all'])->adopt();

		$this->assertSame(expected: 400, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'The notices were not recorded.'], actual: $response->getData());
	}//end testNoticesThatAreNotAListAreRefused()

	/**
	 * A withdrawal still succeeds when the overrides file cannot be rewritten.
	 *
	 * @return void
	 */
	public function testAnUnwritableOverridesFileDoesNotFailTheChange(): void {
		$old = ['token' => '--nldesign-x', 'severity' => 'info'];
		$this->deprecations->method('withdraw')->willReturn($old);
		$this->overrides->expects($this->once())->method('ensureExists')->willThrowException(new RuntimeException('read-only'));
		$this->overrides->expects($this->never())->method('rewriteAll');
		$this->audit->expects($this->once())->method('log')->with(
			'token_deprecation_changed',
			['token' => '--nldesign-x', 'old' => $old, 'new' => null]
		);

		$response = $this->controller()->delete(token: '--nldesign-x');

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$this->assertSame(expected: ['status' => 'ok', 'deprecation' => null], actual: $response->getData());
	}//end testAnUnwritableOverridesFileDoesNotFailTheChange()
}//end class
