<?php

/**
 * Unit tests for the generic slot in the Files details sidebar.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @spec openspec/changes/files-details-slot/specs/files-details-slot/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\FilesDetailsSlotService;
use OCA\Thematiq\Service\GroupThemingService;
use OCA\Thematiq\Service\PageCopySources;
use OCP\AppFramework\Services\IInitialState;
use OCP\IConfig;
use OCP\IL10N;
use OCP\L10N\IFactory;
use PHPUnit\Framework\MockObject\MockObject;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use RuntimeException;

/**
 * The service resolves a set's `files_details` components, drops what it may
 * not draw, and loads its assets only when the set lists any.
 */
class FilesDetailsSlotServiceTest extends TestCase {

	/**
	 * The design system service mock.
	 *
	 * @var DesignSystemService&MockObject
	 */
	private $designSystemService;

	/**
	 * The initial state mock.
	 *
	 * @var IInitialState&MockObject
	 */
	private $initialState;

	/**
	 * The logger mock.
	 *
	 * @var LoggerInterface&MockObject
	 */
	private $logger;

	/**
	 * How often the assets were emitted.
	 *
	 * @var int
	 */
	private int $assets = 0;

	/**
	 * Set up the mocks.
	 *
	 * @return void
	 */
	protected function setUp(): void {
		parent::setUp();
		$this->designSystemService = $this->createMock(originalClassName: DesignSystemService::class);
		$this->initialState = $this->createMock(originalClassName: IInitialState::class);
		$this->logger = $this->createMock(originalClassName: LoggerInterface::class);
		$this->assets = 0;
	}//end setUp()

	/**
	 * Give the set these components; null leaves the block out.
	 *
	 * @param array<int, mixed>|null $components The components.
	 *
	 * @return void
	 */
	private function configure(?array $components): void {
		$meta = ['design_system' => 'nldesign'];
		if ($components !== null) {
			$meta['files_details'] = ['components' => $components];
		}

		$this->designSystemService->method('getTokenSetMeta')->willReturn($meta);
	}//end configure()

	/**
	 * The service, or one with a failing resolver.
	 *
	 * @param bool $failing Whether resolving the set throws.
	 *
	 * @return FilesDetailsSlotService
	 */
	private function service(bool $failing = false): FilesDetailsSlotService {
		$groups = $this->createMock(originalClassName: GroupThemingService::class);
		if ($failing === true) {
			$groups->method('resolveTokenSetForRequest')->willThrowException(new RuntimeException('boom'));
		} else {
			$groups->method('resolveTokenSetForRequest')->with(null)->willReturn('officeeu');
		}

		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('getLanguageCode')->willReturn('nl');
		$factory = $this->createMock(originalClassName: IFactory::class);
		$factory->method('get')->willReturn($l10n);

		$service = $this->getMockBuilder(className: FilesDetailsSlotService::class)
			->setConstructorArgs(
				[
					new PageCopySources(
						config: $this->createMock(originalClassName: IConfig::class),
						designSystemService: $this->designSystemService,
						initialState: $this->initialState,
						l10nFactory: $factory
					),
					$this->logger,
					$groups,
				]
			)
			->onlyMethods(['emitAssets'])
			->getMock();
		$service->method('emitAssets')->willReturnCallback(
			function (): void {
				$this->assets++;
			}
		);

		return $service;
	}//end service()

	/**
	 * The shipped Office EU set: the residency note under Sharing and three product chips, in Dutch.
	 *
	 * @return void
	 */
	public function testOfficeEuShipsTheBoardsComponents(): void {
		$manifest = json_decode((string)file_get_contents(__DIR__ . '/../../../token-sets.json'), true);
		$entry = array_values(array_filter($manifest, fn (array $set) => $set['id'] === 'officeeu'))[0];
		$this->configure(components: $entry['files_details']['components']);

		$components = $this->service()->resolveComponents(tokenSet: 'officeeu', language: 'nl_NL');

		$this->assertSame(expected: 'note', actual: $components[0]['type']);
		$this->assertSame(expected: 'sharing', actual: $components[0]['tab']);
		$this->assertSame(expected: 'EU-dataresidentie', actual: $components[0]['title']);
		$this->assertSame(expected: 'https://office.eu/', actual: $components[0]['linkUrl']);
		$this->assertSame(expected: ['EU Docs', 'EU Spreadsheet', 'EU Presentation'], actual: array_column(array_slice($components, 1), 'label'));
		$footer = array_values(array_filter($components, fn (array $c): bool => $c['type'] === 'footer'))[0];
		$this->assertSame(expected: ['type' => 'footer', 'text' => 'Opgeslagen in de EU, versleuteld onderweg en in rust'], actual: $footer);
	}//end testOfficeEuShipsTheBoardsComponents()

	/**
	 * A footer line is its text in the request's language; one without text is dropped.
	 *
	 * @spec openspec/changes/files-list-footer-line/specs/files-details-slot/spec.md#requirement-a-set-may-put-one-line-under-the-file-list
	 *
	 * @return void
	 */
	public function testAFooterLineIsItsTextInTheLanguage(): void {
		$this->configure(
			components: [
				['type' => 'footer'],
				['type' => 'footer', 'text' => ['nl' => 'Opgeslagen in de EU', 'en' => 'Stored in the EU'], 'tab' => 'sharing'],
			]
		);

		$this->assertSame(
			expected: [['type' => 'footer', 'text' => 'Stored in the EU']],
			actual: $this->service()->resolveComponents(tokenSet: 'officeeu', language: 'en_GB')
		);
	}//end testAFooterLineIsItsTextInTheLanguage()

	/**
	 * Unknown types, notes without text or tab, chips without extensions and script links are dropped or cleaned.
	 *
	 * @return void
	 */
	public function testComponentsItMayNotDrawAreDropped(): void {
		$this->configure(
			components: [
				['type' => 'banner', 'title' => 'x', 'text' => 'y', 'tab' => 'sharing'],
				['type' => 'note', 'title' => 'Alleen titel', 'tab' => 'sharing'],
				['type' => 'note', 'title' => 'T', 'text' => 'Tekst', 'tab' => 'Bad Tab!'],
				['type' => 'note', 'title' => 'T', 'text' => 'Tekst', 'tab' => 'sharing', 'link_label' => 'Kwaad', 'link_url' => 'javascript:alert(1)'],
				['type' => 'chip', 'label' => 'Leeg', 'extensions' => ['', '../x']],
				['type' => 'chip', 'label' => 'Docs', 'extensions' => ['.DOCX', 'docx', 'odt'], 'tone' => 'purple'],
				'geen component',
			]
		);

		$this->assertSame(
			expected: [
				['type' => 'note', 'tab' => 'sharing', 'title' => 'T', 'text' => 'Tekst'],
				['type' => 'chip', 'label' => 'Docs', 'extensions' => ['docx', 'odt'], 'tone' => 'neutral'],
			],
			actual: $this->service()->resolveComponents(tokenSet: 'officeeu', language: 'nl')
		);
	}//end testComponentsItMayNotDrawAreDropped()

	/**
	 * A set without the block provides no state and loads nothing: a no-op for every other theme.
	 *
	 * @return void
	 */
	public function testASetWithoutComponentsLoadsNothing(): void {
		$this->configure(components: null);
		$this->initialState->expects($this->never())->method('provideInitialState');

		$this->service()->inject();

		$this->assertSame(expected: 0, actual: $this->assets);
	}//end testASetWithoutComponentsLoadsNothing()

	/**
	 * A set with components provides them and loads the assets once.
	 *
	 * @return void
	 */
	public function testASetWithComponentsLoadsTheSlot(): void {
		$this->configure(components: [['type' => 'chip', 'label' => 'Docs', 'extensions' => ['docx']]]);
		$this->initialState->expects($this->once())->method('provideInitialState')
			->with(FilesDetailsSlotService::STATE_KEY, [['type' => 'chip', 'label' => 'Docs', 'extensions' => ['docx'], 'tone' => 'neutral']]);

		$this->service()->inject();

		$this->assertSame(expected: 1, actual: $this->assets);
	}//end testASetWithComponentsLoadsTheSlot()

	/**
	 * A failure is logged and leaves the sidebar as Nextcloud draws it.
	 *
	 * @return void
	 */
	public function testAFailureFailsOpen(): void {
		$this->logger->expects($this->once())->method('warning');

		$this->service(failing: true)->inject();

		$this->assertSame(expected: 0, actual: $this->assets);
	}//end testAFailureFailsOpen()
}//end class
