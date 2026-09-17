import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const routes: Array<RouteRecordRaw> = [
    {
        path: '/',
        redirect: '/dashboard',
    },
    {
        path: '/login',
        name: 'Login',
        component: () => import('../views/AuthView.vue'),
        props: { mode: 'login' },
    },
    {
        path: '/register',
        name: 'Register',
        component: () => import('../views/AuthView.vue'),
        props: { mode: 'register' },
    },
    {
        path: '/dashboard',
        name: 'Dashboard',
        component: () => import('../views/Dashboard.vue'),
        meta: { requiresAuth: true },
    },
    {
        path: '/invite/:code',
        name: 'invite',
        component: () => import('../views/InviteView.vue'),
        meta: { requiresAuth: true },
    },
];

const router = createRouter({
    history: createWebHistory(),
    routes,
});

router.beforeEach((to) => {
    const authStore = useAuthStore();

    if (to.meta.requiresAuth && !authStore.token) {
        return { name: 'Login' };
    }
    if ((to.name === 'Login' || to.name === 'Register') && authStore.token) {
        return { name: 'Dashboard' };
    }
    return true;
});

export default router;
