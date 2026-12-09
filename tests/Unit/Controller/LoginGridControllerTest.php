<?php

/**
 * Thematiq Login Grid Controller Test.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/login-widget-grid/specs/login-widget-grid/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\LoginGridController;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\IConfig;
use OCP\IRequest;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use ReflectionMethod;

/**
 * The admin endpoint of the login page's widget grid.
 */
class LoginGridControllerTest extends TestCase {

	/**
	 * The app config.
	 *
	 * @var IConfig&MockObject
	 */
	private IConfig $config;

	/**
	 * The stored values, by key.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The controller under test.
	 *
	 * @var LoginGridController
	 */
	private LoginGridController $controller;

	/**
	 * A kvk set with an aside, and nothing else.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->stored = [];
		$this->config = $this->createMock(originalClassName: IConfig::class);
		$this->config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, string $default) => ($this->stored[$key] ?? $default));
		$this->config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->stored[$key] = $value;
			}
		);
		$this->config->method('deleteAppValue')->willReturnCallback(
			function (string $app, string $key): void {
				unset($this->stored[$key]);
			}
		);
		$sets = $this->createMock(originalClassName: DesignSystemService::class);
		$sets->method('getTokenSetMeta')->willReturnCallback(
			fn (string $id) => match ($id) {
				'kvk' => ['id' => 'kvk', 'login' => ['aside' => ['feature' => ['title' => 'Werkplek']]]],
				'zuiddrecht' => ['id' => 'zuiddrecht'],
				'gridded' => ['id' => 'gridded', 'login' => ['grid' => ['formSide' => 'end', 'widgets' => []]]],
				'odd' => ['id' => 'odd', 'login' => 'not a block'],
				'figures' => ['id' => 'figures', 'login' => ['aside' => ['figures' => [['value' => '12']], 'feature' => ['title' => 'Werkplek']]]],
				default => [],
			}
		);
		$this->controller = new LoginGridController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			config: $this->config,
			designSystems: $sets
		);
	}//end setUp()

	/**
	 * Every method is for administrators only, checked by Nextcloud before it runs.
	 *
	 * @return void
	 */
	public function testEveryMethodIsAdminOnly(): void {
		foreach (['show', 'update', 'destroy'] as $method) {
			$attributes = (new ReflectionMethod(LoginGridController::class, $method))->getAttributes(AuthorizedAdminSetting::class);
			$this->assertCount(expectedCount: 1, haystack: $attributes, message: $method);
			$this->assertSame(expected: [Admin::class], actual: $attributes[0]->getArguments(), message: $method);
		}
	}//end testEveryMethodIsAdminOnly()

	/**
	 * Show gives the set's own grid (from its aside) and no override; an unknown set is 404.
	 *
	 * @return void
	 */
	public function testShowGivesTheSetsGrid(): void {
		$data = $this->controller->show(id: 'kvk')->getData();

		$this->assertSame(expected: 'login-feature', actual: $data['default']['widgets'][0]['widgetKey']);
		$this->assertNull(actual: $data['override']);
		$this->assertNull(actual: $this->controller->show(id: 'zuiddrecht')->getData()['default']);
		$this->assertSame(expected: 404, actual: $this->controller->show(id: 'nope')->getStatus());
		$this->assertSame(expected: 404, actual: $this->controller->show(id: '../x')->getStatus());
	}//end testShowGivesTheSetsGrid()

	/**
	 * A refused grid is not stored and its fields are named; a good one is stored; destroy removes it.
	 *
	 * @return void
	 */
	public function testUpdateChecksStoresAndDestroyRemoves(): void {
		$links = ['links' => [['label' => 'x', 'url' => 'javascript:alert(1)']]];
		$bad = $this->controller->update(id: 'kvk', grid: ['widgets' => [['widgetKey' => 'login-links', 'props' => $links]]]);

		$this->assertSame(expected: 400, actual: $bad->getStatus());
		$this->assertSame(expected: 'widgets[0].props.links[0].url', actual: $bad->getData()['errors'][0]['path']);
		$this->assertSame(expected: [], actual: $this->stored);

		$good = $this->controller->update(id: 'kvk', grid: ['widgets' => [['widgetKey' => 'login-notice', 'props' => ['text' => 'Onderhoud']]]]);

		$this->assertSame(expected: 200, actual: $good->getStatus());
		$this->assertSame(
			expected: ['formSide' => 'start', 'widgets' => [['widgetKey' => 'login-notice', 'props' => ['text' => 'Onderhoud']]]],
			actual: json_decode($this->stored['login_grid_kvk'], true)
		);
		$this->assertSame(expected: 'start', actual: $this->controller->show(id: 'kvk')->getData()['override']['formSide']);

		$this->controller->destroy(id: 'kvk');
		$this->assertArrayNotHasKey(key: 'login_grid_kvk', array: $this->stored);
		$this->assertSame(expected: 404, actual: $this->controller->update(id: 'nope', grid: [])->getStatus());
	}//end testUpdateChecksStoresAndDestroyRemoves()
	/**
	 * A set's own grid is shown as written; a malformed login block is no grid; figures come before the feature.
	 *
	 * @return void
	 */
	public function testShowReadsEveryShapeOfLoginBlock(): void {
		$this->assertSame(expected: ['formSide' => 'end', 'widgets' => []], actual: $this->controller->show(id: 'gridded')->getData()['default']);
		$this->assertNull(actual: $this->controller->show(id: 'odd')->getData()['default']);
		$this->assertSame(expected: 200, actual: $this->controller->show(id: 'odd')->getStatus());

		$widgets = $this->controller->show(id: 'figures')->getData()['default']['widgets'];

		$this->assertSame(expected: ['figures', 'feature'], actual: array_column($widgets, 'id'));
		$this->assertSame(expected: 'login-figures', actual: $widgets[0]['widgetKey']);
		$this->assertSame(expected: 0, actual: $widgets[0]['gridY']);
		$this->assertSame(expected: ['figures' => [['value' => '12']]], actual: $widgets[0]['props']);
		$this->assertSame(expected: 1, actual: $widgets[1]['gridY']);
	}//end testShowReadsEveryShapeOfLoginBlock()

	/**
	 * Destroy of an unknown set is a 404 and removes nothing.
	 *
	 * @return void
	 */
	public function testDestroyOfAnUnknownSetIs404(): void {
		$this->stored['login_grid_nope'] = '{}';
		$this->config->expects($this->never())->method('deleteAppValue');

		$response = $this->controller->destroy(id: 'nope');

		$this->assertSame(expected: 404, actual: $response->getStatus());
		$this->assertSame(expected: ['error' => 'unknown_set'], actual: $response->getData());
	}//end testDestroyOfAnUnknownSetIs404()
}//end class
