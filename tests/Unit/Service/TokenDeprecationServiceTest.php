<?php

/**
 * TokenDeprecationService: replacements must exist, dates may not lie in the past, a passed
 * date is flagged and never acted on, and imported notices are recorded only when asked.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Tests
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/token-deprecations/spec.md#requirement-an-administrator-deprecates-a-token
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use InvalidArgumentException;
use OCA\Thematiq\Service\CssParserService;
use OCA\Thematiq\Service\DeprecationRecords;
use OCA\Thematiq\Service\OwnTokenService;
use OCA\Thematiq\Service\TokenDeprecationService;
use OCA\Thematiq\Service\TokenValueValidator;
use OCP\App\IAppManager;
use OCP\IConfig;
use PHPUnit\Framework\TestCase;

/**
 * Over an in-memory app config and this repo's defaults.css.
 *
 * @spec openspec/specs/token-deprecations/spec.md#requirement-an-administrator-deprecates-a-token
 */
final class TokenDeprecationServiceTest extends TestCase {

	/**
	 * The stored app values.
	 *
	 * @var array<string, string>
	 */
	private array $stored = [];

	/**
	 * The own tokens.
	 *
	 * @var OwnTokenService
	 */
	private OwnTokenService $ownTokens;

	/**
	 * The service under test.
	 *
	 * @var TokenDeprecationService
	 */
	private TokenDeprecationService $service;

	/**
	 * Set up two own tokens.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		$this->stored = [];
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->stored[$key] ?? $default));
		$config->method('setAppValue')->willReturnCallback(function (string $app, string $key, $value): void {
			$this->stored[$key] = (string)$value;
		});
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(\dirname(__DIR__, 3));
		$records = new DeprecationRecords(config: $config);
		$this->ownTokens = new OwnTokenService(config: $config, values: new TokenValueValidator(), records: $records);
		$this->service = new TokenDeprecationService(
			records: $records,
			ownTokens: $this->ownTokens,
			appManager: $appManager,
			cssParser: new CssParserService()
		);
		$this->ownTokens->create(input: ['slug' => 'old-accent', 'label' => 'Old', 'type' => 'color', 'value' => '#aa0000']);
		$this->ownTokens->create(input: ['slug' => 'brand-accent', 'label' => 'Brand', 'type' => 'color', 'value' => '#e17000']);
	}//end setUp()

	/**
	 * Scenario: a replacement that does not exist is refused, naming the replacement.
	 *
	 * @return void
	 */
	public function testReplacementMustExist(): void {
		try {
			$this->service->deprecate(
				token: '--nldesign-org-old-accent',
				input: ['severity' => 'warning', 'replacement' => '--nldesign-org-missing'],
				today: '2026-10-02'
			);
			$this->fail(message: 'expected a refusal');
		} catch (InvalidArgumentException $e) {
			$this->assertSame(expected: 'replacement', actual: $e->getMessage());
		}

		$this->assertSame(expected: [], actual: $this->service->list());

		// An own token, an editor token and a defaults.css name all count as existing.
		foreach (['--nldesign-org-brand-accent', '--color-primary', '--nldesign-color-primary'] as $replacement) {
			$this->service->deprecate(
				token: '--nldesign-org-old-accent',
				input: ['severity' => 'warning', 'replacement' => $replacement],
				today: '2026-10-02'
			);
		}

		$this->assertSame(expected: '--nldesign-color-primary', actual: $this->service->list()['--nldesign-org-old-accent']['replacement']);
	}//end testReplacementMustExist()

	/**
	 * A removal date in the past, or not a date, is refused; today is allowed.
	 *
	 * @return void
	 */
	public function testPastDateRefused(): void {
		foreach (['2026-10-01', '2026-02-30', 'tomorrow'] as $date) {
			try {
				$this->service->deprecate(
					token: '--nldesign-org-old-accent',
					input: ['severity' => 'info', 'removalDate' => $date],
					today: '2026-10-02'
				);
				$this->fail(message: 'expected a refusal for ' . $date);
			} catch (InvalidArgumentException $e) {
				$this->assertSame(expected: 'removalDate', actual: $e->getMessage());
			}
		}

		$record = $this->service->deprecate(
			token: '--nldesign-org-old-accent',
			input: ['severity' => 'info', 'removalDate' => '2026-10-02'],
			today: '2026-10-02'
		);
		$this->assertSame(expected: '2026-10-02', actual: $record['removalDate']);
	}//end testPastDateRefused()

	/**
	 * Scenario: a passed removal date is flagged as due; the record and the token stay.
	 *
	 * @return void
	 */
	public function testDueAfterDate(): void {
		$this->service->deprecate(
			token: '--nldesign-org-old-accent',
			input: ['severity' => 'warning', 'removalDate' => '2027-03-01'],
			today: '2026-10-02'
		);

		$this->assertFalse(condition: $this->service->list(today: '2027-03-01')['--nldesign-org-old-accent']['due']);
		$this->assertTrue(condition: $this->service->list(today: '2027-03-02')['--nldesign-org-old-accent']['due']);
		$this->assertTrue(condition: $this->ownTokens->exists(name: '--nldesign-org-old-accent'));
	}//end testDueAfterDate()

	/**
	 * A deprecation never changes the token's value.
	 *
	 * @return void
	 */
	public function testValueNeverChanged(): void {
		$before = $this->ownTokens->list();
		$this->service->deprecate(
			token: '--nldesign-org-old-accent',
			input: ['severity' => 'critical', 'replacement' => '--nldesign-org-brand-accent'],
			today: '2026-10-02'
		);

		$this->assertSame(expected: $before, actual: $this->ownTokens->list());
	}//end testValueNeverChanged()

	/**
	 * The notice above a deprecated token reads as the spec says.
	 *
	 * @return void
	 */
	public function testCommentText(): void {
		$this->service->deprecate(
			token: '--nldesign-org-old-accent',
			input: ['severity' => 'warning', 'replacement' => '--nldesign-org-brand-accent', 'removalDate' => '2027-03-01'],
			today: '2026-10-02'
		);
		$this->service->deprecate(token: '--nldesign-color-primary-light', input: ['severity' => 'info'], today: '2026-10-02');

		$this->assertSame(
			expected: [
				'--nldesign-color-primary-light' => 'deprecated (info)',
				'--nldesign-org-old-accent' => 'deprecated (warning): use --nldesign-org-brand-accent, removal 2027-03-01',
			],
			actual: $this->service->comments()
		);
	}//end testCommentText()

	/**
	 * Removing a deprecated own token keeps its record with the state `removed`.
	 *
	 * @return void
	 */
	public function testRemovedTokenKeepsItsRecord(): void {
		$this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'warning'], today: '2026-10-02');
		$this->ownTokens->remove(name: '--nldesign-org-old-accent');
		$this->service->markRemoved(token: '--nldesign-org-old-accent');

		$this->assertSame(expected: 'removed', actual: $this->service->publicList()[0]['state']);
	}//end testRemovedTokenKeepsItsRecord()

	/**
	 * Only thematiq names can be deprecated; Nextcloud's own variables cannot.
	 *
	 * @return void
	 */
	public function testOnlyThematiqNames(): void {
		$this->expectExceptionMessage(message: 'token');
		$this->service->deprecate(token: '--color-primary', input: ['severity' => 'info']);
	}//end testOnlyThematiqNames()

	/**
	 * Scenario: the notices of an upload become import records with severity warning and the message.
	 *
	 * @return void
	 */
	public function testImportNoticesAdopted(): void {
		$recorded = $this->service->adoptImportNotices(
			notices: [
				['path' => 'color.primary', 'message' => 'Use color.brand.primary instead', 'token' => '--nldesign-color-primary'],
				['path' => 'typography.body', 'message' => 'no single variable'],
			]
		);

		$this->assertSame(expected: ['--nldesign-color-primary'], actual: $recorded);
		$record = $this->service->list()['--nldesign-color-primary'];
		$this->assertSame(expected: 'warning', actual: $record['severity']);
		$this->assertSame(expected: 'import', actual: $record['source']);
		$this->assertSame(expected: 'Use color.brand.primary instead', actual: $record['message']);
	}//end testImportNoticesAdopted()
	/**
	 * Golden: which import notices become records, with exactly which fields, and the public list of them.
	 *
	 * @return void
	 */
	public function testImportNoticesAndThePublicListGolden(): void {
		$this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'info'], today: '2026-10-02');
		$recorded = $this->service->adoptImportNotices(
			notices: [
				['token' => '--nldesign-a', 'severity' => 'critical', 'message' => '  Trimmed  '],
				['token' => '--nldesign-b', 'severity' => 'loud', 'message' => ''],
				['token' => '--nldesign-c', 'message' => 'x' . str_repeat('y', 600)],
				['token' => '--nldesign-d', 'severity' => 'info', 'message' => 'a; } body { color: red'],
				['token' => '--nldesign-a', 'severity' => 'info', 'message' => 'second time'],
				['token' => '--nldesign-org-old-accent', 'message' => 'already recorded'],
				['token' => 'not-a-variable', 'message' => 'refused'],
				['message' => 'no token'],
				['token' => '--nldesign-e', 'severity' => 'warning', 'message' => 7],
			]
		);

		$this->assertSame(expected: ['--nldesign-a', '--nldesign-b', '--nldesign-c', '--nldesign-d', '--nldesign-e'], actual: $recorded);
		$strip = static function (array $record): array {
			unset($record['deprecatedAt']);

			return $record;
		};
		$list = $this->service->list();
		$this->assertSame(
			expected: [
				'--nldesign-a' => ['severity' => 'critical', 'source' => 'import', 'state' => 'active', 'message' => 'Trimmed'],
				'--nldesign-b' => ['severity' => 'warning', 'source' => 'import', 'state' => 'active'],
				'--nldesign-c' => ['severity' => 'warning', 'source' => 'import', 'state' => 'active', 'message' => 'x' . str_repeat('y', 499)],
				'--nldesign-d' => ['severity' => 'info', 'source' => 'import', 'state' => 'active'],
				'--nldesign-e' => ['severity' => 'warning', 'source' => 'import', 'state' => 'active', 'message' => '7'],
			],
			actual: array_map(static fn (array $r): array => array_diff_key($strip($r), ['due' => 1]), array_diff_key($list, ['--nldesign-org-old-accent' => 1]))
		);
		$this->assertMatchesRegularExpression(pattern: '/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+00:00$/', string: $list['--nldesign-a']['deprecatedAt']);

		$public = array_column($this->service->publicList(), null, 'token');
		$this->assertSame(expected: ['token', 'severity', 'replacement', 'removalDate', 'message', 'deprecatedAt', 'due', 'state'], actual: array_keys($public['--nldesign-b']));
		$this->assertSame(
			expected: ['--nldesign-b', 'warning', null, null, null, $list['--nldesign-b']['deprecatedAt'], $list['--nldesign-b']['due'], 'active'],
			actual: array_values($public['--nldesign-b'])
		);
		$this->assertSame(expected: 'Trimmed', actual: $public['--nldesign-a']['message']);
		$this->assertSame(expected: 'info', actual: $public['--nldesign-org-old-accent']['severity']);
	}//end testImportNoticesAndThePublicListGolden()
	/**
	 * Assert that a call is refused with the given field and code.
	 *
	 * @param callable $call The call.
	 * @param string $field The expected message.
	 * @param int $code The expected code.
	 *
	 * @return void
	 */
	private function assertRefused(callable $call, string $field, int $code = 400): void {
		try {
			$call();
			$this->fail(message: 'expected a refusal naming ' . $field);
		} catch (InvalidArgumentException $e) {
			$this->assertSame(expected: $field, actual: $e->getMessage());
			$this->assertSame(expected: $code, actual: $e->getCode());
		}
	}//end assertRefused()

	/**
	 * Withdrawing removes the record and returns it; an unknown name is a 404.
	 *
	 * @return void
	 */
	public function testWithdraw(): void {
		$this->assertRefused(call: fn () => $this->service->withdraw(token: '--nldesign-org-old-accent'), field: 'unknown', code: 404);

		$this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'info'], today: '2026-10-02');
		$old = $this->service->withdraw(token: '--nldesign-org-old-accent');

		$this->assertSame(expected: 'info', actual: $old['severity']);
		$this->assertSame(expected: [], actual: $this->service->list());
	}//end testWithdraw()

	/**
	 * Marking a name without a record removed stores nothing.
	 *
	 * @return void
	 */
	public function testMarkRemovedWithoutRecordIsNoOp(): void {
		$this->service->markRemoved(token: '--nldesign-org-old-accent');

		$this->assertSame(expected: [], actual: $this->service->list());
	}//end testMarkRemovedWithoutRecordIsNoOp()

	/**
	 * checkAll() keeps only the known fields and refuses a malformed record.
	 *
	 * @return void
	 */
	public function testCheckAll(): void {
		$this->assertSame(
			expected: ['--nldesign-org-x' => ['severity' => 'info', 'state' => 'active']],
			actual: $this->service->checkAll(records: ['--nldesign-org-x' => ['severity' => 'info', 'state' => 'active', 'extra' => 'dropped']])
		);

		$this->assertRefused(call: fn () => $this->service->checkAll(records: ['--color-primary' => ['severity' => 'info']]), field: 'record');
		$this->assertRefused(call: fn () => $this->service->checkAll(records: ['--nldesign-org-x' => 'info']), field: 'record');
		$this->assertRefused(call: fn () => $this->service->checkAll(records: ['--nldesign-org-x' => ['severity' => 'fatal']]), field: 'record');
	}//end testCheckAll()

	/**
	 * An unknown severity and an over-long or unsafe message are refused, naming the field.
	 *
	 * @return void
	 */
	public function testSeverityAndMessageChecked(): void {
		$this->assertRefused(call: fn () => $this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'fatal'], today: '2026-10-02'), field: 'severity');
		$this->assertRefused(call: fn () => $this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'info', 'message' => str_repeat('x', 501)], today: '2026-10-02'), field: 'message');
		$this->assertRefused(call: fn () => $this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'info', 'message' => 'bye */ body{}'], today: '2026-10-02'), field: 'message');

		$this->assertSame(expected: [], actual: $this->service->list());
		$record = $this->service->deprecate(token: '--nldesign-org-old-accent', input: ['severity' => 'info', 'message' => str_repeat('x', 500)], today: '2026-10-02');
		$this->assertSame(expected: 500, actual: mb_strlen($record['message']));
	}//end testSeverityAndMessageChecked()

	/**
	 * Without a readable defaults.css only own and editor tokens are known names.
	 *
	 * @return void
	 */
	public function testIsKnownNameWithoutDefaultsFile(): void {
		$appManager = $this->createMock(originalClassName: IAppManager::class);
		$appManager->method('getAppPath')->willReturn(sys_get_temp_dir() . '/thematiq-no-such-app-' . uniqid());
		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(fn (string $app, string $key, $default = '') => ($this->stored[$key] ?? $default));
		$records = new DeprecationRecords(config: $config);
		$service = new TokenDeprecationService(
			records: $records,
			ownTokens: new OwnTokenService(config: $config, values: new TokenValueValidator(), records: $records),
			appManager: $appManager,
			cssParser: new CssParserService()
		);

		$this->assertFalse(condition: $service->isKnownName(name: '--nldesign-color-primary'));
		$this->assertTrue(condition: $service->isKnownName(name: '--color-primary'));
		$this->assertTrue(condition: $service->isKnownName(name: '--nldesign-org-brand-accent'));
		$this->assertTrue(condition: $this->service->isKnownName(name: '--nldesign-color-primary'));
	}//end testIsKnownNameWithoutDefaultsFile()
}//end class
