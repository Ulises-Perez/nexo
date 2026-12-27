<template>
  <div class="flex-1 flex flex-col bg-app-surface min-h-0">
    <!-- Content header -->
    <header class="h-[44px] min-h-[44px] px-5 hairline-b flex items-center bg-app-surface/90 backdrop-blur-md z-10"></header>

    <!-- Body -->
    <main class="flex-1 overflow-y-auto px-6 py-5">
      <!-- Empty state -->
      <div v-if="friendsStore.pendingRequests.length === 0" class="h-full flex flex-col items-center justify-center text-center gap-3">
        <div class="w-16 h-16 rounded-custom bg-white/[0.04] flex items-center justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <p class="text-[13px] text-app-textMuted">Sin solicitudes pendientes.</p>
      </div>

      <!-- Incoming requests list -->
      <template v-else>
        <p class="text-[10px] font-mono uppercase tracking-wider text-app-textMuted px-2 mb-2">
          Solicitudes entrantes — {{ friendsStore.pendingRequests.length }}
        </p>
        <div class="space-y-0.5">
          <div
            v-for="request in friendsStore.pendingRequests"
            :key="request.id"
            class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-custom hover:bg-white/[0.04] transition-colors"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <UserAvatar :username="request.sender.username" :avatarUrl="request.sender.avatarUrl" status="offline" size="sm" />
              <span class="text-[13px] font-medium text-white truncate">{{ request.sender.username }}</span>
            </div>
            <div class="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                class="bg-app-accent hover:bg-app-accentHover text-white text-[11.5px] font-medium px-3 py-1.5 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                @click="respond(friendsStore.acceptRequest(request.id))"
              >
                Aceptar
              </button>
              <button
                type="button"
                class="bg-white/[0.06] hover:bg-white/[0.1] text-app-textSecondary hover:text-white text-[11.5px] font-medium px-3 py-1.5 rounded-custom transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
                @click="respond(friendsStore.rejectRequest(request.id))"
              >
                Rechazar
              </button>
            </div>
          </div>
        </div>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { useFriendsStore } from '../stores/friends';
import { useAuthStore } from '../stores/auth';
import UserAvatar from './UserAvatar.vue';
import { toast } from '../composables/useToast';

const friendsStore = useFriendsStore();
const authStore = useAuthStore();

const respond = async (action: Promise<{ success: boolean; error?: string }>) => {
  const result = await action;
  if (!result.success) toast.error(result.error ?? 'No se pudo responder la solicitud');
};

onMounted(async () => {
  if (!authStore.token) return;
  await friendsStore.ensureLoaded();
});
</script>
