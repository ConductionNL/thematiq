<?php

/**
 * WorkspaceIconListener adds the favicon, touch icon and mobile logo tags to the page head.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Test
 * @package   OCA\Thematiq\Tests\Unit
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/mobile-logo-and-touch-icon/spec.md#requirement-the-mobile-logo-and-the-touch-icon-reach-every-page
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Listener;

use OCA\Thematiq\Listener\WorkspaceIconListener;
use OCA\Thematiq\Service\DesignSystemService;
use OCA\Thematiq\Service\WorkspaceIconService;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\EventDispatcher\Event;
use OCP\IConfig;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

/**
 * Each stored image adds one tag, and a failure to read never breaks the page.
 */
class WorkspaceIconListenerTest extends TestCase {

	/**
	 * Builds the listener over mocks and returns it with the tags it emitted.
	 *
	 * @param array<string, string|null>|\Throwable $status The stored images, or a failure.
	 * @param mixed                                 $meta   The set's manifest entry, or a failure.
	 * @param LoggerInterface|null                  $logger The logger, when a test checks it.
	 *
	 * @return array{0: WorkspaceIconListener, 1: \ArrayObject<int, array<string, mixed>>}
	 */
	private function listener(array|\Throwable $status, mixed $meta=[], ?LoggerInterface $logger=null): array {
		$icons = $this->createMock(type: WorkspaceIconService::class);
		if ($status instanceof \Throwable) {
			$icons->method('status')->willThrowException($status);
		} else {
			$icons->method('status')->willReturn($status);
		}

		$icons->method('mobileLogoCss')->willReturnCallback(static fn (string $url): string => 'logo{url:' . $url . '}');

		$config = $this->createMock(type: IConfig::class);
		$config->method('getAppValue')->willReturn('frankendesk');

		$designSystems = $this->createMock(type: DesignSystemService::class);
		if ($meta instanceof \Throwable) {
			$designSystems->method('getTokenSetMeta')->willThrowException($meta);
		} else {
			$designSystems->method('getTokenSetMeta')->willReturn($meta);
		}

		$urls = $this->createMock(type: IURLGenerator::class);
		$urls->method('imagePath')->willReturnCallback(
			static fn (string $appName, string $file): string => '/apps/' . $appName . '/img/' . $file
		);

		$tags = new \ArrayObject();
		$listener = new class (
			$icons,
			$logger ?? $this->createMock(type: LoggerInterface::class),
			$config,
			$designSystems,
			$urls,
			$tags
		) extends WorkspaceIconListener {

			/**
			 * Constructor.
			 *
			 * @param WorkspaceIconService $icons         Icons.
			 * @param LoggerInterface      $logger        Logger.
			 * @param IConfig              $config        Config.
			 * @param DesignSystemService  $designSystems Design systems.
			 * @param IURLGenerator        $urls          URLs.
			 * @param \ArrayObject         $tags          Where emitted tags go.
			 */
			public function __construct(
				WorkspaceIconService $icons,
				LoggerInterface $logger,
				IConfig $config,
				DesignSystemService $designSystems,
				IURLGenerator $urls,
				private readonly \ArrayObject $tags,
			) {
				parent::__construct(icons: $icons, logger: $logger, config: $config, designSystems: $designSystems, urls: $urls);
			}

			/**
			 * Captures the tag instead of adding it to a page.
			 *
			 * @param string               $tag        The tag.
			 * @param array<string,string> $attributes Its attributes.
			 * @param string               $text       Its content.
			 *
			 * @return void
			 */
			protected function emit(string $tag, array $attributes, string $text): void {
				$this->tags->append(['tag' => $tag, 'attributes' => $attributes, 'text' => $text]);
			}
		};

		return [$listener, $tags];
	}//end listener()

	/**
	 * A touch icon and a mobile logo each add one tag, the icon first.
	 *
	 * @return void
	 */
	public function testStoredImagesAddATouchIconLinkThenTheMobileLogoStyle(): void {
		[$listener, $tags] = $this->listener(status: ['touch-icon' => '/i/touch.png', 'mobile-logo' => '/i/logo.svg']);

		$listener->handle($this->createMock(type: BeforeTemplateRenderedEvent::class));

		$this->assertSame(
			expected: [
				['tag' => 'link', 'attributes' => ['rel' => 'apple-touch-icon', 'sizes' => '180x180', 'href' => '/i/touch.png'], 'text' => ''],
				['tag' => 'style', 'attributes' => ['id' => WorkspaceIconListener::STYLE_ID], 'text' => 'logo{url:/i/logo.svg}'],
			],
			actual: $tags->getArrayCopy()
		);
	}//end testStoredImagesAddATouchIconLinkThenTheMobileLogoStyle()

	/**
	 * With no image set, nothing is added to the page.
	 *
	 * @return void
	 */
	public function testNothingIsAddedWhenNoImageIsSet(): void {
		[$listener, $tags] = $this->listener(status: ['touch-icon' => null, 'mobile-logo' => null]);

		$listener->handle($this->createMock(type: BeforeTemplateRenderedEvent::class));

		$this->assertSame(expected: [], actual: $tags->getArrayCopy());
	}//end testNothingIsAddedWhenNoImageIsSet()

	/**
	 * Any other event is ignored.
	 *
	 * @return void
	 */
	public function testOtherEventsAreIgnored(): void {
		[$listener, $tags] = $this->listener(status: ['touch-icon' => '/i/touch.png', 'mobile-logo' => null]);

		$listener->handle(new Event());

		$this->assertSame(expected: [], actual: $tags->getArrayCopy());
	}//end testOtherEventsAreIgnored()

	/**
	 * A set that declares an SVG favicon under img/logos/ gets a favicon link before the images.
	 *
	 * @return void
	 */
	public function testASetFaviconIsLinkedWithoutTheImgPrefix(): void {
		[$listener, $tags] = $this->listener(
			status: ['touch-icon' => null, 'mobile-logo' => null],
			meta: ['theming' => ['favicon' => 'img/logos/frank.svg']]
		);

		$listener->handle($this->createMock(type: BeforeTemplateRenderedEvent::class));

		$this->assertSame(
			expected: [
				[
					'tag' => 'link',
					'attributes' => ['rel' => 'icon', 'type' => 'image/svg+xml', 'href' => '/apps/thematiq/img/logos/frank.svg'],
					'text' => '',
				],
			],
			actual: $tags->getArrayCopy()
		);
	}//end testASetFaviconIsLinkedWithoutTheImgPrefix()

	/**
	 * A favicon that is not an SVG under img/logos/, or that climbs out of it, is not linked.
	 *
	 * @return void
	 */
	public function testAFaviconOutsideTheLogosFolderIsNotLinked(): void {
		foreach (['img/logos/frank.png', 'img/other/frank.svg', 'img/logos/../secret.svg', 'frank.svg'] as $path) {
			[$listener, $tags] = $this->listener(
				status: ['touch-icon' => null, 'mobile-logo' => null],
				meta: ['theming' => ['favicon' => $path]]
			);

			$listener->handle($this->createMock(type: BeforeTemplateRenderedEvent::class));

			$this->assertSame(expected: [], actual: $tags->getArrayCopy(), message: $path);
		}
	}//end testAFaviconOutsideTheLogosFolderIsNotLinked()

	/**
	 * An image that cannot be read is logged and the page gets no image tags.
	 *
	 * @return void
	 */
	public function testAFailureToReadTheImagesIsLoggedAndSwallowed(): void {
		$logger = $this->createMock(type: LoggerInterface::class);
		$logger->expects($this->once())->method('warning')->with('Thematiq: the workspace icons could not be read.');
		[$listener, $tags] = $this->listener(status: new \RuntimeException('disk'), logger: $logger);

		$listener->handle($this->createMock(type: BeforeTemplateRenderedEvent::class));

		$this->assertSame(expected: [], actual: $tags->getArrayCopy());
	}//end testAFailureToReadTheImagesIsLoggedAndSwallowed()

	/**
	 * A set whose manifest cannot be read is logged, and the stored images still get their tags.
	 *
	 * @return void
	 */
	public function testAFailureToReadTheSetFaviconStillEmitsTheImages(): void {
		$logger = $this->createMock(type: LoggerInterface::class);
		$logger->expects($this->once())->method('warning')->with('Thematiq: the set favicon could not be read.');
		[$listener, $tags] = $this->listener(
			status: ['touch-icon' => '/i/touch.png', 'mobile-logo' => null],
			meta: new \RuntimeException('manifest'),
			logger: $logger
		);

		$listener->handle($this->createMock(type: BeforeTemplateRenderedEvent::class));

		$this->assertCount(expectedCount: 1, haystack: $tags);
		$this->assertSame(expected: 'apple-touch-icon', actual: $tags[0]['attributes']['rel']);
	}//end testAFailureToReadTheSetFaviconStillEmitsTheImages()
}//end class
