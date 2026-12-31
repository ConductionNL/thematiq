<?php

/**
 * Unit tests for ThemeVersionRestoreService.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/specs/theme-versions/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\ConfigBundleService;
use OCA\Thematiq\Service\FontService;
use OCA\Thematiq\Service\ThemeVersionRestoreService;
use OCA\Thematiq\Service\ThemeVersionService;
use OCA\Thematiq\Service\ThemingAuditService;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;

/**
 * Preview and restore go through the bundle import, a refused version writes
 * nothing, and a restore is audited with the version it replaced.
 */
class ThemeVersionRestoreServiceTest extends TestCase {

	/**
	 * @var ThemeVersionService&MockObject
	 */
	private $versions;

	/**
	 * @var ConfigBundleService&MockObject
	 */
	private $bundles;

	/**
	 * @var ThemingAuditService&MockObject
	 */
	private $audit;

	/**
	 * @var FontService&MockObject
	 */
	private $fonts;

	/**
	 * A kept version whose bundle has the rijkshuisstijl set and a heading font.
	 *
	 * @var array<string, mixed>
	 */
	private array $version = [
		'id' => '20260929164000-0001',
		'bundle' => [
			'config' => ['tokenSet' => 'rijkshuisstijl', 'hideSlogan' => false],
			'customTokenSets' => [],
			'customFonts' => ['manifest' => ['gone-font' => ['name' => 'Gone Sans', 'role' => 'heading']]],
		],
	];

	/**
	 * Set up.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->versions = $this->createMock(type: ThemeVersionService::class);
		$this->bundles = $this->createMock(type: ConfigBundleService::class);
		$this->audit = $this->createMock(type: ThemingAuditService::class);
		$this->fonts = $this->createMock(type: FontService::class);

		$this->versions->method('get')->willReturnCallback(
			fn (string $id): ?array => match ($id === $this->version['id']) {
				true => $this->version, default => null
			}
		);
		$this->versions->method('list')->willReturn([['id' => '20260929170000-0001'], ['id' => $this->version['id']]]);
		$this->bundles->method('export')->willReturn(
			[
				'config' => ['tokenSet' => 'custom-bad', 'hideSlogan' => false],
				'customTokenSets' => [['id' => 'custom-bad']],
				'customFonts' => ['manifest' => []],
			]
		);
		$this->fonts->method('getEntry')->willReturn(null);
	}//end setUp()

	/**
	 * The service under test.
	 *
	 * @return ThemeVersionRestoreService The service.
	 */
	private function service(): ThemeVersionRestoreService {
		return new ThemeVersionRestoreService(versions: $this->versions, bundles: $this->bundles, audit: $this->audit, fonts: $this->fonts);
	}//end service()

	/**
	 * The preview is a dry-run import plus the changes it will make.
	 *
	 * @return void
	 * @spec openspec/specs/theme-versions/spec.md#scenario-restoring-a-version-whose-heading-font-was-deleted
	 */
	public function testThePreviewListsTheChangesAndWritesNothing(): void {
		$this->bundles->expects($this->once())->method('import')->with(
			$this->version['bundle'],
			true
		)->willReturn(['valid' => true, 'dryRun' => true, 'applied' => false]);
		$this->audit->expects($this->never())->method('log');

		$preview = $this->service()->preview(id: $this->version['id']);

		$this->assertTrue(condition: $preview['valid']);
		$this->assertContains(needle: ['field' => 'tokenSet', 'from' => 'custom-bad', 'to' => 'rijkshuisstijl'], haystack: $preview['changes']);
		$this->assertSame(expected: ['custom-bad'], actual: $preview['customTokenSets']['remove']);
		$this->assertSame(expected: [['id' => 'gone-font', 'name' => 'Gone Sans', 'role' => 'heading']], actual: $preview['missingFonts']);
	}//end testThePreviewListsTheChangesAndWritesNothing()

	/**
	 * Restoring a version that carries other planned switches says so, as a
	 * count; a version 1 bundle without them names no change there.
	 *
	 * @spec openspec/specs/config-portability/spec.md
	 *
	 * @return void
	 */
	public function testThePreviewNamesAChangeInPlannedSwitches(): void {
		$this->bundles->method('import')->willReturn(['valid' => true, 'dryRun' => true, 'applied' => false]);
		$preview = $this->service()->preview(id: $this->version['id']);
		$this->assertNotContains(needle: 'scheduledSwitches', haystack: array_column($preview['changes'], 'field'));

		$this->version['bundle']['config']['scheduledSwitches'] = [['id' => 'a1', 'tokenSet' => 'koningsdag-oranje']];
		$preview = $this->service()->preview(id: $this->version['id']);
		$this->assertContains(needle: ['field' => 'scheduledSwitches', 'from' => 0, 'to' => 1], haystack: $preview['changes']);
	}//end testThePreviewNamesAChangeInPlannedSwitches()

	/**
	 * A restore imports the bundle and records version_restored with the
	 * version it replaced.
	 *
	 * @return void
	 * @spec openspec/specs/theme-versions/spec.md#scenario-an-administrator-restores-the-version-from-before-a-bad-change
	 * @spec openspec/specs/theme-versions/spec.md#scenario-undoing-a-restore
	 * @spec openspec/specs/theming-audit/spec.md#scenario-a-restore-from-the-command-line-is-recorded
	 */
	public function testARestoreImportsAndIsAudited(): void {
		$this->bundles->expects($this->exactly(count: 2))->method('import')->willReturnCallback(
			fn (array $bundle, bool $dryRun = false): array => ['valid' => true, 'dryRun' => $dryRun, 'applied' => !$dryRun]
		);
		$this->audit->expects($this->once())->method('log')->with(
			'version_restored',
			['old' => '20260929170000-0001', 'new' => $this->version['id']]
		);

		$result = $this->service()->restore(id: $this->version['id']);

		$this->assertTrue(condition: $result['applied']);
	}//end testARestoreImportsAndIsAudited()

	/**
	 * A restore from occ records the actor it is given, as the other commands do.
	 *
	 * @return void
	 */
	public function testARestoreRecordsTheGivenActor(): void {
		$this->bundles->method('import')->willReturnCallback(
			fn (array $bundle, bool $dryRun = false): array => ['valid' => true, 'dryRun' => $dryRun, 'applied' => !$dryRun]
		);
		$this->audit->expects($this->once())->method('log')->with(
			'version_restored',
			['old' => '20260929170000-0001', 'new' => $this->version['id'], 'actor' => 'cli']
		);

		$this->assertTrue(condition: $this->service()->restore(id: $this->version['id'], actor: 'cli')['applied']);
	}//end testARestoreRecordsTheGivenActor()

	/**
	 * A version that no longer validates is refused whole: nothing applied, nothing audited.
	 *
	 * @return void
	 * @spec openspec/specs/theme-versions/spec.md#scenario-a-version-that-no-longer-validates-is-refused-whole
	 */
	public function testAnInvalidVersionWritesNothing(): void {
		$this->bundles->expects($this->once())->method('import')->with($this->version['bundle'], true)->willReturn(
			['valid' => false, 'dryRun' => true, 'applied' => false, 'errors' => [['section' => 'customTokenSets', 'id' => 'custom-x']]]
		);
		$this->audit->expects($this->never())->method('log');

		$result = $this->service()->restore(id: $this->version['id']);

		$this->assertFalse(condition: $result['applied']);
		$this->assertSame(expected: 'custom-x', actual: $result['errors'][0]['id']);
	}//end testAnInvalidVersionWritesNothing()

	/**
	 * An unknown id is null, for a 404.
	 *
	 * @return void
	 */
	public function testAnUnknownIdIsNull(): void {
		$this->bundles->expects($this->never())->method('import');

		$this->assertNull(actual: $this->service()->preview(id: '20200101000000-0001'));
		$this->assertNull(actual: $this->service()->restore(id: '20200101000000-0001'));
	}//end testAnUnknownIdIsNull()

	/**
	 * Every kind of change, in order: the config fields, the app exclusions, the overrides, the planned switches, the email footer.
	 *
	 * @return void
	 */
	public function testEveryKindOfChangeInOrder(): void {
		$this->bundles = $this->createMock(type: ConfigBundleService::class);
		$this->bundles->method('export')->willReturn(
			[
				'config' => ['tokenSet' => 'a', 'hideSlogan' => true, 'disabledApps' => ['files'], 'scheduledSwitches' => [['id' => 'x'], ['id' => 'y']]],
				'customOverridesCss' => ':root{}',
				'emailFooter' => ['organizationName' => 'Oud'],
			]
		);
		$this->bundles->method('import')->willReturn(['valid' => true, 'dryRun' => true, 'applied' => false]);
		$this->version['bundle'] = [
			'config' => ['tokenSet' => 'b', 'hideSlogan' => true, 'showMenuLabels' => true, 'scheduledSwitches' => 'not a list'],
			'customOverridesCss' => ':root{--a:1}',
		];

		$changes = $this->service()->preview(id: $this->version['id'])['changes'];

		$this->assertSame(expected: ['field' => 'tokenSet', 'from' => 'a', 'to' => 'b'], actual: $changes[0]);
		$this->assertSame(expected: ['field' => 'showMenuLabels', 'from' => null, 'to' => true], actual: $changes[1]);
		$this->assertSame(
			expected: [
				['field' => 'disabledApps', 'from' => ['files'], 'to' => []],
				['field' => 'customOverridesCss', 'from' => 'current', 'to' => 'version'],
				['field' => 'scheduledSwitches', 'from' => 2, 'to' => 1],
				['field' => 'emailFooter', 'from' => ['organizationName' => 'Oud'], 'to' => []],
			],
			actual: array_slice($changes, -4)
		);
		$this->assertSame(expected: ['tokenSet', 'showMenuLabels', 'disabledApps', 'customOverridesCss', 'scheduledSwitches', 'emailFooter'], actual: array_column($changes, 'field'));
	}//end testEveryKindOfChangeInOrder()

	/**
	 * A version that passes the dry run but is not applied reports the import's errors and audits nothing.
	 *
	 * @return void
	 */
	public function testARestoreTheImportDoesNotApplyIsNotAudited(): void {
		$this->bundles->expects($this->exactly(count: 2))->method('import')->willReturnCallback(
			fn (array $bundle, bool $dryRun = false): array => match ($dryRun) {
				true => ['valid' => true, 'dryRun' => true, 'applied' => false],
				false => ['valid' => true, 'dryRun' => false, 'applied' => false, 'errors' => [['section' => 'config', 'message' => 'locked']]],
			}
		);
		$this->audit->expects($this->never())->method('log');

		$result = $this->service()->restore(id: $this->version['id']);

		$this->assertFalse(condition: $result['applied']);
		$this->assertSame(expected: [['section' => 'config', 'message' => 'locked']], actual: $result['errors']);
		$this->assertTrue(condition: $result['valid']);
	}//end testARestoreTheImportDoesNotApplyIsNotAudited()
}//end class
