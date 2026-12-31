<?php

/**
 * Unit tests for the "Search and Ask AI" settings endpoints.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/changes/search-ask-assistant/specs/header-search-ask/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use InvalidArgumentException;
use OCA\Thematiq\Controller\HeaderSearchController;
use OCA\Thematiq\Service\HeaderSearchService;
use OCP\AppFramework\Http;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;

/**
 * The endpoints pass the administrator to the service and turn a refusal into a 422 with a reason.
 */
class HeaderSearchControllerTest extends TestCase {

	/**
	 * Build the controller over a service double and a signed-in administrator.
	 *
	 * @param HeaderSearchService $service The service double.
	 * @param array<string, mixed> $form The request body of a save.
	 *
	 * @return HeaderSearchController The controller.
	 */
	private function controller(HeaderSearchService $service, array $form = []): HeaderSearchController {
		$request = $this->createStub(IRequest::class);
		$request->method('getParams')->willReturn($form);
		$admin = $this->createStub(IUser::class);
		$admin->method('getUID')->willReturn('admin');
		$session = $this->createStub(IUserSession::class);
		$session->method('getUser')->willReturn($admin);
		$l10n = $this->createStub(IL10N::class);
		$l10n->method('t')->willReturnArgument(0);

		return new HeaderSearchController(
			appName: 'thematiq',
			request: $request,
			search: $service,
			userSession: $session,
			l10n: $l10n,
		);
	}//end controller()

	/**
	 * The settings come from the service for the signed-in administrator.
	 *
	 * @return void
	 */
	public function testSettingsAreReadForTheAdministrator(): void {
		$settings = ['enabled' => false, 'ask' => false, 'askPossible' => false, 'suggestions' => ['en' => [], 'nl' => []], 'provider' => null];
		$service = $this->createMock(HeaderSearchService::class);
		$service->expects($this->once())->method('settings')->with('admin')->willReturn($settings);

		$response = $this->controller(service: $service)->settings();

		$this->assertSame($settings, $response->getData());
		$this->assertSame(Http::STATUS_OK, $response->getStatus());
	}//end testSettingsAreReadForTheAdministrator()

	/**
	 * A refused save answers 422 with the reason from the disabled switch.
	 *
	 * @return void
	 */
	public function testARefusedSaveAnswers422WithTheReason(): void {
		$service = $this->createStub(HeaderSearchService::class);
		$service->method('save')->willThrowException(new InvalidArgumentException('no', HeaderSearchService::ERROR_ASK_UNAVAILABLE));

		$response = $this->controller(service: $service, form: ['enabled' => true, 'ask' => true, 'suggestions' => []])->save();

		$this->assertSame(Http::STATUS_UNPROCESSABLE_ENTITY, $response->getStatus());
		$this->assertSame('Install Context Chat and an AI provider to offer Ask AI.', $response->getData()['error']);
	}//end testARefusedSaveAnswers422WithTheReason()

	/**
	 * A save hands the form to the service and answers the saved settings.
	 *
	 * @return void
	 */
	public function testASaveAnswersTheSavedSettings(): void {
		$saved = ['enabled' => true, 'ask' => false, 'askPossible' => false, 'suggestions' => ['en' => ['Q'], 'nl' => []], 'provider' => null];
		$service = $this->createMock(HeaderSearchService::class);
		$service->expects($this->once())->method('save')->with(true, false, ['en' => ['Q']], 'admin')->willReturn($saved);

		$response = $this->controller(service: $service, form: ['enabled' => 'true', 'ask' => false, 'suggestions' => ['en' => ['Q']]])->save();

		$this->assertSame($saved, $response->getData());
	}//end testASaveAnswersTheSavedSettings()

	/**
	 * A Not helpful choice from the body is counted as not helpful.
	 *
	 * @return void
	 */
	public function testFeedbackIsCountedWithTheChoiceFromTheBody(): void {
		$service = $this->createMock(HeaderSearchService::class);
		$service->expects($this->once())->method('recordFeedback')->with(false);

		$response = $this->controller(service: $service, form: ['helpful' => 'false'])->feedback();

		$this->assertSame(['recorded' => true], $response->getData());
		$this->assertSame(Http::STATUS_OK, $response->getStatus());
	}//end testFeedbackIsCountedWithTheChoiceFromTheBody()
}//end class
