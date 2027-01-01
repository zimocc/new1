<template>
  <svg :viewBox="isArrow ? '0 0 48 32' : '0 0 24 24'" width="1em" height="1em"
       aria-hidden="true" focusable="false" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <g v-if="isArrow" :transform="name === 'prev' ? 'translate(48 0) scale(-1 1)' : undefined"
       stroke="#3d405b" stroke-width="2.6">
      <path :d="arrow" fill="#3d405b" transform="translate(0 1.8)" />
      <path :d="arrow" fill="#fff" />
    </g>

    <g v-else-if="name === 'pencil'">
      <path d="M2 22l1.8-7.5L15 3.3 20.7 9 9.5 20.2Z" fill="#ffcb54" stroke="#b85f2c" stroke-width="1.7" />
      <path d="M3.8 14.5l5.7 5.7L2 22Z" fill="#ffe7c2" />
      <path d="M1 23l1.3-5.7 4.4 4.4Z" fill="#3d405b" />
      <path d="M13 5.3l3.2-3.2a4 4 0 0 1 5.7 5.7L18.7 11Z" fill="#ed6461" />
      <path d="M14 5.8l4.2 4.2" stroke="#fff" stroke-width="2.4" />
    </g>

    <g v-else-if="name === 'settings'">
      <path d="M12 2.8v18.4M2.8 12h18.4M5.5 5.5l13 13M5.5 18.5l13-13"
            stroke="#7463c8" stroke-width="4.2" stroke-linecap="square" />
      <circle cx="12" cy="12" r="8.8" fill="#8f7bea" />
      <circle cx="12" cy="12" r="4.2" fill="#fff" stroke="#6152aa" stroke-width="1.9" />
    </g>

    <g v-else-if="name === 'help'" fill="currentColor">
      <path d="M8.9 4q0-2 2-2h2.2q2 0 2 2l-1 10H9.9Z" />
      <circle cx="12" cy="19.3" r="2.9" />
    </g>
    <rect v-else-if="name === 'stop'" x="3" y="3" width="18" height="18" rx="3" fill="#fff" />

    <g v-else-if="name === 'folder'">
      <path d="M1 6a2 2 0 0 1 2-2h6l3 2h7a2 2 0 0 1 2 2v10H1Z" fill="#ed9134" />
      <rect x="3" y="8" width="16" height="9" rx="1" fill="#fff" />
      <path d="M1 18.5 3.7 12a2.5 2.5 0 0 1 2.4-1.6h15q2.4 0 1.6 2.4l-2.3 6a2.6 2.6 0 0 1-2.5 1.7H2.7q-2.3 0-1.7-2Z"
            fill="#ffcf45" stroke="#dc7b26" stroke-width="1.6" />
    </g>

    <g v-else-if="name === 'sound'" stroke="#30365a" stroke-width="2">
      <path d="M3 8h3l5-4q1.5-1.2 1.5 1v14q0 2.2-1.5 1l-5-4H3a1.7 1.7 0 0 1-1.7-1.7V9.7A1.7 1.7 0 0 1 3 8Z" fill="#fff" />
      <path d="M2.3 9h3v6h-3Z" fill="#ffcb54" stroke="none" />
      <path d="M16 8.4q3.4 3.6 0 7.2M19.5 5q6.5 7 0 14" stroke-width="2.3" />
    </g>

    <g v-else-if="name === 'show'">
      <g v-for="offset in [0, 11.6]" :key="offset" :transform="`translate(${offset} 0)`">
        <ellipse cx="6.2" cy="12" rx="5.4" ry="9" fill="#c5d5ee" stroke="#343956" stroke-width="1.4" />
        <ellipse cx="6.2" cy="11.1" rx="4.7" ry="7.5" fill="#fff" />
        <ellipse cx="4.6" cy="11.6" rx="3.15" ry="4.9" fill="#272944" />
        <circle cx="5.6" cy="9.4" r="1.4" fill="#fff" />
      </g>
    </g>

    <g v-else-if="name === 'hide'">
      <path d="M1.3 12s3.5-7.4 10.7-7.4S22.7 12 22.7 12 19.2 19.4 12 19.4 1.3 12 1.3 12Z"
            fill="#fff" stroke="#30365a" stroke-width="2" />
      <circle cx="12" cy="12" r="5.1" fill="#36c9af" />
      <circle cx="12" cy="12" r="3.2" fill="#30365a" />
      <circle cx="13.4" cy="10.3" r="1.2" fill="#fff" />
      <path d="M4 3.6 20 20.4" stroke="#30365a" stroke-width="5" />
      <path d="M4 3.6 20 20.4" stroke="#ff8573" stroke-width="2.8" />
    </g>

    <g v-else-if="name === 'tap' || name === 'point'" :transform="name === 'point' ? 'rotate(90 12 12)' : undefined">
      <path d="M8.5 13V4a2 2 0 0 1 4 0v5a2 2 0 0 1 3.6 1 2 2 0 0 1 3.4 1.5Q22 11 22 14v1q0 4-3.5 7H10L3 14.5q-1.4-1.8.3-3.2 1.2-1 3 .2Z"
            fill="#ffcf55" stroke="#be662b" stroke-width="1.8" />
      <path d="M12.5 9v2.5M16.1 10v2M19.5 11.5V13" stroke="#be662b" stroke-width="1.5" />
      <path v-if="name === 'tap'" d="M3 3.5 5 5m11 0 2-1.5" stroke="#e77248" stroke-width="2" />
    </g>

    <g v-else-if="name === 'balloon'">
      <path d="M12 16c3 3-3 4 0 7" stroke="#596287" stroke-width="1.1" />
      <path d="M12 14 10 18h4Z" fill="#d95259" stroke="#d95259" />
      <path d="M19 8c0 4-4.2 8-7 8s-7-4-7-8a7 7 0 0 1 14 0" fill="#d95259" />
      <ellipse cx="11.4" cy="7.6" rx="6.4" ry="6.6" fill="#ff7876" />
      <path d="M8.1 7q.4-2.4 2.6-3" stroke="#fff" stroke-width="1.8" />
    </g>

    <g v-else-if="name === 'backpack'">
      <path d="M9 6V4a3 2.5 0 0 1 6 0v2" stroke="#3d405b" stroke-width="2.3" />
      <rect x="1" y="13" width="22" height="9" rx="2.5" fill="#ab4b52" />
      <path d="M3.5 12a8.5 8 0 0 1 17 0v8a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3Z" fill="#f26e5c" />
      <rect x="6" y="13" width="12" height="8" rx="2.5" fill="#ffca56" />
      <path d="M8.4 16h7.2" stroke="#ab4b52" stroke-width="1.8" />
      <path d="M10 9h4" stroke="#fff" stroke-width="2.5" />
    </g>

    <g v-else-if="name === 'music'">
      <path d="M7 18V5q0-1 .9-1.2L20 1.5q1.5-.3 1.5 1.2V16h-3V8L10 9.6V18Z" fill="#6553bd" />
      <path d="M10 6 18.5 4.4" stroke="#b7a8ff" stroke-width="1.5" />
      <ellipse cx="5.7" cy="18.8" rx="4.6" ry="3.6" fill="#8c70df" transform="rotate(-20 5.7 18.8)" />
      <ellipse cx="17.2" cy="16.6" rx="4.6" ry="3.6" fill="#8c70df" transform="rotate(-20 17.2 16.6)" />
    </g>

    <path v-else-if="name === 'up'" d="M4 11.5 12 4l8 7.5M12 5v15" stroke="currentColor" stroke-width="3.8" />
    <path v-else-if="name === 'close'" d="m5 5 14 14M19 5 5 19" stroke="currentColor" stroke-width="4.2" />
    <path v-else-if="name === 'swap'" d="M3 7h18l-4-4M21 17H3l4 4" stroke="currentColor" stroke-width="2.5" />

    <g v-else-if="name === 'celebrate'">
      <path d="M2 22 7.3 7.5l9.2 9.2Z" fill="#ffcc4a" stroke="#e68432" stroke-width="1.8" />
      <path d="M5.7 12 12 18.3" stroke="#e75c61" stroke-width="3" />
      <path d="M6.8 7.2q-.2 3 3.4 6.6t6.6 3.4q.2-3-3.4-6.6T6.8 7.2" fill="#ac4e68" />
      <path d="M12 11q2-5 1-8" stroke="#ff7160" stroke-width="2.3" />
      <path d="M15 13q4-3 7-2" stroke="#8160ce" stroke-width="2.3" />
      <path d="m18 6 2-2" stroke="#ffab24" stroke-width="3" />
      <circle cx="6" cy="3.5" r="1.7" fill="#8160ce" />
      <circle cx="21" cy="17.5" r="1.7" fill="#ff7160" />
    </g>

    <g v-else-if="name === 'star'">
      <path d="m12 1.5 3.4 6.6 7.3 1.2-5.2 5.2 1.1 7.4-6.6-3.4-6.6 3.4 1.1-7.4-5.2-5.2 7.3-1.2Z"
            fill="#ffda52" stroke="#ea8d22" stroke-width="2.2" />
      <path d="m9 11 1.8-.3L12 8.5" stroke="#fff7ce" stroke-width="1.9" />
    </g>

    <g v-else-if="name === 'bulb'">
      <path d="M9 18c0-3-4-4.5-4-9a7 7 0 0 1 14 0c0 4.5-4 6-4 9Z" fill="#ffdc53" stroke="#df8527" stroke-width="1.8" />
      <path d="M8.5 8.8q.3-2.5 2.6-3" stroke="#fff" stroke-width="2" />
      <path d="M12 18v-5l-2-2m2 2 2-2" stroke="#c3692f" stroke-width="1.8" />
      <path d="M9 18h6m-5 3.5h4" stroke="#3d405b" stroke-width="2.8" />
    </g>

    <g v-else-if="name === 'globe'">
      <circle cx="12" cy="12" r="11" fill="#346fc6" />
      <circle cx="11" cy="11" r="10" fill="#4599ed" />
      <path d="M1.8 8A11 11 0 0 1 13 1l-1 3-3 1-1 3 3 1 2 3-2 4-1 4-3-3v-4l-3-2Zm17-4.6a11 11 0 0 1 3.4 12.7L19 15l-1-3-3-1V8l3-1Z" fill="#70e9a8" />
    </g>

    <g v-else-if="name === 'box'">
      <path d="m2 6.5 10-5 10 5v11l-10 5-10-5Z" fill="#ed9952" stroke="#bc6c3b" stroke-width="1.6" />
      <path d="m2 6.5 10-5 10 5-10 5Z" fill="#ffcc7c" />
      <path d="m12 11.5 10-5v11l-10 5Z" fill="#cf753e" />
      <path d="M6 8.5 16 3.5 19 5 9 10v4l-3-1.5Z" fill="#fff0ba" />
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ name: { type: String, required: true } })
const isArrow = computed(() => props.name === 'prev' || props.name === 'next')
const arrow = 'M5 9.5h22V4.8q0-3.7 3.3-1.5l14 9.5q3.2 2.2 0 4.4l-14 9.5Q27 29 27 25.2v-4.7H5q-3 0-3-3v-5q0-3 3-3Z'
</script>

<style scoped>
svg { flex: none; vertical-align: middle; }
</style>
