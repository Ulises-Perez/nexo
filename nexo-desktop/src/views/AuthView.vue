<template>
  <div class="min-h-screen flex items-center justify-center bg-gray-900 px-4">
    <div class="max-w-md w-full space-y-8 bg-gray-800 p-8 rounded-xl shadow-2xl">
      <div>
        <h2 class="mt-6 text-center text-3xl font-extrabold text-white">{{ isRegister ? 'Registro' : 'Iniciar Sesión' }}</h2>
        <p class="mt-2 text-center text-sm text-gray-400">
          {{ isRegister ? 'Crea tu cuenta en Nexo' : 'Bienvenido de vuelta a Nexo' }}
        </p>
      </div>
      <form class="mt-8 space-y-6" @submit.prevent="handleSubmit">
        <div class="rounded-md shadow-sm space-y-4">
          <div v-if="isRegister">
            <label for="username" class="sr-only">Nombre de Usuario</label>
            <input id="username" v-model="username" name="username" type="text" required class="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-700 bg-gray-700 placeholder-gray-400 text-white rounded-t-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Nombre de Usuario">
          </div>
          <div>
            <label for="email" class="sr-only">Correo Electrónico</label>
            <input id="email" v-model="email" name="email" type="email" required :class="isRegister ? '' : 'rounded-t-md'" class="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-700 bg-gray-700 placeholder-gray-400 text-white focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Correo Electrónico">
          </div>
          <div>
            <label for="password" class="sr-only">Contraseña</label>
            <input id="password" v-model="password" name="password" type="password" required class="appearance-none rounded-none relative block w-full px-3 py-2 border border-gray-700 bg-gray-700 placeholder-gray-400 text-white rounded-b-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 focus:z-10 sm:text-sm" placeholder="Contraseña">
          </div>
        </div>

        <div v-if="error" class="text-red-500 text-sm text-center">{{ error }}</div>

        <div>
          <button type="submit" :disabled="loading" class="group relative w-full flex justify-center py-2 px-4 border border-transparent text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50">
            {{ loading ? (isRegister ? 'Registrando...' : 'Ingresando...') : (isRegister ? 'Registrarse' : 'Entrar') }}
          </button>
        </div>
      </form>
      <div class="text-center mt-4">
        <router-link v-if="isRegister" to="/login" class="text-indigo-400 hover:text-indigo-300 text-sm">¿Ya tienes cuenta? Inicia sesión</router-link>
        <router-link v-else to="/register" class="text-indigo-400 hover:text-indigo-300 text-sm">¿No tienes cuenta? Regístrate</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const props = defineProps<{
  mode: 'login' | 'register';
}>();

const isRegister = computed(() => props.mode === 'register');

const username = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const loading = ref(false);

const router = useRouter();
const authStore = useAuthStore();

const handleSubmit = async () => {
  error.value = '';
  loading.value = true;
  const result = isRegister.value
    ? await authStore.register({ username: username.value, email: email.value, password: password.value })
    : await authStore.login(email.value, password.value);
  if (result.ok) {
    router.push('/dashboard');
  } else {
    error.value = result.error;
  }
  loading.value = false;
};
</script>
