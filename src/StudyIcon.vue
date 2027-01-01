<template>
  <svg v-if="name === 'book'" viewBox="0 0 44 44" aria-hidden="true">
    <g transform="rotate(-10 22 22)">
      <rect x="6" y="5" width="33" height="36" rx="6" fill="#2666bf" />
      <rect x="8" y="29" width="30" height="10" rx="4" fill="#d9eaff" />
      <path stroke="#9ac4eb" stroke-width="1.3" d="M13 36h25" />
      <path fill="#389bfa" d="M12 3H36a3 3 0 0 1 3 3v24a2 2 0 0 1-2 2H12q-4 0-6 4V9a6 6 0 0 1 6-6" />
      <path fill="#2280df" d="M12 3v29q-4 0-6 4V9a6 6 0 0 1 6-6" />
      <path fill="#ffd251" d="M27 32h7v11l-3.5-2.5L27 43" />
      <path d="m18 23 5-13h2l5 13m-10-4h8" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    </g>
  </svg>
  <svg v-else-if="name === 'pencil'" viewBox="0 0 20 20" aria-hidden="true">
    <path d="m3 11 9-9 6 6-9 9-7 1z" fill="#ffc542" />
    <path d="M12 2q3-3 6 0t0 6z" fill="#fa7b68" />
    <path d="m3 11 6 6-7 1z" fill="#f6d799" />
    <path d="M2.5 15 5 17.5 2 18Z" fill="#435e7c" />
    <path d="m10 4 6 6" stroke="#e5f5ff" stroke-width="2" />
  </svg>
  <svg v-else viewBox="0 0 24 24" aria-hidden="true" fill="none"
       stroke="currentColor" stroke-width="2.3" stroke-linejoin="round" stroke-linecap="round">
    <g v-if="name === 'sound'">
      <path d="M3 8.5h4L12 4v16l-5-4.5H3z" fill="currentColor" stroke-width="1.4" />
      <path d="M16 8c2.3 2.2 2.3 5.8 0 8m3-11a10 10 0 0 1 0 14" />
    </g>
    <g v-else-if="name === 'show' || name === 'hide'">
      <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
      <circle cx="12" cy="12" r="3.2" />
      <path v-if="name === 'hide'" d="M3 3l18 18" />
    </g>
    <g v-else-if="name === 'headphones'">
      <path d="M3 16v-4a9 9 0 0 1 18 0v4" />
      <rect x="3" y="12" width="5" height="8" rx="2" />
      <rect x="16" y="12" width="5" height="8" rx="2" />
    </g>
    <g v-else-if="name === 'settings'">
      <path d="m10 2-.8 2.5-2 .9-2.5-.7-2.1 3.8L4.5 10v4l-1.9 1.5 2.1 3.8 2.5-.7 2 .9L10 22h4l.8-2.5 2-.9 2.5.7 2.1-3.8-1.9-1.5v-4l1.9-1.5-2.1-3.8-2.5.7-2-.9L14 2z" />
      <circle cx="12" cy="12" r="3.4" />
    </g>
    <g v-else-if="name === 'help'">
      <circle cx="12" cy="12" r="10" />
      <path d="M9 9a3 3 0 1 1 4 2.9c-.8.4-1 1-1 1.7M12 17v.1" />
    </g>
    <path v-else :d="paths[name]" />
  </svg>
</template>

<script setup>
defineProps({ name: { type: String, required: true } })

const paths = {
  down: 'm4.5 9 7.5 7.5L19.5 9',
  swap: 'M3 8h17l-4-4m5 12H4l4 4',
  prev: 'm10 5-7 7 7 7M4 12h16',
  next: 'm14 5 7 7-7 7M20 12H4',
  top: 'm5 12 7-7 7 7M12 6v14',
  close: 'M6 6l12 12M6 18 18 6',
  check: 'm4 12 5 5L20 6',
}
</script>

<style scoped>
svg { display: block; flex: none; width: 20px; height: 20px; }
</style>
