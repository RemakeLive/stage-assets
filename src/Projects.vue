<script setup lang="ts">
import { computed, ref, onMounted, onBeforeUnmount } from 'vue'
import { engine, projects, archive, selection, type Index } from './library.js'
import type { Project } from './catalog.js'
import Icon from './Icon.vue'
const props = defineProps<{ archived: boolean; downloads: Project[] }>()
const development = import.meta.env.DEV
const api = development ? './dist/api/' : './api/'
const index = ref<ReturnType<typeof projects>>()
const failed = ref(false)
const query = ref('')
const abort = new AbortController()
async function load() {
  failed.value = false
  try {
    const [core, tours] = await Promise.all(
      ['projects', 'tours'].map(async (name) => {
        const response = await fetch(api + 'v2/' + name + '.json', { signal: abort.signal })
        if (!response.ok) throw Error()
        return (await response.json()) as Index
      }),
    )
    index.value = projects(core, tours)
  } catch {
    failed.value = true
  }
}
onMounted(load)
onBeforeUnmount(() => abort.abort())
const groups = computed(() => {
  const filter = query.value.trim().toLowerCase()
  const sections = props.archived ? archive : [{ label: '', reason: '', ids: selection }]
  return sections
    .map((group) => ({
      ...group,
      rows: group.ids.flatMap((id) => {
        const row = index.value?.get(id)
        if (!row || !(id + ' ' + row.title.en).toLowerCase().includes(filter)) return []
        return [{ ...row, download: props.downloads.find((p) => p.id === id) }]
      }),
    }))
    .filter((group) => group.rows.length)
})
</script>
<template>
  <div class="titlebar">
    <h1>{{ archived ? 'Project archive' : 'Projects' }}</h1>
    <label class="search"
      ><Icon name="search" /><input
        v-model="query"
        aria-label="Search projects"
        placeholder="Search projects"
    /></label>
  </div>
  <p v-if="failed" class="notice" role="alert">
    Projects couldn't load.
    <span v-if="development"
      >Generate the local index with <code>bun run build &amp;&amp; bun run build:api</code>.</span
    >
    <button @click="load">Try again</button>
  </p>
  <p v-else-if="!index" class="notice" role="status">Loading projects…</p>
  <p v-else-if="!groups.length" class="notice" role="status">
    No matching projects. <button @click="query = ''">Clear search</button>
  </p>
  <section v-for="group in groups" :key="group.label">
    <div v-if="group.label" class="subhead">
      <h2>{{ group.label }}</h2>
      <p>{{ group.reason }}</p>
    </div>
    <div class="showcase">
      <div v-for="row in group.rows" :key="row.id" class="work">
        <a :href="engine + '#' + row.id" target="_blank" rel="noopener">
          <div class="shot"><img :src="api + row.image" loading="lazy" alt="" /></div>
          <h3>{{ row.title.en }}</h3>
          <p>
            {{ row.format === 'sequence-v1' ? 'Sequence' : row.editor === 'stage-2d' ? '2D' : '3D' }} ·
            {{ row.duration / 1000 }}s
          </p>
          <span>Open in Stage <Icon name="launch" /></span>
        </a>
        <a
          v-if="row.download"
          :href="'./assets/' + row.download.file"
          class="download"
          :download="row.download.file"
          :aria-label="'Download ' + row.title.en + ' project'"
          :title="'Stage JSON · ' + (row.download.bytes / 1048576).toFixed(1) + ' MiB'"
          ><Icon name="download"
        /></a>
      </div>
    </div>
  </section>
  <a class="more" :href="archived ? '#projects' : '#archive'"
    >{{ archived ? 'Back to projects' : 'Project archive' }} <Icon name="next"
  /></a>
</template>
