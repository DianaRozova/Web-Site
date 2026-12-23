<template>
    <div class="main-menu">
        <div class="main-menu-links">
            <MenuItem v-for="(item, index) in listOfMainLinks" :item="item" :key="index" />
        </div>
    </div>
</template>

<script>
import MenuItem from './MenuItem.vue';

export default {
  name: "MainMenu",
  components: {
    MenuItem
  },
  data: () => {
    return {
        listOfMainLinks: [{
            to: "/",
            text: "Главная",
        },{
            to: "/anime",
            text: "Аниме",
        }],
        isMenuShow: false,
    };
  },
  methods: {
  },
}
</script>

<style scoped lang="scss">
.main-menu {
    background-color: var(--base-background-color);
    height: 100%;
    position: absolute;
    right: 15px;

    .main-menu-links {
        align-items: center;
        display: flex;
        height: 100%;
        list-style-type: none;
        justify-content: center;
        padding: 0;
        z-index: 1;
    }
}
</style>
