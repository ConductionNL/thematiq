<?php

/**
 * Thematiq own token controller.
 *
 * Admin-only list, create, update and delete of an administrator's own tokens on
 * `/settings/tokens/own`. Every change rewrites the overrides files, so the token
 * is on the next page load, and writes one `own_token_changed` audit entry.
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
 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
 */

declare(strict_types=1);

namespace OCA\Thematiq\Controller;

use InvalidArgumentException;
use OCA\Thematiq\Kernel\Contracts\AdminSetting;
use OCA\Thematiq\Service\AuditAndTranslation;
use OCA\Thematiq\Service\OwnTokenService;
use OCA\Thematiq\Service\OwnTokenSources;
use OCP\AppFramework\Controller;
use OCP\AppFramework\Http\Attribute\AuthorizedAdminSetting;
use OCP\AppFramework\Http\JSONResponse;
use OCP\IRequest;
use RuntimeException;

/**
 * Own tokens over HTTP.
 *
 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
 */
class OwnTokenController extends Controller {

	/**
	 * Constructor.
	 *
	 * @param string $appName The app name.
	 * @param IRequest $request The request.
	 * @param OwnTokenSources $tokens The own tokens, the deprecation records and the custom overrides.
	 * @param AuditAndTranslation $answers The audit trail and the translator.
	 */
	public function __construct(
		string $appName,
		IRequest $request,
		private readonly OwnTokenSources $tokens,
		private readonly AuditAndTranslation $answers,
	) {
		parent::__construct(appName: $appName, request: $request);
	}//end __construct()

	/**
	 * Every own token, with its deprecation when it has one.
	 *
	 * @return JSONResponse Shape: {tokens: [{name, label, type, value, darkValue?, description?, deprecation?}], prefix}.
	 *
	 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
	 */
	#[AuthorizedAdminSetting(settings: AdminSetting::CLASS_NAME)]
	public function list(): JSONResponse {
		$deprecations = $this->tokens->deprecations->list();
		$tokens = [];
		foreach ($this->tokens->ownTokens->list() as $name => $token) {
			$row = ['name' => $name] + $token;
			if (isset($deprecations[$name]) === true) {
				$row['deprecation'] = $deprecations[$name];
			}

			$tokens[] = $row;
		}

		return new JSONResponse(['tokens' => $tokens, 'prefix' => OwnTokenService::PREFIX]);
	}//end list()

	/**
	 * Add a token.
	 *
	 * @return JSONResponse The stored token, or 400 with a generic text naming the field.
	 *
	 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
	 */
	#[AuthorizedAdminSetting(settings: AdminSetting::CLASS_NAME)]
	public function create(): JSONResponse {
		try {
			$token = $this->tokens->ownTokens->create(input: $this->input());
		} catch (InvalidArgumentException $e) {
			return $this->refused(exception: $e);
		}

		return $this->changed(change: ['token' => $token['name'], 'old' => null, 'new' => $token]);
	}//end create()

	/**
	 * Change a token. The name stays.
	 *
	 * @param string $name The full token name.
	 *
	 * @return JSONResponse The stored token, 400 for a wrong field, 404 for an unknown name.
	 *
	 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
	 */
	#[AuthorizedAdminSetting(settings: AdminSetting::CLASS_NAME)]
	public function update(string $name): JSONResponse {
		$old = ($this->tokens->ownTokens->list()[$name] ?? null);
		try {
			$token = $this->tokens->ownTokens->update(name: $name, input: $this->input());
		} catch (InvalidArgumentException $e) {
			return $this->refused(exception: $e);
		}

		return $this->changed(change: ['token' => $name, 'old' => $old, 'new' => $token]);
	}//end update()

	/**
	 * Remove a token. Its deprecation, if any, stays with the state `removed`.
	 *
	 * @param string $name The full token name.
	 *
	 * @return JSONResponse Shape: {status: ok}, or 404 for an unknown name.
	 *
	 * @spec openspec/specs/own-tokens/spec.md#requirement-an-administrator-adds-an-own-token-from-the-token-editor
	 */
	#[AuthorizedAdminSetting(settings: AdminSetting::CLASS_NAME)]
	public function delete(string $name): JSONResponse {
		try {
			$old = $this->tokens->ownTokens->remove(name: $name);
		} catch (InvalidArgumentException $e) {
			return $this->refused(exception: $e);
		}

		$this->tokens->deprecations->markRemoved(token: $name);

		return $this->changed(change: ['token' => $name, 'old' => $old, 'new' => null]);
	}//end delete()

	/**
	 * The submitted fields.
	 *
	 * @return array<string, mixed>
	 */
	private function input(): array {
		$input = [];
		foreach (['slug', 'label', 'type', 'value', 'darkValue', 'description'] as $key) {
			$input[$key] = $this->request->getParam($key, '');
		}

		return $input;
	}//end input()

	/**
	 * After a successful change: rewrite the files, audit, answer.
	 *
	 * @param array{token: string, old: array<string, mixed>|null, new: array<string, mixed>|null} $change The token name,
	 *     the token before (null when added) and after (null when removed): also the audit context.
	 *
	 * @return JSONResponse
	 */
	private function changed(array $change): JSONResponse {
		try {
			$this->tokens->overrides->ensureExists();
			$this->tokens->overrides->rewriteAll();
		} catch (RuntimeException) {
			$error = $this->answers->l->t('The token was saved, but the stylesheet could not be written. Save the token editor once to write it.');

			return new JSONResponse(['error' => $error], 500);
		}

		$this->answers->audit->log(action: 'own_token_changed', context: $change);

		return new JSONResponse(['status' => 'ok', 'token' => $change['new']]);
	}//end changed()

	/**
	 * A refusal with a generic, translated text naming the field.
	 *
	 * @param InvalidArgumentException $exception What the store refused, its message the field.
	 *
	 * @return JSONResponse 400 or 404.
	 */
	private function refused(InvalidArgumentException $exception): JSONResponse {
		$texts = $this->refusalTexts();
		$status = 400;
		if ($exception->getCode() === 404) {
			$status = 404;
		}

		$error = ($texts[$exception->getMessage()] ?? $this->answers->l->t('The token was not saved.'));

		return new JSONResponse(['error' => $error, 'field' => $exception->getMessage()], $status);
	}//end refused()

	/**
	 * The text that explains each refused field.
	 *
	 * @return array<string, string> The text by field.
	 */
	private function refusalTexts(): array {
		return [
			'name' => $this->answers->l->t('Use lowercase letters, digits and single dashes for the name, at most 48 characters.'),
			'duplicate' => $this->answers->l->t('A token with this name already exists.'),
			'label' => $this->answers->l->t('Give the token a label of at most 80 characters.'),
			'type' => $this->answers->l->t('Choose a type: colour, text, duration or easing.'),
			'value' => $this->answers->l->t('The value does not fit the type.'),
			'darkValue' => $this->answers->l->t('A dark value must be a colour, and only a colour token has one.'),
			'description' => $this->answers->l->t('Keep the description under 500 characters.'),
			'unknown' => $this->answers->l->t('There is no own token with this name.'),
		];
	}//end refusalTexts()
}//end class
