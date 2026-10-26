<template>
  <div class="h-screen w-full bg-app-window flex items-center justify-center p-4 font-sans">
    <div class="max-w-md w-full bg-app-elevated rounded-custom overflow-hidden hairline-t hairline-r hairline-b hairline-l p-8 flex flex-col items-center">

      <!-- Wordmark -->
      <div class="flex items-center gap-2.5 mb-6">
        <div class="w-7 h-7 rounded-custom bg-app-accent flex items-center justify-center shrink-0">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4 text-white" viewBox="0 0 20 20" fill="currentColor">
            <path d="M10.707 2.293a1 1 0 00-1.414 0l-7 7a1 1 0 001.414 1.414L4 10.414V17a1 1 0 001 1h2a1 1 0 001-1v-2a1 1 0 011-1h2a1 1 0 011 1v2a1 1 0 001 1h2a1 1 0 001-1v-6.586l.293.293a1 1 0 001.414-1.414l-7-7z" />
          </svg>
        </div>
        <span class="font-medium text-[15px] tracking-tight text-white">Nexo</span>
      </div>

      <!-- Loading / Joining State -->
      <div v-if="isLoading || isJoining" class="flex flex-col items-center">
        <svg class="animate-spin h-10 w-10 text-app-accentText mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <h2 class="text-xl font-bold text-app-textPrimary">{{ isJoining ? 'Uniéndose...' : 'Buscando invitación...' }}</h2>
      </div>

      <!-- Preview State -->
      <div v-else-if="inviteInfo" class="flex flex-col items-center w-full">
        <!-- Icono/Logo de la comunidad (Dummy or real) -->
        <div class="w-20 h-20 rounded-custom bg-app-accent/20 border border-app-accent/40 flex items-center justify-center mb-6">
          <span class="text-3xl font-bold text-app-accentText">{{ inviteInfo.name.charAt(0).toUpperCase() }}</span>
        </div>

        <p class="text-app-textSecondary text-sm font-semibold uppercase tracking-wider mb-1">Te invitaron a unirte a</p>
        <h2 class="text-2xl font-bold text-app-textPrimary text-center mb-2">{{ inviteInfo.name }}</h2>

        <div class="flex items-center gap-2 text-app-textSecondary mb-8">
          <div class="w-2 h-2 rounded-full bg-emerald-500"></div>
          <span class="text-sm font-medium">{{ inviteInfo._count.members }} Miembro{{ inviteInfo._count.members !== 1 ? 's' : '' }}</span>
        </div>

        <button
          @click="joinCommunity"
          class="w-full h-10 bg-app-accent hover:bg-app-accentHover text-white font-medium rounded-custom transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60 mb-3"
        >
          Unirse a {{ inviteInfo.name }}
        </button>
        <button
          @click="goToDashboard"
          class="w-full text-app-textSecondary hover:text-white font-medium py-2 rounded-custom transition-colors text-sm"
        >
          No, gracias
        </button>
      </div>

      <!-- Error State -->
      <div v-else-if="error" class="flex flex-col items-center w-full">
        <div class="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mb-4">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h2 class="text-xl font-bold text-app-textPrimary text-center mb-2">¡Ups! Invitación inválida</h2>
        <p class="text-app-textSecondary text-center mb-6">{{ error }}</p>

        <button
          @click="goToDashboard"
          class="w-full h-10 bg-app-sidebar hover:bg-white/[0.06] text-app-textPrimary font-medium rounded-custom transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
        >
          Volver a mis comunidades
        </button>
      </div>

    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import { useCommunityStore } from '../stores/community';

interface InviteInfo {
    id: string;
    name: string;
    iconUrl: string | null;
    _count: {
        members: number;
    }
}

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const communityStore = useCommunityStore();

const inviteCode = route.params.code as string;
const isLoading = ref(true);
const isJoining = ref(false);
const error = ref('');
const inviteInfo = ref<InviteInfo | null>(null);

const goToDashboard = () => {
    router.push('/dashboard');
};

const fetchInviteInfo = async () => {
  const result = await communityStore.fetchInviteInfo(inviteCode);
  if (result.ok) {
      inviteInfo.value = result.info;
  } else {
      error.value = result.error;
  }
  isLoading.value = false;
};

const joinCommunity = async () => {
  if (!authStore.token) {
    router.push('/login');
    return;
  }

  isJoining.value = true;

  const result = await communityStore.joinByInvite(inviteCode);
  if (result.ok) {
      if (result.communityId) {
          // Dashboard.onMounted resets the active community before loading
          // the list, so hand it over as a pending selection instead.
          communityStore.pendingCommunityId = result.communityId;
      }
      router.push('/dashboard');
  } else {
      error.value = result.error || 'No pudimos unirte a la comunidad.';
      isJoining.value = false;
  }
};

onMounted(() => {
  if (!inviteCode) {
    error.value = 'No se proporcionó ningún código de invitación.';
    isLoading.value = false;
    return;
  }

  fetchInviteInfo();
});
</script>
