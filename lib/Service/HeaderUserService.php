<?php

/**
 * Thematiq Header User Service.
 *
 * SPDX-License-Identifier: EUPL-1.2
 * SPDX-FileCopyrightText: 2026 Conduction B.V.
 *
 * @category  Service
 * @package   OCA\Thematiq
 * @author    Conduction <info@conduction.nl>
 * @copyright 2026 Conduction B.V.
 * @license   EUPL-1.2 https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
 * @link      https://github.com/ConductionNL/thematiq
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */

declare(strict_types=1);

namespace OCA\Thematiq\Service;

use OCA\Thematiq\Kernel\Contracts\AppIdentity;
use OCP\AppFramework\Services\IInitialState;
use OCP\IAvatarManager;
use OCP\IURLGenerator;
use OCP\IUserSession;
use Psr\Log\LoggerInterface;
use Throwable;

/**
 * The name and the role of the signed-in person, for the workplace top bar.
 *
 * Nextcloud's account menu shows an avatar and nothing else. The workplace
 * header style (the DqHeader board) shows the name beside it and, under the
 * name, the role the person filled in on their profile (the account's `role`
 * property). This service hands those two to js/header-user.js as initial
 * state and loads that script, only on a page whose header style resolves to
 * `workplace` ({@see LayoutOptionsService::stylesheets()}).
 *
 * The person sees only their own name and role, both of which they can see
 * and change on their own profile page, whatever the scope of the property.
 * The profile holds one role in one language; the user setting
 * {@see self::ROLE_TRANSLATIONS_KEY}, a map of language code to role, names it
 * in other languages, and the page's language picks from it.
 *
 * The label's avatar shows the person's own picture when they uploaded one
 * ({@see self::AVATAR_SIZE}); a generated avatar (Nextcloud's letter image)
 * gives no URL, and the label keeps its initials.
 *
 * Presentation, never a dependency: with nobody signed in it does nothing,
 * and a failure is logged and leaves the page with Nextcloud's own avatar.
 *
 * @spec openspec/specs/workplace-layout/spec.md
 */
class HeaderUserService {

	/**
	 * The initial state key js/header-user.js reads.
	 *
	 * @var string
	 */
	public const STATE_KEY = 'header-user';

	/**
	 * The user setting with the role per language, a JSON map such as `{"en": "Registration officer"}`.
	 *
	 * @var string
	 */
	public const ROLE_TRANSLATIONS_KEY = 'role_translations';

	/**
	 * The pixel size of the picture the label asks for: the 38px avatar at up to three device pixels per CSS pixel.
	 *
	 * @var int
	 */
	public const AVATAR_SIZE = 128;

	/**
	 * The script under `js/`, without the extension.
	 *
	 * @var string
	 */
	public const SCRIPT = 'header-user';

	/**
	 * The script that draws the brand block for an app that draws none (js/header-brand.js).
	 *
	 * @var string
	 */
	public const BRAND_SCRIPT = 'header-brand';

	/**
	 * The script that draws the Quick add button for the apps whose boards have it (js/header-create.js).
	 *
	 * @var string
	 */
	public const CREATE_SCRIPT = 'header-create';

	/**
	 * The script that writes the number of unread notifications on the bell, for a set that asks for it
	 * with `--thematiq-bell-count: 1` (js/header-bell.js). It does nothing for any other set.
	 *
	 * @var string
	 */
	public const BELL_SCRIPT = 'header-bell';

	/**
	 * The script that lets a person collapse the app navigation to a column of icons
	 * (js/navigation-collapse.js). It goes with css/navigation-collapse.css.
	 *
	 * @var string
	 */
	public const NAVIGATION_COLLAPSE_SCRIPT = 'navigation-collapse';

	/**
	 * The workplace header's scripts, in the order {@see self::emitScript()} loads them.
	 *
	 * @var list<string>
	 */
	public const HEADER_SCRIPTS = [self::SCRIPT, self::BRAND_SCRIPT, self::CREATE_SCRIPT, self::BELL_SCRIPT, self::NAVIGATION_COLLAPSE_SCRIPT];

	/**
	 * The light layout's script (js/workplace-apps.js): the input mode and the words on every page,
	 * an app's words and redraw on that app's page. It goes with css/workplace-layout.css, whatever
	 * the header style.
	 *
	 * @var string
	 */
	public const LIGHT_LAYOUT_SCRIPT = 'workplace-apps';

	/**
	 * Constructor.
	 *
	 * @param IUserSession $userSession The signed-in person.
	 * @param HeaderUserRole $role The role under the person's name.
	 * @param IInitialState $initialState The initial state channel.
	 * @param LoggerInterface $logger Records a swallowed failure.
	 * @param IAvatarManager|null $avatarManager Tells an uploaded picture from a generated one; null keeps the initials.
	 * @param IURLGenerator|null $urlGenerator Builds the picture's URL; null keeps the initials.
	 */
	public function __construct(
		private readonly IUserSession $userSession,
		private readonly HeaderUserRole $role,
		private readonly IInitialState $initialState,
		private readonly LoggerInterface $logger,
		private readonly ?IAvatarManager $avatarManager = null,
		private readonly ?IURLGenerator $urlGenerator = null,
	) {
	}//end __construct()

	/**
	 * The signed-in person's name and role, or null with nobody signed in.
	 *
	 * @return array{name: string, role: string, avatar: string}|null The person; the role is empty when the profile
	 *                                                                 names none, and is the one for the page's language
	 *                                                                 when the person's role translations name one. The
	 *                                                                 avatar is the URL of the uploaded picture, or empty.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 */
	public function person(): ?array {
		$user = $this->userSession->getUser();
		if ($user === null) {
			return null;
		}

		return [
			'name'   => trim($user->getDisplayName()),
			'role'   => $this->role->forUser(user: $user),
			'avatar' => $this->avatarUrl(userId: $user->getUID()),
		];
	}//end person()

	/**
	 * The URL of the person's uploaded picture, or an empty string for a generated avatar. Nextcloud serves both
	 * from the same route, so the label asks the avatar manager which one it is. A failure keeps the initials.
	 *
	 * @param string $userId The person.
	 *
	 * @return string The picture's URL, or ''.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 */
	private function avatarUrl(string $userId): string {
		if ($this->avatarManager === null || $this->urlGenerator === null) {
			return '';
		}

		try {
			if ($this->avatarManager->getAvatar($userId)->isCustomAvatar() === false) {
				return '';
			}

			return $this->urlGenerator->linkToRoute('core.avatar.getAvatar', ['userId' => $userId, 'size' => self::AVATAR_SIZE]);
		} catch (Throwable $e) {
			$this->logUnreadableAvatar(exception: $e);
			return '';
		}
	}//end avatarUrl()

	/**
	 * Note that the uploaded avatar could not be read, so the top bar keeps the initials.
	 *
	 * @param Throwable $exception What went wrong.
	 *
	 * @return void
	 */
	private function logUnreadableAvatar(Throwable $exception): void {
		$this->logger->debug(
			'thematiq: the uploaded avatar could not be read; the top bar keeps the initials.',
			['app' => AppIdentity::APP_ID, 'exception' => $exception]
		);
	}//end logUnreadableAvatar()

	/**
	 * Load the light layout's script on every page with the light layout,
	 * whatever the header style; then provide the person and load the header's
	 * scripts, for a page whose header style resolves to `workplace` with the
	 * light layout (the page then also loads `css/header-workplace.css`).
	 * Fails open.
	 *
	 * @param string $tokenSet The token set the page renders with.
	 * @param LayoutOptionsService $layoutOptions Resolves the page's layout stylesheets.
	 *
	 * @return void
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layouts-script-acts-on-every-page-req-tqss-005
	 */
	public function inject(string $tokenSet, LayoutOptionsService $layoutOptions): void {
		try {
			$this->injectFor(sheets: $layoutOptions->stylesheets(tokenSet: $tokenSet));
		} catch (Throwable $e) {
			$this->logger->warning(
				'thematiq: the name and role in the top bar failed for this render; the bar keeps the avatar.',
				['app' => AppIdentity::APP_ID, 'exception' => $e]
			);
		}
	}//end inject()

	/**
	 * Emit the light layout script and provide the person for the layout stylesheets the set loads.
	 *
	 * @param array<int, string> $sheets The set's layout stylesheets.
	 *
	 * @return void
	 */
	private function injectFor(array $sheets): void {
		if (in_array(LayoutOptionsService::LIGHT_LAYOUT_STYLESHEET, $sheets, true) === true) {
			$this->emitLightLayoutScript();
		}

		if (in_array(LayoutOptionsService::HEADER_WORKPLACE_STYLESHEET, $sheets, true) === true) {
			$this->providePerson();
		}
	}//end injectFor()

	/**
	 * Hand the signed-in person's name and role to the page and load the script that shows
	 * them, when there is a person with a name.
	 *
	 * @return void
	 */
	private function providePerson(): void {
		$person = $this->person();
		if ($person === null || $person['name'] === '') {
			return;
		}

		$this->initialState->provideInitialState(self::STATE_KEY, $person);
		$this->emitScript();
	}//end providePerson()

	/**
	 * Load js/header-user.js, js/header-brand.js, js/header-create.js, js/header-bell.js and js/navigation-collapse.js. A seam, so unit tests need no
	 * Nextcloud bootstrap. js/workplace-apps.js is not one of them: {@see self::emitLightLayoutScript()}.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-workplace-header-shows-the-name-and-the-role
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layouts-script-acts-on-every-page-req-tqss-005
	 */
	protected function emitScript(): void {
		foreach (self::HEADER_SCRIPTS as $script) {
			\OCP\Util::addScript(application: AppIdentity::APP_ID, file: $script);
		}
	}//end emitScript()

	/**
	 * Load js/workplace-apps.js, the light layout's script. A seam, so unit tests need no Nextcloud bootstrap.
	 *
	 * @return void
	 *
	 * @SuppressWarnings(PHPMD.StaticAccess) - \OCP\Util is the Nextcloud API for asset injection.
	 *
	 * @spec openspec/specs/workplace-layout/spec.md#requirement-the-light-layouts-script-acts-on-every-page-req-tqss-005
	 */
	protected function emitLightLayoutScript(): void {
		\OCP\Util::addScript(application: AppIdentity::APP_ID, file: self::LIGHT_LAYOUT_SCRIPT);
	}//end emitLightLayoutScript()
}//end class
