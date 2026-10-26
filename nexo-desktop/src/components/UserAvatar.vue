<template>
  <div class="avatar-container relative flex-shrink-0" :class="containerSizeClass">
    <div
      class="avatar-squircle w-full h-full overflow-hidden flex items-center justify-center font-bold text-white select-none"
      :style="avatarStyle"
    >
      <img v-if="avatarUrl" :src="avatarUrl" :alt="username" class="w-full h-full object-cover" loading="lazy" decoding="async">
      <span v-else class="avatar-letter" :class="letterSizeClass">{{ displayLetter }}</span>
    </div>
    <div
      v-if="showStatus"
      class="status-dot absolute border-[2.5px]"
      :class="[statusSizeClass, statusColorClass]"
      :style="{ borderColor: statusBorderColor }"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { hashString } from '../composables/messageFormat';

const props = withDefaults(defineProps<{
  username: string;
  avatarUrl?: string | null;
  status?: string;
  size?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showStatus?: boolean;
  // Color of the ring around the status dot — should match the surface the
  // avatar sits on (sidebar default app.sidebar #1a1715, modal/card app.elevated #221e1c).
  statusBorderColor?: string;
}>(), {
  size: 'md',
  showStatus: true,
  status: 'offline',
  statusBorderColor: '#1a1715',
});

const displayLetter = computed(() => props.username?.charAt(0).toUpperCase() || '?');

// [container size, letter size, status dot size] per avatar size.
const SIZES: Record<NonNullable<typeof props.size>, [string, string, string]> = {
  xxs: ['w-4 h-4', 'text-[8px]', 'w-1.5 h-1.5'],
  xs: ['w-6 h-6', 'text-[10px]', 'w-2 h-2'],
  sm: ['w-9 h-9', 'text-xs', 'w-2.5 h-2.5'],
  md: ['w-10 h-10', 'text-sm', 'w-3 h-3'],
  lg: ['w-12 h-12', 'text-lg', 'w-3.5 h-3.5'],
  xl: ['w-16 h-16', 'text-2xl', 'w-4 h-4'],
};

const containerSizeClass = computed(() => SIZES[props.size][0]);
const letterSizeClass = computed(() => SIZES[props.size][1]);
const statusSizeClass = computed(() => SIZES[props.size][2]);

const GRADIENTS = [
  'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
  'linear-gradient(135deg, #a18cd1 0%, #fbc2eb 100%)',
  'linear-gradient(135deg, #fccb90 0%, #d57eeb 100%)',
  'linear-gradient(135deg, #e0c3fc 0%, #8ec5fc 100%)',
  'linear-gradient(135deg, #f5576c 0%, #ff6a88 100%)',
  'linear-gradient(135deg, #667eea 0%, #00d2ff 100%)',
  'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
  'linear-gradient(135deg, #a1c4fd 0%, #c2e9fb 100%)',
  'linear-gradient(135deg, #fddb92 0%, #d1fdff 100%)',
  'linear-gradient(135deg, #96fbc4 0%, #f9f586 100%)',
  'linear-gradient(135deg, #cd9cf2 0%, #f6f3ff 100%)',
];

// Genera un color de fondo basado en el nombre de usuario (sin avatar propio).
const avatarStyle = computed(() => {
  if (props.avatarUrl) return {};
  const gradient = GRADIENTS[Math.abs(hashString(props.username || '')) % GRADIENTS.length];
  return { background: gradient };
});

const statusColorClass = computed(() => {
  return props.status === 'online' ? 'bg-emerald-400' : 'bg-app-textMuted';
});
</script>

<style scoped>
.avatar-squircle {
  border-radius: 50%;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.25);
  transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.2s ease;
}

.avatar-squircle:hover {
  transform: scale(1.05);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
}

.avatar-letter {
  font-weight: 700;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  letter-spacing: 0.5px;
}

.status-dot {
  border-radius: 50%;
  bottom: -1px;
  right: -1px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.2);
}
</style>
