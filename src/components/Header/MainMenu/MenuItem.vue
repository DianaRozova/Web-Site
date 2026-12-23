<script>
import { RouterLink } from 'vue-router'

export default {
  name: "MenuItem",
  components: {
    RouterLink
  },
  props: {
    item: Object
  },
  data: () => {
    return {};
  },
}
</script>

<template>
  <RouterLink :to="item.to" class="menu-link">{{ item.text }}</RouterLink>
</template>

<style scoped lang="scss">
.menu-link {
    background-color: var(--base-background-color);
    font-size: 16px;
    color: var(--base-text-color);
    padding: 5px 10px;
}
</style>
