<?php

/**
 * Tests for the Talk bot avatars: the store, the controller and the Talk page listener.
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
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */

declare(strict_types=1);

namespace OCA\Thematiq\Tests\Unit\Service;

use OCA\Thematiq\Controller\TalkBotAvatarController;
use OCA\Thematiq\Listener\TalkBotAvatarListener;
use OCA\Thematiq\Service\Exception\AppBrandException;
use OCA\Thematiq\Service\ImageSniffer;
use OCA\Thematiq\Service\TalkBotAvatarService;
use OCA\Thematiq\Service\TalkBotDirectory;
use OCA\Thematiq\Settings\Admin;
use OCP\AppFramework\Http\Attribute\AnonRateLimit;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\Attribute\PublicPage;
use OCP\AppFramework\Http\DataDisplayResponse;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Http\TemplateResponse;
use OCP\AppFramework\Services\IInitialState;
use OCP\Files\IAppData;
use OCP\Files\NotFoundException;
use OCP\Files\SimpleFS\ISimpleFile;
use OCP\Files\SimpleFS\ISimpleFolder;
use OCP\IConfig;
use OCP\IL10N;
use OCP\IRequest;
use OCP\IURLGenerator;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;
use ReflectionMethod;
use RuntimeException;

/**
 * Over an in-memory app data folder and app config, with Talk's bots as given.
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-an-administrator-sets-an-avatar-per-talk-bot
 */
final class TalkBotAvatarServiceTest extends TestCase {

	/**
	 * Weather Bot's `url_hash`.
	 *
	 * @var string
	 */
	private const WEATHER = 'a78f46c5c203141b247554e180e1aa3553d282c6';

	/**
	 * Deploy Bot's `url_hash`.
	 *
	 * @var string
	 */
	private const DEPLOY = '0123456789abcdef0123456789abcdef01234567';

	/**
	 * The stored files.
	 *
	 * @var array<string, string>
	 */
	private array $files = [];

	/**
	 * The app config values.
	 *
	 * @var array<string, string>
	 */
	private array $config = [];

	/**
	 * A PNG header: enough for the type check.
	 *
	 * @return string The bytes.
	 */
	private static function png(): string {
		$ihdr = pack('NNCCCCC', 64, 64, 8, 6, 0, 0, 0);

		return "\x89PNG\r\n\x1a\n" . pack('N', 13) . 'IHDR' . $ihdr . pack('N', crc32('IHDR' . $ihdr));
	}//end png()

	/**
	 * Talk's bots: Weather Bot and Deploy Bot, unless others are given.
	 *
	 * @param array<int, array{urlHash: string, name: string, description: string, enabled: bool}>|null $bots The bots.
	 *
	 * @return TalkBotDirectory The directory.
	 */
	private function directory(?array $bots = null): TalkBotDirectory {
		$directory = $this->createMock(originalClassName: TalkBotDirectory::class);
		$directory->method('isTalkEnabled')->willReturn(true);
		$directory->method('bots')->willReturn(
			$bots ?? [
				['urlHash' => self::DEPLOY, 'name' => 'Deploy Bot', 'description' => '', 'enabled' => true],
				['urlHash' => self::WEATHER, 'name' => 'Weather Bot', 'description' => 'The weather', 'enabled' => true],
			]
		);

		return $directory;
	}//end directory()

	/**
	 * The service over the in-memory folder and config.
	 *
	 * @param TalkBotDirectory|null $directory Talk's bots, or the default two.
	 *
	 * @return TalkBotAvatarService
	 */
	private function service(?TalkBotDirectory $directory = null): TalkBotAvatarService {
		$folder = $this->createMock(originalClassName: ISimpleFolder::class);
		$folder->method('fileExists')->willReturnCallback(fn (string $name): bool => isset($this->files[$name]));
		$folder->method('newFile')->willReturnCallback(
			function (string $name, $content = null): ISimpleFile {
				$this->files[$name] = (string)$content;

				return $this->createMock(originalClassName: ISimpleFile::class);
			}
		);
		$folder->method('getFile')->willReturnCallback(
			function (string $name): ISimpleFile {
				if (isset($this->files[$name]) === false) {
					throw new NotFoundException($name);
				}

				$file = $this->createMock(originalClassName: ISimpleFile::class);
				$file->method('getContent')->willReturnCallback(fn (): string => $this->files[$name]);
				$file->method('delete')->willReturnCallback(
					function () use ($name): void {
						unset($this->files[$name]);
					}
				);

				return $file;
			}
		);
		$appData = $this->createMock(originalClassName: IAppData::class);
		$appData->method('getFolder')->willReturn($folder);

		$config = $this->createMock(originalClassName: IConfig::class);
		$config->method('getAppValue')->willReturnCallback(
			fn (string $app, string $key, string $default = ''): string => ($this->config[$key] ?? $default)
		);
		$config->method('setAppValue')->willReturnCallback(
			function (string $app, string $key, string $value): void {
				$this->config[$key] = $value;
			}
		);

		$urls = $this->createMock(originalClassName: IURLGenerator::class);
		$urls->method('linkToRoute')->willReturnCallback(
			static fn (string $route, array $args): string => '/apps/thematiq/api/talk-bot-avatars/' . $args['urlHash'] . '?v=' . $args['v']
		);

		return new TalkBotAvatarService(
			directory: ($directory ?? $this->directory()),
			appData: $appData,
			sniffer: new ImageSniffer(),
			config: $config,
			urls: $urls
		);
	}//end service()

	/**
	 * Scenario: an avatar for an installed bot, kept by its `url_hash`.
	 *
	 * @return void
	 */
	public function testAnAvatarIsKeptByTheBotsUrlHash(): void {
		$service = $this->service();
		$stored = $service->store(urlHash: self::WEATHER, bytes: self::png(), name: 'C:\\fakepath\\weather.png');

		$this->assertSame(expected: 'image/png', actual: $stored['mime']);
		$this->assertSame(expected: 'weather.png', actual: $stored['name']);
		$this->assertArrayHasKey(key: self::WEATHER . '.png', array: $this->files);

		$bots = $service->bots();
		$this->assertSame(expected: 'Deploy Bot', actual: $bots[0]['name']);
		$this->assertNull(actual: $bots[0]['avatar']);
		$this->assertStringStartsWith(prefix: '/apps/thematiq/api/talk-bot-avatars/' . self::WEATHER . '?v=', string: $bots[1]['avatar']);
		$this->assertSame(expected: 'weather.png', actual: $bots[1]['fileName']);
		$this->assertSame(expected: ['bytes' => self::png(), 'mime' => 'image/png'], actual: $service->read(urlHash: self::WEATHER));

		$service->remove(urlHash: self::WEATHER);
		$this->assertSame(expected: [], actual: $this->files);
		$this->assertNull(actual: $service->read(urlHash: self::WEATHER));
		$this->assertNull(actual: $service->bots()[1]['avatar']);
	}//end testAnAvatarIsKeptByTheBotsUrlHash()

	/**
	 * Scenario: a file that is not an image, a script SVG or an image over 1 MB is refused.
	 *
	 * @return void
	 */
	public function testAnUnusableImageIsRefused(): void {
		$service = $this->service();
		$cases = [
			'text' => ['plain text', 422, AppBrandException::BAD_IMAGE],
			'script svg' => ['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', 422, AppBrandException::BAD_IMAGE],
			'too large' => [self::png() . str_repeat('x', TalkBotAvatarService::MAX_BYTES), 413, AppBrandException::TOO_LARGE],
		];
		foreach ($cases as $label => [$bytes, $status, $reason]) {
			try {
				$service->store(urlHash: self::WEATHER, bytes: $bytes);
				$this->fail(message: $label . ' was accepted');
			} catch (AppBrandException $e) {
				$this->assertSame(expected: $status, actual: $e->getCode(), message: $label);
				$this->assertSame(expected: $reason, actual: $e->reason, message: $label);
			}
		}

		$this->assertSame(expected: [], actual: $this->files);
	}//end testAnUnusableImageIsRefused()

	/**
	 * Scenario: a bot that is not installed, or a value that is no `url_hash`, is refused with 404.
	 *
	 * @return void
	 */
	public function testABotThatIsNotInstalledIsRefused(): void {
		$service = $this->service();
		foreach (['ffffffffffffffffffffffffffffffffffffffff', '../etc/passwd'] as $urlHash) {
			try {
				$service->store(urlHash: $urlHash, bytes: self::png());
				$this->fail(message: $urlHash . ' was accepted');
			} catch (AppBrandException $e) {
				$this->assertSame(expected: 404, actual: $e->getCode());
				$this->assertSame(expected: TalkBotAvatarService::UNKNOWN_BOT, actual: $e->reason);
			}
		}

		$this->expectException(exception: AppBrandException::class);
		$service->remove(urlHash: '../etc/passwd');
	}//end testABotThatIsNotInstalledIsRefused()

	/**
	 * Scenario: the page gets the name and address of each bot with an avatar, not of a name two bots share.
	 *
	 * @return void
	 */
	public function testABotWhoseNameIsSharedGetsNoAvatarOnThePage(): void {
		$service = $this->service();
		$this->assertSame(expected: [], actual: $service->pageAvatars(), message: 'no avatars, no list');

		$service->store(urlHash: self::WEATHER, bytes: self::png());
		$page = $service->pageAvatars();
		$this->assertCount(expectedCount: 1, haystack: $page);
		$this->assertSame(expected: 'Weather Bot', actual: $page[0]['name']);
		$this->assertStringStartsWith(prefix: '/apps/thematiq/api/talk-bot-avatars/' . self::WEATHER, string: $page[0]['url']);

		$shared = $this->service(
			directory: $this->directory(
				bots: [
					['urlHash' => self::WEATHER, 'name' => 'Helper', 'description' => '', 'enabled' => true],
					['urlHash' => self::DEPLOY, 'name' => 'Helper', 'description' => '', 'enabled' => true],
				]
			)
		);
		$this->assertSame(expected: [], actual: $shared->pageAvatars());
	}//end testABotWhoseNameIsSharedGetsNoAvatarOnThePage()

	/**
	 * Stored metadata that is not usable is ignored.
	 *
	 * @return void
	 */
	public function testUnusableStoredMetadataIsIgnored(): void {
		$this->config[TalkBotAvatarService::CONFIG_KEY] = json_encode(
			[
				self::WEATHER => ['mime' => 'text/html'],
				'not-a-hash' => ['mime' => 'image/png'],
				self::DEPLOY => 'nonsense',
			]
		);
		$service = $this->service();

		$this->assertSame(expected: [], actual: $service->pageAvatars());
		$this->assertNull(actual: $service->read(urlHash: self::WEATHER));
	}//end testUnusableStoredMetadataIsIgnored()

	/**
	 * The listener over a service, capturing the state and the script instead of emitting them.
	 *
	 * @param TalkBotAvatarService $service The service.
	 * @param array<string, mixed> $state The provided state, by reference.
	 * @param int $scripts How often the script was loaded, by reference.
	 *
	 * @return TalkBotAvatarListener The listener.
	 */
	private function listener(TalkBotAvatarService $service, array &$state, int &$scripts): TalkBotAvatarListener {
		$initialState = $this->createMock(originalClassName: IInitialState::class);
		$initialState->method('provideInitialState')->willReturnCallback(
			function (string $key, $data) use (&$state): void {
				$state[$key] = $data;
			}
		);

		return new class($service, $initialState, $this->createMock(originalClassName: LoggerInterface::class), $scripts) extends TalkBotAvatarListener {

			/**
			 * Constructor.
			 *
			 * @param TalkBotAvatarService $avatars The service.
			 * @param IInitialState $initialState The state.
			 * @param LoggerInterface $logger The logger.
			 * @param int $scripts The script count, by reference.
			 */
			public function __construct(
				TalkBotAvatarService $avatars,
				IInitialState $initialState,
				LoggerInterface $logger,
				private int &$scripts,
			) {
				parent::__construct(avatars: $avatars, initialState: $initialState, logger: $logger);
			}//end __construct()

			/**
			 * Count instead of loading.
			 *
			 * @return void
			 */
			protected function emitScript(): void {
				$this->scripts++;
			}//end emitScript()
		};
	}//end listener()

	/**
	 * A template event for an app's page.
	 *
	 * @param string $appId The rendered app.
	 *
	 * @return BeforeTemplateRenderedEvent The event.
	 */
	private static function page(string $appId): BeforeTemplateRenderedEvent {
		return new BeforeTemplateRenderedEvent(true, new TemplateResponse($appId, 'index'));
	}//end page()

	/**
	 * Scenario: with no avatar set a Talk page gets no state and no script.
	 *
	 * @return void
	 */
	public function testNothingLoadsWithoutAvatars(): void {
		$state = [];
		$scripts = 0;
		$this->listener(service: $this->service(), state: $state, scripts: $scripts)->handle(event: self::page(appId: 'spreed'));

		$this->assertSame(expected: [], actual: $state);
		$this->assertSame(expected: 0, actual: $scripts);
	}//end testNothingLoadsWithoutAvatars()

	/**
	 * Scenario: only a Talk page gets the avatars and the script.
	 *
	 * @return void
	 */
	public function testOnlyTalkPagesLoadTheAvatars(): void {
		$service = $this->service();
		$service->store(urlHash: self::WEATHER, bytes: self::png());
		$state = [];
		$scripts = 0;
		$listener = $this->listener(service: $service, state: $state, scripts: $scripts);

		$listener->handle(event: self::page(appId: 'files'));
		$this->assertSame(expected: [], actual: $state);
		$this->assertSame(expected: 0, actual: $scripts);

		$listener->handle(event: self::page(appId: 'spreed'));
		$this->assertSame(expected: ['Weather Bot'], actual: array_column($state[TalkBotAvatarListener::STATE_KEY], 'name'));
		$this->assertSame(expected: 1, actual: $scripts);
	}//end testOnlyTalkPagesLoadTheAvatars()

	/**
	 * A failing read leaves the page as Talk draws it.
	 *
	 * @return void
	 */
	public function testTheListenerFailsOpen(): void {
		$directory = $this->createMock(originalClassName: TalkBotDirectory::class);
		$directory->method('bots')->willThrowException(new RuntimeException('database gone'));
		$this->config[TalkBotAvatarService::CONFIG_KEY] = json_encode([self::WEATHER => ['mime' => 'image/png', 'uploadedAt' => 1]]);
		$state = [];
		$scripts = 0;

		$this->listener(service: $this->service(directory: $directory), state: $state, scripts: $scripts)->handle(event: self::page(appId: 'spreed'));

		$this->assertSame(expected: [], actual: $state);
		$this->assertSame(expected: 0, actual: $scripts);
	}//end testTheListenerFailsOpen()

	/**
	 * The admin actions need an administrator; the image is public and rate limited.
	 *
	 * @return void
	 */
	public function testOnlyAnAdministratorChangesAvatars(): void {
		foreach (['index', 'upload', 'remove'] as $method) {
			$attributes = (new ReflectionMethod(TalkBotAvatarController::class, $method))->getAttributes(AuthorizedAdminSetting::class);
			$this->assertCount(expectedCount: 1, haystack: $attributes, message: $method);
			$this->assertSame(expected: ['settings' => Admin::class], actual: $attributes[0]->getArguments());
		}

		$show = new ReflectionMethod(TalkBotAvatarController::class, 'show');
		$this->assertCount(expectedCount: 1, haystack: $show->getAttributes(PublicPage::class));
		$this->assertCount(expectedCount: 1, haystack: $show->getAttributes(AnonRateLimit::class));
	}//end testOnlyAnAdministratorChangesAvatars()

	/**
	 * The controller serves a stored avatar inert and answers refusals with the message.
	 *
	 * @return void
	 */
	public function testTheControllerServesAndRefuses(): void {
		$service = $this->service();
		$service->store(urlHash: self::WEATHER, bytes: self::png());
		$l10n = $this->createMock(originalClassName: IL10N::class);
		$l10n->method('t')->willReturnArgument(0);
		$controller = new TalkBotAvatarController(
			appName: 'thematiq',
			request: $this->createMock(originalClassName: IRequest::class),
			avatars: $service,
			l10n: $l10n
		);

		$image = $controller->show(urlHash: self::WEATHER);
		$this->assertInstanceOf(expected: DataDisplayResponse::class, actual: $image);
		$this->assertSame(expected: self::png(), actual: $image->getData());
		$this->assertSame(expected: 404, actual: $controller->show(urlHash: self::DEPLOY)->getStatus());

		$refused = $controller->remove(urlHash: 'nope');
		$this->assertSame(expected: 404, actual: $refused->getStatus());
		$this->assertSame(expected: 'This bot is not installed in Talk.', actual: $refused->getData()['error']);

		$index = $controller->index()->getData();
		$this->assertTrue(condition: $index['talk']);
		$this->assertCount(expectedCount: 2, haystack: $index['bots']);
	}//end testTheControllerServesAndRefuses()
}//end class
