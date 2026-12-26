<template>
  <div class="min-h-0 min-w-0 py-1.5 space-y-3">
    <div v-for="category in categories" :key="category.id" class="min-w-0">

      <div class="group/cat flex items-center justify-between gap-1 px-1.5 py-1">
        <button
          type="button"
          class="flex items-center gap-1.5 min-w-0 flex-1 rounded-custom px-1 py-0.5 text-left text-[10px] font-mono uppercase tracking-wider text-app-textMuted hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
          :aria-expanded="!isCategoryCollapsed(category)"
          :title="isCategoryCollapsed(category) ? 'Mostrar canales' : 'Ocultar canales'"
          @click="toggleCategory(category)"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-3 h-3 shrink-0 transition-transform duration-200 ease-out"
            :class="isCategoryCollapsed(category) ? '-rotate-90' : ''"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
          </svg>
          <span class="truncate">{{ category.name }}</span>
        </button>

        <!-- Acciones de categoría (con permiso) -->
        <span v-if="canManageChannels" class="flex items-center gap-1.5 shrink-0 opacity-0 group-hover/cat:opacity-100 focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            @click.stop="settingsCategory = category"
            @keydown.stop
            class="p-0.5 rounded text-app-textMuted hover:text-white transition-colors focus-visible:ring-2 focus-visible:ring-app-accent/60"
            title="Ajustes de la categoría"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
          </button>
          <button
            type="button"
            @click.stop="$emit('create-channel', category.id)"
            @keydown.stop
            class="p-0.5 rounded text-app-textMuted hover:text-white transition-colors text-[13px] leading-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
            title="Crear canal"
          >
            +
          </button>
        </span>
      </div>

      <div
        class="space-y-1 mt-0.5 px-0.5 overflow-hidden transition-[max-height,opacity] duration-200 ease-out"
        :class="isCategoryCollapsed(category) ? 'max-h-0 opacity-0' : 'max-h-[40rem] opacity-100'"
      >
        <div v-for="channel in category.channels" :key="channel.id" class="min-w-0">
          <div
            @click="handleChannelClick(channel)"
            @pointerenter="channel.type !== 'voice' && prefetchChannel(channel.id)"
            @pointerleave="cancelPrefetch"
            @keydown="handleChannelKeydown($event, channel)"
            role="button"
            tabindex="0"
            :aria-current="isChannelActive(channel) ? 'true' : undefined"
            class="group/ch flex items-center justify-between gap-2 px-2 py-2 rounded-custom cursor-pointer transition-[background-color,color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60 min-w-0"
            :class="isChannelActive(channel)
              ? 'bg-white/[0.045] text-white font-medium'
              : 'text-app-textSecondary hover:bg-white/[0.03] hover:text-white'"
          >
            <div class="flex items-center gap-2.5 min-w-0 flex-1">
              <!-- Icono: # para texto, altavoz para voz -->
              <span
                v-if="channel.type !== 'voice'"
                class="font-mono text-[14px] shrink-0"
                :class="isChannelActive(channel) ? 'text-app-accentText' : 'text-app-textMuted group-hover/ch:text-app-textSecondary'"
              >#</span>
              <svg
                v-else
                xmlns="http://www.w3.org/2000/svg"
                class="h-3.5 w-3.5 shrink-0"
                :class="isChannelActive(channel) ? 'text-app-accentText' : 'text-app-textMuted group-hover/ch:text-app-textSecondary'"
                fill="none" viewBox="0 0 24 24" stroke="currentColor"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
              </svg>

              <span class="text-[12.5px] leading-5 truncate min-w-0">{{ channel.name }}</span>
            </div>

            <div class="flex items-center gap-1.5 shrink-0 max-w-[45%]">
              <!-- Badge de no leídos del canal -->
              <span
                v-if="hasUnread(channel)"
                class="text-[10px] font-mono font-medium text-app-accentText shrink-0"
              >
                {{ communityStore.getChannelUnread(channel.id) > 99 ? '99+' : communityStore.getChannelUnread(channel.id) }}
              </span>

              <!-- Engranaje de ajustes del canal (con permiso) -->
              <button
                v-if="canManageChannels"
                type="button"
                @click.stop="settingsChannel = channel"
                @keydown.stop
                class="p-0.5 rounded opacity-0 group-hover/ch:opacity-100 focus:opacity-100 text-app-textMuted hover:text-white transition-opacity focus-visible:ring-2 focus-visible:ring-app-accent/60"
                title="Ajustes del canal"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
            </div>
          </div>

          <!-- Participantes del canal de voz -->
          <div v-if="channel.type === 'voice' && voiceStore.getParticipants(channel.id).length > 0" class="pl-8 pr-2.5 py-1.5 space-y-1 min-w-0">
            <div
              v-for="participant in voiceStore.getParticipants(channel.id)"
              :key="participant.socketId"
              @click="openMenu(participant, $event)"
              @contextmenu.prevent.stop="openMenu(participant, $event)"
              @keydown="handleParticipantKeydown($event, participant)"
              role="button"
              tabindex="0"
              :aria-label="`Opciones de voz de ${participant.username}`"
              class="group/p flex items-center gap-2 px-2 py-1.5 rounded-custom cursor-pointer text-app-textSecondary hover:bg-white/[0.03] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60 min-w-0"
            >
              <!-- Borde verde completo mientras el usuario habla -->
              <div
                class="rounded-full ring-2 transition-all duration-150 shrink-0"
                :class="voiceStore.isSpeaking(participant.socketId) ? 'ring-emerald-400' : 'ring-transparent'"
              >
                <UserAvatar
                  :username="participant.username"
                  :avatarUrl="participant.avatarUrl"
                  status="online"
                  size="xxs"
                  :showStatus="false"
                />
              </div>
              <span
                class="text-[11.5px] leading-4 truncate flex-1 min-w-0 transition-colors"
                :class="{
                  'text-white': voiceStore.isSpeaking(participant.socketId),
                  'text-app-textMuted': voiceStore.isLocallyMuted(participant.userId)
                }"
              >{{ participant.username }}</span>
              <!-- Silenciado localmente para mí (distinto del mic-muteado de abajo) -->
              <svg
                v-if="voiceStore.isLocallyMuted(participant.userId)"
                xmlns="http://www.w3.org/2000/svg"
                class="h-3.5 w-3.5 text-app-textMuted flex-shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <title>Silenciado para vos</title>
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14l2.5 2.5M19.5 14L17 16.5M11 5L6 9H2v6h4l5 4V5z" />
              </svg>
              <svg v-if="participant.muted" xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5.586 5.586A2 2 0 005 7v4a7 7 0 0011.95 4.95M15 9.34V5a3 3 0 00-5.94-.6M12 18v4m0 0H8m4 0h4M3 3l18 18" />
              </svg>
              <button
                v-if="participant.sharing && participant.socketId !== voiceStore.ownSocketId()"
                type="button"
                @click.stop="watchParticipant(participant)"
                @keydown.stop
                class="text-emerald-400 hover:text-emerald-300 flex-shrink-0 rounded focus-visible:ring-2 focus-visible:ring-app-accent/60"
                :title="sharingTooltip(participant)"
              >
                <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
              </button>

              <VoiceParticipantMenu
                v-if="openMenuFor && openMenuFor.socketId === participant.socketId"
                :participant="participant"
                :volume="voiceStore.getUserVolume(participant.userId)"
                :is-locally-muted="voiceStore.isLocallyMuted(participant.userId)"
                :anchor="{ top: openMenuFor.top, left: openMenuFor.left }"
                :trigger-el="openMenuFor.triggerEl"
                @update:volume="voiceStore.setUserVolume(participant.userId, $event)"
                @toggle-mute="voiceStore.toggleLocalMute(participant.userId)"
                @view-profile="handleViewProfile(participant)"
                @close="openMenuFor = null"
              />
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- Modal de ajustes de canal -->
    <RenameDeleteModal
      :show="!!settingsChannel"
      title="Configuración de canal"
      :subtitle="settingsChannel?.name"
      :name="settingsChannel?.name ?? ''"
      name-label="Nombre del canal"
      :hint="settingsChannel && settingsChannel.type !== 'voice' ? 'Los canales de texto usan minúsculas y guiones' : undefined"
      delete-label="Eliminar canal"
      delete-warning="Eliminar el canal borra todos sus mensajes. Esta acción no se puede deshacer."
      :saving="isSavingChannel"
      :deleting="isDeletingChannel"
      @close="settingsChannel = null"
      @save="saveChannelName"
      @delete="deleteChannelConfirm"
    />

    <!-- Modal de ajustes de categoría -->
    <RenameDeleteModal
      :show="!!settingsCategory"
      title="Configuración de categoría"
      :subtitle="settingsCategory?.name"
      :name="settingsCategory?.name ?? ''"
      name-label="Nombre de la categoría"
      delete-label="Eliminar categoría"
      delete-warning="Eliminar la categoría borra TODOS sus canales y mensajes. Esta acción no se puede deshacer."
      :saving="isSavingCategory"
      :deleting="isDeletingCategory"
      @close="settingsCategory = null"
      @save="saveCategoryName"
      @delete="deleteCategoryConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { useCommunityStore, Permissions } from '../stores/community';
import type { Channel, Category } from '../stores/community';
import { useVoiceStore } from '../stores/voice';
import type { VoiceParticipant } from '../stores/voice';
import { useScreenShareStore } from '../stores/screenShare';
import { SCREEN_SHARE_PRESETS } from '../lib/screenShare/presets';
import { useUserProfileStore } from '../stores/userProfile';
import UserAvatar from './UserAvatar.vue';
import RenameDeleteModal from './RenameDeleteModal.vue';
import VoiceParticipantMenu from './VoiceParticipantMenu.vue';
import { dialog } from '../composables/useDialog';
import { toast } from '../composables/useToast';
import { prefetchChannel, cancelPrefetch } from '../composables/prefetch';

const props = defineProps<{
  categories: Category[];
  activeChannelId: string | null;
  communityId: string;
}>();

const emit = defineEmits<{
  (e: 'select-channel', channelId: string): void;
  (e: 'create-channel', categoryId: string): void;
}>();

const communityStore = useCommunityStore();
const voiceStore = useVoiceStore();
const screenShareStore = useScreenShareStore();
const profileStore = useUserProfileStore();

const settingsChannel = ref<Channel | null>(null);
const settingsCategory = ref<Category | null>(null);

// Categories fold like a drawer. The state is a view preference (local, not
// product data) and the transition lives on the wrapper in the template.
const collapsedCategories = ref<Record<string, boolean>>({});
const isCategoryCollapsed = (category: Category) => !!collapsedCategories.value[category.id];
const toggleCategory = (category: Category) => {
  collapsedCategories.value = {
    ...collapsedCategories.value,
    [category.id]: !collapsedCategories.value[category.id],
  };
};
const isSavingChannel = ref(false);
const isDeletingChannel = ref(false);
const isSavingCategory = ref(false);
const isDeletingCategory = ref(false);
const openMenuFor = ref<{ socketId: string; top: number; left: number; triggerEl: HTMLElement } | null>(null);

const canManageChannels = computed(() => communityStore.can(Permissions.MANAGE_CHANNELS, props.communityId));

const watchParticipant = (participant: VoiceParticipant) => {
  if (!participant.shareId) return;
  screenShareStore.watchShare(participant.socketId, participant.shareId, participant.username);
};

const sharingTooltip = (participant: VoiceParticipant): string => {
  const info = participant.sharingInfo;
  if (!info) return 'Mirar transmisión';
  // presetId comes from a peer over the socket, not our own preset list, so
  // look it up defensively instead of the throwing getPreset() (an older/newer
  // peer build could be sharing an id we don't recognize).
  const presetLabel = SCREEN_SHARE_PRESETS.find(p => p.id === info.presetId)?.label ?? info.presetId;
  return `Compartiendo · ${presetLabel}${info.audio ? ' · audio' : ''}`;
};

// Abre el menú de opciones de un participante: click en la fila (acción
// principal en un canal de voz) o click derecho (posicionado en el cursor).
// En el propio participante no hay nada que ajustar (no te vas a mutear vos
// mismo desde acá), así que la fila abre directamente el perfil, como antes.
// Click sobre la fila que ya tiene el menú abierto lo cierra (toggle) en vez
// de reabrirlo.
const openMenu = (participant: VoiceParticipant, event: MouseEvent) => {
  if (participant.socketId === voiceStore.ownSocketId()) {
    profileStore.open(participant.userId, props.communityId);
    return;
  }

  if (openMenuFor.value?.socketId === participant.socketId) {
    openMenuFor.value = null;
    return;
  }

  const triggerEl = event.currentTarget as HTMLElement;

  if (event.type === 'contextmenu') {
    openMenuFor.value = { socketId: participant.socketId, top: event.clientY, left: event.clientX, triggerEl };
    return;
  }

  const rect = triggerEl.getBoundingClientRect();
  openMenuFor.value = { socketId: participant.socketId, top: rect.top, left: rect.right + 8, triggerEl };
};

const handleViewProfile = (participant: VoiceParticipant) => {
  profileStore.open(participant.userId, props.communityId);
  openMenuFor.value = null;
};

// Si el participante con el menú abierto se desconecta del canal, cerramos
// el menú para no dejarlo apuntando a alguien que ya no está.
watch(
  () => voiceStore.voiceStates,
  () => {
    if (!openMenuFor.value) return;
    const stillPresent = Object.values(voiceStore.voiceStates).some(participants =>
      participants.some(p => p.socketId === openMenuFor.value!.socketId)
    );
    if (!stillPresent) openMenuFor.value = null;
  },
  { deep: true }
);

const isChannelActive = (channel: Channel): boolean => {
  // A voice channel row stays highlighted while actually connected to it OR
  // while merely selected (props.activeChannelId, set by Dashboard's
  // selectChannel via communityStore.setActiveChannel) — otherwise leaving
  // voice, or still being mid-join, desyncs the sidebar from the content
  // pane, which keeps showing that voice channel's view.
  if (channel.type === 'voice') return voiceStore.connectedChannelId === channel.id || props.activeChannelId === channel.id;
  return props.activeChannelId === channel.id;
};

// Muestra el badge solo si hay no leídos y el canal NO es el activo
const hasUnread = (channel: Channel): boolean => {
  if (isChannelActive(channel)) return false;
  return communityStore.getChannelUnread(channel.id) > 0;
};

const handleChannelClick = (channel: Channel) => {
  emit('select-channel', channel.id);
};

const handleChannelKeydown = (event: KeyboardEvent, channel: Channel) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  handleChannelClick(channel);
};

const handleParticipantKeydown = (event: KeyboardEvent, participant: VoiceParticipant) => {
  if (event.currentTarget !== event.target) return;
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  openMenu(participant, event as unknown as MouseEvent);
};

const saveChannelName = async (name: string) => {
  if (!settingsChannel.value || !name.trim()) return;
  isSavingChannel.value = true;
  const success = await communityStore.renameChannel(settingsChannel.value.id, name);
  isSavingChannel.value = false;
  if (success) {
    settingsChannel.value = null;
  } else {
    toast.error('Hubo un error al guardar el canal.');
  }
};

const deleteChannelConfirm = async () => {
  if (!settingsChannel.value) return;
  const confirmed = await dialog.confirm({
    message: `¿Eliminar el canal "${settingsChannel.value.name}" definitivamente?`,
    danger: true,
  });
  if (!confirmed) return;
  isDeletingChannel.value = true;
  const success = await communityStore.deleteChannel(settingsChannel.value.id);
  isDeletingChannel.value = false;
  if (success) {
    settingsChannel.value = null;
  } else {
    toast.error('Hubo un error al eliminar el canal.');
  }
};

const saveCategoryName = async (name: string) => {
  if (!settingsCategory.value || !name.trim()) return;
  isSavingCategory.value = true;
  const success = await communityStore.renameCategory(settingsCategory.value.id, name);
  isSavingCategory.value = false;
  if (success) {
    settingsCategory.value = null;
  } else {
    toast.error('Hubo un error al guardar la categoría.');
  }
};

const deleteCategoryConfirm = async () => {
  if (!settingsCategory.value) return;
  const confirmed = await dialog.confirm({
    message: `¿Eliminar la categoría "${settingsCategory.value.name}" y TODOS sus canales definitivamente?`,
    danger: true,
  });
  if (!confirmed) return;
  isDeletingCategory.value = true;
  const success = await communityStore.deleteCategory(settingsCategory.value.id);
  isDeletingCategory.value = false;
  if (success) {
    settingsCategory.value = null;
  } else {
    toast.error('Hubo un error al eliminar la categoría.');
  }
};
</script>
