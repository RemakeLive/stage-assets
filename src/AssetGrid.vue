<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Asset } from './catalog.js'
import { prioritize } from './library.js'
import Icon from './Icon.vue'
const props = defineProps<{ items: Asset[]; categories: string[]; styles: string[] }>()
defineEmits<{ preview: [asset: Asset]; reset: [] }>()
const query = defineModel<string>('query', { required: true })
const category = defineModel<string>('category', { required: true })
const style = defineModel<string>('art', { required: true })
const expanded = ref(false)
const missing = ref(new Set<string>())
const rows = computed(() => prioritize(props.items))
const sorted = ref('Featured')
const assets = computed(() => {
  const list = rows.value.slice()
  if (sorted.value === 'Name') list.sort((a, b) => a.name.localeCompare(b.name))
  if (sorted.value === 'Size') list.sort((a, b) => a.bytes - b.bytes)
  if (sorted.value === 'Detail') list.sort((a, b) => b.triangles - a.triangles)
  return list
})
</script>
<template>
  <div class="toolbar" id="browse">
    <div class="titlebar">
      <h2>
        3D assets <small role="status">{{ assets.length }}<span class="sr-only"> results</span></small>
      </h2>
      <label class="search"
        ><Icon name="search" /><input
          v-model="query"
          placeholder="Search assets"
          aria-label="Search assets"
        />
        <button v-if="query" type="button" aria-label="Clear search" @click.prevent="query = ''">
          <Icon name="close" />
        </button>
      </label>
      <div class="select">
        <Icon name="filter" /><select v-model="style" aria-label="Art style">
          <option value="Animals">All animals</option>
          <option v-for="s in styles" :key="s" :value="s">
            {{ s === 'All' ? 'All styles' : s }}
          </option></select
        ><Icon name="down" />
      </div>
      <div class="select sort">
        <select v-model="sorted" aria-label="Sort assets">
          <option>Featured</option>
          <option value="Name">Name A–Z</option>
          <option value="Size">Smallest</option>
          <option value="Detail">Most detail</option></select
        ><Icon name="down" />
      </div>
    </div>
    <div class="categories">
      <div id="filters" class="filters" :class="{ expanded }" role="group" aria-label="Category">
        <button v-for="c in categories" :key="c" :aria-pressed="category === c" @click="category = c">
          {{ c }}
        </button>
      </div>
      <button
        v-if="categories.length > 4"
        class="toggle"
        :aria-expanded="expanded"
        aria-controls="filters"
        :aria-label="expanded ? 'Collapse categories' : 'Show all categories'"
        @click="expanded = !expanded"
      >
        <Icon name="down" />
      </button>
    </div>
    <div v-if="query || style !== 'All' || category !== 'All'" class="summary">
      <span
        >{{ [style, category].filter((x) => x !== 'All').join(' / ') }}
        {{ query ? '“' + query + '”' : '' }}</span
      >
      <button @click="$emit('reset')">Reset filters <Icon name="close" /></button>
    </div>
  </div>
  <div class="grid">
    <article v-for="a in assets" :key="a.id">
      <button class="thumb" @click="$emit('preview', a)" :aria-label="'Preview ' + a.name">
        <img
          v-if="!missing.has(a.id)"
          :src="'./assets/' + a.preview"
          :alt="a.name"
          loading="lazy"
          decoding="async"
          @error="missing.add(a.id)"
        />
        <span v-else class="fallback">Open 3D preview</span>
        <span class="badge"><Icon name="expand" />Preview</span>
      </button>
      <div class="card">
        <div>
          <h3>{{ a.name }}</h3>
          <p>{{ a.category }} · {{ a.triangles.toLocaleString() }} tris</p>
        </div>
        <a
          class="download"
          :href="'./assets/' + a.model"
          :download="a.model"
          :aria-label="'Download ' + a.name"
          :title="'Download GLB · ' + (a.bytes / 1024).toFixed(0) + ' KiB'"
          ><Icon name="download"
        /></a>
      </div>
    </article>
  </div>
  <p v-if="!assets.length" class="notice" role="status">
    No matching assets. <button @click="$emit('reset')">Show all assets</button>
  </p>
</template>
