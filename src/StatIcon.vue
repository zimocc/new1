<template>
  <svg v-if="name === 'book'" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M1 9q8-4 17 0 9-4 17 0v22q-9-4-17 0-8-4-17 0Z" fill="#5283d4" />
    <path d="M4 5q8-2 14 2 6-4 14-2v21q-8-2-14 2-6-4-14-2Z" fill="white" stroke="#9cc4fa" stroke-width="1.6" />
    <path d="M18 7v21M8 11l6 1m-6 4 6 1m8-5 6-1m-6 6 6-1" stroke="#b5cef1" stroke-width="1.7" stroke-linecap="round" />
  </svg>
  <svg v-else-if="name === 'headphones'" viewBox="0 0 36 36" aria-hidden="true">
    <path d="M5 23v-5a13 13 0 0 1 26 0v5" fill="none" stroke="#db6852" stroke-width="5" />
    <rect x="1" y="16" width="11" height="15" rx="5" fill="#fa805e" />
    <rect x="24" y="16" width="11" height="15" rx="5" fill="#fa805e" />
    <path d="M11 20v7m14-7v7" stroke="#bf574e" stroke-width="4" stroke-linecap="round" />
  </svg>
  <svg v-else-if="name === 'books'" viewBox="0 0 36 36" aria-hidden="true"
       stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="white">
    <path d="M29 23H8q-7 0-4 8h25" stroke="#9071e2" />
    <path d="M8 14h21q7 0 4 8H8" stroke="#56bcab" />
    <path d="M28 5H7q-7 0-4 8h25" stroke="#ed9c34" />
    <path d="M20 6h5v10l-2.5-2-2.5 2Z" fill="#ff7c72" />
  </svg>
  <svg v-else-if="name === 'cards'" viewBox="0 0 36 36" aria-hidden="true">
    <rect x="2" y="5" width="28" height="27" rx="7" fill="#229a85" transform="rotate(-9 16 19)" />
    <rect x="6" y="2" width="28" height="27" rx="7" fill="#38bc9c" transform="rotate(7 20 16)" />
    <path d="M13 22 20 9l6 14m-10-5 8 .5" stroke="white" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round" fill="none" />
  </svg>
</template>

<script setup>
defineProps({ name: { type: String, required: true } })
</script>

<style scoped>
svg { flex: none; width: 1em; height: 1em; vertical-align: middle; overflow: visible; }
</style>
