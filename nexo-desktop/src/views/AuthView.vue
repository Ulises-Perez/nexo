<template>
  <div class="h-screen w-full flex bg-app-surface text-app-textPrimary">
    <!-- Brand plate: the window tier, carrying the product statement and the
         real capability facts. No card, no shadow; separation is the hairline. -->
    <aside class="w-[420px] shrink-0 bg-app-window hairline-r flex flex-col justify-between p-10">
      <div>
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-custom bg-app-accent flex items-center justify-center shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 text-white" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
            </svg>
          </div>
          <span class="font-medium text-[18px] tracking-tight text-white">Nexo</span>
        </div>

        <h1 class="mt-12 text-2xl font-semibold tracking-tight">
          Comunidades, voz y mensajes.
          <span class="block text-app-textSecondary">Sin peso de más.</span>
        </h1>

        <dl class="mt-10">
          <div v-for="capability in capabilities" :key="capability.label" class="py-4 hairline-t">
            <dt class="text-[11px] font-semibold uppercase tracking-widest text-app-textSecondary">{{ capability.label }}</dt>
            <dd class="mt-1.5 text-[13px] text-app-textPrimary">{{ capability.value }}</dd>
          </div>
        </dl>
      </div>

      <div class="pt-6 hairline-t">
        <span class="text-[10px] uppercase font-mono tracking-wider text-app-textMuted px-1.5 py-0.5 rounded bg-white/5 hairline-t hairline-r hairline-b hairline-l">v{{ appVersion }}</span>
      </div>
    </aside>

    <!-- Form column: the content tier. One column, one action, nothing else. -->
    <main class="flex-1 min-w-0 overflow-y-auto flex items-center justify-center px-16">
      <div class="w-full max-w-[380px] py-12">
        <h2 class="text-xl font-semibold">{{ isRegister ? 'Crear tu cuenta' : 'Iniciar sesión' }}</h2>
        <p class="mt-1.5 text-[13px] text-app-textSecondary">
          {{ isRegister ? 'Elegí un nombre de usuario y tu correo.' : 'Bienvenido de vuelta a Nexo.' }}
        </p>

        <form class="mt-8" novalidate @submit.prevent="handleSubmit">
          <div v-if="isRegister" class="mb-4">
            <label for="auth-username" :class="LABEL_CLASS">Nombre de usuario</label>
            <input
              id="auth-username"
              v-model="form.username"
              name="username"
              type="text"
              autocomplete="username"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              :aria-invalid="Boolean(errors.username)"
              :aria-describedby="errors.username ? 'auth-username-error' : 'auth-username-hint'"
              :class="inputClass('username')"
              @input="clearError('username')"
            >
            <p v-if="errors.username" id="auth-username-error" class="mt-1.5 text-[11px] text-red-400">{{ errors.username }}</p>
            <p v-else id="auth-username-hint" class="mt-1.5 text-[11px] text-app-textSecondary">Entre 3 y 30 caracteres: letras, números o guión bajo.</p>
          </div>

          <div class="mb-4">
            <label for="auth-email" :class="LABEL_CLASS">Correo electrónico</label>
            <input
              id="auth-email"
              v-model="form.email"
              name="email"
              type="email"
              autocomplete="email"
              autocapitalize="none"
              autocorrect="off"
              spellcheck="false"
              :aria-invalid="Boolean(errors.email)"
              :aria-describedby="errors.email ? 'auth-email-error' : undefined"
              :class="inputClass('email')"
              @input="clearError('email')"
            >
            <p v-if="errors.email" id="auth-email-error" class="mt-1.5 text-[11px] text-red-400">{{ errors.email }}</p>
          </div>

          <div class="mb-4">
            <label for="auth-password" :class="LABEL_CLASS">Contraseña</label>
            <div class="relative">
              <input
                id="auth-password"
                v-model="form.password"
                name="password"
                :type="reveal ? 'text' : 'password'"
                :autocomplete="isRegister ? 'new-password' : 'current-password'"
                :aria-invalid="Boolean(errors.password)"
                :aria-describedby="errors.password ? 'auth-password-error' : passwordHintId"
                :class="inputClass('password', 'pr-10')"
                @input="clearError('password')"
              >
              <button
                type="button"
                class="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded text-app-textMuted hover:text-white hover:bg-white/10 transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                :aria-label="reveal ? 'Ocultar contraseña' : 'Mostrar contraseña'"
                :aria-pressed="reveal"
                @click="reveal = !reveal"
              >
                <svg v-if="reveal" xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                </svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            </div>
            <p v-if="errors.password" id="auth-password-error" class="mt-1.5 text-[11px] text-red-400">{{ errors.password }}</p>
            <p v-else-if="isRegister" :id="passwordHintId" class="mt-1.5 text-[11px] text-app-textSecondary">Entre 8 y 72 caracteres.</p>
          </div>

          <div v-if="isRegister" class="mb-4">
            <label for="auth-password-confirm" :class="LABEL_CLASS">Repetí la contraseña</label>
            <input
              id="auth-password-confirm"
              v-model="form.confirm"
              name="password-confirm"
              :type="reveal ? 'text' : 'password'"
              autocomplete="new-password"
              :aria-invalid="Boolean(errors.confirm)"
              :aria-describedby="errors.confirm ? 'auth-confirm-error' : undefined"
              :class="inputClass('confirm')"
              @input="clearError('confirm')"
            >
            <p v-if="errors.confirm" id="auth-confirm-error" class="mt-1.5 text-[11px] text-red-400">{{ errors.confirm }}</p>
          </div>

          <p v-if="serverError" role="alert" class="mb-4 rounded-custom bg-red-500/10 px-3 py-2 text-[12px] text-red-300">{{ serverError }}</p>

          <button type="submit" :disabled="submitting" class="w-full h-9 flex items-center justify-center gap-2 text-[13px] font-medium rounded-custom text-white bg-app-accent hover:bg-app-accentHover focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            <span v-if="submitting" class="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" aria-hidden="true"></span>
            {{ submitLabel }}
          </button>
        </form>

        <div class="mt-6 pt-5 hairline-t flex items-center justify-between text-[12px] text-app-textSecondary">
          <span>{{ isRegister ? '¿Ya tenés cuenta?' : '¿Todavía no tenés cuenta?' }}</span>
          <router-link
            :to="isRegister ? '/login' : '/register'"
            class="text-app-accentText underline decoration-app-accentText/40 underline-offset-2 hover:decoration-app-accentText rounded focus-visible:ring-2 focus-visible:ring-app-accent/60"
          >
            {{ isRegister ? 'Iniciar sesión' : 'Registrate' }}
          </router-link>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { version as appVersion } from '../../package.json';

const props = defineProps<{
  mode: 'login' | 'register';
}>();

const isRegister = computed(() => props.mode === 'register');
const authStore = useAuthStore();
const router = useRouter();

const LABEL_CLASS = 'block text-[11px] font-semibold uppercase tracking-widest text-app-textSecondary mb-2';
// One composed inset seam instead of the hairline-* utilities: those are
// unlayered single-property rules, so stacking all four collapses to one side
// and any of them would outrank the focus ring on the same element.
const INPUT_CLASS = 'w-full h-9 px-2.5 bg-app-sidebar text-[13px] text-app-textPrimary placeholder:text-app-textMuted rounded-custom shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60';
const INPUT_INVALID_CLASS = 'ring-1 ring-red-500/60 focus-visible:ring-red-500/60';

// Mirrors the backend contract in nexo-backend/src/lib/validation.ts:
// username 3-30 of [a-zA-Z0-9_], password 8-72 (bcrypt truncates at 72 bytes).
// Email is only checked structurally here; the API stays authoritative.
const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const capabilities = [
  { label: 'Comunidades', value: 'Canales de texto y voz, con roles y categorías.' },
  { label: 'Mensajes', value: 'Directos en tiempo real, con archivos y recibos de lectura.' },
  { label: 'Voz', value: 'Canales de voz con compartir pantalla y control de calidad.' },
];

const form = reactive({ username: '', email: '', password: '', confirm: '' });
const errors = reactive<Record<FieldName, string>>({ username: '', email: '', password: '', confirm: '' });
const serverError = ref('');
const submitting = ref(false);
const reveal = ref(false);

type FieldName = 'username' | 'email' | 'password' | 'confirm';

const passwordHintId = computed(() => (isRegister.value && !errors.password ? 'auth-password-hint' : undefined));
const submitLabel = computed(() => {
  if (submitting.value) return isRegister.value ? 'Creando cuenta…' : 'Entrando…';
  return isRegister.value ? 'Crear cuenta' : 'Entrar';
});

const inputClass = (field: FieldName, extra = '') =>
  [INPUT_CLASS, extra, errors[field] ? INPUT_INVALID_CLASS : ''].filter(Boolean).join(' ');

function clearError(field: FieldName) {
  if (errors[field]) errors[field] = '';
  if (serverError.value) serverError.value = '';
}

function validate(): FieldName[] {
  const invalid: FieldName[] = [];
  const username = form.username.trim();
  const email = form.email.trim();

  errors.username = '';
  errors.email = '';
  errors.password = '';
  errors.confirm = '';

  if (isRegister.value) {
    if (!username) errors.username = 'Elegí un nombre de usuario.';
    else if (!USERNAME_RE.test(username)) errors.username = 'Entre 3 y 30 caracteres: letras, números o guión bajo.';
    if (errors.username) invalid.push('username');
  }

  if (!email) errors.email = 'Ingresá tu correo electrónico.';
  else if (email.length > 254 || !EMAIL_RE.test(email)) errors.email = 'Ese correo no parece válido.';
  if (errors.email) invalid.push('email');

  if (!form.password) errors.password = 'Ingresá tu contraseña.';
  else if (isRegister.value && form.password.length < 8) errors.password = 'La contraseña necesita al menos 8 caracteres.';
  else if (isRegister.value && form.password.length > 72) errors.password = 'La contraseña no puede pasar de 72 caracteres.';
  if (errors.password) invalid.push('password');

  if (isRegister.value && form.confirm !== form.password) {
    errors.confirm = form.confirm ? 'Las contraseñas no coinciden.' : 'Repetí la contraseña.';
    invalid.push('confirm');
  }

  return invalid;
}

function focusField(field: FieldName) {
  const id = field === 'confirm' ? 'auth-password-confirm' : `auth-${field}`;
  document.getElementById(id)?.focus();
}

function focusFirstField() {
  focusField(isRegister.value ? 'username' : 'email');
}

async function handleSubmit() {
  serverError.value = '';
  const invalid = validate();
  if (invalid.length) {
    focusField(invalid[0]);
    return;
  }

  submitting.value = true;
  const result = isRegister.value
    ? await authStore.register({ username: form.username.trim(), email: form.email.trim(), password: form.password })
    : await authStore.login(form.email.trim(), form.password);
  submitting.value = false;

  if (result.ok) {
    router.push('/dashboard');
    return;
  }
  serverError.value = result.error;
}

// /login and /register mount the same component, so a mode change must reset
// the transient state instead of carrying it across. Email survives: it is the
// one field a person is likely to keep when switching routes.
watch(isRegister, () => {
  errors.username = '';
  errors.email = '';
  errors.password = '';
  errors.confirm = '';
  serverError.value = '';
  form.password = '';
  form.confirm = '';
  reveal.value = false;
  nextTick(focusFirstField);
});

onMounted(() => nextTick(focusFirstField));
</script>
