<?php

/**
 * A single-brand source is converted and stored in the upload request itself, as before multi-brand sources.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/multi-brand-token-sources/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Controller;

use OCA\Thematiq\Controller\CustomTokenSetController;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\CustomSetRecords;
use OCA\Thematiq\Service\CustomSetSources;
use OCA\Thematiq\Service\CustomSetUploadPipeline;
use OCA\Thematiq\Service\CustomTokenSetService;
use OCA\Thematiq\Service\CustomTokenSetValidator;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\MultiBrandImportService;
use OCA\Thematiq\Service\NewCustomTokenSet;
use OCA\Thematiq\Service\ThemingAuditService;
use OCA\Thematiq\Service\ThemingService;
use OCA\Thematiq\Service\TokenSetConverterService;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use PHPUnit\Framework\TestCase;

/**
 * One `.openwoo-theme { }` block: the multi-brand importer finds no brands, so the
 * upload converts and stores the set at once and answers without `multiBrand`.
 *
 * @spec openspec/specs/multi-brand-token-sources/spec.md
 */
class CustomTokenSetSingleBrandUploadTest extends TestCase {

	/**
	 * The single-brand upload is converted and stored in the same request, with no multi-brand answer.
	 *
	 * @return void
	 */
	public function testASingleBrandSourceIsConvertedAndStoredInTheSameRequest(): void {
		$source = ".openwoo-theme {\n\t--color-primary: #154273;\n}\n";
		$params = ['name' => 'Gemeente Voorbeeld', 'content' => $source];

		$request = $this->createMock(originalClassName: IRequest::class);
		$request->method('getParam')->willReturnCallback(
			static function (string $key, $default = null) use ($params) {
				if (array_key_exists($key, $params) === true) {
					return $params[$key];
				}

				return $default;
			}
		);
		$request->method('getUploadedFile')->willReturn(null);

		$multiBrand = $this->createMock(originalClassName: MultiBrandImportService::class);
		$multiBrand->expects($this->once())->method('brands')->with($source)->willReturn([]);
		$multiBrand->expects($this->never())->method('import');

		$converter = $this->createMock(originalClassName: TokenSetConverterService::class);
		$converter->expects($this->once())->method('convert')
			->with($source, 'gemeente-voorbeeld', 'Gemeente Voorbeeld', $this->anything())
			->willReturn(
				[
					'imported' => 1,
					'css' => ":root {\n\t--nldesign-color-primary: #154273;\n}\n",
					'report' => [['action' => 'mapped', 'source' => '--color-primary']],
					'counts' => ['mapped' => 1],
					'inputKind' => 'css',
					'errors' => [],
				]
			);

		$service = $this->createMock(originalClassName: CustomTokenSetService::class);
		$service->method('slugify')->willReturn('gemeente-voorbeeld');
		$service->expects($this->once())->method('store')
			->with(
				$this->callback(
					callback: static fn (NewCustomTokenSet $set): bool => ($set->displayName === 'Gemeente Voorbeeld'
						&& ($set->declarations['--nldesign-color-primary'] ?? null) === '#154273')
				)
			)
			->willReturn(['id' => 'custom-gemeente-voorbeeld', 'warnings' => []]);

		$l = $this->createMock(originalClassName: IL10N::class);
		$l->method('t')->willReturnArgument(0);

		$controller = new CustomTokenSetController(
			appName: 'thematiq',
			request: $request,
			pipeline: new CustomSetUploadPipeline(
				service: $service,
				validator: new CustomTokenSetValidator(),
				cssParser: new CssParserService(),
				converter: $converter
			),
			records: new CustomSetRecords(
				l: $l,
				auditService: $this->createMock(originalClassName: ThemingAuditService::class),
				config: $this->createMock(originalClassName: IConfig::class),
				themingService: $this->createMock(originalClassName: ThemingService::class)
			),
			sources: new CustomSetSources(
				designSystems: $this->createMock(originalClassName: DesignSystemService::class),
				multiBrand: $multiBrand
			)
		);

		$response = $controller->upload();

		$this->assertSame(expected: 200, actual: $response->getStatus());
		$data = $response->getData();
		$this->assertSame(expected: 'custom-gemeente-voorbeeld', actual: $data['id']);
		$this->assertArrayNotHasKey(key: 'multiBrand', array: $data);
	}//end testASingleBrandSourceIsConvertedAndStoredInTheSameRequest()
}//end class
