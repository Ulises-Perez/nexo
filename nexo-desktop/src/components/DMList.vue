<template>
  <div class="flex-1 flex flex-col w-full h-full">
    <div v-if="chatStore.conversations.length === 0 && chatStore.hasFetchedConversations" class="px-3 py-8 text-center text-app-textMuted text-sm">
      <div class="w-12 h-12 mx-auto mb-3 rounded-custom bg-white/[0.04] flex items-center justify-center">
        <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6 text-app-textMuted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
      </div>
      <p class="text-app-textMuted text-[13px]">Todavía no tenés mensajes directos — empezá desde Amigos</p>
    </div>

    <div class="flex-1 overflow-y-auto px-2 py-2 space-y-0.5">
      <div
        v-for="conv in chatStore.conversations"
        :key="conv.channelId"
        class="group flex items-center gap-2.5 px-2.5 py-2 rounded-custom cursor-pointer transition-colors"
        :class="chatStore.activeDMUser?.id === conv.friend.id
          ? 'bg-white/[0.04] text-white'
          : 'hover:bg-white/[0.03]'"
        @click="chatStore.openDM(conv.friend)"
        @pointerenter="prefetchChannel(conv.channelId)"
        @pointerleave="cancelPrefetch"
      >
        <div class="relative shrink-0">
          <UserAvatar
            :username="conv.friend.username"
            :avatarUrl="conv.friend.avatarUrl"
            :status="conv.friend.status"
            size="sm"
          />
          <div
            v-if="chatStore.getUnreadCount(conv.friend.id) > 0"
            class="absolute -top-1 -right-1 min-w-[16px] h-[16px] bg-app-accent text-white text-[9.5px] font-medium rounded-full flex items-center justify-center px-1"
          >
            {{ chatStore.getUnreadCount(conv.friend.id) > 99 ? '99+' : chatStore.getUnreadCount(conv.friend.id) }}
          </div>
        </div>

        <div class="flex-1 min-w-0">
          <span
            class="text-[13px] font-medium truncate block transition-colors"
            :class="chatStore.activeDMUser?.id === conv.friend.id ? 'text-white' : 'text-app-textSecondary group-hover:text-white'"
          >
            {{ conv.friend.username }}
          </span>
          <p class="text-[12px] truncate" :class="chatStore.getUnreadCount(conv.friend.id) > 0 ? 'text-app-textSecondary font-medium' : 'text-app-textMuted'">
            <span v-if="chatStore.getUnreadCount(conv.friend.id) > 0">{{ conv.friend.username }}: </span><span v-else-if="chatStore.getLastMessage(conv.friend.id)?.isMine">Tú: </span>{{ chatStore.getLastMessage(conv.friend.id)?.content ? decodeHtmlEntities(chatStore.getLastMessage(conv.friend.id)!.content) : 'Sin mensajes' }}
          </p>
        </div>

        <button
          type="button"
          class="p-1 rounded-custom opacity-0 group-hover:opacity-100 hover:bg-white/[0.1] text-app-textMuted hover:text-white transition-colors focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-app-accent/60"
          title="Ocultar conversación"
          @click.stop="chatStore.hideConversation(conv.channelId)"
        >
          <svg xmlns="http://www.w3.org/2000/svg" class="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useChatStore } from '../stores/chat';
import UserAvatar from './UserAvatar.vue';
import { prefetchChannel, cancelPrefetch } from '../composables/prefetch';
import { decodeHtmlEntities } from '../composables/decodeHtmlEntities';

const chatStore = useChatStore();
</script>
