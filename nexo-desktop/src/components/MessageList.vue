<template>
  <div class="py-4">
    <template v-for="row in visibleRows" :key="row.key">
      <!-- Date separator -->
      <div v-if="row.showDateSeparator" class="relative flex items-center justify-center my-4">
        <div class="absolute inset-0 flex items-center px-4">
          <div class="w-full h-px bg-white/[0.06]"></div>
        </div>
        <span class="relative text-[11px] font-mono uppercase tracking-wider text-app-textMuted bg-white/[0.04] px-2.5 py-0.5 rounded-full border border-white/5">
          {{ row.dateLabel }}
        </span>
      </div>

      <!-- Message row -->
      <div
        class="channel-msg group relative flex gap-3.5 px-4 py-0.5 transition-colors duration-150 hover:bg-white/[0.02]"
        :data-msg-id="row.msg.id"
        :class="[
          row.grouped ? '' : 'mt-3',
          row.msg.failed ? 'opacity-60' : ''
        ]"
        style="content-visibility: auto; contain-intrinsic-size: auto 72px;"
      >
        <!-- Hover timestamp (compact, single line) -->
        <div v-if="row.grouped" class="w-9 shrink-0 flex items-start justify-center pt-0.5">
          <span class="text-[10px] font-mono text-app-textMuted opacity-0 group-hover:opacity-100 transition-opacity duration-150 select-none leading-none">
            {{ row.timeLabel }}
          </span>
        </div>

        <!-- Avatar (first in group) -->
        <div v-else class="shrink-0 pt-0.5 cursor-pointer" @click="openProfile(row.msg)">
          <UserAvatar
            :username="row.msg.user?.username || '?'"
            :avatarUrl="row.msg.user?.avatarUrl"
            status="offline"
            size="sm"
            :showStatus="false"
          />
        </div>

        <!-- Content -->
        <div class="flex-1 min-w-0 space-y-1">
          <!-- Username + role tag + timestamp -->
          <div v-if="!row.grouped" class="flex items-baseline gap-2.5">
            <span
              class="text-[13px] font-medium cursor-pointer hover:underline"
              :style="{ color: row.color }"
              @click="openProfile(row.msg)"
            >
              {{ row.msg.user?.username || 'Usuario' }}
            </span>
            <span
              v-if="roleTag(row.msg)"
              class="text-[10px] font-mono px-1.5 py-0.2 rounded shrink-0"
              :style="roleTagStyle(roleTag(row.msg)!.color)"
            >
              {{ roleTag(row.msg)!.name }}
            </span>
            <span class="text-[11px] font-mono text-app-textMuted">{{ row.timeLabel }}</span>
          </div>

          <!-- Edición inline -->
          <div v-if="editingId === row.msg.id" class="my-1">
            <textarea
              :id="`edit-input-${row.msg.id}`"
              rows="1"
              v-model="editingContent"
              @input="resizeEditor($event.target as HTMLTextAreaElement)"
              @keydown.enter.exact.prevent="confirmEdit(row.msg)"
              @keydown.esc="cancelEdit"
              class="block w-full max-h-60 resize-none leading-6 bg-app-elevated text-white text-[13px] rounded-custom px-3 py-2 focus:outline-none shadow-[inset_0_0_0_1px_rgba(255,241,226,0.07)] focus:border-app-accent/50"
              :aria-invalid="editTooLong"
              :aria-describedby="editTooLong ? `edit-error-${row.msg.id}` : undefined"
            ></textarea>
            <p v-if="editTooLong" :id="`edit-error-${row.msg.id}`" role="alert" class="text-[11px] text-red-400 mt-1">
              El mensaje supera los {{ MAX_MESSAGE_LENGTH }} caracteres (tiene {{ editLength }}). Acórtalo para guardar · Esc para cancelar
            </p>
            <p v-else class="text-[11px] text-app-textMuted mt-1">
              Enter para <span class="text-app-accentText">guardar</span> · Shift+Enter para <span class="text-app-accentText">salto de línea</span> · Esc para <span class="text-app-accentText">cancelar</span>
            </p>
          </div>

          <!-- Message content (text + media) -->
          <template v-else>
            <MessageContent :content="row.msg.content" :attachments="row.msg.attachments" />
            <span v-if="row.msg.isEdited" class="text-[10px] text-app-textMuted select-none ml-1">(editado)</span>
            <p v-if="row.msg.failed" class="text-[11px] text-red-400 mt-0.5">No se pudo enviar este mensaje</p>
          </template>
        </div>

        <!-- Un solo botón por mensaje: el menú se despliega en la capa superior
             anclado a él (popover nativo, sin listeners de click-outside). El
             botón se revela por opacidad, no se mueve: el hover no empuja nada. -->
        <div
          v-if="editingId !== row.msg.id && (canEdit(row.msg) || canDelete(row.msg))"
          class="message-actions absolute -top-1 right-3 z-10"
        >
          <button
            type="button"
            :popovertarget="`message-actions-${row.msg.id}`"
            class="message-actions-trigger w-7 h-7 flex items-center justify-center rounded-custom text-app-textMuted hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
            title="Opciones del mensaje"
            :aria-label="`Opciones del mensaje de ${row.msg.user?.username || 'este usuario'}`"
            @click="positionMessageMenu($event, row.msg.id)"
          >
            <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
              <circle cx="5" cy="12" r="1.5" />
              <circle cx="12" cy="12" r="1.5" />
              <circle cx="19" cy="12" r="1.5" />
            </svg>
          </button>

          <div
            :id="`message-actions-${row.msg.id}`"
            popover="auto"
            class="message-actions-panel menu-appear w-48 rounded-custom bg-app-elevated p-1.5 hairline-t hairline-r hairline-b hairline-l"
          >
            <button
              v-if="canEdit(row.msg)"
              type="button"
              class="w-full flex items-center gap-2 text-left px-2.5 py-2 rounded-custom text-[13px] text-app-textSecondary hover:bg-white/[0.06] hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
              @click="closeMessageActions(row.msg.id); startEdit(row.msg)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Editar
            </button>
            <div v-if="canEdit(row.msg) && canDelete(row.msg)" class="my-1 h-px bg-white/[0.06]" aria-hidden="true" />
            <button
              v-if="canDelete(row.msg)"
              type="button"
              class="w-full flex items-center gap-2 text-left px-2.5 py-2 rounded-custom text-[13px] text-red-400 hover:bg-red-500/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent/60"
              @click="closeMessageActions(row.msg.id); handleDelete(row.msg)"
            >
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              Eliminar
            </button>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, watch } from 'vue';
import UserAvatar from './UserAvatar.vue';
import MessageContent from './MessageContent.vue';
import { useAuthStore } from '../stores/auth';
import { useChatStore } from '../stores/chat';
import { useCommunityStore, Permissions } from '../stores/community';
import { useUserProfileStore } from '../stores/userProfile';
import { decodeHtmlEntities } from '../composables/decodeHtmlEntities';
import type { ChatMessage } from '../stores/chat';
import { useMessageRows } from '../composables/useMessageRows';
import { getUsernameColor, MAX_MESSAGE_LENGTH } from '../composables/messageFormat';
import { dialog } from '../composables/useDialog';

const props = defineProps<{
  messages: ChatMessage[];
}>();

const authStore = useAuthStore();
const chatStore = useChatStore();
const communityStore = useCommunityStore();
const profileStore = useUserProfileStore();

const editingId = ref<string | null>(null);
const editingContent = ref('');

const editLength = computed(() => editingContent.value.trim().length);
const editTooLong = computed(() => editLength.value > MAX_MESSAGE_LENGTH);

// Abrir el perfil del autor del mensaje (con contexto de comunidad si no es un DM)
const openProfile = (msg: ChatMessage) => {
  const communityId = chatStore.activeDMUser ? undefined : communityStore.activeCommunityId || undefined;
  profileStore.open(msg.userId, communityId);
};

// En comunidades, con MANAGE_MESSAGES se pueden borrar mensajes ajenos
const canModerate = computed(() => {
  if (!communityStore.activeCommunityId) return false;
  return communityStore.can(Permissions.MANAGE_MESSAGES);
});

// Un mensaje pending/failed todavía no existe en el backend con un id real:
// editar/borrar sobre un id temporal no haría nada.
const canEdit = (msg: ChatMessage) => !msg.pending && !msg.failed && msg.userId === authStore.user?.id;
const canDelete = (msg: ChatMessage) => !msg.pending && !msg.failed && (msg.userId === authStore.user?.id || canModerate.value);

// El editor crece con el texto hasta su max-height y luego hace scroll.
const resizeEditor = (el: HTMLTextAreaElement) => {
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
};

const startEdit = (msg: ChatMessage) => {
  editingId.value = msg.id;
  editingContent.value = decodeHtmlEntities(msg.content);
  nextTick(() => {
    const el = document.getElementById(`edit-input-${msg.id}`) as HTMLTextAreaElement | null;
    if (!el) return;
    resizeEditor(el);
    el.focus();
  });
};

const cancelEdit = () => {
  editingId.value = null;
  editingContent.value = '';
};

const confirmEdit = (msg: ChatMessage) => {
  const content = editingContent.value.trim();
  if (content && content !== decodeHtmlEntities(msg.content)) {
    // El editor queda abierto para no perder el texto.
    if (editTooLong.value) return;
    chatStore.editMessage(msg.id, content);
  }
  cancelEdit();
};

const handleDelete = async (msg: ChatMessage) => {
  const confirmed = await dialog.confirm({ message: '¿Eliminar este mensaje?', danger: true });
  if (!confirmed) return;
  chatStore.deleteMessage(msg.id);
};

// En una comunidad el nombre toma el color del rol más alto del autor.
// 1) color reactivo del store (se actualiza al instante al cambiar roles)
// 2) color enviado por el backend en el propio mensaje (siempre presente)
// 3) color determinista por nombre (DMs o usuarios sin rol con color)
const usernameColor = (msg: ChatMessage): string => {
  if (communityStore.activeCommunityId) {
    const liveColor = communityStore.getMemberRoleColor(msg.userId);
    if (liveColor) return liveColor;
  }
  if (msg.user?.roleColor) return msg.user.roleColor;
  return getUsernameColor(msg.user?.username || '?');
};

// The colored role tag pill next to a message's author, if the member has
// one — same "highest role with a color" rule as usernameColor/MemberList.
const roleTag = (msg: ChatMessage): { name: string; color: string } | null => {
  if (!communityStore.activeCommunityId) return null;
  const member = communityStore.activeMembers.find(m => m.userId === msg.userId);
  const colored = member?.roles.find(r => r.color);
  return colored?.color ? { name: colored.name, color: colored.color } : null;
};

// The menu lives in the top layer: close it before acting, so it never floats
// over the inline editor (or the confirm dialog) it just opened.
const closeMessageActions = (messageId: string) => {
  const panel = document.getElementById(`message-actions-${messageId}`);
  if (panel instanceof HTMLElement && typeof panel.hidePopover === 'function') panel.hidePopover();
};

// Menus are laid out from the trigger's rect. A popover gets `inset: 0` from the
// UA sheet, so relying on CSS anchor positioning left the panel at the
// viewport's left edge on engines without it; measuring is one code path
// everywhere. Right edges align, the box clamps to the viewport, and it flips
// above the button when there is no room below.
const MESSAGE_MENU_WIDTH = 192;
const MESSAGE_MENU_HEIGHT = 92;

const positionMessageMenu = (event: MouseEvent, messageId: string) => {
  const trigger = event.currentTarget as HTMLElement | null;
  const panel = document.getElementById(`message-actions-${messageId}`);
  if (!trigger || !panel) return;

  const rect = trigger.getBoundingClientRect();
  const width = panel.offsetWidth || MESSAGE_MENU_WIDTH;
  const height = panel.offsetHeight || MESSAGE_MENU_HEIGHT;
  const left = Math.min(Math.max(8, rect.right - width), window.innerWidth - width - 8);
  const below = rect.bottom + 6;
  const top = below + height > window.innerHeight - 8 ? Math.max(8, rect.top - height - 6) : below;

  panel.style.left = `${left}px`;
  panel.style.top = `${top}px`;
};

const roleTagStyle = (color: string) => ({
  color,
  backgroundColor: `${color}1a`, // ~10% alpha
  border: `1px solid ${color}33`, // ~20% alpha
});

// ===================== Precomputed rows + windowed rendering =====================
const rows = useMessageRows(() => props.messages, usernameColor);

const INITIAL_RENDER_LIMIT = 150;
const REVEAL_STEP = 100;
const renderLimit = ref(INITIAL_RENDER_LIMIT);

// Only the LAST renderLimit rows are rendered; grouping/separator flags were
// already computed against the full history in useMessageRows, so slicing
// here never changes what a visible row looks like.
const visibleRows = computed(() => rows.value.slice(Math.max(0, rows.value.length - renderLimit.value)));

const hasHiddenRows = computed(() => renderLimit.value < rows.value.length);

const revealMore = () => {
  renderLimit.value = Math.min(renderLimit.value + REVEAL_STEP, rows.value.length);
};

// Changing channel/DM starts a fresh window (matches ChatArea scrolling to
// the bottom of the newly active conversation).
watch(
  () => chatStore.activeChannelId,
  () => {
    renderLimit.value = INITIAL_RENDER_LIMIT;
  }
);

// The window is anchored to the END of the list, so when new messages are
// appended while older rows are still hidden, a fixed renderLimit would drop
// the topmost rendered row and shift the content under a reader scrolled up
// in history. Grow the window by the same amount so the first rendered row
// stays put; the window only shrinks again on channel change.
watch(
  () => rows.value.length,
  (len, prevLen) => {
    if (prevLen === undefined || len <= prevLen) return;
    if (renderLimit.value < prevLen) {
      renderLimit.value += len - prevLen;
    }
  }
);

defineExpose({
  revealMore,
  hasHiddenRows,
});
</script>

<style scoped>
/* The row's option button reveals by opacity only — no displacement, so the
   densest surface in the app never moves under the pointer. */
.message-actions {
  opacity: 0;
  transition: opacity 150ms cubic-bezier(0.16, 1, 0.3, 1);
}

.channel-msg:hover > .message-actions,
.message-actions:focus-within,
.message-actions:has([popover]:popover-open) {
  opacity: 1;
}

/* No hover state on touch/pen: keep the control reachable. */
@media (hover: none) {
  .message-actions {
    opacity: 1;
  }
}

/* A popover gets `inset: 0` from the UA sheet, so every side must be
   neutralised or the menu lands at the viewport's left edge. Coordinates come
   from the trigger's rect (see positionMessageMenu). */
.message-actions-panel {
  position: fixed;
  margin: 0;
  left: 0;
  top: 0;
  right: auto;
  bottom: auto;
}
</style>
