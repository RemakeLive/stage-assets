<script setup lang="ts">
const paths = {
  launch: 'M5 19 19 5M5 5h14v14',
  next: 'M4 12h16m-7-7 7 7-7 7',
  prev: 'M20 12H4m7-7-7 7 7 7',
  down: 'M6 9l6 6 6-6',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  cube: 'm12 2 9 5v10l-9 5-9-5V7Zm0 10L3 7m9 5 9-5m-9 5v10',
  expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 4v6m10 4v6',
  close: 'M5 5l14 14M19 5 5 19',
  star: 'M12 1v22M1 12h22M4 4l16 16M4 20 20 4',
}
defineProps<{ name: keyof typeof paths }>()
</script>
<template>
  <svg
    class="icon"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    stroke="currentColor"
    stroke-linejoin="round"
    stroke-linecap="round"
    stroke-width="1.8"
  >
    <path :d="paths[name]" />
  </svg>
</template>
