<script setup lang="ts">
	type CodeRequestError = {
		code?: string;
		retryAfter?: number;
		attemptsLeft?: number;
	};

	const route = useRoute();
	const { signIn } = useAuth();
	const email = ref('');
	const recipient = ref('');
	const code = ref('');
	const pending = ref<'send' | 'resend' | 'verify'>();
	const error = ref('');
	const status = ref('');
	const fieldError = ref<'email' | 'code'>();
	const codeUnavailable = ref(false);
	const resendIn = ref(0);
	const emailInput = useTemplateRef('emailInput');
	const codeInput = useTemplateRef('codeInput');
	let countdown: ReturnType<typeof setInterval> | undefined;

	const onCodeStep = computed(() => Boolean(recipient.value));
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
			code.value = '';
			codeUnavailable.value = false;
			startCountdown(response.retryAfter);
			focusCode = true;
			if (isResend) {
				status.value = 'Отправили новый код.';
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
					error.value = 'Код больше не действует. Запросите новый.';
					codeUnavailable.value = true;
					fieldError.value = 'code';
					break;
				case 'CODE_INCORRECT':
					error.value = details.attemptsLeft
						? `Неверный код. Осталось попыток: ${details.attemptsLeft}.`
						: 'Неверный код. Проверьте код в письме.';
					fieldError.value = 'code';
					codeInput.value?.focus(true);
					break;
				case 'INVALID_CODE_FORMAT':
					error.value = 'Проверьте шестизначный код и попробуйте ещё раз.';
					fieldError.value = 'code';
					codeInput.value?.focus(true);
					break;
				default:
					error.value = 'Не удалось войти. Попробуйте ещё раз.';
			}
		} finally {
			pending.value = undefined;
		}
	}

	function cleanCode(event: Event) {
		const input = event.target as HTMLInputElement;
		const digits = input.value.replace(/[^0-9]/g, '').slice(0, 6);
		input.value = digits;
		code.value = digits;
		if (!codeUnavailable.value) {
			clearFeedback();
		}
	}

	async function changeEmail() {
		recipient.value = '';
		code.value = '';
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
		class="grid gap-3.5"
		aria-labelledby="auth-heading"
		@submit.prevent="onCodeStep ? verifyCode() : requestCode()"
	>
		<div class="grid gap-1.5">
			<h1
				id="auth-heading"
				class="text-[1.6875rem] leading-tight font-semibold tracking-tight text-highlighted"
			>
				{{ onCodeStep ? 'Введите код' : 'Вход и регистрация' }}
			</h1>
			<p v-if="onCodeStep" class="min-w-0 text-sm text-muted">
				Код для <strong class="font-semibold break-all text-highlighted">{{ recipient }}</strong>.
			</p>
			<p v-else class="text-sm text-muted">Введите email, и мы пришлём код для входа.</p>
			<UiButton
				v-if="onCodeStep"
				variant="link"
				:disabled="Boolean(pending)"
				class="auth-link justify-self-start"
				@click="changeEmail"
			>
				Изменить email
			</UiButton>
		</div>

		<div v-if="onCodeStep" class="grid gap-1.5">
			<label for="login-code" class="text-sm font-semibold text-highlighted"
				>Шестизначный код</label
			>
			<div
				class="relative rounded-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary"
			>
				<div aria-hidden="true" class="grid grid-cols-6 gap-1.5">
					<span
						v-for="index in 6"
						:key="index"
						class="grid min-h-11 place-items-center rounded-md border border-default bg-elevated text-xl font-semibold text-highlighted tabular-nums"
					>
						{{ code[index - 1] }}
					</span>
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
					:aria-invalid="fieldError === 'code' || undefined"
					:aria-describedby="fieldError === 'code' ? 'auth-error' : undefined"
					class="absolute! inset-0 opacity-0"
					required
					@input="cleanCode"
				/>
			</div>
		</div>
		<div v-else class="grid gap-1.5">
			<label for="login-email" class="text-sm font-semibold text-highlighted">Email</label>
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

		<p v-if="error" id="auth-error" role="alert" class="text-sm text-error">{{ error }}</p>
		<p v-if="status" role="status" class="text-sm text-muted">{{ status }}</p>

		<UiButton
			type="submit"
			variant="solid"
			:disabled="Boolean(pending) || codeUnavailable"
			:loading="pending === 'send' || pending === 'verify'"
			class="min-h-11 justify-center font-semibold"
		>
			{{ onCodeStep ? 'Войти' : 'Получить код' }}
		</UiButton>
		<UiButton
			v-if="onCodeStep"
			variant="link"
			:disabled="resendIn > 0 || Boolean(pending)"
			:loading="pending === 'resend'"
			class="auth-link justify-self-center text-center tabular-nums"
			@click="requestCode"
		>
			{{ resendIn > 0 ? `Отправить код ещё раз через ${resendTime}` : 'Отправить код ещё раз' }}
		</UiButton>
		<p v-else class="text-center text-sm text-muted">При первом входе создадим аккаунт.</p>
	</form>
</template>

<style scoped>
	.auth-link {
		min-height: 1.75rem;
		padding: 0;
	}

	.auth-link:disabled {
		color: var(--ui-text-muted);
		opacity: 1;
	}

	@media (pointer: coarse) {
		.auth-link {
			min-height: 2.75rem;
		}
	}
</style>
