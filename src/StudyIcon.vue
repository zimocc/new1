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
  <svg v-else-if="name === 'pencil'" viewBox="0 0 20 20" aria-hidden="true">
    <g transform="rotate(40 10 10)">
      <rect x="7" y="1" width="6" height="14" rx="2" fill="#ffb534" />
      <rect x="7" y="1" width="6" height="4" rx="2" fill="#ff806a" />
      <path d="M7 15h6l-3 5Z" fill="#8a5c44" />
    </g>
  </svg>
  <svg v-else-if="name === 'shine'" viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 0C12 8 12 8 20 10C12 12 12 12 10 20C8 12 8 12 0 10C8 8 8 8 10 0" fill="#ffb32d" />
  </svg>
  <svg v-else viewBox="0 0 24 24" aria-hidden="true" fill="none"
       stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <g v-if="name === 'sound'">
      <path d="M3 9h3l5-5v16l-5-5H3Z" fill="currentColor" />
      <path d="M15 8q4 4 0 8M18.5 5q6.5 7 0 14" />
    </g>
    <g v-else-if="name === 'show'">
      <path d="M2 12q10-15 20 0-10 15-20 0Z" />
      <circle cx="12" cy="12" r="3" />
    </g>
    <g v-else-if="name === 'folder'">
      <path d="M2 5h8l2 3h10v12H2Z" fill="#ffc444" stroke="#e59c23" stroke-width="1.7" />
      <path d="M3 11h18" stroke="#ffe393" />
    </g>
    <g v-else-if="name === 'settings'" stroke-width="2">
      <path d="M10 2h4l1 3 2 1 3-.5 2 3.5-2 2v2l2 2-2 3.5-3-.5-2 1-1 3h-4l-1-3-2-1-3 .5L2 15l2-2v-2L2 9l2-3.5L7 6l2-1Z" />
      <circle cx="12" cy="12" r="3.5" />
    </g>
    <g v-else-if="name === 'help'" stroke-width="2">
      <circle cx="12" cy="12" r="10" />
      <path d="M9 9a3 3 0 1 1 4 2.9c-.8.4-1 1-1 1.7M12 17v.1" />
    </g>
    <path v-else :d="paths[name]" />
  </svg>
</template>

<script setup>
defineProps({ name: { type: String, required: true } })

const paths = {
  swap: 'M3 7h17l-4-4m5 14H4l4 4',
  prev: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16M13 5l7 7-7 7',
  top: 'm5 12 7-7 7 7M12 6v14',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'M4 12l5.5 5.5L20 6',
}
</script>

<style scoped>
svg { display: block; flex: none; width: 19px; height: 19px; overflow: visible; }
</style>
