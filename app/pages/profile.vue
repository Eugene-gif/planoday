<script setup lang="ts">
	const { user } = useAuth();
</script>

<template>
	<div>
		<h1 class="section-heading">Настройки профиля</h1>

		<UCard v-if="user" class="mt-5 max-w-md">
			<dl>
				<dt class="font-medium text-highlighted">Email</dt>
				<dd class="mt-2 break-all text-muted">{{ user.email }}</dd>
			</dl>
		</UCard>
	</div>
</template>
