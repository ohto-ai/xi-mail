<template>
  <img
    v-if="gravatarSrc && !gravatarFailed"
    :src="gravatarSrc"
    class="user-avatar user-avatar-image"
    :width="size"
    :height="size"
    :style="{ width: size + 'px', height: size + 'px' }"
    alt=""
    aria-hidden="true"
    decoding="async"
    loading="lazy"
    referrerpolicy="no-referrer"
    @error="gravatarFailed = true"
  />
  <Beanhead
    v-else
    v-bind="features"
    class="user-avatar"
    :width="size"
    :height="size"
    :style="{ backgroundColor: avatar.background }"
    aria-hidden="true"
    focusable="false"
  />
</template>

<script setup>
import {computed, ref, watch} from 'vue';
import {Beanhead} from 'beanheads-vue';
import {createAvatar} from '@/utils/avatar.js';
import {gravatarUrl} from '@/utils/gravatar.js';
import {useUserStore} from '@/store/user.js';
import {useSettingStore} from '@/store/setting.js';

const props = defineProps({
  seed: {type: String, required: true},
  size: {type: Number, default: 32},
  email: {type: String, default: ''},
});
const userStore = useUserStore();
const settingStore = useSettingStore();
const gravatarFailed = ref(false);
const email = computed(() => props.email || userStore.user?.email || '');
const gravatarSrc = computed(() => gravatarUrl(email.value, props.size, settingStore.settings?.gravatarSource));
watch(gravatarSrc, () => { gravatarFailed.value = false; });

const avatar = computed(() => createAvatar(props.seed));
const features = computed(() => {
  const { background, ...options } = avatar.value;
  return options;
});
</script>

<style scoped>
.user-avatar { display:block; flex-shrink:0; overflow:hidden; border-radius:inherit; }
.user-avatar-image { object-fit:cover; }
</style>
