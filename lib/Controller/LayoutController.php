<?php

/**
 * The layout options: workplace layout, brand stripe and its placement,
 * navigation width, the selected navigation entry's style, login watermark,
 * header style.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Controller
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/brand-stripe/spec.md
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Kernel\Contracts\ThemingAuditServiceInterface;
use OCA\Thematiq\Service\ActiveTokenSetService;
use OCA\Thematiq\Service\LayoutOptionsService;
use OCA\Thematiq\Service\LayoutOptionValues;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;

/**
 * Stores the two layout options an administrator can set next to the other
 * display toggles, and answers with what a page now resolves to.
 *
 * A separate controller rather than another `SettingsController` method, for
 * the reason `LayerController` gives: that class is constructed by hand in
 * seven test files, and this needs three services of its own.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 * @spec openspec/specs/brand-stripe/spec.md
 */
class LayoutController extends Controller {

	/**
	 * The request parameter each layout option is read from, and its app config key, in the order they are stored.
	 *
	 * @var array<string, string>
	 */
	private const FIELDS = [
		'workplaceLayout' => LayoutOptionsService::WORKPLACE_LAYOUT_KEY,
		'brandStripe' => LayoutOptionsService::BRAND_STRIPE_KEY,
		'navigationWidth' => LayoutOptionValues::NAVIGATION_WIDTH_KEY,
		'navigationActiveStyle' => LayoutOptionValues::NAVIGATION_ACTIVE_STYLE_KEY,
		'brandStripePlacement' => LayoutOptionValues::BRAND_STRIPE_PLACEMENT_KEY,
		'loginWatermark' => LayoutOptionValues::LOGIN_WATERMARK_KEY,
		'headerStyle' => LayoutOptionValues::HEADER_STYLE_KEY,
		'brandStripeEdge' => LayoutOptionValues::BRAND_STRIPE_EDGE_KEY,
		'workplaceBarLogo' => LayoutOptionValues::WORKPLACE_BAR_LOGO_KEY,
	];

	/**
	 * Constructor.
	 *
	 * @param string $appName The app id.
	 * @param IRequest $request The current request.
	 * @param LayoutOptionsService $layoutOptions Stores and resolves the options.
	 * @param ActiveTokenSetService $activeTokenSet Names the instance-wide token set.
	 * @param ThemingAuditServiceInterface $auditService Records each change.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly LayoutOptionsService $layoutOptions,
		private readonly ActiveTokenSetService $activeTokenSet,
		private readonly ThemingAuditServiceInterface $auditService,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * Store the layout options: the workplace layout, the brand stripe and
	 * its placement, the navigation width, the selected navigation entry's
	 * style and the login watermark.
	 *
	 * Each option is read from the request parameter named in FIELDS:
	 * `workplaceLayout` (`default`, `light`), `brandStripe` (`1`, `0`),
	 * `navigationWidth` (a whole number of pixels, 200 to 480),
	 * `navigationActiveStyle` (`default`, `soft`), `brandStripePlacement`
	 * (`header-and-login`, `header`, `login`), `loginWatermark` (`1`, `0`) and
	 * `headerStyle` (`default`, `workplace`), `brandStripeEdge` (`bottom`,
	 * `top`) and `workplaceBarLogo` (`emblem`, `wordmark`, `none`); empty or
	 * absent follows the theme.
	 *
	 * Every value is validated before any is written, so a request with one
	 * bad value changes nothing. The answer carries the stored choices and
	 * what the instance-wide token set now resolves to, which is what the
	 * admin panel needs to add or drop the stylesheets on the open page.
	 *
	 * @return JSONResponse The stored and the resolved state, or HTTP 400 naming the refused field.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-layout-is-an-admin-option
	 * @spec openspec/specs/brand-stripe/spec.md#requirement-the-brand-stripe-is-an-admin-option
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-header-style-is-a-layout-option
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function save(): JSONResponse {
		$values = [];
		foreach (self::FIELDS as $param => $key) {
			$value = $this->request->getParam($param, '');
			if (is_string($value) === false || $this->layoutOptions->accepts(key: $key, value: $value) === false) {
				return new JSONResponse($this->refusal(field: $param), 400);
			}

			$values[$key] = $value;
		}

		foreach ($values as $key => $value) {
			$previous = $this->layoutOptions->setOption(key: $key, value: $value);
			$this->logChange(key: $key, change: ['old' => $previous, 'new' => $value]);
		}

		return new JSONResponse($this->savedAnswer(values: $values));
	}//end save()

	/**
	 * The answer to a saved request: the stored choices and what the token set now resolves to.
	 *
	 * @param array<string, string> $values The stored values, by option key.
	 *
	 * @return array<string, mixed> The answer's body.
	 */
	private function savedAnswer(array $values): array {
		$answer = ['status' => 'ok'];
		foreach (self::FIELDS as $param => $key) {
			$answer[$param] = $values[$key];
		}

		$answer['resolved'] = $this->layoutOptions->resolved(tokenSet: $this->activeTokenSet->getActive());

		return $answer;
	}//end savedAnswer()

	/**
	 * The answer to a request with a value its option does not accept: the
	 * request parameter it came in, and what the option wants instead.
	 *
	 * @param string $field The request parameter of the refused value.
	 *
	 * @return array<string, string> The answer's body.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-navigation-width-is-an-admin-option
	 */
	private function refusal(string $field): array {
		$reason = 'Use one of the values the option offers, or leave it empty to follow the theme.';
		if ($field === 'navigationWidth') {
			$reason = sprintf(
				'Use a width from %d to %d pixels, or leave it empty to follow the theme.',
				LayoutOptionValues::NAVIGATION_WIDTH_MIN,
				LayoutOptionValues::NAVIGATION_WIDTH_MAX
			);
		}

		return [
			'error'  => 'Unknown layout option',
			'field'  => $field,
			'reason' => $reason,
		];
	}//end refusal()

	/**
	 * Write one audit entry for an option that changed.
	 *
	 * @param string $key The app config key.
	 * @param array{old: string, new: string} $change The previously stored value and the value just stored.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/theming-audit/spec.md#requirement-complete-call-site-coverage
	 */
	private function logChange(string $key, array $change): void {
		$old = $change['old'];
		$new = $change['new'];
		if ($old === $new) {
			return;
		}

		$this->auditService->log(
			action: 'toggle_changed',
			context: [
				'key' => $key,
				'old' => $old,
				'new' => $new,
			]
		);
	}//end logChange()
}//end class
