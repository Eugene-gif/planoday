<script setup lang="ts">
	type CodeRequestError = {
		code?: string;
		retryAfter?: number;
		attemptsLeft?: number;
	};

	const route = useRoute();
	const { signIn } = useAuth();
	const toast = useToast();
	const codeLength = 6;
	const email = ref('');
	const recipient = ref('');
	const sentCode = ref(false);
	const code = ref('');
	const codeCaret = ref(0);
	const pending = ref<'send' | 'resend' | 'verify'>();
	const error = ref('');
	const status = ref('');
	const fieldError = ref<'email' | 'code'>();
	const codeHint = ref('');
	const codeUnavailable = ref(false);
	const resendIn = ref(0);
	const emailInput = useTemplateRef('emailInput');
	const codeInput = useTemplateRef('codeInput');
	let countdown: ReturnType<typeof setInterval> | undefined;

	const onCodeStep = computed(() => Boolean(recipient.value));
	const canSubmit = computed(() =>
		onCodeStep.value ? code.value.length === codeLength : Boolean(email.value.trim()),
	);
	const resendTime = computed(
		() => `${Math.floor(resendIn.value / 60)}:${String(resendIn.value % 60).padStart(2, '0')}`,
	);

	function stopCountdown() {
		clearInterval(countdown);
		countdown = undefined;
	}

	function startCountdown(seconds: number) {
		stopCountdown();
		const endsAt = Date.now() + seconds * 1000;
		resendIn.value = seconds;
		countdown = setInterval(() => {
			resendIn.value = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
			if (!resendIn.value) {
				stopCountdown();
			}
		}, 250);
	}

	onBeforeUnmount(stopCountdown);

	function errorDetails(cause: unknown): CodeRequestError | undefined {
		if (typeof cause === 'object' && cause !== null && 'data' in cause) {
			return (cause.data as { data?: CodeRequestError } | undefined)?.data;
		}
	}

	function clearFeedback() {
		error.value = '';
		status.value = '';
		fieldError.value = undefined;
	}

	async function requestCode() {
		const isResend = onCodeStep.value;
		if (pending.value || (isResend && resendIn.value)) {
			return;
		}

		const address = isResend ? recipient.value : email.value.trim().toLowerCase();
		pending.value = isResend ? 'resend' : 'send';
		clearFeedback();
		let focusCode = false;

		try {
			const response = await $fetch<{ retryAfter: number }>('/api/auth/code', {
				method: 'POST',
				body: { email: address },
			});
			recipient.value = address;
			sentCode.value = true;
			code.value = '';
			codeCaret.value = 0;
			codeHint.value = '';
			codeUnavailable.value = false;
			startCountdown(response.retryAfter);
			focusCode = true;
			if (isResend) {
				toast.add({
					title: 'Код отправлен на почту',
					color: 'info',
					icon: 'i-lucide-info',
					duration: 3000,
				});
			}
		} catch (cause) {
			const details = errorDetails(cause);
			switch (details?.code) {
				case 'INVALID_EMAIL':
					fieldError.value = 'email';
					error.value = 'Проверьте адрес email.';
					break;
				case 'CODE_COOLDOWN':
					recipient.value = address;
					startCountdown(details.retryAfter ?? 30);
					status.value = 'Введите код из последнего письма или запросите новый после отсчёта.';
					focusCode = !isResend;
					break;
				case 'CODE_RATE_LIMITED':
					recipient.value = address;
					startCountdown(details.retryAfter ?? 30);
					status.value =
						'Достигнут лимит отправки. Введите полученный код или повторите запрос после отсчёта.';
					focusCode = !isResend;
					break;
				default:
					error.value = 'Не удалось отправить код. Попробуйте ещё раз.';
			}
		} finally {
			pending.value = undefined;
		}

		if (focusCode) {
			await nextTick();
			codeInput.value?.focus();
		}
	}

	async function verifyCode() {
		if (pending.value || codeUnavailable.value) {
			return;
		}

		pending.value = 'verify';
		clearFeedback();

		try {
			await signIn(recipient.value, code.value, authReturnTo(route));
		} catch (cause) {
			const details = errorDetails(cause);
			switch (details?.code) {
				case 'CODE_UNAVAILABLE':
					codeHint.value = 'Код больше не действует. Запросите новый.';
					codeUnavailable.value = true;
					toast.add({
						title: 'Код больше не действует',
						description: 'Запросите новый код.',
						color: 'error',
						icon: 'i-lucide-circle-alert',
					});
					break;
				case 'CODE_INCORRECT':
					codeHint.value = 'Проверьте код в последнем письме и введите его снова.';
					toast.add({
						title: 'Неверный код',
						description:
							details.attemptsLeft !== undefined
								? `Осталось попыток: ${details.attemptsLeft}.`
								: 'Проверьте код в письме.',
						color: 'error',
						icon: 'i-lucide-circle-alert',
					});
					break;
				case 'INVALID_CODE_FORMAT':
					error.value = 'Проверьте шестизначный код и попробуйте ещё раз.';
					fieldError.value = 'code';
					break;
				default:
					error.value = 'Не удалось войти. Попробуйте ещё раз.';
			}
		} finally {
			pending.value = undefined;
		}

		if (codeHint.value || fieldError.value === 'code') {
			code.value = '';
			codeCaret.value = 0;
			await nextTick();
			codeInput.value?.focus();
		}
	}

	function updateCodeCaret(event: Event) {
		const input = event.target as HTMLInputElement;
		codeCaret.value = Math.min(input.selectionStart ?? input.value.length, codeLength - 1);
	}

	function cleanCode(event: Event) {
		const input = event.target as HTMLInputElement;
		const digits = input.value.replace(/[^0-9]/g, '').slice(0, codeLength);
		const caret = Math.min(
			input.value.slice(0, input.selectionStart ?? undefined).replace(/[^0-9]/g, '').length,
			codeLength,
		);
		if (input.value !== digits) {
			input.value = digits;
			input.setSelectionRange(caret, caret);
		}
		code.value = digits;
		updateCodeCaret(event);
		if (!codeUnavailable.value) {
			clearFeedback();
			if (digits) codeHint.value = '';
		}
	}

	async function changeEmail() {
		recipient.value = '';
		sentCode.value = false;
		code.value = '';
		codeHint.value = '';
		codeUnavailable.value = false;
		resendIn.value = 0;
		stopCountdown();
		clearFeedback();
		await nextTick();
		emailInput.value?.focus(true);
	}
</script>

<template>
	<form
		class="grid"
		:class="onCodeStep ? 'gap-3' : 'gap-4'"
		aria-labelledby="auth-heading"
		@submit.prevent="onCodeStep ? verifyCode() : requestCode()"
	>
		<div class="grid justify-items-center gap-2 text-center">
			<UIcon
				v-if="onCodeStep"
				name="i-lucide-shield-check"
				class="size-6 text-primary"
				aria-hidden="true"
			/>
			<h1
				id="auth-heading"
				class="text-[clamp(1.375rem,5vw,1.625rem)] leading-[1.15] font-bold text-highlighted"
			>
				{{ onCodeStep ? 'Введите код из письма' : 'Вход в Planoday' }}
			</h1>
			<p v-if="onCodeStep" class="min-w-0 text-sm/[1.3] wrap-anywhere text-toned">
				{{ sentCode ? 'Отправили на' : 'Код для' }}
				<strong class="font-semibold text-highlighted">{{ recipient }}</strong>
			</p>
			<p v-else class="text-sm/[1.3] text-toned">Введите email — пришлём код для входа.</p>
			<UiButton
				v-if="onCodeStep"
				variant="link"
				:disabled="Boolean(pending)"
				class="auth-link justify-self-center enabled:cursor-pointer"
				@click="changeEmail"
			>
				Изменить email
			</UiButton>
		</div>

		<div v-if="onCodeStep" class="mt-1 grid gap-2">
			<label for="login-code" class="sr-only">Код из письма</label>
			<div class="code-field relative">
				<div
					aria-hidden="true"
					class="grid min-h-11 grid-cols-[repeat(3,minmax(0,3.125rem))_0.5rem_repeat(3,minmax(0,3.125rem))] items-center justify-center gap-[clamp(0.25rem,1vw,0.375rem)]"
				>
					<template v-for="index in codeLength" :key="index">
						<span v-if="index === 4" class="text-center font-bold text-toned">·</span>
						<span
							:class="{ 'code-cell-active': index - 1 === codeCaret }"
							class="code-cell grid aspect-square w-full place-items-center rounded-md border border-muted bg-elevated text-lg font-semibold text-highlighted tabular-nums"
						>
							{{ code[index - 1] }}
						</span>
					</template>
				</div>
				<UiInput
					id="login-code"
					ref="codeInput"
					v-model="code"
					name="code"
					autocomplete="one-time-code"
					inputmode="numeric"
					pattern="[0-9]{6}"
					:readonly="Boolean(pending)"
					:aria-invalid="Boolean(codeHint) || fieldError === 'code' || undefined"
					:aria-describedby="
						codeHint ? 'auth-code-hint' : fieldError === 'code' && error ? 'auth-error' : undefined
					"
					class="absolute! inset-0 opacity-0"
					required
					@focus="updateCodeCaret"
					@click="updateCodeCaret"
					@keyup="updateCodeCaret"
					@select="updateCodeCaret"
					@input="cleanCode"
				/>
			</div>
			<p v-if="codeHint" id="auth-code-hint" class="text-center text-sm/[1.3] text-toned">
				{{ codeHint }}
			</p>
		</div>
		<div v-else class="auth-email mt-1 grid gap-1.5">
			<label for="login-email" class="text-sm/[1.3] font-semibold text-highlighted">Email</label>
			<UiInput
				id="login-email"
				ref="emailInput"
				v-model="email"
				type="email"
				name="email"
				autocomplete="email"
				placeholder="name@example.com"
				:readonly="Boolean(pending)"
				:aria-invalid="fieldError === 'email' || undefined"
				:aria-describedby="fieldError === 'email' ? 'auth-error' : undefined"
				required
				@input="clearFeedback"
			/>
		</div>

		<p v-if="error" id="auth-error" role="alert" class="text-sm text-error">
			{{ error }}
		</p>
		<p v-if="status" role="status" class="text-sm text-muted">{{ status }}</p>

		<UiButton
			type="submit"
			variant="solid"
			:disabled="!canSubmit || Boolean(pending) || codeUnavailable"
			:loading="pending === 'send' || pending === 'verify'"
			:aria-busy="pending === 'send' || pending === 'verify' || undefined"
			class="auth-submit min-h-11 justify-center text-base/[1.3] font-semibold enabled:cursor-pointer"
		>
			{{ onCodeStep ? 'Войти' : 'Получить код' }}
		</UiButton>
		<p
			v-if="onCodeStep && resendIn > 0"
			class="auth-link grid place-items-center text-center text-sm/[1.3] text-toned tabular-nums"
		>
			Повторная отправка через {{ resendTime }}
		</p>
		<UiButton
			v-else-if="onCodeStep"
			variant="link"
			:disabled="Boolean(pending)"
			:loading="pending === 'resend'"
			class="auth-link justify-self-center text-center tabular-nums enabled:cursor-pointer"
			@click="requestCode"
		>
			<UIcon
				v-if="pending !== 'resend'"
				name="i-lucide-refresh-cw"
				class="size-4"
				aria-hidden="true"
			/>
			Отправить код ещё раз
		</UiButton>
	</form>
</template>

<style scoped>
	.code-field:focus-within .code-cell-active {
		border-color: var(--ui-primary);
		outline: 2px solid color-mix(in srgb, var(--ui-primary) 35%, transparent);
	}

	.auth-link {
		min-height: 1.75rem;
		padding: 0;
	}

	.auth-link:enabled:hover {
		text-decoration: underline;
	}

	.auth-link:disabled {
		color: var(--ui-text-muted);
		opacity: 1;
	}

	:root:not(.dark) .code-cell,
	:root:not(.dark) .auth-email :deep(input) {
		border-radius: 0.375rem;
		background-color: var(--ui-bg-muted);
	}

	:root:not(.dark) .code-cell {
		border-color: #d5deea;
	}

	:root:not(.dark) .code-field:focus-within .code-cell-active {
		border-color: var(--ui-primary);
	}

	:root:not(.dark) .auth-email :deep(input) {
		font-size: 1rem;
		line-height: 1.3;
		box-shadow: inset 0 0 0 1px #d5deea;
	}

	:root:not(.dark) .auth-email :deep(input::placeholder) {
		color: var(--ui-text-toned);
	}

	:root:not(.dark) button.auth-link {
		font-weight: 600;
	}

	:root:not(.dark) button.auth-link:enabled {
		color: #0056db;
	}

	:root:not(.dark) .auth-submit {
		border-radius: 0.375rem;
	}

	:root:not(.dark) .auth-submit:disabled:not([aria-busy='true']) {
		background-color: color-mix(in srgb, var(--ui-primary) 14%, var(--ui-bg));
		color: var(--ui-text-toned);
		opacity: 1;
	}

	@media (width < 48rem), (pointer: coarse) {
		.auth-link {
			min-height: 2.75rem;
		}
	}
</style>
