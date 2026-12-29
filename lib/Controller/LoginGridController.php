<?php

/**
 * Thematiq Login Grid Controller.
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
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\LoginGrid;
use OCA\Thematiq\Service\LoginGridValidator;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IConfig;
use OCP\IRequest;

/**
 * The login page's widget grid per token set, for the admin editor: read the
 * set's own grid and the administrator's, store the administrator's after the
 * same checks the page applies, and remove it again. Administrators only,
 * checked by Nextcloud through `#[AuthorizedAdminSetting]` before any method runs.
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */
class LoginGridController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string $appName The app id.
	 * @param IRequest $request The request.
	 * @param IConfig $config Holds the administrator's grids.
	 * @param DesignSystemService $designSystems Reads a set's manifest entry.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly IConfig $config,
		private readonly DesignSystemService $designSystems,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * The set's own grid (`default`, as written in its manifest, or derived
	 * from its aside) and the administrator's (`override`, or null).
	 *
	 * @param string $id The token set.
	 *
	 * @return JSONResponse The grids, or 404 for an unknown set.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function show(string $id): JSONResponse {
		$login = $this->login(id: $id);
		if ($login === null) {
			return new JSONResponse(['error' => 'unknown_set'], 404);
		}

		return new JSONResponse(
			[
				'tokenSet' => $id,
				'types' => LoginGrid::TYPES,
				'default' => $this->defaultGrid(login: $login),
				'override' => $this->override(id: $id),
			]
		);
	}//end show()

	/**
	 * Store the administrator's grid for a set, after the page's checks.
	 *
	 * @param string $id The token set.
	 * @param mixed $grid The grid: `{formSide, widgets}`.
	 *
	 * @return JSONResponse 200, 400 with the refused fields, or 404 for an unknown set.
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - LoginGridValidator holds the grid's pure checks.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function update(string $id, mixed $grid = null): JSONResponse {
		if ($this->login(id: $id) === null) {
			return new JSONResponse(['error' => 'unknown_set'], 404);
		}

		$errors = LoginGridValidator::errors(grid: $grid);
		if ($errors !== []) {
			return new JSONResponse(['error' => 'invalid_grid', 'errors' => $errors], 400);
		}

		$stored = [
			'formSide' => ($grid['formSide'] ?? 'start'),
			'widgets' => array_values($grid['widgets']),
		];
		$this->config->setAppValue(AppIdentity::APP_ID, LoginGrid::OVERRIDE_PREFIX . $id, (string)json_encode($stored));

		return new JSONResponse(['status' => 'ok', 'tokenSet' => $id, 'override' => $stored]);
	}//end update()

	/**
	 * Remove the administrator's grid: the set's own grid is drawn again.
	 *
	 * @param string $id The token set.
	 *
	 * @return JSONResponse 200, or 404 for an unknown set.
	 *
	 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
	 */
	#[AuthorizedAdminSetting(AdminSetting::CLASS_NAME)]
	public function destroy(string $id): JSONResponse {
		if ($this->login(id: $id) === null) {
			return new JSONResponse(['error' => 'unknown_set'], 404);
		}

		$this->config->deleteAppValue(AppIdentity::APP_ID, LoginGrid::OVERRIDE_PREFIX . $id);
		return new JSONResponse(['status' => 'ok', 'tokenSet' => $id]);
	}//end destroy()

	/**
	 * A set's `login` block (empty when it has none), or null for a set that does not exist.
	 *
	 * @param string $id The token set.
	 *
	 * @return array<array-key, mixed>|null The block.
	 */
	private function login(string $id): ?array {
		if (preg_match('/^[a-z0-9][a-z0-9_-]{0,63}$/', $id) !== 1) {
			return null;
		}

		$meta = $this->designSystems->getTokenSetMeta(tokenSetId: $id);
		if ($meta === []) {
			return null;
		}

		$login = ($meta['login'] ?? []);
		if (is_array($login) === false) {
			return [];
		}

		return $login;
	}//end login()

	/**
	 * The set's own grid as written, or the grid of its aside, unresolved.
	 *
	 * @param array<array-key, mixed> $login The set's `login` block.
	 *
	 * @return array<array-key, mixed>|null The grid.
	 */
	private function defaultGrid(array $login): array|null {
		if (is_array($login['grid'] ?? null) === true) {
			return $login['grid'];
		}

		$aside = ($login['aside'] ?? null);
		if (is_array($aside) === false) {
			return null;
		}

		return ['formSide' => 'start', 'widgets' => $this->asideWidgets(aside: $aside)];
	}//end defaultGrid()

	/**
	 * The full-width widgets an aside stands for: its figures, then its feature.
	 *
	 * @param array<array-key, mixed> $aside The set's `aside` block.
	 *
	 * @return array<int, mixed> The widgets.
	 */
	private function asideWidgets(array $aside): array {
		$widgets = [];
		if (is_array($aside['figures'] ?? null) === true) {
			$widgets[] = $this->fullWidth(id: 'figures', key: LoginGrid::FIGURES, row: 0, props: ['figures' => $aside['figures']]);
		}

		if (is_array($aside['feature'] ?? null) === true) {
			$widgets[] = $this->fullWidth(id: 'feature', key: LoginGrid::FEATURE, row: count($widgets), props: $aside['feature']);
		}

		return $widgets;
	}//end asideWidgets()

	/**
	 * A widget across the panel on one row, its props as written.
	 *
	 * @param string $id The widget's id.
	 * @param string $key Its type.
	 * @param int $row Its row.
	 * @param array<array-key, mixed> $props Its props.
	 *
	 * @return array<string, mixed> The widget.
	 */
	private function fullWidth(string $id, string $key, int $row, array $props): array {
		return [
			'id' => $id,
			'widgetKey' => $key,
			'gridX' => 0,
			'gridY' => $row,
			'gridWidth' => LoginGrid::COLUMNS,
			'gridHeight' => 1,
			'props' => $props,
		];
	}//end fullWidth()

	/**
	 * The administrator's grid for a set, or null.
	 *
	 * @param string $id The token set.
	 *
	 * @return array<array-key, mixed>|null The grid.
	 */
	private function override(string $id): ?array {
		$stored = json_decode($this->config->getAppValue(AppIdentity::APP_ID, LoginGrid::OVERRIDE_PREFIX . $id, ''), true);
		if (is_array($stored) === false) {
			return null;
		}

		return $stored;
	}//end override()
}//end class
