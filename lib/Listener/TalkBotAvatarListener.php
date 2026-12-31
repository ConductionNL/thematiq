<?php

/**
 * Hands Talk pages the bot avatars and the script that draws them.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Listener
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-the-avatars-load-only-where-they-are-used
 */

declare(strict_types=1);

namespace OCA\Thematiq\Listener;

use OCA\Thematiq\AppInfo\Application;
use OCA\Thematiq\Service\TalkBotAvatarService;
use OCA\Thematiq\Service\TalkBotDirectory;
use OCP\AppFramework\Http\Events\BeforeTemplateRenderedEvent;
use OCP\AppFramework\Services\IInitialState;
use OCP\EventDispatcher\Event;
use OCP\EventDispatcher\IEventListener;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * On a Talk page, and only when an installed bot has an avatar: the bots' names and avatar
 * addresses as initial state (`thematiq`/`talk-bot-avatars`) and js/talk-bot-avatars.js, which
 * draws them. Not part of ThemeInjectionListener: a bot's avatar is not the house style, so it
 * applies also where theming is turned off for Talk. Fails open: Talk keeps its own icons.
 *
 * @template-implements IEventListener<Event>
 *
 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-the-avatars-load-only-where-they-are-used
 */
class TalkBotAvatarListener implements IEventListener {

	/**
	 * The initial state key js/talk-bot-avatars.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'talk-bot-avatars';

	/**
	 * The script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const ASSET = 'talk-bot-avatars';

	/**
	 * Constructor.
	 *
	 * @param TalkBotAvatarService $avatars The bots' avatars.
	 * @param IInitialState $initialState Hands the avatars to the page.
	 * @param LoggerInterface $logger Records a failure.
	 */
	public function __construct(
		private readonly TalkBotAvatarService $avatars,
		private readonly IInitialState $initialState,
		private readonly LoggerInterface $logger,
	) {
	}//end __construct()

	/**
	 * Provide the avatars and load the script on a Talk page.
	 *
	 * @param Event $event The template event.
	 *
	 * @return void
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-the-avatars-load-only-where-they-are-used
	 */
	public function handle(Event $event): void {
		if (($event instanceof BeforeTemplateRenderedEvent) === false
			|| $event->getResponse()->getApp() !== TalkBotDirectory::TALK_APP_ID
		) {
			return;
		}

		try {
			$avatars = $this->avatars->pageAvatars();
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the Talk bot avatars failed for this render; Talk keeps its own icons.',
				['app' => Application::APP_ID, 'exception' => $e]
			);

			return;
		}

		if ($avatars === []) {
			return;
		}

		$this->initialState->provideInitialState(self::STATE_KEY, $avatars);
		$this->emitScript();
	}//end handle()

	/**
	 * Load js/talk-bot-avatars.js. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) \OCP\Util is the Nextcloud API for page assets.
	 *
	 * @spec openspec/changes/talk-bot-avatars/specs/talk-bot-avatars/spec.md#requirement-the-avatars-load-only-where-they-are-used
	 */
	protected function emitScript(): void {
		\OCP\Util::addScript(application: Application::APP_ID, file: self::ASSET);
	}//end emitScript()
}//end class
