// Shared reactive state for the right inspector panel's open/closed toggle
// (the "Miembros"/"Perfil" content-header tab). Module-scoped singleton, same
// pattern as communitySwitcher.ts, so Dashboard.vue's <aside> and ChatArea.vue's
// tab both see the same state. Persisted; defaults to open on a wide window.
import { ref } from 'vue';
import { hydrateCache, persistCache, INSPECTOR_OPEN_KEY } from './persistedCache';

const inspectorOpen = ref<boolean>(hydrateCache<boolean>(INSPECTOR_OPEN_KEY, 1) ?? window.innerWidth >= 1200);

const setInspectorOpen = (open: boolean): void => {
  inspectorOpen.value = open;
  persistCache(INSPECTOR_OPEN_KEY, 1, open);
};

const toggleInspector = (): void => setInspectorOpen(!inspectorOpen.value);

export function useInspectorState() {
  return { inspectorOpen, setInspectorOpen, toggleInspector };
}
