<template>
  <BaseModal
    :show="show"
    width="340px"
    panel-class="relative bg-app-elevated rounded-custom hairline-t hairline-r hairline-b hairline-l overflow-hidden"
    @close="$emit('close')"
  >
    <!-- Banner -->
    <div class="h-24 relative" :style="{ background: bannerStyle }">
      <div class="absolute inset-0 bg-gradient-to-t from-app-elevated to-transparent"></div>
    </div>

    <!-- Close Button -->
    <button
      @click="$emit('close')"
      class="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors z-10"
    >
      <IconClose class="h-4 w-4" />
    </button>

    <!-- Avatar + Info -->
    <div class="px-6 -mt-12 relative flex flex-col items-center">
      <div class="relative mb-4">
        <UserAvatar
          :username="authStore.user?.username || ''"
          :avatarUrl="authStore.user?.avatarUrl"
          :status="authStore.user?.status || 'offline'"
          size="xl"
          :showStatus="true"
        />
      </div>
      <div class="text-center w-full pb-2">
        <h4 class="text-xl font-bold truncate" :style="nameStyle">{{ authStore.user?.username || 'Cargando...' }}</h4>
      </div>
    </div>

    <!-- Divider -->
    <div class="h-px bg-white/[0.06] mx-5 mt-2 mb-3"></div>

    <!-- Actions -->
    <div class="px-4 pb-5 flex flex-col gap-1.5">
      <button
        @click="openSettings"
        class="flex items-center gap-3 px-4 py-2.5 rounded-custom text-app-textSecondary hover:bg-app-accentMuted hover:text-app-accentText transition-all duration-200 text-[14px] font-semibold w-full text-left font-sans"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        Mi perfil
      </button>

      <div class="h-px bg-white/[0.04] mx-2 my-1"></div>

      <button
        @click="handleLogout"
        class="flex items-center gap-3 px-4 py-2.5 rounded-custom text-red-400/90 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200 text-[14px] font-semibold w-full text-left font-sans"
      >
        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
        Cerrar sesión
      </button>
    </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { useAuthStore } from '../stores/auth';
import { useUserSettingsStore } from '../stores/userSettings';
import { useUserBanner } from '../composables/useUserBanner';
import { useReadableAccent } from '../composables/useReadableAccent';
import { useRouter } from 'vue-router';
import UserAvatar from './UserAvatar.vue';
import BaseModal from './ui/BaseModal.vue';
import IconClose from './ui/IconClose.vue';

const emit = defineEmits<{
  (e: 'close'): void;
}>();

defineProps<{
  show: boolean;
}>();

const authStore = useAuthStore();
const userSettingsStore = useUserSettingsStore();
const router = useRouter();

// Banner del propio usuario vía composable compartido (imagen > color > degradado).
const { bannerStyle } = useUserBanner(() => ({
  bannerUrl: authStore.user?.bannerUrl,
  bannerColor: authStore.user?.bannerColor,
  username: authStore.user?.username,
}));

// Acento legible en el nombre: cae a blanco si el contraste es bajo.
const { nameStyle } = useReadableAccent(() => authStore.user?.accentColor);

// The settings modal is mounted globally (Dashboard); opening it also closes
// this panel so they don't stack.
const openSettings = () => {
  userSettingsStore.open();
  emit('close');
};

const handleLogout = () => {
  authStore.logout();
  router.push('/login');
};
</script>
